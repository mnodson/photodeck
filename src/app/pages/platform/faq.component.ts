import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-faq',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="faq-page">
      <div class="faq-container">
        <header class="faq-header">
          <a routerLink="/" class="back-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Home
          </a>
          <h1>Frequently Asked Questions</h1>
          <p class="subtitle">Everything you need to know about PhotoDeck</p>
        </header>

        <main class="faq-content">
          <!-- Getting Started -->
          <section class="faq-category">
            <h2>Getting Started</h2>
            <div class="faq-list">
              @for (faq of gettingStartedFaqs; track faq.question; let i = $index) {
                <div class="faq-item" [class.open]="openFaq() === 'start-' + i">
                  <button class="faq-question" (click)="toggleFaq('start-' + i)">
                    <span>{{ faq.question }}</span>
                    <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  @if (openFaq() === 'start-' + i) {
                    <div class="faq-answer">
                      <p>{{ faq.answer }}</p>
                    </div>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Pricing & Billing -->
          <section class="faq-category">
            <h2>Pricing & Billing</h2>
            <div class="faq-list">
              @for (faq of pricingFaqs; track faq.question; let i = $index) {
                <div class="faq-item" [class.open]="openFaq() === 'price-' + i">
                  <button class="faq-question" (click)="toggleFaq('price-' + i)">
                    <span>{{ faq.question }}</span>
                    <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  @if (openFaq() === 'price-' + i) {
                    <div class="faq-answer">
                      <p>{{ faq.answer }}</p>
                    </div>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Client Galleries -->
          <section class="faq-category">
            <h2>Client Galleries</h2>
            <div class="faq-list">
              @for (faq of galleryFaqs; track faq.question; let i = $index) {
                <div class="faq-item" [class.open]="openFaq() === 'gallery-' + i">
                  <button class="faq-question" (click)="toggleFaq('gallery-' + i)">
                    <span>{{ faq.question }}</span>
                    <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  @if (openFaq() === 'gallery-' + i) {
                    <div class="faq-answer">
                      <p>{{ faq.answer }}</p>
                    </div>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Website & Customization -->
          <section class="faq-category">
            <h2>Website & Customization</h2>
            <div class="faq-list">
              @for (faq of websiteFaqs; track faq.question; let i = $index) {
                <div class="faq-item" [class.open]="openFaq() === 'website-' + i">
                  <button class="faq-question" (click)="toggleFaq('website-' + i)">
                    <span>{{ faq.question }}</span>
                    <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  @if (openFaq() === 'website-' + i) {
                    <div class="faq-answer">
                      <p>{{ faq.answer }}</p>
                    </div>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Technical & Support -->
          <section class="faq-category">
            <h2>Technical & Support</h2>
            <div class="faq-list">
              @for (faq of technicalFaqs; track faq.question; let i = $index) {
                <div class="faq-item" [class.open]="openFaq() === 'tech-' + i">
                  <button class="faq-question" (click)="toggleFaq('tech-' + i)">
                    <span>{{ faq.question }}</span>
                    <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  @if (openFaq() === 'tech-' + i) {
                    <div class="faq-answer">
                      <p>{{ faq.answer }}</p>
                    </div>
                  }
                </div>
              }
            </div>
          </section>
        </main>

        <footer class="faq-footer">
          <div class="still-have-questions">
            <h3>Still have questions?</h3>
            <p>Can't find what you're looking for? We're here to help.</p>
            <a routerLink="/" fragment="contact" class="btn-contact">Contact Us</a>
          </div>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .faq-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0a19 0%, #1a0a2e 50%, #0f0a19 100%);
      color: #e6d7ff;
      padding: 2rem 1rem;
    }

    .faq-container {
      max-width: 900px;
      margin: 5rem auto;
    }

    .faq-header {
      margin-bottom: 3rem;
      text-align: center;

      .back-link {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        color: #b8a9d1;
        text-decoration: none;
        font-size: 0.9rem;
        margin-bottom: 1.5rem;
        transition: color 0.2s;

        svg {
          width: 1.25rem;
          height: 1.25rem;
        }

        &:hover {
          color: #c084fc;
        }
      }

      h1 {
        font-size: 2.5rem;
        font-weight: 700;
        margin: 0 0 0.5rem;
        background: linear-gradient(135deg, #c084fc, #a855f7);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }

      .subtitle {
        color: #9a8baf;
        font-size: 1.1rem;
        margin: 0;
      }
    }

    .faq-content {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    .faq-category {
      background: rgba(20, 10, 35, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 16px;
      padding: 1.5rem;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);

      h2 {
        font-size: 1.25rem;
        font-weight: 600;
        color: #c084fc;
        margin: 0 0 1rem;
        padding-bottom: 0.75rem;
        border-bottom: 1px solid rgba(192, 132, 252, 0.15);
      }
    }

    .faq-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .faq-item {
      border: 1px solid rgba(192, 132, 252, 0.1);
      border-radius: 8px;
      overflow: hidden;
      transition: border-color 0.2s;

      &:hover {
        border-color: rgba(192, 132, 252, 0.25);
      }

      &.open {
        border-color: rgba(192, 132, 252, 0.3);
        background: rgba(168, 85, 247, 0.05);

        .chevron {
          transform: rotate(180deg);
        }
      }
    }

    .faq-question {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.25rem;
      background: transparent;
      border: none;
      color: #e6d7ff;
      font-size: 0.95rem;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
      transition: background 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.05);
      }

      .chevron {
        width: 1.25rem;
        height: 1.25rem;
        color: #a855f7;
        flex-shrink: 0;
        transition: transform 0.2s;
      }
    }

    .faq-answer {
      padding: 0 1.25rem 1rem;

      p {
        margin: 0;
        color: #b8a9d1;
        line-height: 1.7;
        font-size: 0.9rem;
      }
    }

    .faq-footer {
      margin-top: 3rem;

      .still-have-questions {
        text-align: center;
        padding: 2.5rem;
        background: rgba(20, 10, 35, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.2);
        border-radius: 16px;

        h3 {
          font-size: 1.5rem;
          font-weight: 600;
          color: #e6d7ff;
          margin: 0 0 0.5rem;
        }

        p {
          color: #b8a9d1;
          margin: 0 0 1.5rem;
        }

        .btn-contact {
          display: inline-block;
          padding: 0.875rem 2rem;
          background: linear-gradient(135deg, #a855f7, #8b5cf6);
          color: white;
          text-decoration: none;
          border-radius: 8px;
          font-weight: 600;
          transition: all 0.2s;

          &:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 20px rgba(168, 85, 247, 0.4);
          }
        }
      }
    }

    @media (max-width: 768px) {
      .faq-page {
        padding: 1rem;
      }

      .faq-header h1 {
        font-size: 2rem;
      }

      .faq-category {
        padding: 1rem;
      }

      .faq-question {
        padding: 0.875rem 1rem;
        font-size: 0.9rem;
      }
    }
  `]
})
export class FaqComponent {
  openFaq = signal<string | null>(null);

  gettingStartedFaqs = [
    {
      question: 'How do I get started with PhotoDeck?',
      answer: 'Simply fill out the contact form on our homepage and we\'ll get back to you within 24 hours to set up your account. We\'ll walk you through the entire process and help you get your first gallery up and running.'
    },
    {
      question: 'Is there a free trial available?',
      answer: 'Yes! We offer a 14-day free trial on our Premium plan so you can experience all the features before committing. No credit card required to start your trial.'
    },
    {
      question: 'Can I migrate from another platform?',
      answer: 'Absolutely! We offer migration assistance to help you transfer your existing galleries and content from other platforms. Contact our support team and we\'ll guide you through the process.'
    },
    {
      question: 'Do I need technical skills to use PhotoDeck?',
      answer: 'Not at all! PhotoDeck is designed to be user-friendly for photographers of all technical skill levels. Our drag-and-drop builder and intuitive interface make it easy to create beautiful galleries and pages without any coding knowledge.'
    }
  ];

  pricingFaqs = [
    {
      question: 'What payment methods do you accept?',
      answer: 'We accept all major credit cards (Visa, MasterCard, American Express, Discover) through our secure payment processor, Stripe. We also offer annual billing with a 20% discount.'
    },
    {
      question: 'Can I change my plan later?',
      answer: 'Yes, you can upgrade or downgrade your plan at any time. When upgrading, you\'ll get immediate access to new features. When downgrading, changes take effect at the start of your next billing cycle.'
    },
    {
      question: 'What happens if I exceed my storage limit?',
      answer: 'We\'ll notify you when you\'re approaching your storage limit. You can either upgrade to a higher plan or remove some content to free up space. We won\'t delete your content without warning.'
    },
    {
      question: 'Do you offer refunds?',
      answer: 'We offer a 30-day money-back guarantee for new subscribers. If you\'re not satisfied with PhotoDeck within the first 30 days, contact us for a full refund.'
    },
    {
      question: 'Are there any hidden fees?',
      answer: 'No hidden fees! The price you see is the price you pay. All features listed in your plan are included, and we don\'t charge extra for bandwidth or client views.'
    }
  ];

  galleryFaqs = [
    {
      question: 'How do client galleries work?',
      answer: 'You upload photos to a gallery, set a password if desired, and share the unique link with your client. They can view, favorite, and download images directly from their personalized gallery.'
    },
    {
      question: 'Can clients download full-resolution images?',
      answer: 'Yes! You have full control over download options. You can allow clients to download full-resolution images, web-sized versions, or disable downloads entirely for proofing-only galleries.'
    },
    {
      question: 'How do I protect my galleries with passwords?',
      answer: 'Each gallery can have its own unique password. Simply enable password protection in the gallery settings and set your desired password. Clients will need to enter it before viewing the gallery.'
    },
    {
      question: 'Can clients favorite or select photos?',
      answer: 'Yes! The favorites feature allows clients to mark their preferred images, making it easy for you to identify which photos to prioritize for editing or printing.'
    },
    {
      question: 'Is there a limit to how many photos I can upload?',
      answer: 'Photo limits depend on your plan\'s storage allocation. Our Basic plan includes 2GB, Premium includes 10GB, and Enterprise includes 50GB. You can upload as many photos as your storage allows.'
    }
  ];

  websiteFaqs = [
    {
      question: 'Can I use my own domain name?',
      answer: 'Yes! Premium and Enterprise plans include custom domain support. You can use your existing domain (like yourname.com) with automatic SSL certificate provisioning for secure connections.'
    },
    {
      question: 'How customizable is my website?',
      answer: 'Very customizable! You can change colors, fonts, layouts, and add your own logo. Our page builder lets you create custom pages with various content blocks including hero sections, galleries, text, and more.'
    },
    {
      question: 'Is my website mobile-friendly?',
      answer: 'Absolutely! All PhotoDeck websites are fully responsive and look great on desktops, tablets, and smartphones. Your clients will have a seamless experience on any device.'
    },
    {
      question: 'Can I add custom pages to my website?',
      answer: 'Yes! Use our page builder to create custom pages for your portfolio, about section, pricing, blog, and more. Each plan includes a number of custom pages, with Enterprise offering the most flexibility.'
    },
    {
      question: 'Do you provide SEO features?',
      answer: 'Yes! You can customize page titles, meta descriptions, and URLs for better search engine visibility. We also generate sitemaps automatically and ensure fast page load times.'
    }
  ];

  technicalFaqs = [
    {
      question: 'What image formats are supported?',
      answer: 'We support all common image formats including JPEG, PNG, and WebP. Images are automatically optimized for web delivery while maintaining quality.'
    },
    {
      question: 'How secure is my data?',
      answer: 'Very secure! We use SSL/TLS encryption for all data transfers, store your images in secure cloud storage, and implement industry-standard security practices. Your data is backed up regularly.'
    },
    {
      question: 'What kind of support do you offer?',
      answer: 'Support varies by plan. Basic includes email support, Premium adds priority email support, and Enterprise includes phone and chat support. All plans have access to our help documentation.'
    },
    {
      question: 'Can I export my data if I leave?',
      answer: 'Yes! You can export your images and data at any time. We believe in data portability and won\'t hold your content hostage. Contact support for assistance with bulk exports.'
    },
    {
      question: 'What\'s your uptime guarantee?',
      answer: 'We strive for 99.9% uptime and use reliable cloud infrastructure. In the rare event of downtime, we communicate proactively and work quickly to restore service.'
    }
  ];

  toggleFaq(id: string): void {
    this.openFaq.update(current => current === id ? null : id);
  }
}
