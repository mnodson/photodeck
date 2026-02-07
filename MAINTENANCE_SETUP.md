# Maintenance Mode Setup Guide

## Quick Fix

The error you're seeing happens because the `settings/maintenance` document doesn't exist yet. Here's how to fix it:

### Option 1: Let it auto-create (Recommended)

The document will be **automatically created** when you first enable maintenance mode:

1. Make sure you're logged in as a super admin
2. Go to `/super-admin/maintenance`
3. Click "Enable Maintenance"
4. The document will be created automatically!

**No manual setup needed!** ✅

### Option 2: Create manually in Firebase Console

If you want to create it manually first:

1. Go to **Firebase Console** → **Firestore Database**
2. Click **Start collection**
3. Collection ID: `settings`
4. Document ID: `maintenance`
5. Add fields:
   ```
   enabled: false (boolean)
   message: "" (string)
   activatedAt: null (null)
   activatedBy: "" (string)
   ```
6. Click **Save**

### Option 3: Create via Firebase CLI

Run this script to create the document:

```javascript
// create-maintenance-doc.js
const admin = require('firebase-admin');
const serviceAccount = require('./path/to/serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function createMaintenanceDoc() {
  try {
    await db.collection('settings').doc('maintenance').set({
      enabled: false,
      message: '',
      activatedAt: null,
      activatedBy: ''
    });

    console.log('✅ Maintenance document created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating document:', error);
    process.exit(1);
  }
}

createMaintenanceDoc();
```

Run it:
```bash
node create-maintenance-doc.js
```

## Why the error happened

The original code tried to auto-create the document for **all users** (even non-super-admins), but the Firestore rules only allow **super admins** to write to `settings/maintenance`.

**Fixed!** Now the service:
- ✅ Doesn't try to create the document automatically
- ✅ Assumes maintenance is disabled if document doesn't exist (safe default)
- ✅ Creates the document when a super admin enables maintenance

## Testing

After the document exists (via any of the options above):

1. **Test as super admin:**
   - Go to `/super-admin/maintenance`
   - Toggle maintenance ON
   - Verify banner appears at top
   - Try accessing other pages (should work)
   - Toggle maintenance OFF

2. **Test as regular user:**
   - Log out
   - Try accessing any page
   - Should be redirected to `/maintenance` page
   - Should see animated maintenance page

3. **Test login during maintenance:**
   - While maintenance is ON, go to `/login`
   - Login page should be accessible
   - After logging in as super admin, should bypass maintenance

## Current Status

Your app is now configured correctly! The error will disappear because:

1. ✅ Material Icons are loaded
2. ✅ Firestore rules are correct (read: public, write: super admins only)
3. ✅ Service handles missing document gracefully
4. ✅ Document will auto-create on first enable

Just go to `/super-admin/maintenance` and try toggling maintenance mode!
