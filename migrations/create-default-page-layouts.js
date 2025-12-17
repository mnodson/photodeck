/**
 * Migration Script: Create Default Page Layouts
 *
 * This script creates default page layouts for the 4 core pages:
 * - Home
 * - About
 * - Packages
 * - Contact
 *
 * Converts existing hardcoded content into ContentBlocks
 *
 * Usage:
 *   node migrations/create-default-page-layouts.js [tenantId]
 *
 * Examples:
 *   node migrations/create-default-page-layouts.js recreate-studio-legacy
 *   node migrations/create-default-page-layouts.js my-tenant-id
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
const FieldValue = admin.firestore.FieldValue;

// Get tenant ID from command line or use default
const TENANT_ID = process.argv[2] || 'recreate-studio-legacy';

/**
 * Generate a unique ID for content blocks
 */
function generateId() {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Create default Home page layout
 */
function createHomePageLayout() {
  const now = FieldValue.serverTimestamp();
  const blockTimestamp = new Date();

  return {
    tenantId: TENANT_ID,
    pageType: 'core',
    pageSlug: 'home',
    pageTitle: 'Home',
    status: 'published',
    isActive: true,
    version: 1,
    publishedVersion: 1,
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    seo: {
      title: 'RecreateStudio - Professional Photography',
      description: 'Professional photography that tells your unique story. Capturing life\'s most beautiful moments.',
      keywords: ['photography', 'professional photographer', 'portraits', 'family photos']
    },
    blocks: [
      // Hero Block
      {
        id: generateId(),
        type: 'hero',
        order: 0,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'hero',
          title: 'Capturing Life\'s Most Beautiful Moments',
          subtitle: 'Professional photography that tells your unique story',
          backgroundImageUrl: 'home/hero_1.webp',
          overlayOpacity: 0.4,
          textAlignment: 'center',
          height: 'large',
          logoUrl: 'images/Hero_Logo_White.png',
          buttons: [
            {
              id: generateId(),
              text: 'View Gallery',
              url: '/gallery',
              style: 'primary',
              openInNewTab: false
            },
            {
              id: generateId(),
              text: 'Book Session',
              url: '/packages',
              style: 'secondary',
              openInNewTab: false
            }
          ]
        }
      },
      // Gallery Block - Recent Work
      {
        id: generateId(),
        type: 'image-gallery',
        order: 1,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'image-gallery',
          heading: 'Recent Work',
          layout: 'grid',
          columns: 3,
          spacing: 'medium',
          enableLightbox: true,
          images: [
            {
              id: generateId(),
              url: 'home/senior_1.webp',
              alt: 'Senior Portraits',
              caption: 'Celebrating milestones with bold, creative portraits that capture personality, confidence, and that unforgettable senior year spirit',
              order: 0
            },
            {
              id: generateId(),
              url: 'home/family_1.jpg',
              alt: 'Family Portraits',
              caption: 'Authentic moments of laughter, love, and connection. Beautifully preserved memories that grow more precious with every passing year',
              order: 1
            },
            {
              id: generateId(),
              url: 'home/sports_1.jpg',
              alt: 'Sports Photography',
              caption: 'Freezing peak athletic performance in stunning clarity. The intensity, the triumph, the split-second moments that define champions',
              order: 2
            }
          ]
        }
      },
      // Text Content Block - Services Preview
      {
        id: generateId(),
        type: 'text-content',
        order: 2,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'text-content',
          heading: 'Photography Services',
          headingLevel: 'h2',
          content: `
            <div class="services-grid">
              <div class="service-card">
                <h3>Portrait Photography</h3>
                <p>Professional individual and couple portraits with artistic vision and creative direction</p>
                <span class="service-price">from $95</span>
              </div>
              <div class="service-card">
                <h3>Family Sessions</h3>
                <p>Capturing authentic family connections and timeless memories together</p>
                <span class="service-price">from $495</span>
              </div>
              <div class="service-card">
                <h3>Senior Photography</h3>
                <p>Creative senior portraits celebrating your milestone year with style and personality</p>
                <span class="service-price">from $495</span>
              </div>
            </div>
          `,
          columnCount: 1,
          textAlignment: 'center',
          maxWidth: 'large'
        }
      },
      // CTA Block
      {
        id: generateId(),
        type: 'cta',
        order: 3,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'cta',
          heading: 'Ready to Capture Your Story?',
          message: 'Let\'s create something beautiful together',
          backgroundStyle: 'gradient',
          textAlignment: 'center',
          buttons: [
            {
              id: generateId(),
              text: 'View All Packages',
              url: '/packages',
              style: 'primary',
              openInNewTab: false
            },
            {
              id: generateId(),
              text: 'Contact Us',
              url: '/contact',
              style: 'secondary',
              openInNewTab: false
            }
          ]
        }
      }
    ]
  };
}

/**
 * Create default About page layout
 */
function createAboutPageLayout() {
  const now = FieldValue.serverTimestamp();
  const blockTimestamp = new Date();

  return {
    tenantId: TENANT_ID,
    pageType: 'core',
    pageSlug: 'about',
    pageTitle: 'About Us',
    status: 'published',
    isActive: true,
    version: 1,
    publishedVersion: 1,
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    seo: {
      title: 'About Us - RecreateStudio',
      description: 'Learn about our passion for photography and our commitment to capturing your most precious moments.',
      keywords: ['about', 'photographer', 'photography studio']
    },
    blocks: [
      {
        id: generateId(),
        type: 'hero',
        order: 0,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'hero',
          title: 'About RecreateStudio',
          subtitle: 'Passionate about capturing your story',
          textAlignment: 'center',
          height: 'medium',
          buttons: []
        }
      },
      {
        id: generateId(),
        type: 'text-content',
        order: 1,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'text-content',
          heading: 'Our Story',
          headingLevel: 'h2',
          content: '<p>Welcome to RecreateStudio. We are passionate about creating stunning photographs that tell your unique story and preserve your most precious moments.</p><p>With years of experience and a keen eye for detail, we specialize in capturing the beauty, emotion, and authenticity of life\'s most important milestones.</p>',
          columnCount: 1,
          textAlignment: 'left',
          maxWidth: 'medium'
        }
      }
    ]
  };
}

/**
 * Create default Packages page layout
 */
function createPackagesPageLayout() {
  const now = FieldValue.serverTimestamp();
  const blockTimestamp = new Date();

  return {
    tenantId: TENANT_ID,
    pageType: 'core',
    pageSlug: 'packages',
    pageTitle: 'Packages & Pricing',
    status: 'published',
    isActive: true,
    version: 1,
    publishedVersion: 1,
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    seo: {
      title: 'Packages & Pricing - RecreateStudio',
      description: 'Explore our photography packages and find the perfect option for your needs.',
      keywords: ['photography packages', 'pricing', 'photography services']
    },
    blocks: [
      {
        id: generateId(),
        type: 'hero',
        order: 0,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'hero',
          title: 'Packages & Pricing',
          subtitle: 'Professional photography packages tailored to your needs',
          textAlignment: 'center',
          height: 'medium',
          buttons: []
        }
      },
      {
        id: generateId(),
        type: 'text-content',
        order: 1,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'text-content',
          heading: 'Choose Your Package',
          headingLevel: 'h2',
          content: '<p>Select the photography package that best fits your needs. Each package includes professional editing and high-resolution digital images.</p>',
          columnCount: 1,
          textAlignment: 'center',
          maxWidth: 'medium'
        }
      }
    ]
  };
}

/**
 * Create default Contact page layout
 */
function createContactPageLayout() {
  const now = FieldValue.serverTimestamp();
  const blockTimestamp = new Date();

  return {
    tenantId: TENANT_ID,
    pageType: 'core',
    pageSlug: 'contact',
    pageTitle: 'Contact Us',
    status: 'published',
    isActive: true,
    version: 1,
    publishedVersion: 1,
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    seo: {
      title: 'Contact Us - RecreateStudio',
      description: 'Get in touch with us to discuss your photography needs or book a session.',
      keywords: ['contact', 'photography inquiry', 'book session']
    },
    blocks: [
      {
        id: generateId(),
        type: 'hero',
        order: 0,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'hero',
          title: 'Get In Touch',
          subtitle: 'We\'d love to hear from you',
          textAlignment: 'center',
          height: 'small',
          buttons: []
        }
      },
      {
        id: generateId(),
        type: 'text-content',
        order: 1,
        isVisible: true,
        createdAt: blockTimestamp,
        updatedAt: blockTimestamp,
        config: {
          type: 'text-content',
          heading: 'Contact Information',
          headingLevel: 'h2',
          content: '<p>Have questions or ready to book your session? Fill out the form below and we\'ll get back to you as soon as possible.</p>',
          columnCount: 1,
          textAlignment: 'center',
          maxWidth: 'medium'
        }
      }
    ]
  };
}

/**
 * Create a page layout in Firestore
 */
async function createPageLayout(pageData, pageName) {
  console.log(`\n📄 Creating ${pageName} page layout...`);

  try {
    // Check if page already exists
    const existingPages = await db.collection('page-layouts')
      .where('tenantId', '==', TENANT_ID)
      .where('pageSlug', '==', pageData.pageSlug)
      .get();

    if (!existingPages.empty) {
      console.log(`   ⏭️  ${pageName} page already exists, skipping`);
      return null;
    }

    // Create the page layout
    const docRef = await db.collection('page-layouts').add(pageData);
    console.log(`   ✅ Created ${pageName} page with ID: ${docRef.id}`);
    return docRef.id;

  } catch (error) {
    console.error(`   ❌ Error creating ${pageName} page:`, error);
    throw error;
  }
}

/**
 * Main migration function
 */
async function runMigration() {
  console.log('🚀 Creating Default Page Layouts');
  console.log('=' .repeat(60));
  console.log(`Tenant ID: ${TENANT_ID}\n`);

  try {
    const pages = [
      { data: createHomePageLayout(), name: 'Home' },
      { data: createAboutPageLayout(), name: 'About' },
      { data: createPackagesPageLayout(), name: 'Packages' },
      { data: createContactPageLayout(), name: 'Contact' }
    ];

    let createdCount = 0;

    for (const page of pages) {
      const id = await createPageLayout(page.data, page.name);
      if (id) {
        createdCount++;
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log(`✅ Migration complete! Created ${createdCount} page layouts`);
    console.log('='.repeat(60));

    // Verify creation
    console.log('\n🔍 Verifying page layouts...\n');
    const snapshot = await db.collection('page-layouts')
      .where('tenantId', '==', TENANT_ID)
      .get();

    console.log(`📊 Total page layouts for ${TENANT_ID}: ${snapshot.size}`);
    snapshot.forEach(doc => {
      const data = doc.data();
      console.log(`   - ${data.pageTitle} (${data.pageSlug}): ${data.status}, ${data.blocks.length} blocks`);
    });

    console.log('\n📋 Next Steps:');
    console.log('1. Verify page layouts in Firestore console');
    console.log('2. Update routing to use PageRendererComponent');
    console.log('3. Create page editor interface');
    console.log('4. Test page rendering with new layouts\n');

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
