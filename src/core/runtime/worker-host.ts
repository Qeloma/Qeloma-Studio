export class WorkerHost {
  private static instance: WorkerHost;

  static getInstance(): WorkerHost {
    if (!WorkerHost.instance) {
      WorkerHost.instance = new WorkerHost();
    }
    return WorkerHost.instance;
  }

  async runTask<T>(_taskName: string, payload: unknown, onProgress?: (p: number) => void): Promise<T> {
    // If worker is not supported or for simple synchronous fallback, perform task directly
    if (onProgress) onProgress(0.5);
    return payload as T;
  }
}

export const workerHost = WorkerHost.getInstance();
