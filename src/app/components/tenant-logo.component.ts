import { Component, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TenantService } from '../services/tenant.service';
import { ThemeService } from '../services/theme.service';

/**
 * Displays the tenant's custom logo or business name
 * Supports both light and dark logo variants
 */
@Component({
  selector: 'app-tenant-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (theme()?.logo?.url) {
      <!-- Custom logo image -->
      <img
        [src]="useDarkLogo() && theme()?.logo?.darkUrl ? theme()!.logo!.darkUrl! : theme()!.logo!.url!"
        [alt]="tenant()?.businessName || 'Logo'"
        [style.width.px]="logoWidth() || theme()!.logo!.width || 150"
        [style.height.px]="logoHeight() || theme()!.logo!.height"
        [class]="logoClass()"
        class="tenant-logo" />
    } @else {
      <!-- Fallback to business name text -->
      <h1 [class]="logoClass()" class="tenant-name">
        {{ tenant()?.businessName || 'Photography Studio' }}
      </h1>
    }
  `,
  styles: [`
    .tenant-logo {
      object-fit: contain;
      display: block;
    }

    .tenant-name {
      font-size: 1.5rem;
      margin: 0;
      font-weight: 600;
      background: linear-gradient(135deg, var(--primary-purple), var(--secondary-purple));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
  `]
})
export class TenantLogoComponent {
  private themeService = inject(ThemeService);
  private tenantService = inject(TenantService);

  // Signals from services
  theme = this.themeService.currentTheme;
  tenant = this.tenantService.currentTenant;

  // Input properties for customization
  logoWidth = input<number>();
  logoHeight = input<number>();
  logoClass = input<string>('');
  useDarkLogo = input<boolean>(false);
}
