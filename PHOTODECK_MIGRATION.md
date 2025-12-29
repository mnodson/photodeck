# PhotoDeck Migration Guide

This guide covers migrating from recreate-studio to photodeck.us, including creating a new Firebase project and setting up recreate-studio as a tenant.

## Overview

| Before | After |
|--------|-------|
| Platform: recreate-studio.com | Platform: photodeck.us |
| Firebase: recreate-1eaa9 | Firebase: (new photodeck project) |
| recreate-studio: Platform owner | recreate-studio: Tenant on photodeck.us |

---

## Step 1: Create New Firebase Project

### 1.1 Create Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project"
3. Name it `photodeck-us` (or similar)
4. Enable Google Analytics (optional)
5. Wait for project creation

### 1.2 Enable Services

Enable the following services in Firebase Console:

- **Authentication**
  - Go to Authentication → Sign-in method
  - Enable Google provider
  - Add authorized domains: `photodeck.us`, `*.photodeck.us`

- **Firestore Database**
  - Create database in production mode
  - Choose region closest to your users

- **Storage**
  - Enable Cloud Storage
  - Set up security rules

- **Hosting**
  - Initialize hosting (will be configured via CLI)

### 1.3 Get Firebase Config

1. Go to Project Settings → General
2. Scroll to "Your apps" → Web app
3. Click "Add app" if no web app exists
4. Copy the Firebase config object

### 1.4 Create Service Account

1. Go to Project Settings → Service accounts
2. Click "Generate new private key"
3. Save as `migrations/serviceAccountKey.json`

---

## Step 2: Update Environment Files

### 2.1 Update `src/environments/environment.ts`

```typescript
export const environment = {
  production: false,
  firebase: {
    apiKey: 'YOUR_NEW_API_KEY',
    authDomain: 'photodeck-us.firebaseapp.com',
    projectId: 'photodeck-us',
    storageBucket: 'photodeck-us.firebasestorage.app',
    messagingSenderId: 'YOUR_SENDER_ID',
    appId: 'YOUR_APP_ID',
    measurementId: 'YOUR_MEASUREMENT_ID'
  },
  // ... rest of config
};
```

### 2.2 Update `src/environments/environment.prod.ts`

Same changes as above with production: true

### 2.3 Update `src/environments/environment.production.ts`

Same changes as above

---

## Step 3: Update Firebase CLI Configuration

### 3.1 Update `.firebaserc`

```json
{
  "projects": {
    "default": "photodeck-us"
  }
}
```

### 3.2 Update Migration Scripts

Update the projectId in:
- `migrations/add-tenant-id.js`
- `migrations/create-default-page-layouts.js`
- `scripts/create-super-admin.js`

```javascript
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'photodeck-us'  // Update this
});
```

---

## Step 4: Update Functions Config

### 4.1 Update `functions/src/config.ts`

Already updated to:
```typescript
export const FALLBACK_ORIGIN = 'photodeck-us.web.app';
export const SAAS_DOMAIN = 'photodeck.us';
```

Update `FALLBACK_ORIGIN` to match your actual Firebase project ID.

---

## Step 5: Migrate Firestore Data

### Option A: Export/Import (Recommended for Production)

```bash
# Export from old project
gcloud firestore export gs://recreate-1eaa9.appspot.com/backup

# Import to new project
gcloud firestore import gs://photodeck-us.appspot.com/backup
```

### Option B: Manual Migration (For Small Datasets)

Run migration scripts to recreate data in the new project.

---

## Step 6: Set Up recreate-studio as a Tenant

### 6.1 Create Tenant Document

Create a new document in the `tenants` collection:

```javascript
// Run in Firebase Console or via migration script
const tenantData = {
  id: 'recreate-studio',
  slug: 'recreate-studio',
  businessName: 'Recreate Studio',
  domain: 'recreate-studio.photodeck.us', // Will be updated after custom domain setup
  ownerEmail: 'laura@recreate-studio.com',
  ownerName: 'Laura',
  contactEmail: 'laura@recreate-studio.com',
  contactPhone: '(817) 501-1023',
  status: 'active',
  subscriptionTier: 'premium', // Enables custom domain
  adminEmails: ['laura@recreate-studio.com', 'mark.nodson@gmail.com'],
  features: {
    maxGalleries: 100,
    maxStorageGB: 50,
    maxPages: 50,
    customDomain: true,
    analyticsEnabled: true,
    promotionsEnabled: true
  },
  createdAt: new Date(),
  updatedAt: new Date()
};
```

### 6.2 Set Up Custom Domain for recreate-studio

Once the tenant is created with Premium tier:

1. Go to tenant settings as recreate-studio admin
2. Add custom domain: `recreate-studio.com`
3. Configure DNS at GoDaddy:
   ```
   Type: CNAME
   Name: @ (or www)
   Value: photodeck.us
   ```
4. Wait for SSL provisioning

---

## Step 7: Deploy

### 7.1 Deploy to Firebase Hosting

```bash
# Build the app
npm run build

# Deploy
firebase deploy
```

### 7.2 Deploy Cloud Functions

```bash
cd functions
npm install
npm run build

# Set secrets
firebase functions:secrets:set CLOUDFLARE_API_TOKEN
firebase functions:secrets:set CLOUDFLARE_ZONE_ID

# Deploy
firebase deploy --only functions
```

---

## Step 8: DNS Configuration (Cloudflare)

**Important**: Firebase Hosting does NOT support wildcard custom domains. We use Cloudflare as the front door for ALL domain routing.

### 8.1 Add photodeck.us to Cloudflare

1. Log into [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Click "Add a Site" → Enter `photodeck.us`
3. Select a plan (Pro recommended for Cloudflare for SaaS)
4. Update nameservers at your registrar to Cloudflare's nameservers

### 8.2 Configure DNS Records in Cloudflare

**Origin subdomain (proxy OFF - required for Cloudflare for SaaS):**

| Type  | Name     | Content                    | Proxy   |
|-------|----------|----------------------------|---------|
| CNAME | `origin` | `photodeck-881c2.web.app`  | ⚫ OFF  |

**Public-facing records (proxy ON):**

| Type  | Name | Content                    | Proxy  |
|-------|------|----------------------------|--------|
| CNAME | @    | `photodeck-881c2.web.app`  | ✅ On  |
| CNAME | www  | `photodeck-881c2.web.app`  | ✅ On  |
| CNAME | *    | `photodeck-881c2.web.app`  | ✅ On  |

> The orange cloud (Proxy) MUST be ON for wildcard routing to work.

### 8.3 Configure SSL/TLS

1. Go to SSL/TLS → Overview → Set to "Full (strict)"
2. Go to SSL/TLS → Edge Certificates → Enable "Always Use HTTPS"

### 8.4 Enable Cloudflare for SaaS (Custom Domains)

1. Go to SSL/TLS → Custom Hostnames
2. Enable "Cloudflare for SaaS"
3. Set Fallback Origin: `origin.photodeck.us` (the subdomain you created in 8.2)

### 8.5 Do NOT Add Domains to Firebase

Firebase Hosting only serves as the origin. Do NOT add custom domains in Firebase Console - Cloudflare handles all domain routing.

See `DNS_SETUP.md` for complete Cloudflare configuration details.

---

## Step 9: Update Super Admins

Create super admin entries for the new project:

```bash
node scripts/create-super-admin.js
```

---

## Verification Checklist

### Firebase Setup
- [ ] New Firebase project created
- [ ] Environment files updated with new config
- [ ] `.firebaserc` updated
- [ ] Migration scripts updated with new project ID
- [ ] Firestore data migrated
- [ ] Firebase Hosting deployed
- [ ] Cloud Functions deployed with secrets

### Cloudflare Setup
- [ ] photodeck.us added to Cloudflare
- [ ] Nameservers updated at registrar
- [ ] DNS records configured (@ , www, *)
- [ ] Proxy (orange cloud) enabled on all records
- [ ] SSL/TLS set to "Full (strict)"
- [ ] Cloudflare for SaaS enabled
- [ ] Fallback origin configured

### Tenant Setup
- [ ] recreate-studio tenant created
- [ ] recreate-studio.com custom domain configured
- [ ] Super admins configured

### Verification
- [ ] `photodeck.us` loads correctly
- [ ] `*.photodeck.us` wildcards work (test with any subdomain)
- [ ] recreate-studio.com routes to recreate-studio tenant

---

## Rollback Plan

If issues occur:

1. Keep old project (recreate-1eaa9) running
2. Point recreate-studio.com back to old project
3. Debug issues in new project
4. Retry migration when ready

---

## Files Changed for Migration

| File | Change |
|------|--------|
| `functions/src/config.ts` | SAAS_DOMAIN → photodeck.us |
| `public/CNAME` | www.photodeck.us |
| `DNS_SETUP.md` | Updated all domain references |
| `src/app/pages/tenant-settings/*` | Domain references updated |
| `src/environments/*.ts` | TODO: Update Firebase config |
| `.firebaserc` | TODO: Update project ID |
| `migrations/*.js` | TODO: Update project ID |
