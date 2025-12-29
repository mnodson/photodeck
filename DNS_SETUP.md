# DNS & Domain Management Setup Guide

This guide covers setting up DNS for the PhotoDeck multi-tenant platform using **Cloudflare** as the front door for all domain routing.

## Architecture Overview

Since Firebase Hosting doesn't support wildcard custom domains, we use **Cloudflare** to handle all domain routing:

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLOUDFLARE (Front Door)                      │
│  Manages ALL domains - subdomains AND custom domains            │
│                                                                  │
│  photodeck.us            → Cloudflare Proxy → Firebase Origin   │
│  *.photodeck.us          → Cloudflare Proxy → Firebase Origin   │
│  tenant-custom.com       → Cloudflare for SaaS → Firebase Origin│
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                     FIREBASE HOSTING                             │
│  Single origin: {project-id}.web.app                            │
│  Only serves traffic proxied from Cloudflare                    │
│  No custom domains configured in Firebase                       │
└─────────────────────────────────────────────────────────────────┘
```

**Key Benefits:**
- Wildcard subdomains work for Basic tier (`*.photodeck.us`)
- Custom domains work for Premium tier (via Cloudflare for SaaS)
- Single SSL management through Cloudflare
- DDoS protection and CDN caching included

---

## Step 1: Transfer Domain to Cloudflare

### 1.1 Add photodeck.us to Cloudflare

1. Log into [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Click "Add a Site"
3. Enter `photodeck.us`
4. Select a plan (Free works, Pro recommended for Cloudflare for SaaS)
5. Cloudflare will scan existing DNS records

### 1.2 Update Nameservers

At your domain registrar (where you bought photodeck.us):
1. Update nameservers to Cloudflare's nameservers
2. Cloudflare provides these after adding the site (e.g., `ada.ns.cloudflare.com`, `bob.ns.cloudflare.com`)
3. Wait for propagation (can take up to 24 hours)

---

## Step 2: Configure DNS Records

### 2.1 Origin Subdomain (Required for Cloudflare for SaaS)

First, create an origin subdomain with proxy **OFF**:

| Type  | Name     | Content                    | Proxy   | TTL  |
|-------|----------|----------------------------|---------|------|
| CNAME | `origin` | `photodeck-881c2.web.app`  | ⚫ OFF  | Auto |

> **Important**: The `origin` subdomain MUST have proxy OFF (gray cloud). This is your Firebase origin that Cloudflare for SaaS will route to.

### 2.2 Root Domain and Wildcard

Now add the public-facing records with proxy **ON**:

| Type  | Name | Content                    | Proxy  | TTL  |
|-------|------|----------------------------|--------|------|
| CNAME | @    | `photodeck-881c2.web.app`  | ✅ On  | Auto |
| CNAME | www  | `photodeck-881c2.web.app`  | ✅ On  | Auto |
| CNAME | *    | `photodeck-881c2.web.app`  | ✅ On  | Auto |

> **Important**: The orange cloud (Proxy) must be ON for these records. This enables Cloudflare to handle the routing and SSL.

### 2.3 Verify SSL/TLS Settings

1. Go to SSL/TLS → Overview
2. Set SSL mode to **Full (strict)**
3. Go to SSL/TLS → Edge Certificates
4. Enable "Always Use HTTPS"

---

## Step 3: Configure Cloudflare for SaaS (Custom Domains)

This enables Premium/Enterprise tenants to use their own domains.

### 3.1 Enable Cloudflare for SaaS

1. Go to SSL/TLS → Custom Hostnames
2. Click "Enable Cloudflare for SaaS"
3. Configure the **Fallback Origin**: `origin.photodeck.us`

> **Note**: The fallback origin must be a hostname within your zone. That's why we created the `origin` subdomain in Step 2.1.

### 3.2 Create API Token

1. Go to My Profile → API Tokens
2. Click "Create Token"
3. Use "Custom token" with these permissions:
   - **Zone** → Zone → Read
   - **Zone** → SSL and Certificates → Edit
   - **Zone** → Custom Hostnames → Edit (if available)
4. Zone Resources: Include → Specific Zone → photodeck.us
5. Create and copy the token

### 3.3 Get Zone ID

1. Go to Overview page for photodeck.us
2. Scroll down to find "Zone ID" in the right sidebar
3. Copy the Zone ID

### 3.4 Configure Firebase Functions Secrets

```bash
cd functions

# Set the Cloudflare API token
firebase functions:secrets:set CLOUDFLARE_API_TOKEN
# Paste your API token when prompted

# Set the Cloudflare Zone ID
firebase functions:secrets:set CLOUDFLARE_ZONE_ID
# Paste your Zone ID when prompted
```

### 3.5 Deploy Cloud Functions

```bash
cd functions
npm install
npm run build
firebase deploy --only functions
```

---

## Step 4: Firebase Hosting Setup

Since Cloudflare handles all domain routing, Firebase only needs minimal configuration:

### 4.1 Deploy to Firebase

```bash
npm run build
firebase deploy --only hosting
```

### 4.2 Verify Origin Works

Test that your Firebase origin is accessible:
```
https://{project-id}.web.app
```

**Note**: You do NOT need to add custom domains in Firebase Console. All domain routing is handled by Cloudflare.

---

## How It Works

### Basic Tier (Subdomain)

1. Tenant signs up with slug `smith-photo`
2. Site is accessible at `smith-photo.photodeck.us`
3. Cloudflare's wildcard CNAME (`*`) routes to Firebase
4. App reads subdomain and loads tenant data

### Premium Tier (Custom Domain)

1. Tenant upgrades to Premium
2. In Settings, adds custom domain: `smithphotography.com`
3. Cloud Function calls Cloudflare API to add custom hostname
4. Cloudflare returns DNS instructions:
   ```
   Type: CNAME
   Name: @ (or www)
   Value: photodeck.us
   ```
5. Tenant adds CNAME at their registrar
6. Cloudflare provisions SSL automatically
7. Domain status updates to "Active"

---

## Tenant Custom Domain Instructions

When a Premium tenant adds a custom domain, they see these DNS instructions:

### For Root Domain (e.g., smithphotography.com)

**Option A: CNAME Flattening** (if registrar supports it)
```
Type: CNAME
Name: @ (or leave blank)
Value: photodeck.us
```
Registrars that support this: Cloudflare, NS1, DNSimple, Route53

**Option B: Use www subdomain**
```
Type: CNAME
Name: www
Value: photodeck.us
```
Then set up a redirect from root to www at the registrar.

### For Subdomain (e.g., photos.smithbusiness.com)

```
Type: CNAME
Name: photos
Value: photodeck.us
```

---

## Troubleshooting

### Domain shows "Pending"

- DNS records not yet propagated (wait 24-48 hours)
- CNAME target is incorrect
- Check with: `dig CNAME yourdomain.com`

### SSL Certificate Issues

- Ensure the domain CNAME points to `photodeck.us`
- Check for CAA records that might block certificate issuance
- In Cloudflare: SSL/TLS → Custom Hostnames → Check status

### Tenant Site Not Loading

1. Verify CNAME record exists: `dig CNAME tenant.photodeck.us`
2. Check Cloudflare proxy is enabled (orange cloud)
3. Verify Firebase origin is responding: `curl https://{project-id}.web.app`

### Custom Hostname Errors

- "hostname already exists": Domain is already configured in Cloudflare
- "validation failed": DNS records not pointing to Cloudflare

---

## Cloudflare for SaaS Pricing

| Tier | Custom Hostnames | Cost |
|------|------------------|------|
| Free | 0 | $0 |
| Pro | 100 included | $20/mo |
| Business | 100 included | $200/mo |
| Enterprise | Unlimited | Custom |

Additional hostnames: ~$0.10/month per hostname after included quota.

---

## Security Considerations

1. **Cloudflare Protection**: All traffic goes through Cloudflare's DDoS protection and WAF

2. **Origin Protection**: Configure Firebase to only accept traffic from Cloudflare IPs (optional but recommended)

3. **SSL Everywhere**: Cloudflare handles SSL for all domains, including custom tenant domains

4. **Domain Validation**: Cloud Functions verify tenant ownership before adding domains

---

## Files Reference

| File | Purpose |
|------|---------|
| `functions/src/index.ts` | Cloud Functions for domain management |
| `functions/src/cloudflare-service.ts` | Cloudflare API integration |
| `functions/src/config.ts` | Configuration (SAAS_DOMAIN, FALLBACK_ORIGIN) |
| `functions/src/scheduled-tasks.ts` | Hourly domain status checker |
| `src/app/services/domain-management.service.ts` | Angular service for domain operations |
| `src/app/pages/tenant-settings/tenant-settings.component.ts` | Domain management UI |
