/**
 * Migration script to create recreate-studio as a tenant in the PhotoDeck platform
 *
 * Run with: node migrations/create-recreate-studio-tenant.js
 */

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

const PROJECT_ID = 'photodeck-881c2';

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: PROJECT_ID
});

const db = admin.firestore();

async function createRecreateStudioTenant() {
  console.log('Creating recreate-studio tenant...');

  const tenantId = 'recreate-studio';
  const tenantRef = db.collection('tenants').doc(tenantId);

  // Check if tenant already exists
  const existingTenant = await tenantRef.get();
  if (existingTenant.exists) {
    console.log('Tenant recreate-studio already exists. Skipping creation.');
    return existingTenant.data();
  }

  const tenantData = {
    slug: 'recreate-studio',
    businessName: 'Recreate Studio',
    // Initially use subdomain, will be updated when custom domain is configured
    domain: 'recreate-studio.photodeck.us',
    ownerEmail: 'laura@recreate-studio.com',
    ownerName: 'Laura Nodson',
    contactEmail: 'laura@recreate-studio.com',
    contactPhone: '(817) 501-1023',
    status: 'active',
    subscriptionTier: 'premium', // Premium tier enables custom domain feature
    adminEmails: [
      'laura@recreate-studio.com',
      'mark.nodson@gmail.com',
      'barnthson@gmail.com',
      'donna.nodson@gmail.com'
    ],
    features: {
      maxGalleries: 100,
      maxStorageGB: 50,
      maxPages: 50,
      customDomain: true,
      analyticsEnabled: true,
      promotionsEnabled: true
    },
    metadata: {
      timezone: 'America/Chicago',
      language: 'en',
      businessType: 'photography'
    },
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await tenantRef.set(tenantData);
  console.log('✓ Tenant recreate-studio created successfully');

  return tenantData;
}

async function createDefaultTheme(tenantId) {
  console.log('Creating default theme for recreate-studio...');

  const themeRef = db.collection('tenant-themes').doc(tenantId);

  const existingTheme = await themeRef.get();
  if (existingTheme.exists) {
    console.log('Theme already exists. Skipping creation.');
    return;
  }

  const themeData = {
    tenantId: tenantId,
    logo: {
      url: '', // TODO: Add logo URL
      width: 200,
      height: 60
    },
    colors: {
      primaryPurple: '#c084fc',
      secondaryPurple: '#9333ea',
      lightPurple: '#e9d5ff',
      mutedPurple: '#a78bfa',
      darkBg: '#0f0a19',
      darkSurface: '#1e1428',
      darkSurfaceAlt: '#2d1f3d',
      textLight: '#e6d7ff',
      textMuted: '#b8a9d1',
      gradientPrimary: 'linear-gradient(135deg, #c084fc 0%, #9333ea 100%)',
      gradientText: 'linear-gradient(135deg, #e6d7ff 0%, #c084fc 100%)'
    },
    fonts: {
      primary: {
        family: 'Inter',
        googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
        weights: [300, 400, 500, 600, 700]
      },
      decorative: {
        family: 'Playfair Display',
        googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap',
        weights: [400, 500, 600, 700]
      }
    },
    seo: {
      title: 'Recreate Studio - Professional Photography',
      description: 'Professional photography services capturing your special moments',
      keywords: ['photography', 'professional photographer', 'portraits', 'events']
    },
    social: {
      instagram: 'https://instagram.com/recreatestudio',
      facebook: 'https://facebook.com/recreatestudio'
    },
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await themeRef.set(themeData);
  console.log('✓ Theme created successfully');
}

async function main() {
  try {
    console.log(`\nMigrating to project: ${PROJECT_ID}\n`);
    console.log('='.repeat(50));

    // Create tenant
    await createRecreateStudioTenant();

    // Create theme
    await createDefaultTheme('recreate-studio');

    console.log('\n' + '='.repeat(50));
    console.log('Migration completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Update Firebase config in environment files');
    console.log('2. Deploy the application');
    console.log('3. Set up custom domain for recreate-studio.com');
    console.log('4. Migrate existing data (galleries, images, etc.)');

  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

main();
