# Qeloma Studio — Deployment & Environment Setup

## Overview

Qeloma Studio is an Angular 21 SSR web application for in-browser creative editing. This document covers:
- Local development setup
- Environment configuration (dev, staging, prod)
- Vercel deployment
- CI/CD pipeline

---

## 1. Local Development Setup

### Prerequisites
- Node.js 20+ (required by package.json)
- npm or Bun package manager
- Git

### Installation

```bash
# Clone repository
git clone <your-repo-url>
cd "Qeloma Studio"

# Install dependencies
npm install --legacy-peer-deps
# or: bun install

# Create .env file from template
cp .env.example .env
# Edit .env with your values (see section 2)
```

### Running Locally

```bash
# Development server (port 3000, HMR enabled)
npm run dev

# OR with specific environment
npm run dev -- --port=3000

# Production build
npm run build

# Serve production build
npm run serve:ssr:app
```

**Dev server URL:** `http://localhost:3000`

---

## 2. Environment Configuration

### Variables by Environment

| Variable | Purpose | Dev | Staging | Production |
|----------|---------|-----|---------|-----------|
| `GEMINI_API_KEY` | Google Gemini API for AI features | Optional (local work) | Required | Required |
| `APP_URL` | Self-referential URLs, OAuth callbacks | `http://localhost:3000` | `https://staging.qeloma.studio` | `https://qeloma.studio` |
| `NODE_ENV` | Environment mode | `development` | `production` | `production` |
| `ENABLE_SWAGGER` | Enable Swagger docs (if applicable) | `true` | `false` | `false` |

### Setup Instructions

**Local Development (.env file):**
```env
GEMINI_API_KEY="your-gemini-api-key-here"
APP_URL="http://localhost:3000"
NODE_ENV="development"
ENABLE_SWAGGER="true"
```

**Vercel Deployment:**
- Add environment variables via Vercel Dashboard → Project Settings → Environment Variables
- Set different values per deployment environment (Preview, Staging, Production)
- Never commit `.env` file containing secrets (use `.env.example` only)

---

## 3. Vercel Deployment Strategy

### Recommended Approach: **Recommended for Qeloma Studio**

**Why Vercel?**
- Zero-config Angular SSR support
- Automatic CI/CD from GitHub
- Preview deployments on every PR
- Serverless functions if needed for Phase 2 cloud features
- Free tier suitable for portfolio/demo projects

### Setup Steps

#### 3.1 Push Code to GitHub

```bash
# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Qeloma Studio Phase 1+2 implementation

- Phase 1: All image editing capabilities (bg-remove, enhance, crop, filters, convert)
- Phase 2: Video infrastructure (timeline, decode/encode, export UI)
- Architecture: Edit graph with undo/redo, theme system, IndexedDB persistence
- Features: Google Drive integration, keyboard shortcuts, responsive UI"

# Add remote
git remote add origin https://github.com/your-username/qeloma-studio.git

# Push to GitHub
git branch -M main
git push -u origin main
```

#### 3.2 Connect Vercel

1. Go to [vercel.com](https://vercel.com)
2. Sign up/login with GitHub
3. Click **"New Project"** → Select your GitHub repository
4. Configure:
   - **Framework:** Angular
   - **Root Directory:** ./ (default)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist/app/browser` (for SSR, output is dist/app)
   - **Install Command:** `npm install --legacy-peer-deps`

5. **Environment Variables:**
   - Add `GEMINI_API_KEY` (Vercel secrets)
   - Add `APP_URL` with value `https://<your-project>.vercel.app`

6. Click **"Deploy"**

#### 3.3 Configure Deployments

Set up different environments in Vercel:

**Production:**
- Branch: `main`
- Environment: Production
- Domain: Custom domain
- Environment vars: Production secrets

**Staging:**
- Branch: `develop` (create this branch)
- Environment: Staging
- Domain: `staging-<project>.vercel.app`
- Environment vars: Staging secrets

**Preview:**
- All PRs get automatic preview deployments
- Enabled by default

### GitHub Integration

Vercel automatically:
- Builds on every commit to tracked branches
- Creates preview deployments for PRs
- Shows deployment status on PRs
- Allows rollback to previous deployments

---

## 4. CI/CD Pipeline (GitHub Actions + Vercel)

### Vercel Native CI/CD

Vercel handles CI/CD automatically. No GitHub Actions needed for basic flow.

**Automatic behaviors:**
1. Push to `main` → Production deployment
2. Push to `develop` → Staging deployment
3. Open PR → Preview deployment
4. Commit to PR → Update preview deployment

### Optional: GitHub Actions for Pre-Deployment Checks

Create `.github/workflows/checks.yml`:

```yaml
name: Pre-deployment Checks

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  lint-and-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: "20"
          cache: "npm"

      - run: npm install --legacy-peer-deps
      - run: npm run lint
      - run: npm run build
```

---

## 5. Deployment Checklist

### Before First Production Deploy

- [ ] Code pushed to GitHub (`main` branch)
- [ ] Vercel project connected and configured
- [ ] Environment variables set in Vercel:
  - [ ] `GEMINI_API_KEY` (production value)
  - [ ] `APP_URL` (production domain)
- [ ] Build test passed (`npm run build` locally)
- [ ] Preview deployment successful
- [ ] Custom domain configured (if applicable)
- [ ] SSL certificate enabled (automatic with Vercel)

### Rollback Procedure

1. Go to Vercel Dashboard → Project → Deployments
2. Find previous stable deployment
3. Click "Redeploy"
4. Or revert commit in GitHub (Vercel will auto-redeploy)

---

## 6. Monitoring & Logs

### Vercel Dashboard
- **Deployments:** History and status
- **Analytics:** Performance metrics, CPU time
- **Logs:** Build logs (click deployment)
- **Errors:** Runtime errors via Vercel edge functions

### Local Development
```bash
npm run dev
# Logs appear in terminal
```

---

## 7. Environment-Specific Build Commands

| Environment | Command | Output |
|-------------|---------|--------|
| Development | `npm run dev` | Served with HMR |
| Production Build | `npm run build` | Optimized dist/ |
| Production Serve (local) | `npm run serve:ssr:app` | SSR on localhost:4200 |

---

## 8. Troubleshooting

### Build Fails in Vercel

**Issue:** "ng: command not found"
- **Fix:** Vercel build command has `npm install --legacy-peer-deps` before `npm run build`

**Issue:** Timeout during build
- **Fix:** Check dependencies in `package.json`; ensure `bun.lock` or `package-lock.json` is committed

### Runtime Error on Vercel

**Issue:** "Cannot find module '@angular/...'"
- **Fix:** Ensure dependencies are installed; check logs via Vercel Dashboard

### Environment Variables Not Working

**Issue:** Variables undefined in app
- **Fix:** 
  1. Confirm variables set in Vercel Dashboard
  2. Restart deployment: Vercel → Deployments → Click recent → Redeploy
  3. Ensure code accesses env vars via `process.env.VARIABLE_NAME`

---

## 9. Scaling & Optimization

### Phase 2 Cloud Features (Broker)

When implementing `src/broker/broker-client.ts`:
- Use Vercel Edge Functions for serverless compute
- Or configure API Gateway (external service)
- Broker routes expensive ops to server, returns Frame result

### CDN & Performance

Vercel automatically:
- Distributes assets via Vercel's global CDN
- Compresses responses (gzip/brotli)
- Caches static assets with optimal TTL

---

## 10. Security Best Practices

1. **Never commit secrets:**
   ```bash
   # ✗ BAD
   git add .env  # Contains real API keys
   
   # ✓ GOOD
   git add .env.example  # Template only
   .env in .gitignore
   ```

2. **Rotate secrets regularly:**
   - Update API keys in Vercel Dashboard
   - No code redeploy needed (config-only change)

3. **Environment variable scoping:**
   - Use different API keys per environment
   - Staging key limited to dev resources
   - Production key restricted to prod endpoints

---

## 11. Local vs Vercel Build Differences

### Local Build
```bash
npm run build
# Output: dist/app/
# Includes SSR server files + browser bundle
```

### Vercel Build
```
npm install --legacy-peer-deps
npm run build
# Automatically optimized for serverless
# SSR handled by Vercel functions
```

---

## 12. Reference: Useful Commands

```bash
# Development
npm run dev              # Dev server with HMR

# Build
npm run build           # Production build
npm run watch           # Continuous build (dev mode)

# Testing
npm run test            # Run tests (vitest)
npm run lint            # Lint code (ESLint)

# Serve
npm run serve:ssr:app   # Serve SSR locally

# Clean
rm -rf dist node_modules  # Full clean (then npm install)
```

---

## 13. Next Steps

1. ✅ Initialize Git (done)
2. ✅ Create `.env` locally
3. ✅ Test `npm run dev` locally
4. Create GitHub repository
5. Connect Vercel and deploy to Preview
6. Test production deployment
7. Configure custom domain
8. Set up monitoring/alerts

---

**Questions?** Check:
- [Vercel Documentation](https://vercel.com/docs)
- [Angular Deployment Guide](https://angular.dev/guide/deployment)
- Project README.md for architecture details
