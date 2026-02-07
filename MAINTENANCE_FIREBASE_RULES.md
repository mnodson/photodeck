# Firebase Security Rules for Maintenance Mode

## Firestore Security Rules

Add these rules to your `firestore.rules` file to protect the maintenance mode settings:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper function to check if user is a super admin
    function isSuperAdmin() {
      return request.auth != null &&
             exists(/databases/$(database)/documents/super-admins/$(request.auth.uid));
    }

    // Alternative: Check by email if you don't use UIDs in super-admins collection
    function isSuperAdminByEmail() {
      return request.auth != null &&
             exists(/databases/$(database)/documents/super-admins/$(request.auth.token.email));
    }

    // Settings collection
    match /settings/{document} {
      // Maintenance document
      match /maintenance {
        // Anyone can read the maintenance status (needed for the guard to work)
        allow read: if true;

        // Only super admins can write/update maintenance mode
        allow write: if isSuperAdmin();
        // OR if using email-based lookup:
        // allow write: if isSuperAdminByEmail();
      }

      // Other settings documents (add as needed)
      allow read: if true;
      allow write: if isSuperAdmin();
    }

    // ... rest of your existing rules ...
  }
}
```

## Important Notes

### 1. Super Admin Collection Structure

Make sure your `super-admins` collection uses one of these structures:

**Option A: Using UID as document ID (Recommended)**
```
super-admins/{uid}
  - email: "admin@example.com"
  - name: "Admin Name"
  - permissions: { ... }
```

**Option B: Using email as document ID**
```
super-admins/{email}
  - uid: "firebase_uid"
  - name: "Admin Name"
  - permissions: { ... }
```

### 2. Why Read Access is Public

The `maintenance` document needs **public read access** because:
- The `maintenanceGuard` runs on the client-side **before** authentication
- It needs to check if maintenance mode is enabled to redirect users
- Only super admins can **write** to it, so regular users can't enable/disable maintenance

### 3. Testing the Rules

You can test these rules in the Firebase Console:

1. Go to **Firestore Database** → **Rules**
2. Click **Rules playground**
3. Test scenarios:
   - **Read as unauthenticated**: Should succeed ✅
   - **Write as unauthenticated**: Should fail ❌
   - **Write as regular user**: Should fail ❌
   - **Write as super admin**: Should succeed ✅

### 4. Initial Setup

Before the rules work, you need to:

1. **Create the super-admins collection** (if you haven't already):
   ```javascript
   // In Firebase Console or via script
   super-admins/{your-uid-or-email}
     email: "your@email.com"
     name: "Your Name"
     permissions: {
       canCreateTenants: true,
       canDeleteTenants: true,
       canViewAllAnalytics: true,
       canManageBilling: true
     }
   ```

2. **Create the maintenance document** (optional - auto-created by service):
   ```javascript
   settings/maintenance
     enabled: false
     message: ""
     activatedAt: null
     activatedBy: ""
   ```

## Complete Example Rules File

Here's a complete example if you're starting fresh:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }

    function isSuperAdmin() {
      return request.auth != null &&
             exists(/databases/$(database)/documents/super-admins/$(request.auth.uid));
    }

    function isTenantAdmin(tenantId) {
      return request.auth != null && (
        // User owns the tenant
        get(/databases/$(database)/documents/tenants/$(tenantId)).data.userId == request.auth.uid ||
        // User email is in tenant's admin emails
        request.auth.token.email in get(/databases/$(database)/documents/tenants/$(tenantId)).data.adminEmails
      );
    }

    // Super admins collection (readable by authenticated users to check roles)
    match /super-admins/{adminId} {
      allow read: if isAuthenticated();
      allow write: if isSuperAdmin();
    }

    // Settings collection
    match /settings/{document} {
      allow read: if true;
      allow write: if isSuperAdmin();
    }

    // Tenants collection
    match /tenants/{tenantId} {
      allow read: if true; // Public read for tenant resolution
      allow write: if isSuperAdmin() || isTenantAdmin(tenantId);
    }

    // Add your other collections here...
  }
}
```

## Deployment

To deploy these rules:

```bash
# If using Firebase CLI
firebase deploy --only firestore:rules

# Or update directly in Firebase Console
# Firestore Database → Rules → Edit → Publish
```

## Security Checklist

- ✅ Maintenance document is readable by everyone
- ✅ Maintenance document is only writable by super admins
- ✅ Super admin check uses secure Firestore lookup (not client-side claims)
- ✅ Rules are deployed to production
- ✅ At least one super admin document exists
- ✅ Rules have been tested in the playground

## Troubleshooting

**Problem**: "Missing or insufficient permissions" error when toggling maintenance

**Solution**:
1. Verify your user account has a document in the `super-admins` collection
2. Check that the document ID matches either your UID or email (depending on which helper function you use)
3. Ensure the rules have been deployed: `firebase deploy --only firestore:rules`

**Problem**: Users can't access the site even when maintenance is disabled

**Solution**:
1. Check that the `enabled` field is set to `false` in `settings/maintenance`
2. Verify the MaintenanceService is reading the correct value
3. Clear browser cache/local storage and refresh
