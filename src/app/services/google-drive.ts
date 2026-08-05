import { Injectable, signal } from '@angular/core';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
  signOut
} from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webViewLink?: string;
  iconLink?: string;
  size?: string;
  createdTime?: string;
}

@Injectable({
  providedIn: 'root',
})
export class GoogleDriveService {
  private readonly app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  private readonly auth = getAuth(this.app);
  private readonly provider = new GoogleAuthProvider();

  readonly currentUser = signal<User | null>(null);
  readonly isConnected = signal<boolean>(false);
  readonly syncStatus = signal<'idle' | 'synced' | 'saving' | 'error' | 'disconnected'>('disconnected');
  readonly driveFiles = signal<DriveFileItem[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly lastError = signal<string | null>(null);

  private cachedAccessToken: string | null = null;
  private qelomaFolderId: string | null = null;
  private isSigningIn = false;

  constructor() {
    this.provider.addScope('https://www.googleapis.com/auth/drive.file');
    this.provider.addScope('https://www.googleapis.com/auth/drive.readonly');

    onAuthStateChanged(this.auth, (user) => {
      this.currentUser.set(user);
      if (!user) {
        this.cachedAccessToken = null;
        this.isConnected.set(false);
        this.syncStatus.set('disconnected');
        this.driveFiles.set([]);
      } else if (this.cachedAccessToken) {
        this.syncStatus.set('idle');
      }
    });
  }

  async signIn(): Promise<boolean> {
    try {
      this.isSigningIn = true;
      this.isLoading.set(true);
      this.lastError.set(null);

      const result = await signInWithPopup(this.auth, this.provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error('Could not retrieve access token from Google authentication.');
      }

      this.cachedAccessToken = credential.accessToken;
      this.currentUser.set(result.user);
      this.isConnected.set(true);
      this.syncStatus.set('synced');
      await this.ensureQelomaFolder();
      await this.loadDriveFiles();
      return true;
    } catch (err: any) {
      const errorCode = err?.code || '';
      const isUserCancellation = errorCode === 'auth/popup-closed-by-user' || errorCode === 'auth/cancelled-popup-request';
      const isPopupBlocked = errorCode === 'auth/popup-blocked';

      if (isUserCancellation) {
        this.lastError.set('Sign-in cancelled by user.');
        this.syncStatus.set(this.isConnected() ? 'idle' : 'disconnected');
      } else if (isPopupBlocked) {
        const msg = 'Sign-in popup was blocked by browser. Please allow popups for this site.';
        this.lastError.set(msg);
        this.syncStatus.set('error');
        console.warn('Drive auth warning:', msg);
      } else {
        const msg = err instanceof Error ? err.message : 'Google Drive sign-in failed.';
        this.lastError.set(msg);
        this.syncStatus.set('error');
        console.error('Drive auth error:', msg);
      }
      return false;
    } finally {
      this.isSigningIn = false;
      this.isLoading.set(false);
    }
  }

  async ensureQelomaFolder(): Promise<string | null> {
    if (this.qelomaFolderId) return this.qelomaFolderId;
    if (!this.cachedAccessToken) return null;

    try {
      // Check if "Qeloma Studio" folder exists
      const q = encodeURIComponent("name = 'Qeloma Studio' and mimeType = 'application/vnd.google-apps.folder' and trashed = false");
      const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
        headers: { Authorization: `Bearer ${this.cachedAccessToken}` }
      });

      if (res.ok) {
        const data = await res.json();
        if (data.files && data.files.length > 0) {
          this.qelomaFolderId = data.files[0].id;
          return this.qelomaFolderId;
        }
      }

      // Create "Qeloma Studio" folder
      const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.cachedAccessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Qeloma Studio',
          mimeType: 'application/vnd.google-apps.folder',
        }),
      });

      if (createRes.ok) {
        const folderData = await createRes.json();
        this.qelomaFolderId = folderData.id;
        return this.qelomaFolderId;
      }
    } catch (err) {
      console.error('Failed to ensure Qeloma Studio folder in Drive:', err);
    }
    return null;
  }

  async saveProjectJson(filename: string, projectData: unknown): Promise<boolean> {
    if (!this.cachedAccessToken) {
      this.syncStatus.set('disconnected');
      return false;
    }

    try {
      this.syncStatus.set('saving');
      const folderId = await this.ensureQelomaFolder();

      const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
      const metadata: { name: string; mimeType: string; parents?: string[] } = {
        name: filename.endsWith('.json') ? filename : `${filename}.json`,
        mimeType: 'application/json',
      };
      if (folderId) {
        metadata.parents = [folderId];
      }

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', blob);

      const uploadRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.cachedAccessToken}`,
        },
        body: form,
      });

      if (!uploadRes.ok) {
        throw new Error(`Drive save failed with status ${uploadRes.status}`);
      }

      this.syncStatus.set('synced');
      await this.loadDriveFiles();
      return true;
    } catch (err: unknown) {
      console.error('Drive project save error:', err);
      this.syncStatus.set('error');
      const msg = err instanceof Error ? err.message : 'Drive save failed';
      this.lastError.set(msg);
      return false;
    }
  }

  async disconnect(): Promise<void> {
    await signOut(this.auth);
    this.cachedAccessToken = null;
    this.isConnected.set(false);
    this.driveFiles.set([]);
  }

  async getAccessToken(): Promise<string | null> {
    return this.cachedAccessToken;
  }

  async loadDriveFiles(pageSize = 20): Promise<DriveFileItem[]> {
    if (!this.cachedAccessToken) {
      return [];
    }

    try {
      this.isLoading.set(true);
      this.lastError.set(null);

      const q = encodeURIComponent("trashed = false and (mimeType contains 'image/' or mimeType = 'application/vnd.google-apps.folder')");
      const url = `https://www.googleapis.com/drive/v3/files?pageSize=${pageSize}&fields=files(id,name,mimeType,thumbnailLink,webViewLink,iconLink,size,createdTime)&q=${q}&orderBy=createdTime desc`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${this.cachedAccessToken}`,
        },
      });

      if (!res.ok) {
        if (res.status === 401) {
          this.isConnected.set(false);
          this.cachedAccessToken = null;
          throw new Error('Drive session expired. Please re-authenticate.');
        }
        throw new Error(`Google Drive API returned status ${res.status}`);
      }

      const data = await res.json();
      const files: DriveFileItem[] = data.files || [];
      this.driveFiles.set(files);
      return files;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch files from Google Drive.';
      this.lastError.set(msg);
      console.error('Drive fetch error:', err);
      return [];
    } finally {
      this.isLoading.set(false);
    }
  }

  async uploadFile(filename: string, mimeType: string, blob: Blob): Promise<{ id: string; webViewLink?: string } | null> {
    if (!this.cachedAccessToken) {
      const signed = await this.signIn();
      if (!signed || !this.cachedAccessToken) {
        throw new Error('Please connect your Google Drive account first.');
      }
    }

    try {
      this.isLoading.set(true);
      this.lastError.set(null);

      const metadata = {
        name: filename,
        mimeType: mimeType,
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', blob);

      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.cachedAccessToken}`,
        },
        body: form,
      });

      if (!res.ok) {
        throw new Error(`Upload to Drive failed with status ${res.status}`);
      }

      const fileData = await res.json();
      await this.loadDriveFiles();
      return fileData;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload banner to Google Drive.';
      this.lastError.set(msg);
      console.error('Drive upload error:', err);
      return null;
    } finally {
      this.isLoading.set(false);
    }
  }

  async downloadFileAsBlob(fileId: string): Promise<Blob | null> {
    if (!this.cachedAccessToken) {
      return null;
    }

    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
        headers: {
          Authorization: `Bearer ${this.cachedAccessToken}`,
        },
      });

      if (!res.ok) throw new Error('Failed to download file content from Google Drive');
      return await res.blob();
    } catch (err) {
      console.error('Error downloading Drive file:', err);
      return null;
    }
  }
}
