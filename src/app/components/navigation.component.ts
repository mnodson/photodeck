import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AnalyticsService } from '../services/analytics.service';
import { AuthService } from '../services/auth.service';
import { TenantService } from '../services/tenant.service';
import { TenantLogoComponent } from './tenant-logo.component';

@Component({
  selector: 'app-navigation',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule, TenantLogoComponent],
  template: `
    <!-- Platform Tenant: Minimal floating nav -->
    @if (tenantService.isPlatformTenant()) {
      <nav class="platform-nav">
        <div class="platform-nav-brand">
          <a routerLink="/" class="brand-link">
            <svg class="brand-icon" viewBox="0 0 44 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <!-- Back card -->
              <rect x="0" y="8" width="28" height="20" rx="2" fill="rgba(99, 102, 241, 0.25)" stroke="rgba(129, 140, 248, 0.4)" stroke-width="1.5"/>
              <!-- Middle card -->
              <rect x="6" y="4" width="28" height="20" rx="2" fill="rgba(99, 102, 241, 0.45)" stroke="rgba(129, 140, 248, 0.6)" stroke-width="1.5"/>
              <!-- Top card (main photo) -->
              <rect x="12" y="0" width="28" height="20" rx="2" fill="rgba(79, 70, 229, 0.8)" stroke="#818cf8" stroke-width="1.5"/>
              <!-- Photo content: landscape scene -->
              <rect x="14" y="2" width="24" height="16" rx="1" fill="rgba(15, 23, 42, 0.6)"/>
              <!-- Mountain silhouette -->
              <path d="M14 16 L22 8 L28 12 L34 6 L38 10 L38 18 L14 18 Z" fill="rgba(129, 140, 248, 0.5)"/>
              <!-- Sun -->
              <circle cx="33" cy="6" r="2.5" fill="#e0e7ff"/>
              <circle cx="33" cy="6" r="3.5" fill="none" stroke="rgba(199, 210, 254, 0.5)" stroke-width="1"/>
            </svg>
            <span class="brand-text">PhotoDeck</span>
          </a>
        </div>
        <div class="platform-nav-actions">
          @if (!authService.isAuthenticated()) {
            <a routerLink="/login" class="platform-login-btn">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                <polyline points="10 17 15 12 10 7"></polyline>
                <line x1="15" y1="12" x2="3" y2="12"></line>
              </svg>
              <span>Login</span>
            </a>
          } @else {
            @if (authService.isSuperAdmin()) {
              <a routerLink="/super-admin" class="platform-admin-btn" title="Super Admin">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                  <path d="M2 17l10 5 10-5"></path>
                  <path d="M2 12l10 5 10-5"></path>
                </svg>
                <span>Super Admin</span>
              </a>
            }
            <div class="platform-user-menu" (click)="toggleUserMenu()" [class.active]="userMenuOpen">
              <div class="platform-avatar">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              @if (userMenuOpen) {
                <div class="platform-dropdown" (click)="$event.stopPropagation()">
                  <div class="dropdown-header">
                    <div class="user-email">{{ authService.currentUser()?.email }}</div>
                    <div class="user-role">{{ getUserRoleLabel() }}</div>
                  </div>
                  <div class="dropdown-divider"></div>
                  <button class="dropdown-item sign-out" (click)="signOut()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                      <polyline points="16 17 21 12 16 7"></polyline>
                      <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              }
            </div>
          }
        </div>
      </nav>
    } @else {
    <!-- Regular Tenant Navigation -->
    <nav class="navigation">
      <div class="nav-container">
        <!-- Left Section: Tenant Indicator -->
        <div class="nav-left">
          @if (authService.isSuperAdmin() && tenantService.currentTenant()) {
            <div class="tenant-indicator" [title]="'Viewing: ' + tenantService.currentTenant()!.businessName">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              </svg>
              <span class="tenant-name">{{ tenantService.currentTenant()!.businessName }}</span>
              <span class="tenant-badge">TENANT</span>
            </div>
          }
        </div>

        <!-- Center Section: Nav Links -->
        <div class="nav-center">
          <ul class="nav-links">
            <li><a routerLink="/home" routerLinkActive="active" (click)="trackNavClick('home')">Home</a></li>
            <li><a routerLink="/about" routerLinkActive="active" (click)="trackNavClick('about')">About</a></li>
            <li><a routerLink="/gallery" routerLinkActive="active" (click)="trackNavClick('gallery')">Gallery</a></li>
            <li><a routerLink="/packages" routerLinkActive="active" (click)="trackNavClick('packages')">Packages</a></li>
            <li><a routerLink="/contact" routerLinkActive="active" (click)="trackNavClick('contact')" class="contact-link">Contact</a></li>
          </ul>
        </div>

        <!-- Right Section: Admin Buttons & User Menu -->
        <div class="nav-right">
          @if (!authService.isAuthenticated()) {
            <a routerLink="/login" class="login-link" (click)="trackNavClick('login')">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                <polyline points="10 17 15 12 10 7"></polyline>
                <line x1="15" y1="12" x2="3" y2="12"></line>
              </svg>
              <span>Login</span>
            </a>
          }
          @if (authService.isAuthenticated()) {
            <a routerLink="/analytics-dashboard" routerLinkActive="active" class="admin-link" title="Admin Access - Restricted" (click)="trackNavClick('admin')">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </a>
            @if (authService.isSuperAdmin()) {
              <a routerLink="/super-admin" routerLinkActive="active" class="super-admin-link" title="Super Admin Dashboard" (click)="trackNavClick('super-admin')">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                  <path d="M2 17l10 5 10-5"></path>
                  <path d="M2 12l10 5 10-5"></path>
                </svg>
              </a>
            }
            <div class="user-menu" (click)="toggleUserMenu()" [class.active]="userMenuOpen">
              <div class="user-avatar">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              @if (userMenuOpen) {
                <div class="user-dropdown" (click)="$event.stopPropagation()">
                  <div class="user-info">
                    <div class="user-email">{{ authService.currentUser()?.email }}</div>
                    <div class="user-role">{{ getUserRoleLabel() }}</div>
                  </div>
                  <div class="dropdown-divider"></div>
                  <a routerLink="/tenant-settings" class="dropdown-item" (click)="closeUserMenu()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="3"></circle>
                      <path d="M12 1v6m0 6v6m5.656-14.656l-4.243 4.243m-4.242 4.243l-4.243 4.243m14.656 0l-4.243-4.243m-4.242-4.243L5.344 5.344"></path>
                    </svg>
                    <span>Settings</span>
                  </a>
                  <a routerLink="/support" class="dropdown-item" (click)="closeUserMenu()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                      <line x1="12" y1="17" x2="12.01" y2="17"></line>
                    </svg>
                    <span>Support</span>
                  </a>
                  <a routerLink="/billing-admin" class="dropdown-item" (click)="closeUserMenu()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                      <line x1="1" y1="10" x2="23" y2="10"></line>
                    </svg>
                    <span>Billing</span>
                  </a>
                  <div class="dropdown-divider"></div>
                  <button class="dropdown-item sign-out" (click)="signOut()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                      <polyline points="16 17 21 12 16 7"></polyline>
                      <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              }
            </div>
          }
          <div class="mobile-menu-toggle" (click)="toggleMobileMenu()">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
      <div class="mobile-nav" [class.active]="mobileMenuOpen">
        <div class="mobile-nav-header">
          <app-tenant-logo logoClass="mobile-logo"></app-tenant-logo>
          <button class="close-menu" (click)="closeMobileMenu()">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <nav class="mobile-nav-links">
          <a routerLink="/home" (click)="trackMobileNavClick('home')" class="mobile-nav-item">
            <div class="nav-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
              </svg>
            </div>
            <div class="nav-content">
              <span class="nav-label">Home</span>
              <span class="nav-description">Welcome & Portfolio</span>
            </div>
            <div class="nav-arrow">›</div>
          </a>

          <a routerLink="/about" (click)="trackMobileNavClick('about')" class="mobile-nav-item">
            <div class="nav-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
            </div>
            <div class="nav-content">
              <span class="nav-label">About</span>
              <span class="nav-description">Meet the Artist</span>
            </div>
            <div class="nav-arrow">›</div>
          </a>

          <a routerLink="/gallery" (click)="trackMobileNavClick('gallery')" class="mobile-nav-item">
            <div class="nav-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
            </div>
            <div class="nav-content">
              <span class="nav-label">Gallery</span>
              <span class="nav-description">View Our Work</span>
            </div>
            <div class="nav-arrow">›</div>
          </a>

          <a routerLink="/packages" (click)="trackMobileNavClick('packages')" class="mobile-nav-item">
            <div class="nav-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                <line x1="7" y1="7" x2="7.01" y2="7"></line>
              </svg>
            </div>
            <div class="nav-content">
              <span class="nav-label">Packages</span>
              <span class="nav-description">Pricing & Sessions</span>
            </div>
            <div class="nav-arrow">›</div>
          </a>

          <a routerLink="/contact" (click)="trackMobileNavClick('contact')" class="mobile-nav-item">
            <div class="nav-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
            </div>
            <div class="nav-content">
              <span class="nav-label">Contact</span>
              <span class="nav-description">Get in Touch</span>
            </div>
            <div class="nav-arrow">›</div>
          </a>
        </nav>

        <div class="mobile-nav-footer">
          @if (authService.isAuthenticated()) {
            <div class="user-info-mobile">
              <div class="user-avatar-mobile">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              <div class="user-details-mobile">
                <div class="user-email-mobile">{{ authService.currentUser()?.email }}</div>
                <div class="user-role-mobile">{{ getUserRoleLabel() }}</div>
              </div>
            </div>

            @if (authService.isSuperAdmin() && tenantService.currentTenant()) {
              <div class="tenant-indicator-mobile">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                </svg>
                <div class="tenant-info">
                  <span class="label">Viewing Tenant:</span>
                  <span class="name">{{ tenantService.currentTenant()!.businessName }}</span>
                </div>
              </div>
            }

            <a routerLink="/analytics-dashboard" (click)="trackMobileNavClick('admin')" class="admin-link-mobile">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <span>Admin Portal</span>
            </a>

            @if (authService.isSuperAdmin()) {
              <a routerLink="/super-admin" (click)="trackMobileNavClick('super-admin')" class="super-admin-link-mobile">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                  <path d="M2 17l10 5 10-5"></path>
                  <path d="M2 12l10 5 10-5"></path>
                </svg>
                <span>Super Admin</span>
              </a>
            }

            <a routerLink="/tenant-settings" (click)="trackMobileNavClick('settings')" class="settings-link-mobile">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M12 1v6m0 6v6m5.656-14.656l-4.243 4.243m-4.242 4.243l-4.243 4.243m14.656 0l-4.243-4.243m-4.242-4.243L5.344 5.344"></path>
              </svg>
              <span>Account Settings</span>
            </a>

            <a routerLink="/support" (click)="trackMobileNavClick('support')" class="support-link-mobile">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              <span>Support</span>
            </a>

            <button (click)="signOut()" class="sign-out-mobile">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span>Sign Out</span>
            </button>
          } @else {
            <a routerLink="/login" (click)="trackMobileNavClick('login')" class="login-link-mobile">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                <polyline points="10 17 15 12 10 7"></polyline>
                <line x1="15" y1="12" x2="3" y2="12"></line>
              </svg>
              <span>Login</span>
            </a>
          }
        </div>
      </div>
    </nav>
    }
  `,
  styleUrls: ['./navigation.component.scss']
})
export class NavigationComponent {
  private analytics = inject(AnalyticsService);
  authService = inject(AuthService);
  tenantService = inject(TenantService);

  mobileMenuOpen = false;
  userMenuOpen = false;

  toggleMobileMenu() {
    this.mobileMenuOpen = !this.mobileMenuOpen;
    this.analytics.trackCustomEvent('mobile_menu_toggle', { open: this.mobileMenuOpen });
  }

  closeMobileMenu() {
    this.mobileMenuOpen = false;
  }

  toggleUserMenu() {
    this.userMenuOpen = !this.userMenuOpen;
    this.analytics.trackCustomEvent('user_menu_toggle', { open: this.userMenuOpen });
  }

  closeUserMenu() {
    this.userMenuOpen = false;
  }

  getUserRoleLabel(): string {
    const role = this.authService.userProfile()?.role;
    if (role === 'super-admin') return 'Super Administrator';
    if (role === 'tenant-admin') return 'Tenant Administrator';
    return 'User';
  }

  async signOut() {
    try {
      await this.authService.signOut();
      this.closeUserMenu();
      this.closeMobileMenu();
      this.analytics.trackCustomEvent('user_signed_out', {});
    } catch (error) {
      console.error('Error signing out:', error);
    }
  }

  trackNavClick(destination: string) {
    this.analytics.trackNavigation(destination);
  }

  trackMobileNavClick(destination: string) {
    this.analytics.trackNavigation(destination);
    this.analytics.trackCustomEvent('mobile_navigation', { destination });
    this.closeMobileMenu();
  }
}