/**
 * Migration script to create the platform tenant for PhotoDeck
 *
 * The platform tenant owns the root domain (photodeck.us) and provides
 * super admin access to manage all tenants on the platform.
 *
 * Run with: node migrations/create-platform-tenant.js
 */

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

const PROJECT_ID = 'photodeck-881c2';

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: PROJECT_ID
});

const db = admin.firestore();

async function createPlatformTenant() {
  console.log('Creating platform tenant...');

  const tenantId = 'photodeck';
  const tenantRef = db.collection('tenants').doc(tenantId);

  // Check if tenant already exists
  const existingTenant = await tenantRef.get();
  if (existingTenant.exists) {
    console.log('Platform tenant already exists. Skipping creation.');
    return existingTenant.data();
  }

  const tenantData = {
    slug: 'photodeck',
    businessName: 'PhotoDeck Platform',
    domain: 'photodeck.us', // Root domain
    ownerEmail: 'mark.nodson@gmail.com',
    ownerName: 'Mark Nodson',
    contactEmail: 'mark.nodson@gmail.com',
    contactPhone: '',
    status: 'active',
    subscriptionTier: 'enterprise',
    isPlatformTenant: true, // Special flag for platform tenant
    adminEmails: [
      'mark.nodson@gmail.com',
      'laura@recreate-studio.com',
      'barnthson@gmail.com',
      'donna.nodson@gmail.com'
    ],
    features: {
      maxGalleries: -1, // Unlimited
      maxStorageGB: -1, // Unlimited
      maxPages: -1, // Unlimited
      customDomain: true,
      analyticsEnabled: true,
      promotionsEnabled: true,
      superAdminAccess: true // Can manage all tenants
    },
    metadata: {
      timezone: 'America/Chicago',
      language: 'en',
      businessType: 'platform'
    },
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await tenantRef.set(tenantData);
  console.log('✓ Platform tenant created successfully');

  return tenantData;
}

async function createPlatformTheme(tenantId) {
  console.log('Creating platform theme...');

  const themeRef = db.collection('tenant-themes').doc(tenantId);

  const existingTheme = await themeRef.get();
  if (existingTheme.exists) {
    console.log('Theme already exists. Skipping creation.');
    return;
  }

  const themeData = {
    tenantId: tenantId,
    logo: {
      url: '',
      width: 200,
      height: 60
    },
    colors: {
      primaryPurple: '#6366f1', // Indigo for platform
      secondaryPurple: '#4f46e5',
      lightPurple: '#e0e7ff',
      mutedPurple: '#818cf8',
      darkBg: '#0f172a',
      darkSurface: '#1e293b',
      darkSurfaceAlt: '#334155',
      textLight: '#e2e8f0',
      textMuted: '#94a3b8',
      gradientPrimary: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      gradientText: 'linear-gradient(135deg, #e2e8f0 0%, #6366f1 100%)'
    },
    fonts: {
      primary: {
        family: 'Inter',
        googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
        weights: [300, 400, 500, 600, 700]
      },
      decorative: {
        family: 'Inter',
        googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
        weights: [400, 500, 600, 700]
      }
    },
    seo: {
      title: 'PhotoDeck - Multi-Tenant Photography Platform',
      description: 'Create stunning photography portfolios with PhotoDeck',
      keywords: ['photography platform', 'portfolio', 'photographer websites', 'saas']
    },
    social: {},
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  await themeRef.set(themeData);
  console.log('✓ Platform theme created successfully');
}

async function main() {
  try {
    console.log(`\nCreating platform tenant in project: ${PROJECT_ID}\n`);
    console.log('='.repeat(50));

    // Create platform tenant
    await createPlatformTenant();

    // Create platform theme
    await createPlatformTheme('photodeck');

    console.log('\n' + '='.repeat(50));
    console.log('Platform tenant created successfully!');
    console.log('\nThe platform tenant provides:');
    console.log('• Super admin access at photodeck.us');
    console.log('• Ability to manage all tenants on the platform');
    console.log('• isPlatformTenant: true flag for special handling');
    console.log('\nNext steps:');
    console.log('1. Ensure Cloudflare DNS is configured for photodeck.us');
    console.log('2. Verify tenant resolves correctly at https://photodeck.us');
    console.log('3. Run create-recreate-studio-tenant.js to add recreate-studio as a tenant');

  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

main();
