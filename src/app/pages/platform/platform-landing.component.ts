import { Component, ChangeDetectionStrategy, inject, signal, OnInit, OnDestroy, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlatformInquiryService } from '../../services/platform-inquiry.service';
import { AuthService } from '../../services/auth.service';
import { InquiryInterest } from '../../models/platform-inquiry.model';

@Component({
  selector: 'app-platform-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './platform-landing.component.html',
  styleUrl: './platform-landing.component.scss'
})
export class PlatformLandingComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private inquiryService = inject(PlatformInquiryService);
  private elementRef = inject(ElementRef);
  authService = inject(AuthService);
  private observer: IntersectionObserver | null = null;

  // User menu state
  userMenuOpen = signal(false);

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

  // Pricing tiers - keep in sync with payment.model.ts
  pricingTiers = [
    {
      name: 'Basic',
      price: 9,
      description: 'Perfect for getting started',
      features: [
        '5 Client Galleries',
        '2 GB Storage',
        '3 Custom Pages',
        'Subdomain (you.photodeck.us)'
      ],
      notIncluded: [
        'Custom Domain',
        'Analytics Dashboard',
        'Promotions & Discounts',
        'Lightroom Integration',
        'Instagram Integration',
        'Priority Support'
      ],
      cta: 'Start Free Trial',
      popular: false
    },
    {
      name: 'Premium',
      price: 19,
      description: 'Most popular for professionals',
      features: [
        '25 Client Galleries',
        '15 GB Storage',
        '15 Custom Pages',
        'Analytics Dashboard',
        'Custom Domain',
        'Promotions & Discounts',
        'Lightroom Integration'
      ],
      notIncluded: [
        'Instagram Integration',
        'Priority Support'
      ],
      cta: 'Start Free Trial',
      popular: true
    },
    {
      name: 'Enterprise',
      price: 29,
      description: 'For established studios',
      features: [
        '100 Client Galleries',
        '50 GB Storage',
        '50 Custom Pages',
        'Advanced Analytics',
        'Custom Domain',
        'Promotions & Discounts',
        'Lightroom Integration',
        'Instagram Integration',
        'Priority Support'
      ],
      notIncluded: [],
      cta: 'Start Free Trial',
      popular: false
    }
  ];

  // Features list - showcase features with visual mockups
  features = [
    {
      icon: 'photo_library',
      title: 'Client Gallery Experience',
      subtitle: 'Deliver photos beautifully',
      description: 'Create password-protected galleries with elegant layouts. Clients can view, favorite, and download their photos with ease.',
      highlights: ['Password protection', 'Download options', 'Favorites & proofing', 'Mobile optimized'],
      visual: 'gallery'
    },
    {
      icon: 'brush',
      title: 'Brand Customization',
      subtitle: 'Your brand, your way',
      description: 'Customize every detail to match your brand identity. Colors, fonts, logos, and layouts — all without touching code.',
      highlights: ['Custom colors & fonts', 'Logo placement', 'Layout options', 'Theme presets'],
      visual: 'theme'
    },
    {
      icon: 'dns',
      title: 'Professional Domains',
      subtitle: 'yourname.com',
      description: 'Connect your own domain with automatic SSL certificates. Present a professional image to every client.',
      highlights: ['Custom domains', 'Free SSL certificates', 'DNS management', 'Email forwarding'],
      visual: 'domain'
    },
    {
      icon: 'insights',
      title: 'Business Analytics',
      subtitle: 'Data-driven decisions',
      description: 'Understand your business with detailed analytics. Track views, engagement, and growth over time.',
      highlights: ['Gallery analytics', 'Visitor tracking', 'Engagement metrics', 'Growth reports'],
      visual: 'analytics'
    },
    {
      icon: 'sell',
      title: 'Marketing Tools',
      subtitle: 'Grow your business',
      description: 'Create promotions, discount codes, and special offers to attract new clients and reward loyal ones.',
      highlights: ['Promo codes', 'Seasonal offers', 'Client rewards', 'Booking incentives'],
      visual: 'marketing'
    },
    {
      icon: 'dashboard_customize',
      title: 'Page Builder',
      subtitle: 'Build anything',
      description: 'Create custom pages for your portfolio, about section, pricing, and more with our intuitive drag-and-drop builder.',
      highlights: ['Drag & drop editor', 'Pre-built sections', 'Responsive design', 'SEO optimized'],
      visual: 'builder'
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

  scrollToSection(sectionId: string): void {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  scrollToContact(): void {
    this.scrollToSection('contact');
  }

  scrollToPricing(): void {
    this.scrollToSection('pricing');
  }

  /**
   * Convert tier name to URL-friendly slug
   */
  getTierSlug(tierName: string): string {
    return tierName.toLowerCase();
  }

  ngOnInit(): void {
    this.setupParallaxObserver();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.updateParallax();
  }

  private setupParallaxObserver(): void {
    const options = {
      root: null,
      rootMargin: '0px',
      threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]
    };

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const element = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          element.classList.add('in-view');
          element.style.setProperty('--visibility', entry.intersectionRatio.toString());
        } else {
          element.classList.remove('in-view');
        }
      });
    }, options);

    // Observe all parallax sections after a short delay to ensure DOM is ready
    setTimeout(() => {
      const sections = this.elementRef.nativeElement.querySelectorAll('.parallax-section');
      sections.forEach((section: Element) => this.observer?.observe(section));
    }, 100);
  }

  private updateParallax(): void {
    const scrollY = window.scrollY;
    const parallaxElements = this.elementRef.nativeElement.querySelectorAll('.parallax-bg');

    parallaxElements.forEach((element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      const speed = parseFloat(element.dataset['speed'] || '0.5');
      const yPos = -(rect.top * speed);
      element.style.transform = `translateY(${yPos}px)`;
    });
  }

  // User menu methods
  toggleUserMenu(): void {
    this.userMenuOpen.update(v => !v);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  getUserRoleLabel(): string {
    const role = this.authService.userProfile()?.role;
    if (role === 'super-admin') return 'Super Administrator';
    if (role === 'tenant-admin') return 'Tenant Administrator';
    return 'User';
  }

  async signOut(): Promise<void> {
    try {
      await this.authService.signOut();
      this.closeUserMenu();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  }
}
