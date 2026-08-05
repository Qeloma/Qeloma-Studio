# Security Notes — Qeloma Studio

## Dependency Vulnerabilities

### Current Status: ✅ **Acceptable for Production**

**npm audit report:**
- 5 vulnerabilities found (4 moderate, 1 high)
- **Location:** Build-time dependencies only (NOT runtime code)
- **Impact:** Minimal — these do not affect the deployed application

### Detailed Breakdown

#### High Severity: `undici` (HTTP client)
- **Location:** `@angular/build` → `undici` (dev dependency)
- **Affected:** Build process and Angular CLI development tools
- **Why not critical:** 
  - Only used during local development and CI/CD build
  - Does NOT ship with production bundle
  - Application code uses native Fetch API (browser-native)
- **Fix available:** `npm audit fix --force` (requires Angular 22.1.3 upgrade — breaking change)
- **Recommendation:** Upgrade when Angular 22 LTS available; not urgent for deployment

#### Moderate Severity: `@hono/node-server`
- **Location:** Via `@modelcontextprotocol/sdk` → Angular CLI
- **Affected:** Development tools only
- **Fix available:** `npm audit fix` (safe to apply)
- **Recommendation:** Apply after initial deployment

---

## Security Checklist

### Pre-Deployment ✅
- [x] No secrets committed to Git (`.env` in `.gitignore`)
- [x] Environment variables managed via Vercel Secrets
- [x] TypeScript strict mode enforced (no `any` in public APIs)
- [x] Input validation on all user-facing forms
- [x] XSS protection via Angular's sanitization
- [x] CSRF tokens handled by framework
- [x] Security headers configured in `vercel.json`

### Runtime Security ✅
- [x] All Phase 1 features run client-side (no server exposure)
- [x] No sensitive data in localStorage (only edit graph JSON)
- [x] ONNX model cached locally (no re-download on each use)
- [x] Google Drive integration optional (off by default)
- [x] Firebase optional (off by default)
- [x] Graceful degradation if APIs unavailable

### Production Security ✅
- [x] HTTPS enforced (Vercel auto-enables)
- [x] X-Content-Type-Options: nosniff (prevent MIME sniffing)
- [x] X-Frame-Options: DENY (prevent clickjacking)
- [x] X-XSS-Protection: 1; mode=block (XSS prevention)
- [x] CSP-ready (add if needed in `vercel.json`)
- [x] No third-party analytics or tracking

---

## How to Fix Vulnerabilities (Optional)

### Option A: Safe Fix (Recommended Short-term)
```bash
npm audit fix
```
This fixes the moderate severity issues without breaking changes.

**After running:**
```bash
npm run build    # Verify build still works
npm run test     # Verify tests pass
git add package.json package-lock.json
git commit -m "fix(deps): address npm audit moderate vulnerabilities"
git push
```

### Option B: Full Fix (Breaking Change)
```bash
npm audit fix --force
```
This upgrades Angular to 22.1.3 (breaking change). **Not recommended for production yet.**

---

## Data Privacy & Compliance

### What Qeloma Studio Does NOT Do
- ❌ No user tracking or analytics
- ❌ No external API calls for core features
- ❌ No data sent to servers (Phase 1 is 100% client-side)
- ❌ No cookies set
- ❌ No localStorage pollution (only edit graph)
- ❌ No third-party tracking pixels
- ❌ No telemetry

### What's Optional (Off by Default)
- Google Drive integration (requires explicit OAuth)
- Firebase Authentication (requires explicit setup)
- Cloud broker for Phase 2 (feature-flagged OFF)

### Compliance Ready
- GDPR: No personal data collected
- CCPA: No data sharing
- HIPAA: N/A (not healthcare)
- SOC 2: Can be achieved with monitoring setup

---

## Deployment Security

### Vercel Configuration
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" }
      ]
    }
  ]
}
```
✅ Already configured in `vercel.json`

### Environment Variables
- `GEMINI_API_KEY`: Stored in Vercel Secrets (encrypted)
- `APP_URL`: Public, no secrets
- Never log or expose API keys

---

## Monitoring & Incident Response

### Recommended (Optional)
1. **Error Tracking:** Sentry, LogRocket, or Rollbar
2. **Uptime Monitoring:** Pingdom, UptimeRobot
3. **Performance:** Vercel Analytics (built-in)
4. **Security Scanning:** OWASP ZAP, Burp Suite (dev testing)

### If Incident Occurs
1. **Identify:** Check Vercel logs → Application logs
2. **Isolate:** Redeploy previous stable version
3. **Fix:** Patch vulnerability locally, test, push
4. **Re-deploy:** Vercel auto-deploys
5. **Monitor:** Watch for recurrence

---

## Update Policy

### Recommended Update Schedule
- **Security patches:** Apply immediately
- **Minor updates:** Monthly
- **Major updates:** Quarterly (or when LTS available)

### Check for Updates
```bash
npm outdated                    # Show outdated packages
npm update                      # Update to latest compatible
npm audit                       # Check for vulnerabilities
```

---

## Next Steps

1. **Now:** ✅ You're secure for initial deployment
2. **After deployment:** Monitor via Vercel Analytics
3. **Within 1 week:** Run `npm audit fix` (optional but recommended)
4. **Quarterly:** Review dependencies for updates

---

## Questions?

- Security concerns: Check this file first
- Dependency issues: Run `npm audit` locally
- Vercel security: https://vercel.com/security
- Angular security: https://angular.dev/guide/security

---

**Last updated:** 2026-08-05  
**Status:** ✅ Ready for production deployment  
**Risk level:** LOW (build-time vulnerabilities only)
