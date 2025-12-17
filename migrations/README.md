# Database Migration Scripts

This directory contains Firestore migration scripts for the multi-tenant transformation.

## Prerequisites

Before running migrations, you need:

### 1. Install Firebase Admin SDK

```bash
npm install firebase-admin
```

### 2. Download Service Account Key

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (`recreate-1eaa9`)
3. Click the gear icon → **Project Settings**
4. Go to **Service accounts** tab
5. Click **Generate new private key**
6. Save the JSON file as `serviceAccountKey.json` in the `migrations/` directory

**⚠️ IMPORTANT:** Add `serviceAccountKey.json` to `.gitignore` to keep credentials secure!

### 3. Set Environment Variable

```bash
export GOOGLE_APPLICATION_CREDENTIALS="./migrations/serviceAccountKey.json"
```

Or modify `add-tenant-id.js` to load the service account directly:

```javascript
const serviceAccount = require('./serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
```

## Running the Migration

### Step 1: Dry Run (Recommended)

First, review what will be migrated:

```bash
# From project root
node migrations/add-tenant-id.js
```

The script will show:
- Number of documents in each collection
- Which documents already have `tenantId`
- Which documents will be updated

### Step 2: Backup Your Data (CRITICAL!)

Before running the migration, **backup your Firestore database**:

1. Go to Firebase Console
2. Firestore Database → Backups
3. Create a manual backup
4. Wait for backup to complete

### Step 3: Run Migration

```bash
node migrations/add-tenant-id.js
```

The script will:
1. Process each collection (`personal-galleries`, `portfolio-images`, `promotions`, `contact-messages`)
2. Add `tenantId: 'recreate-studio-legacy'` to all existing documents
3. Skip documents that already have `tenantId`
4. Commit changes in batches of 500 documents
5. Verify all documents were migrated

### Step 4: Verify Results

The script automatically verifies the migration at the end. You can also manually check in Firebase Console:

1. Open Firestore Database
2. Check a few documents in each collection
3. Verify they all have `tenantId: "recreate-studio-legacy"`

## Collections Migrated

The following collections will be updated:

- `personal-galleries` - Client photo galleries
- `portfolio-images` - Portfolio image catalog
- `promotions` - Active/inactive promotions
- `contact-messages` - Customer inquiries

All documents will be assigned to the default tenant: `recreate-studio-legacy`

## After Migration

Once migration is complete:

### 1. Update Firestore Indexes

Create composite indexes for efficient tenant-scoped queries:

```
personal-galleries
- [tenantId ASC, createdAt DESC]
- [tenantId ASC, isActive ASC, expiresAt DESC]

portfolio-images
- [tenantId ASC, category ASC, order ASC]
- [tenantId ASC, isVisible ASC, uploadedAt DESC]

promotions
- [tenantId ASC, isActive ASC]
- [tenantId ASC, startDate ASC, endDate ASC]

contact-messages
- [tenantId ASC, createdAt DESC]
- [tenantId ASC, status ASC, createdAt DESC]
```

Add these in Firebase Console → Firestore → Indexes → Composite

### 2. Update Security Rules

Update Firestore security rules to enforce tenant isolation:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper function to check tenant access
    function belongsToTenant(tenantId) {
      return request.auth != null &&
        request.auth.token.tenantId == tenantId;
    }

    // Personal galleries - tenant scoped
    match /personal-galleries/{galleryId} {
      allow read: if belongsToTenant(resource.data.tenantId);
      allow write: if belongsToTenant(request.resource.data.tenantId);
    }

    // Similar rules for other collections...
  }
}
```

### 3. Test Application

1. Run `ng serve`
2. Access `http://localhost:4200/?tenant=recreate-studio`
3. Verify all data loads correctly
4. Test creating new records (should include `tenantId`)
5. Verify tenant isolation works

## Troubleshooting

### Error: "Missing or insufficient permissions"

- Check that your service account has Firestore Admin permissions
- Verify `GOOGLE_APPLICATION_CREDENTIALS` path is correct
- Ensure serviceAccountKey.json is valid

### Error: "Collection not found"

- Check collection names match exactly (case-sensitive)
- Verify collections exist in Firestore Console

### Some documents weren't migrated

- Run the script again - it skips documents that already have `tenantId`
- Check the console output for errors
- Manually verify problematic documents in Firebase Console

### Need to rollback

If you need to undo the migration:

1. Restore from the backup you created
2. Or create a rollback script to remove `tenantId` fields

## Creating Rollback Script

If needed, create `migrations/rollback-tenant-id.js`:

```javascript
// Remove tenantId from all documents
async function rollbackCollection(collectionName) {
  const snapshot = await db.collection(collectionName).get();
  const batch = db.batch();

  snapshot.docs.forEach(doc => {
    batch.update(doc.ref, { tenantId: admin.firestore.FieldValue.delete() });
  });

  await batch.commit();
}
```

## Support

For issues or questions about the migration:
1. Check migration script output for specific errors
2. Review Firebase Console for data integrity
3. Consult the main project plan at `.claude/plans/zesty-hatching-cake.md`
