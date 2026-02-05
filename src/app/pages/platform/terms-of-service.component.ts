import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-terms-of-service',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="terms-page">
      <div class="terms-container">
        <header class="terms-header">
          <a routerLink="/" class="back-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Home
          </a>
          <h1>Terms of Service</h1>
          <p class="last-updated">Last updated: January 26, 2026</p>
        </header>

        <main class="terms-content">
          <section>
            <h2>1. Acceptance of Terms</h2>
            <p>
              Welcome to PhotoDeck. By accessing or using our platform, website, and services (collectively, the "Service"),
              you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, please do not
              use the Service.
            </p>
            <p>
              These Terms constitute a legally binding agreement between you and PhotoDeck ("we," "us," or "our").
              We reserve the right to modify these Terms at any time, and such modifications will be effective immediately
              upon posting. Your continued use of the Service constitutes acceptance of any modified Terms.
            </p>
          </section>

          <section>
            <h2>2. Description of Service</h2>
            <p>
              PhotoDeck provides a platform for professional photographers to create and manage client galleries,
              build portfolio websites, and grow their photography businesses. Our services include:
            </p>
            <ul>
              <li>Client gallery creation and management</li>
              <li>Custom website building tools</li>
              <li>Photo storage and delivery</li>
              <li>Custom domain support</li>
              <li>Analytics and business tools</li>
              <li>Marketing and promotional features</li>
            </ul>
          </section>

          <section>
            <h2>3. Account Registration</h2>
            <p>To use certain features of the Service, you must register for an account. You agree to:</p>
            <ul>
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain and promptly update your account information</li>
              <li>Keep your password secure and confidential</li>
              <li>Accept responsibility for all activities under your account</li>
              <li>Notify us immediately of any unauthorized use of your account</li>
            </ul>
            <p>
              You must be at least 18 years old to create an account. By registering, you represent that you are
              at least 18 years of age.
            </p>
          </section>

          <section>
            <h2>4. Subscription and Payments</h2>

            <h3>4.1 Subscription Plans</h3>
            <p>
              We offer various subscription plans with different features and pricing. Details of current plans
              are available on our pricing page. We reserve the right to modify pricing with 30 days notice.
            </p>

            <h3>4.2 Billing</h3>
            <p>
              Subscriptions are billed in advance on a monthly or annual basis. All fees are non-refundable except
              as expressly stated in these Terms or required by law.
            </p>

            <h3>4.3 Free Trials</h3>
            <p>
              We may offer free trials for certain subscription plans. At the end of the trial period, your account
              will be automatically charged unless you cancel before the trial ends.
            </p>

            <h3>4.4 Cancellation</h3>
            <p>
              You may cancel your subscription at any time through your account settings. Cancellation will take
              effect at the end of your current billing period. You will retain access to paid features until
              the end of your billing cycle.
            </p>
          </section>

          <section>
            <h2>5. User Content</h2>

            <h3>5.1 Ownership</h3>
            <p>
              You retain all ownership rights to the content you upload to PhotoDeck, including photographs,
              images, text, and other materials ("User Content"). We do not claim ownership of your User Content.
            </p>

            <h3>5.2 License to PhotoDeck</h3>
            <p>
              By uploading User Content, you grant us a non-exclusive, worldwide, royalty-free license to use,
              store, display, and distribute your User Content solely for the purpose of providing and improving
              the Service. This license terminates when you delete your User Content or account.
            </p>

            <h3>5.3 Content Responsibility</h3>
            <p>You are solely responsible for your User Content and represent that:</p>
            <ul>
              <li>You own or have the necessary rights to use and share the content</li>
              <li>Your content does not infringe on any third party's intellectual property rights</li>
              <li>You have obtained necessary consents from individuals depicted in photographs</li>
              <li>Your content complies with all applicable laws and these Terms</li>
            </ul>
          </section>

          <section>
            <h2>6. Prohibited Conduct</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Use the Service for any illegal purpose or in violation of any laws</li>
              <li>Upload content that is defamatory, obscene, or harmful</li>
              <li>Infringe on intellectual property rights of others</li>
              <li>Upload malware, viruses, or malicious code</li>
              <li>Attempt to gain unauthorized access to our systems</li>
              <li>Interfere with or disrupt the Service or servers</li>
              <li>Impersonate any person or entity</li>
              <li>Collect user information without consent</li>
              <li>Use the Service to send spam or unsolicited communications</li>
              <li>Resell or redistribute the Service without authorization</li>
            </ul>
          </section>

          <section>
            <h2>7. Intellectual Property</h2>
            <p>
              The Service, including its design, features, and content (excluding User Content), is owned by
              PhotoDeck and protected by copyright, trademark, and other intellectual property laws. You may not
              copy, modify, distribute, or create derivative works without our express written permission.
            </p>
            <p>
              "PhotoDeck" and our logo are trademarks of PhotoDeck. You may not use our trademarks without
              prior written consent.
            </p>
          </section>

          <section>
            <h2>8. Third-Party Services</h2>
            <p>
              The Service may integrate with or contain links to third-party services, including payment processors,
              domain registrars, and analytics providers. We are not responsible for the content, policies, or
              practices of third-party services. Your use of third-party services is subject to their respective
              terms and policies.
            </p>
          </section>

          <section>
            <h2>9. Disclaimer of Warranties</h2>
            <p>
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED.
              WE DISCLAIM ALL WARRANTIES, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
              PURPOSE, AND NON-INFRINGEMENT.
            </p>
            <p>
              We do not warrant that the Service will be uninterrupted, error-free, or secure. We do not guarantee
              that any defects will be corrected or that the Service will meet your requirements.
            </p>
          </section>

          <section>
            <h2>10. Limitation of Liability</h2>
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, PHOTODECK SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL,
              SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS OF PROFITS, DATA, OR GOODWILL, ARISING
              FROM YOUR USE OF THE SERVICE.
            </p>
            <p>
              OUR TOTAL LIABILITY FOR ANY CLAIMS ARISING FROM THESE TERMS OR YOUR USE OF THE SERVICE SHALL NOT
              EXCEED THE AMOUNT YOU PAID US IN THE TWELVE (12) MONTHS PRECEDING THE CLAIM.
            </p>
          </section>

          <section>
            <h2>11. Indemnification</h2>
            <p>
              You agree to indemnify and hold harmless PhotoDeck, its officers, directors, employees, and agents
              from any claims, damages, losses, or expenses (including reasonable attorneys' fees) arising from:
            </p>
            <ul>
              <li>Your use of the Service</li>
              <li>Your User Content</li>
              <li>Your violation of these Terms</li>
              <li>Your violation of any third-party rights</li>
            </ul>
          </section>

          <section>
            <h2>12. Termination</h2>
            <p>
              We may suspend or terminate your account at any time for any reason, including violation of these
              Terms. Upon termination, your right to use the Service will immediately cease.
            </p>
            <p>
              You may terminate your account at any time by contacting us or using the account deletion feature.
              Upon termination, we will delete your data in accordance with our Privacy Policy, subject to any
              legal retention requirements.
            </p>
          </section>

          <section>
            <h2>13. Dispute Resolution</h2>
            <p>
              Any disputes arising from these Terms or your use of the Service shall be resolved through binding
              arbitration in accordance with the rules of the American Arbitration Association. The arbitration
              shall take place in Texas, USA, and the decision shall be final and binding.
            </p>
            <p>
              You agree to waive any right to participate in class action lawsuits or class-wide arbitration
              against PhotoDeck.
            </p>
          </section>

          <section>
            <h2>14. Governing Law</h2>
            <p>
              These Terms shall be governed by and construed in accordance with the laws of the State of Delaware,
              United States, without regard to its conflict of law provisions.
            </p>
          </section>

          <section>
            <h2>15. Severability</h2>
            <p>
              If any provision of these Terms is found to be unenforceable, the remaining provisions shall continue
              in full force and effect. The unenforceable provision shall be modified to the minimum extent necessary
              to make it enforceable.
            </p>
          </section>

          <section>
            <h2>16. Entire Agreement</h2>
            <p>
              These Terms, together with our Privacy Policy, constitute the entire agreement between you and
              PhotoDeck regarding the Service and supersede all prior agreements and understandings.
            </p>
          </section>

          <section>
            <h2>17. Contact Information</h2>
            <p>If you have any questions about these Terms, please contact us:</p>
            <div class="contact-info">
              <p><strong>PhotoDeck</strong></p>
              <p>Email: legal&#64;photodeck.us</p>
              <p>Support: support&#64;photodeck.us</p>
            </div>
          </section>
        </main>

        <footer class="terms-footer">
          <a routerLink="/" class="btn-back">Return to PhotoDeck</a>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .terms-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0a19 0%, #1a0a2e 50%, #0f0a19 100%);
      color: #e6d7ff;
      padding: 2rem 1rem;
    }

    .terms-container {
      max-width: 900px;
      margin: 5rem auto;
    }

    .terms-header {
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

      .last-updated {
        color: #9a8baf;
        font-size: 0.9rem;
        margin: 0;
      }
    }

    .terms-content {
      background: rgba(20, 10, 35, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 16px;
      padding: 2.5rem;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);

      section {
        margin-bottom: 2.5rem;
        padding-bottom: 2rem;
        border-bottom: 1px solid rgba(192, 132, 252, 0.1);

        &:last-child {
          margin-bottom: 0;
          padding-bottom: 0;
          border-bottom: none;
        }
      }

      h2 {
        font-size: 1.5rem;
        font-weight: 600;
        color: #e6d7ff;
        margin: 0 0 1rem;
      }

      h3 {
        font-size: 1.1rem;
        font-weight: 600;
        color: #c9b8e8;
        margin: 1.5rem 0 0.75rem;
      }

      p {
        color: #b8a9d1;
        line-height: 1.7;
        margin: 0 0 1rem;

        &:last-child {
          margin-bottom: 0;
        }
      }

      ul {
        list-style: none;
        padding: 0;
        margin: 0 0 1rem;

        li {
          position: relative;
          padding-left: 1.5rem;
          margin-bottom: 0.5rem;
          color: #b8a9d1;
          line-height: 1.6;

          &::before {
            content: '';
            position: absolute;
            left: 0;
            top: 0.6rem;
            width: 6px;
            height: 6px;
            background: #a855f7;
            border-radius: 50%;
          }

          strong {
            color: #e6d7ff;
          }
        }
      }

      .contact-info {
        background: rgba(168, 85, 247, 0.1);
        border: 1px solid rgba(168, 85, 247, 0.2);
        border-radius: 8px;
        padding: 1.25rem;
        margin-top: 1rem;

        p {
          margin: 0 0 0.5rem;
          color: #c9b8e8;

          &:last-child {
            margin-bottom: 0;
          }

          strong {
            color: #e6d7ff;
          }
        }
      }
    }

    .terms-footer {
      margin-top: 2rem;
      text-align: center;

      .btn-back {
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

    @media (max-width: 768px) {
      .terms-page {
        padding: 1rem;
      }

      .terms-header h1 {
        font-size: 2rem;
      }

      .terms-content {
        padding: 1.5rem;

        h2 {
          font-size: 1.3rem;
        }
      }
    }
  `]
})
export class TermsOfServiceComponent {}
