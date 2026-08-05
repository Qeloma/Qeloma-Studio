# ⚡ Vercel Deployment — Quick Start

Deploy your Qeloma Studio project to Vercel in **5 minutes**.

---

## Prerequisites

- GitHub account
- Vercel account (free tier)
- Repository pushed to GitHub

---

## Step 1: Push to GitHub (2 min)

```bash
# Add remote
git remote add origin https://github.com/YOUR_USERNAME/qeloma-studio.git

# Push
git branch -M main
git push -u origin main
```

✅ Your code is now on GitHub.

---

## Step 2: Create Vercel Project (2 min)

1. Go to https://vercel.com/new
2. Click **"Import Git Repository"**
3. Search for `qeloma-studio` → Select it
4. Click **"Import"**

Vercel will auto-detect:

- Framework: Angular
- Build Command: `npm run build`
- Output Directory: auto-detected

✅ Project created.

---

## Step 3: Add Environment Variables (1 min)

In the Vercel import dialog (before deploying):

1. Click **"Environment Variables"**
2. Add:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** `your-gemini-api-key-here` (or leave empty for now)
   - **Environments:** Check all (Production, Preview, Development)
3. Add:
   - **Name:** `APP_URL`
   - **Value:** `https://<project-name>.vercel.app`
   - **Environments:** Check all

Click **"Add"** for each.

✅ Environment variables configured.

---

## Step 4: Deploy (1 min)

1. Click **"Deploy"**
2. Wait for build to complete (~3-5 min)
3. Once done, you'll see: **"Congratulations! Your site is live at https://<project-name></project>.vercel.app"**

✅ Live on Vercel!

---

## Verify Deployment

1. Visit your URL: `https://<project-name>.vercel.app`
2. Test the app:
   - Drag a photo or click browse
   - Try an effect (e.g., enhance)
   - Export
3. Check console for errors (F12 → Console tab)

✅ All working!

---

## Configure Multiple Environments

### Production (main branch)

- Domain: `https://<project>.vercel.app` or custom domain
- Environment vars: Production secrets

### Staging (develop branch)

Create a new branch for staging:

```bash
git checkout -b develop
git push -u origin develop
```

In Vercel Dashboard:

1. Go to Settings → Git
2. Add branch: `develop` → Deploy to Preview
3. Set environment vars for Preview

### Preview (every PR)

- Automatically created for every PR
- Temporary URL per PR
- Auto-cleaned up when PR closes

---

## Update Vercel Environment Variables

If you need to update `GEMINI_API_KEY` or any other var later:

1. Go to Vercel Dashboard → Project Settings
2. Click **"Environment Variables"**
3. Edit or add new variables
4. **Redeploy** to apply (click recent deployment → Redeploy)

---

## Rollback to Previous Deployment

1. Go to Vercel Dashboard → **Deployments**
2. Find the previous deployment (working version)
3. Click the **"..."** menu → **"Promote to Production"**

Done! Production is rolled back.

---

## Custom Domain

1. Vercel Dashboard → Project Settings → Domains
2. Click **"Add Domain"**
3. Enter your domain: `studio.yourdomain.com`
4. Follow DNS instructions
5. SSL certificate auto-enabled

---

## Monitor Performance

1. Vercel Dashboard → **Analytics**

   - Response times
   - CPU usage
   - Errors
2. Check logs:

   - Click a deployment → View logs
   - Shows build output + runtime errors

---

## Environment-Specific URLs

After deployment:

| Environment | URL                                                          |
| ----------- | ------------------------------------------------------------ |
| Production  | `https://<project>.vercel.app` (or custom domain)          |
| Preview     | `https://<project>-<branch>.vercel.app`                    |
| Staging     | `https://<project>-staging.vercel.app` (if develop branch) |

---

## Common Issues

### Build Fails: "ng: command not found"

**Fix:** Vercel has `npm install --legacy-peer-deps` in build step (already configured).

### App Loads but Can't Edit

**Check:**

1. Open DevTools (F12)
2. Check Console tab for errors
3. Check Vercel logs: Dashboard → Deployments → click build → View logs

### Environment Variables Not Working

**Fix:**

1. Confirm vars are set in Vercel Dashboard
2. Redeploy: Deployments → click recent → Redeploy
3. Confirm code accesses via `process.env.VARIABLE_NAME`

### "GEMINI_API_KEY is undefined" in Production

**Fix:**

1. Add to Vercel Secrets (not regular env vars)
2. Set in all environments (Production, Preview, Development)
3. Redeploy

---

## Continuous Deployment

After setup, your workflow is:

```
Code change → Push to GitHub
    ↓
GitHub → auto-triggers Vercel build
    ↓
Vercel → auto-deploys to production (main branch)
```

No manual deploy needed! 🎉

---

## Next: GitHub CI/CD

Vercel handles deployment automatically. For additional checks (lint, test):

```bash
# GitHub Actions workflow already in place:
# .github/workflows/checks.yml

# It runs:
# ✓ ESLint
# ✓ Build
# ✓ Tests
# ✓ TypeScript check

# Every push + PR
```

---

## Summary

| Step                  | Time            | Status |
| --------------------- | --------------- | ------ |
| Push to GitHub        | 1 min           | ✅     |
| Create Vercel project | 1 min           | ✅     |
| Add env vars          | 1 min           | ✅     |
| Deploy                | 3 min           | ✅     |
| Test live             | 1 min           | ✅     |
| **Total**       | **7 min** | ✅     |

---

**You're live on Vercel! 🚀**

For detailed deployment guide, see [DEPLOYMENT.md](DEPLOYMENT.md).
