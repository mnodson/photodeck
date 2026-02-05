import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-privacy-policy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="privacy-page">
      <div class="privacy-container">
        <header class="privacy-header">
          <a routerLink="/" class="back-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Home
          </a>
          <h1>Privacy Policy</h1>
          <p class="last-updated">Last updated: January 26, 2026</p>
        </header>

        <main class="privacy-content">
          <section>
            <h2>1. Introduction</h2>
            <p>
              Welcome to PhotoDeck ("we," "our," or "us"). We are committed to protecting your privacy and ensuring
              the security of your personal information. This Privacy Policy explains how we collect, use, disclose,
              and safeguard your information when you use our photography website platform and related services.
            </p>
            <p>
              By using PhotoDeck, you agree to the collection and use of information in accordance with this policy.
              If you do not agree with the terms of this privacy policy, please do not access the platform.
            </p>
          </section>

          <section>
            <h2>2. Information We Collect</h2>

            <h3>2.1 Personal Information</h3>
            <p>We may collect personally identifiable information that you voluntarily provide, including:</p>
            <ul>
              <li>Name and contact information (email address, phone number)</li>
              <li>Business name and photography business details</li>
              <li>Billing and payment information</li>
              <li>Account credentials</li>
              <li>Profile information and preferences</li>
            </ul>

            <h3>2.2 Client Gallery Information</h3>
            <p>When photographers use our platform to create client galleries:</p>
            <ul>
              <li>Photos and images uploaded to galleries</li>
              <li>Client names and email addresses (when provided by photographers)</li>
              <li>Gallery access passwords and sharing links</li>
              <li>Download and viewing activity</li>
            </ul>

            <h3>2.3 Automatically Collected Information</h3>
            <p>We automatically collect certain information when you visit our platform:</p>
            <ul>
              <li>IP address and device identifiers</li>
              <li>Browser type and operating system</li>
              <li>Pages visited and time spent on pages</li>
              <li>Referring website addresses</li>
              <li>Geographic location (country/region level)</li>
            </ul>
          </section>

          <section>
            <h2>3. How We Use Your Information</h2>
            <p>We use the information we collect for the following purposes:</p>
            <ul>
              <li><strong>Service Delivery:</strong> To provide, maintain, and improve our platform and services</li>
              <li><strong>Account Management:</strong> To create and manage your account, process transactions, and send related communications</li>
              <li><strong>Customer Support:</strong> To respond to your inquiries and provide technical support</li>
              <li><strong>Analytics:</strong> To analyze usage patterns and improve user experience</li>
              <li><strong>Communications:</strong> To send you updates, newsletters, and promotional materials (with your consent)</li>
              <li><strong>Security:</strong> To detect, prevent, and address technical issues and security threats</li>
              <li><strong>Legal Compliance:</strong> To comply with applicable laws and regulations</li>
            </ul>
          </section>

          <section>
            <h2>4. Information Sharing and Disclosure</h2>
            <p>We do not sell your personal information. We may share your information in the following circumstances:</p>
            <ul>
              <li><strong>Service Providers:</strong> With third-party vendors who assist in operating our platform (hosting, payment processing, analytics)</li>
              <li><strong>Legal Requirements:</strong> When required by law or to respond to legal process</li>
              <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets</li>
              <li><strong>Consent:</strong> With your explicit consent for other purposes</li>
            </ul>
          </section>

          <section>
            <h2>5. Data Security</h2>
            <p>
              We implement appropriate technical and organizational security measures to protect your personal information,
              including:
            </p>
            <ul>
              <li>SSL/TLS encryption for data in transit</li>
              <li>Encrypted storage for sensitive data</li>
              <li>Regular security assessments and updates</li>
              <li>Access controls and authentication measures</li>
              <li>Secure data centers with physical security</li>
            </ul>
            <p>
              However, no method of transmission over the Internet is 100% secure. While we strive to protect your
              information, we cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h2>6. Data Retention</h2>
            <p>
              We retain your personal information for as long as your account is active or as needed to provide you
              services. We may retain certain information as required by law or for legitimate business purposes,
              such as resolving disputes and enforcing our agreements.
            </p>
            <p>
              Photos and gallery content are retained according to your subscription plan. Upon account termination,
              we will delete or anonymize your data within 90 days, unless retention is required by law.
            </p>
          </section>

          <section>
            <h2>7. Your Rights and Choices</h2>
            <p>Depending on your location, you may have the following rights:</p>
            <ul>
              <li><strong>Access:</strong> Request a copy of your personal information</li>
              <li><strong>Correction:</strong> Request correction of inaccurate information</li>
              <li><strong>Deletion:</strong> Request deletion of your personal information</li>
              <li><strong>Portability:</strong> Request transfer of your data to another service</li>
              <li><strong>Opt-out:</strong> Unsubscribe from marketing communications</li>
              <li><strong>Restriction:</strong> Request restriction of processing in certain circumstances</li>
            </ul>
            <p>
              To exercise these rights, please contact us at privacy&#64;photodeck.us. We will respond to your
              request within 30 days.
            </p>
          </section>

          <section>
            <h2>8. Cookies and Tracking Technologies</h2>
            <p>We use cookies and similar tracking technologies to:</p>
            <ul>
              <li>Maintain your session and authentication state</li>
              <li>Remember your preferences and settings</li>
              <li>Analyze site traffic and usage patterns</li>
              <li>Improve our services and user experience</li>
            </ul>
            <p>
              You can control cookies through your browser settings. Disabling cookies may affect the functionality
              of certain features.
            </p>
          </section>

          <section>
            <h2>9. Third-Party Services</h2>
            <p>Our platform may integrate with third-party services, including:</p>
            <ul>
              <li><strong>Payment Processors:</strong> Stripe for secure payment processing</li>
              <li><strong>Cloud Storage:</strong> For secure photo and file storage</li>
              <li><strong>Analytics:</strong> To understand platform usage</li>
              <li><strong>Email Services:</strong> For transactional and marketing emails</li>
            </ul>
            <p>
              These third parties have their own privacy policies, and we encourage you to review them.
            </p>
          </section>

          <section>
            <h2>10. Children's Privacy</h2>
            <p>
              PhotoDeck is not intended for children under 16 years of age. We do not knowingly collect personal
              information from children. If you believe we have collected information from a child, please contact
              us immediately.
            </p>
          </section>

          <section>
            <h2>11. International Data Transfers</h2>
            <p>
              Your information may be transferred to and processed in countries other than your country of residence.
              These countries may have different data protection laws. We ensure appropriate safeguards are in place
              for such transfers.
            </p>
          </section>

          <section>
            <h2>12. Changes to This Privacy Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the
              new Privacy Policy on this page and updating the "Last updated" date. Continued use of the platform
              after changes constitutes acceptance of the updated policy.
            </p>
          </section>

          <section>
            <h2>13. Contact Us</h2>
            <p>If you have questions or concerns about this Privacy Policy, please contact us:</p>
            <div class="contact-info">
              <p><strong>PhotoDeck</strong></p>
              <p>Email: privacy&#64;photodeck.us</p>
              <p>Support: support&#64;photodeck.us</p>
            </div>
          </section>
        </main>

        <footer class="privacy-footer">
          <a routerLink="/" class="btn-back">Return to PhotoDeck</a>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .privacy-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0a19 0%, #1a0a2e 50%, #0f0a19 100%);
      color: #e6d7ff;
      padding: 2rem 1rem;
    }

    .privacy-container {
      max-width: 900px;
      margin: 5rem auto;
    }

    .privacy-header {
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

    .privacy-content {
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

    .privacy-footer {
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
      .privacy-page {
        padding: 1rem;
      }

      .privacy-header h1 {
        font-size: 2rem;
      }

      .privacy-content {
        padding: 1.5rem;

        h2 {
          font-size: 1.3rem;
        }
      }
    }
  `]
})
export class PrivacyPolicyComponent {}
