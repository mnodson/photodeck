/**
 * Migration Script: Add tenantId to Existing Collections
 *
 * This script adds the tenantId field to all existing documents in:
 * - personal-galleries
 * - portfolio-images
 * - promotions
 * - contact-messages
 *
 * All documents will be assigned to the default 'recreate-studio-legacy' tenant
 *
 * Usage:
 *   node migrations/add-tenant-id.js
 *
 * Prerequisites:
 *   1. Set GOOGLE_APPLICATION_CREDENTIALS environment variable
 *   2. Install firebase-admin: npm install firebase-admin
 */

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

// Initialize Firebase Admin with service account
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'recreate-1eaa9'
});

const db = admin.firestore();

// Default tenant ID for existing data
const DEFAULT_TENANT_ID = 'recreate-studio-legacy';

/**
 * Add tenantId to all documents in a collection
 * @param {string} collectionName - Firestore collection name
 * @returns {Promise<number>} - Number of documents updated
 */
async function addTenantIdToCollection(collectionName) {
  console.log(`\n📦 Processing collection: ${collectionName}`);

  try {
    const snapshot = await db.collection(collectionName).get();

    if (snapshot.empty) {
      console.log(`   ℹ️  Collection is empty, skipping`);
      return 0;
    }

    console.log(`   Found ${snapshot.size} documents`);

    // Process in batches (Firestore batch limit is 500 operations)
    const BATCH_SIZE = 500;
    let totalUpdated = 0;
    let currentBatch = db.batch();
    let batchCount = 0;

    for (const doc of snapshot.docs) {
      // Check if document already has tenantId
      if (doc.data().tenantId) {
        console.log(`   ⏭️  Skipping ${doc.id} (already has tenantId)`);
        continue;
      }

      // Add tenantId to document
      currentBatch.update(doc.ref, { tenantId: DEFAULT_TENANT_ID });
      batchCount++;
      totalUpdated++;

      // Commit batch when reaching limit
      if (batchCount === BATCH_SIZE) {
        console.log(`   ✍️  Committing batch of ${batchCount} updates...`);
        await currentBatch.commit();
        currentBatch = db.batch();
        batchCount = 0;
      }
    }

    // Commit remaining documents
    if (batchCount > 0) {
      console.log(`   ✍️  Committing final batch of ${batchCount} updates...`);
      await currentBatch.commit();
    }

    console.log(`   ✅ Updated ${totalUpdated} documents in ${collectionName}`);
    return totalUpdated;

  } catch (error) {
    console.error(`   ❌ Error processing ${collectionName}:`, error);
    throw error;
  }
}

/**
 * Verify migration results
 * @param {string} collectionName - Firestore collection name
 */
async function verifyMigration(collectionName) {
  const snapshot = await db.collection(collectionName).get();
  const withTenantId = snapshot.docs.filter(doc => doc.data().tenantId).length;
  const withoutTenantId = snapshot.docs.filter(doc => !doc.data().tenantId).length;

  console.log(`   📊 ${collectionName}: ${withTenantId} with tenantId, ${withoutTenantId} without`);

  return withoutTenantId === 0;
}

/**
 * Main migration function
 */
async function runMigration() {
  console.log('🚀 Starting Multi-Tenant Migration');
  console.log('=' .repeat(60));
  console.log(`Default Tenant ID: ${DEFAULT_TENANT_ID}\n`);

  const collections = [
    'personal-galleries',
    'portfolio-images',
    'promotions',
    'contact-messages'
  ];

  try {
    let totalDocuments = 0;

    // Process each collection
    for (const collection of collections) {
      const count = await addTenantIdToCollection(collection);
      totalDocuments += count;
    }

    console.log('\n' + '='.repeat(60));
    console.log(`✅ Migration complete! Updated ${totalDocuments} total documents`);
    console.log('='.repeat(60));

    // Verify migration
    console.log('\n🔍 Verifying migration...\n');
    let allValid = true;

    for (const collection of collections) {
      const isValid = await verifyMigration(collection);
      if (!isValid) {
        allValid = false;
      }
    }

    if (allValid) {
      console.log('\n✅ All collections migrated successfully!');
    } else {
      console.log('\n⚠️  Some documents may not have been migrated. Please review.');
    }

    // Display next steps
    console.log('\n📋 Next Steps:');
    console.log('1. Update Firestore security rules to enforce tenant isolation');
    console.log('2. Create composite indexes for tenant-scoped queries');
    console.log('3. Update application services to filter by tenantId');
    console.log('4. Test tenant isolation thoroughly\n');

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  } finally {
    // Close Firebase connection
    await admin.app().delete();
  }
}

// Run migration
runMigration();
