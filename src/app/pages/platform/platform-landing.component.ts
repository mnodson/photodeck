import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlatformInquiryService } from '../../services/platform-inquiry.service';
import { InquiryInterest } from '../../models/platform-inquiry.model';

@Component({
  selector: 'app-platform-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './platform-landing.component.html',
  styleUrl: './platform-landing.component.scss'
})
export class PlatformLandingComponent {
  private fb = inject(FormBuilder);
  private inquiryService = inject(PlatformInquiryService);

  // Contact form
  contactForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    company: [''],
    phone: [''],
    message: ['', [Validators.required, Validators.minLength(10)]],
    interest: ['exploring' as InquiryInterest, Validators.required]
  });

  // Form state
  loading = this.inquiryService.loading;
  error = this.inquiryService.error;
  submitted = this.inquiryService.submitted;

  // FAQ accordion state
  openFaq = signal<number | null>(null);

  // Pricing tiers
  pricingTiers = [
    {
      name: 'Basic',
      price: 19,
      description: 'Perfect for getting started',
      features: [
        '5 Client Galleries',
        '2 GB Storage',
        '3 Custom Pages',
        'Basic Analytics',
        'Subdomain (you.photodeck.us)'
      ],
      notIncluded: [
        'Custom Domain',
        'Promotions & Discounts',
        'Priority Support'
      ],
      cta: 'Get Started',
      popular: false
    },
    {
      name: 'Premium',
      price: 49,
      description: 'Most popular for professionals',
      features: [
        '25 Client Galleries',
        '10 GB Storage',
        '10 Custom Pages',
        'Advanced Analytics',
        'Custom Domain',
        'Promotions & Discounts',
        'Priority Email Support'
      ],
      notIncluded: [
        'White-label Branding'
      ],
      cta: 'Start Free Trial',
      popular: true
    },
    {
      name: 'Enterprise',
      price: 99,
      description: 'For established studios',
      features: [
        '100 Client Galleries',
        '50 GB Storage',
        '50 Custom Pages',
        'Full Analytics Suite',
        'Custom Domain',
        'Promotions & Discounts',
        'White-label Branding',
        'Phone & Chat Support',
        'API Access'
      ],
      notIncluded: [],
      cta: 'Contact Sales',
      popular: false
    }
  ];

  // Features list
  features = [
    {
      icon: 'gallery_thumbnail',
      title: 'Beautiful Client Galleries',
      description: 'Create stunning password-protected galleries for your clients. Easy sharing, downloads, and proofing.'
    },
    {
      icon: 'palette',
      title: 'Customizable Themes',
      description: 'Match your brand with customizable colors, fonts, and layouts. No coding required.'
    },
    {
      icon: 'language',
      title: 'Custom Domains',
      description: 'Use your own domain name with automatic SSL. Professional presence for your business.'
    },
    {
      icon: 'analytics',
      title: 'Built-in Analytics',
      description: 'Track gallery views, popular images, and client engagement with detailed analytics.'
    },
    {
      icon: 'local_offer',
      title: 'Promotions & Discounts',
      description: 'Create promotional codes and discounts to drive bookings and increase revenue.'
    },
    {
      icon: 'web',
      title: 'Custom Pages',
      description: 'Build your complete website with our drag-and-drop page builder. No limitations.'
    }
  ];

  // Testimonials
  testimonials = [
    {
      quote: 'PhotoDeck transformed how I deliver photos to clients. The galleries are beautiful and my clients love the experience.',
      author: 'Sarah Johnson',
      role: 'Wedding Photographer',
      avatar: null
    },
    {
      quote: 'Finally, a platform that understands photographers. Easy to use, professional looking, and my clients are impressed.',
      author: 'Michael Chen',
      role: 'Portrait Photographer',
      avatar: null
    },
    {
      quote: 'The custom domain feature made my business look so much more professional. Worth every penny.',
      author: 'Emily Rodriguez',
      role: 'Event Photographer',
      avatar: null
    }
  ];

  // FAQs
  faqs = [
    {
      question: 'How do I get started with PhotoDeck?',
      answer: 'Simply fill out the contact form below and we\'ll get back to you within 24 hours to set up your account. We\'ll walk you through the entire process.'
    },
    {
      question: 'Can I use my own domain name?',
      answer: 'Yes! Premium and Enterprise plans include custom domain support. You can use your existing domain (like yourname.com) with automatic SSL certificate provisioning.'
    },
    {
      question: 'How do client galleries work?',
      answer: 'You upload photos to a gallery, set a password if desired, and share the link with your client. They can view, favorite, and download images directly.'
    },
    {
      question: 'Is there a free trial?',
      answer: 'Yes, we offer a 14-day free trial on our Premium plan so you can experience all the features before committing.'
    },
    {
      question: 'Can I migrate from another platform?',
      answer: 'Absolutely! We offer migration assistance to help you transfer your existing galleries and content. Contact us for details.'
    },
    {
      question: 'What payment methods do you accept?',
      answer: 'We accept all major credit cards and offer monthly or annual billing. Annual plans come with a 20% discount.'
    }
  ];

  toggleFaq(index: number): void {
    this.openFaq.update(current => current === index ? null : index);
  }

  async submitForm(): Promise<void> {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    const formValue = this.contactForm.value;
    await this.inquiryService.submitInquiry({
      name: formValue.name,
      email: formValue.email,
      company: formValue.company || undefined,
      phone: formValue.phone || undefined,
      message: formValue.message,
      interest: formValue.interest,
      source: 'landing-page'
    });
  }

  resetForm(): void {
    this.contactForm.reset({ interest: 'exploring' });
    this.inquiryService.reset();
  }

  scrollToContact(): void {
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  }

  scrollToPricing(): void {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
  }
}
