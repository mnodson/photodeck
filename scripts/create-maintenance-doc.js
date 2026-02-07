/**
 * Script to create/update the maintenance document using Firebase Admin SDK
 * This bypasses Firestore security rules for initial setup
 *
 * Usage:
 *   node scripts/create-maintenance-doc.js
 */

const admin = require('firebase-admin');

// Initialize Firebase Admin
// You'll need to set the GOOGLE_APPLICATION_CREDENTIALS environment variable
// or provide the service account key path directly
try {
  admin.initializeApp({
    credential: admin.credential.applicationDefault()
  });
  console.log('✅ Firebase Admin initialized successfully');
} catch (error) {
  console.error('❌ Error initializing Firebase Admin:', error.message);
  console.log('\n💡 Make sure to set GOOGLE_APPLICATION_CREDENTIALS environment variable');
  console.log('   Example: export GOOGLE_APPLICATION_CREDENTIALS="path/to/serviceAccountKey.json"');
  process.exit(1);
}

const db = admin.firestore();

async function createMaintenanceDoc() {
  try {
    console.log('\n🔧 Creating/updating maintenance document...');

    const maintenanceRef = db.collection('settings').doc('maintenance');

    // Create the document with default values
    await maintenanceRef.set({
      enabled: false,
      message: '',
      activatedAt: null,
      activatedBy: ''
    });

    console.log('✅ Maintenance document created successfully!');
    console.log('\n📍 Document path: settings/maintenance');
    console.log('📄 Document data:');
    console.log('   - enabled: false');
    console.log('   - message: ""');
    console.log('   - activatedAt: null');
    console.log('   - activatedBy: ""');

    // Verify it was created
    const doc = await maintenanceRef.get();
    if (doc.exists) {
      console.log('\n✓ Verification: Document exists and can be read');
      console.log('  Data:', doc.data());
    } else {
      console.log('\n⚠️  Warning: Document was not found after creation');
    }

  } catch (error) {
    console.error('\n❌ Error creating maintenance document:', error);
    console.error('   Error code:', error.code);
    console.error('   Error message:', error.message);
  } finally {
    process.exit(0);
  }
}

async function checkSuperAdminDocs() {
  try {
    console.log('\n🔍 Checking super admin documents...');

    const superAdminsRef = db.collection('super-admins');
    const snapshot = await superAdminsRef.get();

    if (snapshot.empty) {
      console.log('⚠️  No super admin documents found!');
      console.log('   You need to create a super admin document first.');
      return;
    }

    console.log(`✅ Found ${snapshot.size} super admin document(s):`);
    snapshot.forEach(doc => {
      console.log(`   - Document ID: ${doc.id}`);
      console.log(`     Data:`, doc.data());
    });
  } catch (error) {
    console.error('❌ Error checking super admins:', error);
  }
}

// Run both checks
async function main() {
  console.log('═══════════════════════════════════════════════');
  console.log('  Maintenance Document Setup Script');
  console.log('═══════════════════════════════════════════════');

  await checkSuperAdminDocs();
  await createMaintenanceDoc();
}

main();
