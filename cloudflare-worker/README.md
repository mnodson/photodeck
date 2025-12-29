# PhotoDeck Subdomain Router - Cloudflare Worker

This Cloudflare Worker handles subdomain routing for the PhotoDeck multi-tenant platform.

## Problem

Firebase Hosting doesn't support wildcard custom domains. When a request comes to `photo-1.photodeck.us`, Firebase doesn't recognize the hostname and returns a 404.

## Solution

This worker intercepts requests to `*.photodeck.us` subdomains and:
1. Rewrites the Host header to `photodeck.us`
2. Forwards the request to Firebase
3. Firebase serves the content (same for all tenants)
4. The Angular app reads the original hostname to determine which tenant to show

## Setup Instructions

### Prerequisites
- Node.js installed
- Cloudflare account with `photodeck.us` zone

### Step 1: Install Wrangler CLI
```bash
npm install -g wrangler
```

### Step 2: Login to Cloudflare
```bash
wrangler login
```

### Step 3: Get your Account ID
```bash
wrangler whoami
```
Copy your Account ID and add it to `wrangler.toml`:
```toml
account_id = "your-account-id-here"
```

### Step 4: Deploy the Worker
```bash
cd cloudflare-worker
wrangler deploy
```

### Step 5: Add Route in Cloudflare Dashboard

1. Go to Cloudflare Dashboard
2. Select `photodeck.us` zone
3. Go to **Workers & Pages**
4. Find `photodeck-subdomain-router`
5. Go to **Settings** > **Triggers**
6. Click **Add Route**
7. Enter: `*.photodeck.us/*`
8. Select Zone: `photodeck.us`
9. Save

### Step 6: Disable Cloudflare Proxy for Wildcard

Since the Worker handles routing, you need to ensure the wildcard CNAME is proxied:
- `*.photodeck.us` -> `photodeck-881c2.web.app` (Proxied - orange cloud)

The Worker will intercept the request before it reaches Firebase.

## Testing

After deployment, test a subdomain:
```bash
curl -sI https://photo-1.photodeck.us/
```

You should see HTTP 200 and the correct content.

## How It Works

```
User Request: https://photo-1.photodeck.us/login
       |
       v
Cloudflare Edge (Worker intercepts)
       |
       v
Worker rewrites Host header:
  - Original Host: photo-1.photodeck.us
  - New Host: photodeck.us
  - Adds X-Tenant-Subdomain: photo-1
       |
       v
Firebase Hosting (sees Host: photodeck.us)
       |
       v
Serves Angular app (same for all tenants)
       |
       v
Angular app reads window.location.hostname
       |
       v
TenantService resolves tenant from hostname
       |
       v
User sees photo-1 tenant content
```

## Troubleshooting

### Worker not intercepting requests
- Ensure the route `*.photodeck.us/*` is added
- Ensure the wildcard CNAME is proxied (orange cloud)

### 404 errors
- Check that `photodeck.us` is properly configured in Firebase Hosting
- Verify the ORIGIN_HOST in worker.js matches your Firebase custom domain

### CORS errors
- The worker preserves CORS headers from Firebase
- If you see CORS issues, check Firebase hosting configuration
