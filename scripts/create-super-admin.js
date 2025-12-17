/**
 * Script to create a super admin user in Firestore
 *
 * Usage:
 *   node scripts/create-super-admin.js <email>
 *
 * Example:
 *   node scripts/create-super-admin.js mark.nodson@gmail.com
 */

const admin = require('firebase-admin');
const serviceAccount = require('../migrations/serviceAccountKey.json');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'recreate-1eaa9'
});

const db = admin.firestore();

async function createSuperAdmin(email) {
  try {
    console.log(`\n🔧 Creating super admin for: ${email}\n`);

    // Check if super admin already exists
    const superAdminsRef = db.collection('super-admins');
    const existingQuery = await superAdminsRef.where('email', '==', email.toLowerCase()).get();

    if (!existingQuery.empty) {
      console.log('✅ Super admin already exists for this email');
      console.log('   Document ID:', existingQuery.docs[0].id);
      await admin.app().delete();
      return;
    }

    // Create super admin document
    const superAdminData = {
      email: email.toLowerCase(),
      name: email.split('@')[0], // Use email prefix as name
      permissions: {
        canCreateTenants: true,
        canDeleteTenants: true,
        canViewAllAnalytics: true,
        canManageBilling: true
      },
      createdAt: admin.firestore.Timestamp.now()
    };

    const docRef = await superAdminsRef.add(superAdminData);

    console.log('✅ Super admin created successfully!');
    console.log('   Document ID:', docRef.id);
    console.log('   Email:', email.toLowerCase());
    console.log('\n📋 Next steps:');
    console.log('   1. Sign in with this email in the app');
    console.log('   2. Navigate to /super-admin/tenants');
    console.log('   3. You should now have access!\n');

  } catch (error) {
    console.error('❌ Error creating super admin:', error);
    throw error;
  } finally {
    await admin.app().delete();
  }
}

// Get email from command line arguments
const email = process.argv[2];

if (!email) {
  console.error('\n❌ Error: Email address required\n');
  console.log('Usage: node scripts/create-super-admin.js <email>\n');
  console.log('Example: node scripts/create-super-admin.js mark.nodson@gmail.com\n');
  process.exit(1);
}

// Validate email format
if (!email.includes('@')) {
  console.error('\n❌ Error: Invalid email format\n');
  process.exit(1);
}

// Run the script
createSuperAdmin(email);
