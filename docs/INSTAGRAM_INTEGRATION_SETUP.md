# Instagram Integration Setup Guide

This guide covers the complete setup process for enabling Instagram posting from PhotoDeck. The integration uses the Instagram Graph API with Facebook Login.

---

## Prerequisites

Before starting, you need:
- A Facebook account (can be a dedicated business account)
- Access to Meta Developer tools
- Firebase project with Cloud Functions

---

## Part 1: Meta Business Suite Setup

### 1.1 Create a Meta Business Account (if needed)

1. Go to [business.facebook.com](https://business.facebook.com)
2. Click **Create Account**
3. Enter your business name and details
4. Verify your email

### 1.2 Create a Facebook Page

1. Log into Facebook with your business account
2. Go to [facebook.com/pages/create](https://facebook.com/pages/create)
3. Choose a Page type (Business or Brand recommended)
4. Fill in Page name and category
5. Complete the Page setup

**Important:** Note which Facebook account owns/admins this Page - you'll need to use this same account for OAuth.

---

## Part 2: Instagram Business Account Setup

### 2.1 Convert to Business/Creator Account

1. Open the **Instagram app** on mobile
2. Go to **Settings** → **Account**
3. Tap **Switch to Professional Account**
4. Choose **Business** or **Creator**
5. Select a category for your account
6. Complete the setup

### 2.2 Link Instagram to Facebook Page

**From Instagram:**
1. Go to **Settings** → **Account** → **Sharing to other apps**
2. Tap **Facebook**
3. Log in with your Facebook business account
4. Select the Facebook Page to link

**Or from Facebook:**
1. Go to your Facebook Page
2. Click **Settings** → **Instagram**
3. Click **Connect Account**
4. Log in to Instagram and authorize

**Verify the link:**
- On your Facebook Page: Settings → Instagram should show the connected account
- On Instagram: Settings → Account → Sharing to other apps → Facebook should show the Page

---

## Part 3: Facebook Developer App Setup

### 3.1 Create a Facebook App

1. Go to [developers.facebook.com](https://developers.facebook.com)
2. Click **My Apps** → **Create App**
3. Select **Other** for use case (or most appropriate)
4. Choose **Business** as app type
5. Enter app name (e.g., "Photodeck")
6. Select your Business Account
7. Click **Create App**

### 3.2 Configure App Settings

1. In your app dashboard, go to **Settings** → **Basic**
2. Note your **App ID** and **App Secret** (you'll need these for Firebase)
3. Add your **App Domains**: `photodeck.us` (and any other domains)
4. Set **Privacy Policy URL** and **Terms of Service URL**
5. Save changes

### 3.3 Add Facebook Login Product

1. In left sidebar, click **Add Product**
2. Find **Facebook Login** and click **Set Up**
3. Go to **Facebook Login** → **Settings**
4. Add **Valid OAuth Redirect URIs**:
   ```
   https://us-central1-YOUR-PROJECT.cloudfunctions.net/instagramOAuthCallback
   ```
5. Save changes

### 3.4 Configure Use Cases & Permissions

1. Go to **Use Cases** (left sidebar)
2. Find **"Manage messaging & content on Instagram"** use case
3. Click **Customize**
4. Enable these permissions (click Add/Request for each):
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_show_list`
   - `pages_read_engagement`
   - `business_management`

5. Each permission should show **"Ready to test"** in development mode

### 3.5 Switch to Instagram Graph API (Important!)

1. In left sidebar, go to **Products**
2. If you see **Instagram Basic Display API**, this is the wrong one
3. Look for text: *"If you want to be able to track hashtags and insights, switch to the API setup with Facebook login"*
4. Click that link to switch to **Instagram Graph API with Facebook Login**
5. Complete any additional setup steps shown

### 3.6 Add Test Users (Development Mode)

While the app is in development mode, only authorized users can test it:

1. Go to **App Roles** → **Roles**
2. Click **Add People**
3. Add Facebook accounts that need to test the integration
4. Assign them **Administrator** or **Tester** role
5. They must accept the invitation from their Facebook account

---

## Part 4: Firebase Configuration

### 4.1 Set Firebase Secrets

Run these commands in your terminal:

```bash
# Set your Facebook App ID
firebase functions:secrets:set FACEBOOK_APP_ID
# Enter your App ID when prompted

# Set your Facebook App Secret
firebase functions:secrets:set FACEBOOK_APP_SECRET
# Enter your App Secret when prompted
```

### 4.2 Deploy Cloud Functions

```bash
cd functions
npm run build
firebase deploy --only functions
```

### 4.3 Verify Deployment

Check that these functions are deployed:
- `instagramInitiateOAuth`
- `instagramOAuthCallback`
- `instagramDisconnect`
- `instagramGetConnection`
- `instagramCreatePost`
- `instagramGetPosts`
- `instagramRefreshPostStats`

---

## Part 5: Testing the Integration

### 5.1 Pre-flight Checklist

Before testing, verify:

- [ ] Facebook Page exists and is set up
- [ ] Instagram account is Business/Creator type
- [ ] Instagram is linked to the Facebook Page
- [ ] Facebook App has all required permissions enabled
- [ ] Facebook App is using Instagram Graph API (not Basic Display)
- [ ] Your Facebook account has a role on the Facebook App
- [ ] Firebase secrets are set
- [ ] Cloud Functions are deployed

### 5.2 Test Connection Flow

1. Open an **incognito/private browser window** (important for clean session)
2. Go to your PhotoDeck admin site
3. Log in to PhotoDeck
4. Navigate to **Instagram** admin page
5. Click **Connect Instagram**
6. Facebook OAuth dialog appears - log in with your **business Facebook account**
7. Grant all requested permissions:
   - Manage your business (select your business)
   - Access Instagram account (select your account)
   - Read/manage Pages (select your Page)
8. After authorization, you should be redirected back with success message

### 5.3 Test Posting

1. After connecting, your portfolio images should appear
2. Click an image to open the post modal
3. Add a caption (optional)
4. Click **Post to Instagram**
5. Verify the post appears on Instagram
6. The post should appear in the "Recent Posts" section

### 5.4 Troubleshooting

**Check Cloud Function logs:**
```bash
firebase functions:log --only instagramOAuthCallback
```

**Common errors:**

| Error | Cause | Solution |
|-------|-------|----------|
| `no_facebook_pages` | Pages API returns empty | Ensure `pages_show_list` permission is enabled and you granted Page access during OAuth |
| `no_instagram_business_account` | Page has no linked Instagram | Link Instagram Business account to Facebook Page |
| `access_denied` | Permission denied | Check app permissions and user roles |
| `Invalid App ID` | Wrong app credentials | Verify FACEBOOK_APP_ID secret is correct |

**If Pages API returns empty despite granting access:**
1. Remove the app from Facebook: Settings → Apps and websites → Remove
2. Ensure `business_management` permission is enabled in the app
3. Try connecting again
4. Make sure to select businesses/pages when prompted during OAuth

---

## Part 6: Going Live (Production)

### 6.1 App Review Process

Before real users can use the integration, you need to submit for App Review:

1. Go to **App Review** → **Permissions and Features**
2. For each permission, click **Request Advanced Access**
3. Provide required information:
   - Detailed description of how you use each permission
   - Screencast video showing the user flow
   - Privacy policy and terms of service
4. Submit for review
5. Wait for Meta's approval (can take days to weeks)

### 6.2 Switch to Live Mode

After approval:
1. Go to app dashboard
2. Toggle **App Mode** from Development to **Live**
3. Verify all features work in production

---

## Quick Reference

### Required OAuth Scopes
```
instagram_basic
instagram_content_publish
pages_show_list
pages_read_engagement
business_management
```

### OAuth Callback URL Format
```
https://us-central1-{PROJECT_ID}.cloudfunctions.net/instagramOAuthCallback
```

### Key URLs
- Meta Business Suite: https://business.facebook.com
- Facebook Developer Dashboard: https://developers.facebook.com
- Facebook App Settings: https://developers.facebook.com/apps/{APP_ID}/settings/basic/
- Facebook Login Settings: https://developers.facebook.com/apps/{APP_ID}/fb-login/settings/

### Firebase Secrets
```bash
firebase functions:secrets:set FACEBOOK_APP_ID
firebase functions:secrets:set FACEBOOK_APP_SECRET
```

---

## Appendix: Account Relationships

```
Meta Business Account
    └── Facebook Page (e.g., "Photodeck")
            └── Instagram Business Account (@mark.nodson.photodeck)

Facebook Developer App ("Photodeck")
    ├── Uses: Instagram Graph API with Facebook Login
    ├── Permissions: instagram_basic, instagram_content_publish, pages_*, business_management
    └── OAuth redirects to: Cloud Function callback URL
```

The Facebook account that OWNS or ADMINS the Page must be the one used during OAuth to grant permissions.
