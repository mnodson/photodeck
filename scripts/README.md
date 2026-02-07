# Build Scripts

## inject-env.js

Injects environment variables into the production environment file during build time.

### Purpose

This script replaces placeholder tokens in `src/environments/environment.production.ts` with actual values from environment variables. This allows sensitive credentials (like GitHub Personal Access Tokens) to be stored as GitHub secrets instead of being hardcoded in the repository.

### Usage

The script is automatically run during GitHub Actions deployment:

```bash
GITHUB_UPLOAD_TOKEN=your_token node scripts/inject-env.js
```

### How it works

1. The production environment file contains a placeholder: `'${GITHUB_UPLOAD_TOKEN}'`
2. During GitHub Actions build, the UPLOAD_PAT secret is passed as an environment variable
3. The script replaces the placeholder with the actual token value
4. The Angular app is built with the injected token

### GitHub Secret Setup

1. Go to your repository Settings → Secrets and variables → Actions
2. Create a new repository secret named `UPLOAD_PAT`
3. Set the value to your GitHub Personal Access Token
4. The token is automatically injected during deployment

### Local Development

For local development, manually replace `'YOUR_GITHUB_PAT_HERE'` in `src/environments/environment.ts` with your actual GitHub PAT. Never commit your real token to the repository.

## create-maintenance-doc.js

Creates or updates the `settings/maintenance` Firestore document using the Firebase Admin SDK, bypassing security rules.

### Prerequisites

1. **Install firebase-admin**:
   ```bash
   npm install firebase-admin
   ```

2. **Service Account Key**: Download from Firebase Console → Project Settings → Service Accounts → Generate New Private Key

### Usage

```bash
export GOOGLE_APPLICATION_CREDENTIALS="path/to/serviceAccountKey.json"
node scripts/create-maintenance-doc.js
```

### What it does

- Checks if super admin documents exist
- Creates the `settings/maintenance` document with default values:
  - `enabled: false`
  - `message: ""`
  - `activatedAt: null`
  - `activatedBy: ""`
- Verifies the document was created successfully

### Troubleshooting

**Error: "Could not load the default credentials"**
- Set `GOOGLE_APPLICATION_CREDENTIALS` to the absolute path of your service account key

**Error: "No super admin documents found"**
- Create a super admin document in Firestore with your Firebase Auth UID as the document ID

**Permission errors in the app**
1. Deploy Firestore rules: `firebase deploy --only firestore:rules`
2. Check the diagnostic section at `/super-admin/maintenance` to verify your UID matches the super admin document ID
3. Verify rules are correct in Firebase Console → Firestore Database → Rules

### Security Notes

- This script uses Admin SDK with full database access
- Never commit `serviceAccountKey.json` to version control
- Add `**/serviceAccountKey.json` to `.gitignore`
