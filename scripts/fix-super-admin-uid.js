/**
 * Script to create/update super admin document with UID as document ID
 * This ensures Firestore rules work correctly
 *
 * Usage:
 *   node scripts/fix-super-admin-uid.js <uid> <email>
 *
 * Example:
 *   node scripts/fix-super-admin-uid.js sxe2HZS7Eyau5pqpe2GNwAYiIup2 mark.nodson@gmail.com
 */

const admin = require('firebase-admin');
const serviceAccount = require('../migrations/serviceAccountKey.json');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'recreate-1eaa9'
});

const db = admin.firestore();

async function fixSuperAdminUid(uid, email) {
  try {
    console.log('\n═══════════════════════════════════════════════');
    console.log('  Fix Super Admin UID');
    console.log('═══════════════════════════════════════════════\n');
    console.log(`🔧 Creating super admin document with UID as document ID`);
    console.log(`   UID: ${uid}`);
    console.log(`   Email: ${email}\n`);

    // Create the super admin document with UID as document ID
    const superAdminRef = db.collection('super-admins').doc(uid);

    const superAdminData = {
      email: email.toLowerCase(),
      name: email.split('@')[0],
      permissions: {
        canCreateTenants: true,
        canDeleteTenants: true,
        canViewAllAnalytics: true,
        canManageBilling: true
      },
      createdAt: admin.firestore.Timestamp.now()
    };

    await superAdminRef.set(superAdminData);

    console.log('✅ Super admin document created successfully!');
    console.log('\n📍 Document path: super-admins/' + uid);
    console.log('📄 Document data:');
    console.log('   - email:', email.toLowerCase());
    console.log('   - name:', email.split('@')[0]);
    console.log('   - permissions: { canCreateTenants: true, ... }');

    // Verify it was created
    const doc = await superAdminRef.get();
    if (doc.exists) {
      console.log('\n✓ Verification: Document exists and can be read');
      console.log('  Data:', doc.data());
    } else {
      console.log('\n⚠️  Warning: Document was not found after creation');
    }

    // Check for old super admin documents with different IDs
    console.log('\n🔍 Checking for duplicate super admin documents...');
    const superAdminsSnapshot = await db.collection('super-admins')
      .where('email', '==', email.toLowerCase())
      .get();

    if (superAdminsSnapshot.size > 1) {
      console.log(`\n⚠️  Found ${superAdminsSnapshot.size} super admin documents for this email:`);
      superAdminsSnapshot.forEach(doc => {
        console.log(`   - Document ID: ${doc.id}`);
        if (doc.id !== uid) {
          console.log(`     ⚠️  This is a duplicate (should delete manually if not needed)`);
        }
      });
    }

    console.log('\n✅ Done! You can now use maintenance mode in the app.');
    console.log('   Refresh the /super-admin/maintenance page and try again.\n');

  } catch (error) {
    console.error('\n❌ Error creating super admin document:', error);
    console.error('   Error code:', error.code);
    console.error('   Error message:', error.message);
  } finally {
    await admin.app().delete();
  }
}

// Get arguments from command line
const uid = process.argv[2];
const email = process.argv[3];

if (!uid || !email) {
  console.error('\n❌ Error: UID and email required\n');
  console.log('Usage: node scripts/fix-super-admin-uid.js <uid> <email>\n');
  console.log('Example: node scripts/fix-super-admin-uid.js sxe2HZS7Eyau5pqpe2GNwAYiIup2 mark.nodson@gmail.com\n');
  console.log('💡 You can find your UID in the diagnostic section at /super-admin/maintenance\n');
  process.exit(1);
}

// Validate email format
if (!email.includes('@')) {
  console.error('\n❌ Error: Invalid email format\n');
  process.exit(1);
}

// Run the script
fixSuperAdminUid(uid, email);
