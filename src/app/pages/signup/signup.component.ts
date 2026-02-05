import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SignupService, SlugAvailabilityResponse } from '../../services/signup.service';
import { SubscriptionTier, PRICING, TIER_INFO } from '../../models/payment.model';
import { BillingInterval } from '../../models/tenant.model';
import { Subject, debounceTime, distinctUntilChanged, takeUntil, switchMap, of } from 'rxjs';

@Component({
  selector: 'app-signup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="signup-page">
      <!-- Header -->
      <header class="signup-header">
        <a routerLink="/" class="brand">
          <svg class="brand-icon" viewBox="0 0 100 80" fill="none">
            <defs>
              <linearGradient id="brandGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#818cf8"/>
                <stop offset="100%" stop-color="#c7d2fe"/>
              </linearGradient>
            </defs>
            <rect x="5" y="10" width="60" height="45" rx="4" stroke="url(#brandGradient)" stroke-width="4" fill="none"/>
            <circle cx="25" cy="28" r="6" fill="url(#brandGradient)"/>
            <path d="M10 45 L25 32 L40 42 L55 28 L60 35 L60 50 L10 50 Z" fill="url(#brandGradient)" opacity="0.7"/>
            <rect x="35" y="25" width="60" height="45" rx="4" stroke="url(#brandGradient)" stroke-width="4" fill="none"/>
            <circle cx="55" cy="43" r="6" fill="url(#brandGradient)"/>
            <path d="M40 60 L55 47 L70 57 L85 43 L90 50 L90 65 L40 65 Z" fill="url(#brandGradient)" opacity="0.7"/>
          </svg>
          <span class="brand-name">PhotoDeck</span>
        </a>
        <a routerLink="/login" class="login-link">Already have an account? Log in</a>
      </header>

      <main class="signup-main">
        <div class="signup-container">
          <!-- Hero Section -->
          <div class="signup-hero">
            <h1>Start Your 14-Day Free Trial</h1>
            <p>Create your photography website in minutes.</p>
          </div>

          <!-- Signup Form -->
          <form [formGroup]="signupForm" (ngSubmit)="submitForm()" class="signup-form">
            <!-- Business Information -->
            <div class="form-section">
              <h2 class="section-title">
                <span class="step-number">1</span>
                Business Information
              </h2>

              <div class="form-group">
                <label for="businessName">Business Name *</label>
                <input
                  id="businessName"
                  type="text"
                  formControlName="businessName"
                  placeholder="e.g., Sarah Johnson Photography"
                  (input)="onBusinessNameChange()"
                  [class.error]="signupForm.get('businessName')?.invalid && signupForm.get('businessName')?.touched">
                @if (signupForm.get('businessName')?.errors?.['required'] && signupForm.get('businessName')?.touched) {
                  <span class="error-message">Business name is required</span>
                }
                @if (signupForm.get('businessName')?.errors?.['minlength'] && signupForm.get('businessName')?.touched) {
                  <span class="error-message">Business name must be at least 2 characters</span>
                }
              </div>

              <!-- Website Address Section -->
              <div class="website-address-section">
                <h3 class="subsection-title">Website Address</h3>

                <!-- Custom Domain (Premium/Enterprise only) -->
                @if (showCustomDomain()) {
                  <div class="form-group">
                    <label for="customDomain">
                      <svg class="label-icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                      </svg>
                      Your Domain
                      <span class="optional-badge">Optional</span>
                    </label>
                    <input
                      id="customDomain"
                      type="text"
                      formControlName="customDomain"
                      placeholder="yourdomain.com"
                      (input)="onCustomDomainChange()"
                      [class.error]="signupForm.get('customDomain')?.invalid && signupForm.get('customDomain')?.touched">
                    <span class="field-hint">Connect your own domain for a professional presence. We'll help you set it up after signup.</span>
                    @if (signupForm.get('customDomain')?.errors?.['pattern'] && signupForm.get('customDomain')?.touched) {
                      <span class="error-message">Please enter a valid domain (e.g., yourdomain.com)</span>
                    }
                  </div>
                }

                <!-- PhotoDeck Subdomain (always shown) -->
                <div class="form-group">
                  <label for="slug">
                    <svg class="label-icon" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
                    </svg>
                    PhotoDeck Address *
                  </label>
                  <div class="slug-input-wrapper">
                    <input
                      id="slug"
                      type="text"
                      formControlName="slug"
                      placeholder="your-business"
                      [class.error]="(signupForm.get('slug')?.invalid || !slugAvailable()) && signupForm.get('slug')?.touched"
                      [class.success]="slugAvailable() && signupForm.get('slug')?.valid && signupForm.get('slug')?.touched">
                    <span class="slug-suffix">.photodeck.us</span>
                    @if (checkingSlug()) {
                      <span class="slug-status checking">
                        <svg class="spinner" viewBox="0 0 24 24">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="31.4" stroke-dashoffset="10"/>
                        </svg>
                      </span>
                    } @else if (slugAvailable() && signupForm.get('slug')?.valid && signupForm.get('slug')?.value) {
                      <span class="slug-status available">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                        </svg>
                      </span>
                    } @else if (!slugAvailable() && signupForm.get('slug')?.touched && signupForm.get('slug')?.value) {
                      <span class="slug-status unavailable">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                        </svg>
                      </span>
                    }
                  </div>
                  @if (showCustomDomain()) {
                    <span class="field-hint">Your free PhotoDeck address. Also serves as a backup if your custom domain isn't configured.</span>
                  } @else {
                    <span class="field-hint">Your free PhotoDeck website address. Upgrade to Premium or Enterprise for a custom domain.</span>
                  }
                  @if (signupForm.get('slug')?.errors?.['required'] && signupForm.get('slug')?.touched) {
                    <span class="error-message">URL is required</span>
                  }
                  @if (signupForm.get('slug')?.errors?.['pattern'] && signupForm.get('slug')?.touched) {
                    <span class="error-message">Only lowercase letters, numbers, and hyphens allowed</span>
                  }
                  @if (signupForm.get('slug')?.errors?.['minlength'] && signupForm.get('slug')?.touched) {
                    <span class="error-message">URL must be at least 3 characters</span>
                  }
                  @if (!slugAvailable() && slugError() && signupForm.get('slug')?.touched) {
                    <span class="error-message">{{ slugError() }}</span>
                  }
                  @if (slugSuggestions().length > 0 && !slugAvailable()) {
                    <div class="slug-suggestions">
                      <span class="suggestion-label">Try:</span>
                      @for (suggestion of slugSuggestions(); track suggestion) {
                        <button type="button" class="suggestion-btn" (click)="useSuggestion(suggestion)">
                          {{ suggestion }}
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>

            <!-- Owner Information -->
            <div class="form-section">
              <h2 class="section-title">
                <span class="step-number">2</span>
                Your Information
              </h2>

              <div class="form-row">
                <div class="form-group">
                  <label for="ownerName">Your Name *</label>
                  <input
                    id="ownerName"
                    type="text"
                    formControlName="ownerName"
                    placeholder="Full name"
                    [class.error]="signupForm.get('ownerName')?.invalid && signupForm.get('ownerName')?.touched">
                  @if (signupForm.get('ownerName')?.errors?.['required'] && signupForm.get('ownerName')?.touched) {
                    <span class="error-message">Name is required</span>
                  }
                </div>

                <div class="form-group">
                  <label for="ownerEmail">Email Address *</label>
                  <input
                    id="ownerEmail"
                    type="email"
                    formControlName="ownerEmail"
                    placeholder="you@example.com"
                    [class.error]="signupForm.get('ownerEmail')?.invalid && signupForm.get('ownerEmail')?.touched">
                  @if (signupForm.get('ownerEmail')?.errors?.['required'] && signupForm.get('ownerEmail')?.touched) {
                    <span class="error-message">Email is required</span>
                  }
                  @if (signupForm.get('ownerEmail')?.errors?.['email'] && signupForm.get('ownerEmail')?.touched) {
                    <span class="error-message">Please enter a valid email</span>
                  }
                </div>
              </div>
            </div>

            <!-- Plan Selection -->
            <div class="form-section">
              <h2 class="section-title">
                <span class="step-number">3</span>
                Choose Your Plan
              </h2>

              <!-- Billing Toggle -->
              <div class="billing-toggle">
                <button
                  type="button"
                  class="toggle-btn"
                  [class.active]="billingInterval() === 'month'"
                  (click)="setBillingInterval('month')">
                  Monthly
                </button>
                <button
                  type="button"
                  class="toggle-btn"
                  [class.active]="billingInterval() === 'year'"
                  (click)="setBillingInterval('year')">
                  Yearly
                  <span class="save-badge">Save 20%</span>
                </button>
              </div>

              <!-- Tier Cards -->
              <div class="tier-cards">
                @for (tier of tiers; track tier.id) {
                  <button
                    type="button"
                    class="tier-card"
                    [class.selected]="selectedTier() === tier.id"
                    [class.popular]="tier.popular"
                    (click)="selectTier(tier.id)">
                    @if (tier.popular) {
                      <span class="popular-badge">Most Popular</span>
                    }
                    <h3 class="tier-name">{{ tier.name }}</h3>
                    <div class="tier-price">
                      <span class="price-amount">{{ getDisplayPrice(tier.id) }}</span>
                      <span class="price-period">/{{ billingInterval() === 'month' ? 'mo' : 'yr' }}</span>
                    </div>
                    @if (billingInterval() === 'year') {
                      <div class="price-monthly">Billed annually (save 20%)</div>
                    }
                    <p class="tier-description">{{ tier.description }}</p>
                    <ul class="tier-features">
                      @for (feature of tier.features; track feature) {
                        <li [class.instagram-feature]="feature === 'Instagram integration'">
                          @if (feature === 'Instagram integration') {
                            <svg class="instagram-icon" viewBox="0 0 24 24" fill="url(#instagramGradient)">
                              <defs>
                                <linearGradient id="instagramGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                                  <stop offset="0%" stop-color="#FFDC80"/>
                                  <stop offset="25%" stop-color="#F77737"/>
                                  <stop offset="50%" stop-color="#E1306C"/>
                                  <stop offset="75%" stop-color="#C13584"/>
                                  <stop offset="100%" stop-color="#833AB4"/>
                                </linearGradient>
                              </defs>
                              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                            </svg>
                          } @else {
                            <svg viewBox="0 0 24 24" fill="currentColor">
                              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                            </svg>
                          }
                          {{ feature }}
                        </li>
                      }
                    </ul>
                    <div class="tier-select">
                      @if (selectedTier() === tier.id) {
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                        </svg>
                        Selected
                      } @else {
                        Select Plan
                      }
                    </div>
                  </button>
                }
              </div>
            </div>

            <!-- Terms and Submit -->
            <div class="form-section submit-section">
              <label class="checkbox-label">
                <input type="checkbox" formControlName="termsAccepted">
                <span class="checkbox-text">
                  I agree to the
                  <a routerLink="/terms" target="_blank">Terms of Service</a>
                  and
                  <a routerLink="/privacy" target="_blank">Privacy Policy</a>
                </span>
              </label>
              @if (signupForm.get('termsAccepted')?.errors?.['requiredTrue'] && signupForm.get('termsAccepted')?.touched) {
                <span class="error-message">You must accept the terms to continue</span>
              }

              @if (signupService.error()) {
                <div class="form-error">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                  </svg>
                  {{ signupService.error() }}
                </div>
              }

              <button
                type="submit"
                class="submit-btn"
                [disabled]="signupForm.invalid || !slugAvailable() || signupService.loading()">
                @if (signupService.loading()) {
                  <svg class="spinner" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="31.4" stroke-dashoffset="10"/>
                  </svg>
                  Processing...
                } @else {
                  Start Free Trial
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/>
                  </svg>
                }
              </button>

              <p class="trial-note">
                14-day free trial.
                <br>
                Cancel anytime before trial ends.
              </p>
            </div>
          </form>
        </div>
      </main>
    </div>
  `,
  styles: [`
    // Variables
    $primary: #6366f1;
    $primary-dark: #4f46e5;
    $primary-light: #818cf8;
    $bg-dark: #0f172a;
    $bg-surface: #1e293b;
    $bg-surface-alt: #334155;
    $text-light: #f1f5f9;
    $text-muted: #94a3b8;
    $success: #10b981;
    $error: #ef4444;

    .signup-page {
      min-height: 100vh;
      background: linear-gradient(135deg, $bg-dark 0%, darken($bg-dark, 3%) 100%);
      color: $text-light;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .signup-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 2rem;
      border-bottom: 1px solid rgba($primary-light, 0.1);

      .brand {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        text-decoration: none;

        .brand-icon {
          width: 40px;
          height: 32px;
        }

        .brand-name {
          font-size: 1.25rem;
          font-weight: 700;
          background: linear-gradient(135deg, $primary-light, #c7d2fe);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
      }

      .login-link {
        color: $text-muted;
        text-decoration: none;
        font-size: 0.875rem;

        &:hover {
          color: $primary-light;
        }
      }
    }

    .signup-main {
      padding: 2rem 1rem 4rem;
    }

    .signup-container {
      max-width: 900px;
      margin: 0 auto;
    }

    .signup-hero {
      text-align: center;
      margin-bottom: 3rem;

      h1 {
        font-size: 2.5rem;
        font-weight: 700;
        margin-bottom: 0.75rem;
        background: linear-gradient(135deg, $text-light 0%, $text-muted 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;

        @media (max-width: 768px) {
          font-size: 1.75rem;
        }
      }

      p {
        color: $text-muted;
        font-size: 1.125rem;
      }
    }

    .signup-form {
      background: $bg-surface;
      border-radius: 16px;
      border: 1px solid rgba($primary, 0.15);
      overflow: hidden;
    }

    .form-section {
      padding: 2rem;
      border-bottom: 1px solid rgba($primary, 0.1);

      &:last-child {
        border-bottom: none;
      }

      &.submit-section {
        background: rgba($bg-dark, 0.5);
        text-align: center;
      }
    }

    .section-title {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      font-size: 1.125rem;
      font-weight: 600;
      margin-bottom: 1.5rem;

      .step-number {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(135deg, $primary, $primary-dark);
        border-radius: 50%;
        font-size: 0.875rem;
        font-weight: 700;
      }
    }

    .form-group {
      margin-bottom: 1.25rem;

      label {
        display: block;
        font-size: 0.875rem;
        font-weight: 500;
        color: $text-muted;
        margin-bottom: 0.5rem;
      }

      input[type="text"],
      input[type="email"] {
        width: 100%;
        padding: 0.875rem 1rem;
        background: rgba($bg-dark, 0.5);
        border: 1px solid rgba($primary, 0.2);
        border-radius: 8px;
        color: $text-light;
        font-size: 1rem;
        transition: all 0.2s ease;

        &::placeholder {
          color: rgba($text-muted, 0.5);
        }

        &:focus {
          outline: none;
          border-color: $primary;
          box-shadow: 0 0 0 3px rgba($primary, 0.15);
        }

        &.error {
          border-color: $error;
        }

        &.success {
          border-color: $success;
        }
      }

      .error-message {
        display: block;
        color: $error;
        font-size: 0.8rem;
        margin-top: 0.375rem;
      }
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;

      @media (max-width: 600px) {
        grid-template-columns: 1fr;
      }
    }

    .slug-input-wrapper {
      position: relative;
      display: flex;
      align-items: center;

      input {
        padding-right: 180px;
      }

      .slug-suffix {
        position: absolute;
        right: 45px;
        color: $text-muted;
        font-size: 0.875rem;
        pointer-events: none;
      }

      .slug-status {
        position: absolute;
        right: 12px;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;

        &.checking svg {
          width: 18px;
          height: 18px;
          color: $text-muted;
          animation: spin 1s linear infinite;
        }

        &.available svg {
          width: 20px;
          height: 20px;
          color: $success;
        }

        &.unavailable svg {
          width: 20px;
          height: 20px;
          color: $error;
        }
      }
    }

    .slug-suggestions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.5rem;

      .suggestion-label {
        font-size: 0.8rem;
        color: $text-muted;
      }

      .suggestion-btn {
        padding: 0.25rem 0.75rem;
        background: rgba($primary, 0.15);
        border: 1px solid rgba($primary, 0.3);
        border-radius: 4px;
        color: $primary-light;
        font-size: 0.8rem;
        cursor: pointer;
        transition: all 0.2s ease;

        &:hover {
          background: rgba($primary, 0.25);
          border-color: $primary;
        }
      }
    }

    .billing-toggle {
      display: flex;
      justify-content: center;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
      padding: 0.25rem;
      background: rgba($bg-dark, 0.5);
      border-radius: 10px;
      width: fit-content;
      margin-left: auto;
      margin-right: auto;

      .toggle-btn {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.625rem 1.25rem;
        background: transparent;
        border: none;
        border-radius: 8px;
        color: $text-muted;
        font-size: 0.875rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;

        &.active {
          background: $primary;
          color: white;
        }

        .save-badge {
          padding: 0.125rem 0.5rem;
          background: $success;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 600;
          color: white;
        }
      }
    }

    .tier-cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;

      @media (max-width: 800px) {
        grid-template-columns: 1fr;
      }
    }

    .tier-card {
      position: relative;
      display: flex;
      flex-direction: column;
      padding: 1.5rem;
      background: rgba($bg-dark, 0.5);
      border: 2px solid rgba($primary, 0.15);
      border-radius: 12px;
      text-align: left;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: rgba($primary, 0.4);
      }

      &.selected {
        border-color: $primary;
        background: rgba($primary, 0.1);
      }

      &.popular {
        border-color: rgba($primary, 0.4);

        .popular-badge {
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          padding: 0.25rem 0.75rem;
          background: linear-gradient(135deg, $primary, $primary-dark);
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          white-space: nowrap;
        }
      }

      .tier-name {
        font-size: 1.125rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
      }

      .tier-price {
        display: flex;
        align-items: baseline;
        gap: 0.25rem;
        margin-bottom: 0.25rem;

        .price-amount {
          font-size: 2rem;
          font-weight: 700;
          color: $text-light;
        }

        .price-period {
          color: $text-muted;
          font-size: 0.875rem;
        }
      }

      .price-monthly {
        font-size: 0.75rem;
        color: $text-muted;
        margin-bottom: 0.75rem;
      }

      .tier-description {
        font-size: 0.8rem;
        color: $text-muted;
        margin-bottom: 1rem;
      }

      .tier-features {
        list-style: none;
        padding: 0;
        margin: 0;
        flex: 1;

        li {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.8rem;
          color: $text-muted;
          margin-bottom: 0.5rem;

          svg {
            width: 16px;
            height: 16px;
            color: $success;
            flex-shrink: 0;
          }

          &.instagram-feature {
            color: $text-light;
            font-weight: 500;

            .instagram-icon {
              width: 16px;
              height: 16px;
            }
          }
        }
      }

      .tier-select {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        padding: 0.625rem;
        min-height: 42px;
        background: rgba($primary, 0.15);
        border-radius: 6px;
        font-size: 0.875rem;
        font-weight: 500;
        color: $primary-light;
        margin-top: 1rem;

        svg {
          width: 18px;
          height: 18px;
        }
      }
    }

    .website-address-section {
      margin-top: 1.5rem;
      padding: 1.25rem;
      background: rgba($bg-dark, 0.3);
      border-radius: 10px;
      border: 1px solid rgba($primary, 0.1);

      .subsection-title {
        font-size: 0.9rem;
        font-weight: 600;
        color: $text-light;
        margin-bottom: 1rem;
        display: flex;
        align-items: center;
        gap: 0.5rem;

        &::before {
          content: '';
          width: 3px;
          height: 14px;
          background: linear-gradient(135deg, $primary, $primary-light);
          border-radius: 2px;
        }
      }

      .form-group {
        margin-bottom: 1rem;

        &:last-child {
          margin-bottom: 0;
        }

        label {
          display: flex;
          align-items: center;
          gap: 0.5rem;

          .label-icon {
            width: 16px;
            height: 16px;
            color: $primary-light;
          }
        }
      }

      .optional-badge {
        padding: 0.125rem 0.5rem;
        background: rgba($primary, 0.15);
        border-radius: 4px;
        font-size: 0.65rem;
        font-weight: 500;
        color: $primary-light;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-left: auto;
      }

      .field-hint {
        display: block;
        font-size: 0.75rem;
        color: $text-muted;
        margin-top: 0.375rem;
        line-height: 1.4;
      }
    }

    .checkbox-label {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      justify-content: center;
      margin-bottom: 1rem;
      cursor: pointer;

      input[type="checkbox"] {
        width: 18px;
        height: 18px;
        margin-top: 2px;
        cursor: pointer;
      }

      .checkbox-text {
        font-size: 0.875rem;
        color: $text-muted;
        text-align: left;

        a {
          color: $primary-light;
          text-decoration: none;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }

    .form-error {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      background: rgba($error, 0.15);
      border: 1px solid rgba($error, 0.3);
      border-radius: 8px;
      color: $error;
      font-size: 0.875rem;
      margin-bottom: 1rem;

      svg {
        width: 20px;
        height: 20px;
        flex-shrink: 0;
      }
    }

    .submit-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      width: 100%;
      max-width: 320px;
      padding: 1rem 2rem;
      background: linear-gradient(135deg, $primary, $primary-dark);
      border: none;
      border-radius: 10px;
      color: white;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba($primary, 0.4);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      svg:not(.spinner) {
        width: 20px;
        height: 20px;
      }

      .spinner {
        width: 20px;
        height: 20px;
        animation: spin 1s linear infinite;
      }
    }

    .trial-note {
      margin-top: 1rem;
      font-size: 0.8rem;
      color: $text-muted;
      line-height: 1.5;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  `]
})
export class SignupComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  signupService = inject(SignupService);

  private destroy$ = new Subject<void>();
  private slugCheck$ = new Subject<string>();

  // Form state
  signupForm: FormGroup = this.fb.group({
    businessName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/), Validators.minLength(3), Validators.maxLength(50)]],
    ownerName: ['', [Validators.required, Validators.minLength(2)]],
    ownerEmail: ['', [Validators.required, Validators.email]],
    customDomain: ['', [Validators.pattern(/^(?!https?:\/\/)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i)]],
    termsAccepted: [false, Validators.requiredTrue],
  });

  // Computed: show custom domain field for premium and enterprise tiers
  showCustomDomain = computed(() => ['premium', 'enterprise'].includes(this.selectedTier()));

  // Slug availability state
  checkingSlug = signal(false);
  slugAvailable = signal(true);
  slugError = signal<string | null>(null);
  slugSuggestions = signal<string[]>([]);

  // Billing state
  billingInterval = signal<BillingInterval>('month');
  selectedTier = signal<SubscriptionTier>('premium');

  // Tier configuration
  tiers: Array<{ id: SubscriptionTier; name: string; description: string; features: string[]; popular: boolean }> = [
    {
      id: 'basic',
      name: TIER_INFO.basic.name,
      description: TIER_INFO.basic.description,
      features: TIER_INFO.basic.features,
      popular: false,
    },
    {
      id: 'premium',
      name: TIER_INFO.premium.name,
      description: TIER_INFO.premium.description,
      features: TIER_INFO.premium.features,
      popular: true,
    },
    {
      id: 'enterprise',
      name: TIER_INFO.enterprise.name,
      description: TIER_INFO.enterprise.description,
      features: TIER_INFO.enterprise.features,
      popular: false,
    },
  ];

  ngOnInit(): void {
    // Check for pre-selected tier from query params
    const tierParam = this.route.snapshot.queryParamMap.get('tier');
    if (tierParam && ['basic', 'premium', 'enterprise'].includes(tierParam)) {
      this.selectedTier.set(tierParam as SubscriptionTier);
    }

    // Setup debounced slug availability check
    this.slugCheck$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$),
      switchMap(slug => {
        if (!slug || slug.length < 3) {
          this.slugAvailable.set(true);
          this.slugError.set(null);
          this.slugSuggestions.set([]);
          return of(null);
        }
        this.checkingSlug.set(true);
        return this.signupService.checkSlugAvailability(slug);
      })
    ).subscribe(result => {
      this.checkingSlug.set(false);
      if (result) {
        this.slugAvailable.set(result.available);
        this.slugError.set(result.reason || null);
        this.slugSuggestions.set(result.suggestions || []);
      }
    });

    // Listen for slug changes
    this.signupForm.get('slug')?.valueChanges.pipe(
      takeUntil(this.destroy$)
    ).subscribe(value => {
      const normalized = value?.toLowerCase().trim() || '';
      if (normalized !== value) {
        this.signupForm.patchValue({ slug: normalized }, { emitEvent: false });
      }
      this.slugCheck$.next(normalized);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onBusinessNameChange(): void {
    const businessName = this.signupForm.get('businessName')?.value || '';
    const currentSlug = this.signupForm.get('slug')?.value || '';

    // Only auto-generate if slug is empty or matches what we would generate from the previous business name
    if (!currentSlug || currentSlug === this.signupService.generateSlug(businessName.slice(0, -1))) {
      const newSlug = this.signupService.generateSlug(businessName);
      this.signupForm.patchValue({ slug: newSlug });
    }
  }

  useSuggestion(slug: string): void {
    this.signupForm.patchValue({ slug });
  }

  onCustomDomainChange(): void {
    const customDomain = this.signupForm.get('customDomain')?.value || '';
    const currentSlug = this.signupForm.get('slug')?.value || '';

    // Extract domain name without TLD for slug suggestion
    // e.g., "www.sarahphotography.com" -> "sarahphotography"
    // e.g., "sarahphotography.co.uk" -> "sarahphotography"
    const domainSlug = this.extractSlugFromDomain(customDomain);

    if (domainSlug) {
      // Auto-populate slug if it's empty or was previously auto-generated from domain
      const previousDomainSlug = this.extractSlugFromDomain(
        customDomain.slice(0, -1) // Previous domain value
      );
      if (!currentSlug || currentSlug === previousDomainSlug) {
        this.signupForm.patchValue({ slug: domainSlug });
      }
    }
  }

  private extractSlugFromDomain(domain: string): string {
    if (!domain) return '';

    // Remove protocol if present
    let cleaned = domain.replace(/^https?:\/\//, '');

    // Remove www. prefix
    cleaned = cleaned.replace(/^www\./, '');

    // Get the first part before any dot (the main domain name)
    const parts = cleaned.split('.');
    if (parts.length > 0) {
      // Use the first part as the slug base
      const slugBase = parts[0];
      // Generate a proper slug from it
      return this.signupService.generateSlug(slugBase);
    }

    return '';
  }

  selectTier(tier: SubscriptionTier): void {
    this.selectedTier.set(tier);
  }

  setBillingInterval(interval: BillingInterval): void {
    this.billingInterval.set(interval);
  }

  getDisplayPrice(tier: SubscriptionTier): string {
    return this.signupService.getDisplayPrice(tier, this.billingInterval());
  }

  getMonthlyEquivalent(tier: SubscriptionTier): string {
    return this.signupService.getMonthlyEquivalent(tier, this.billingInterval());
  }

  submitForm(): void {
    if (this.signupForm.invalid || !this.slugAvailable()) {
      this.signupForm.markAllAsTouched();
      return;
    }

    const formValue = this.signupForm.value;
    const customDomain = formValue.customDomain?.trim().toLowerCase();

    this.signupService.redirectToCheckout({
      businessName: formValue.businessName.trim(),
      slug: formValue.slug.trim().toLowerCase(),
      ownerName: formValue.ownerName.trim(),
      ownerEmail: formValue.ownerEmail.trim().toLowerCase(),
      tier: this.selectedTier(),
      interval: this.billingInterval(),
      ...(customDomain && { customDomain }),
    });
  }
}
