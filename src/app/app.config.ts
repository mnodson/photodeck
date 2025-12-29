import { ApplicationConfig, APP_INITIALIZER, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withHashLocation, withRouterConfig, withInMemoryScrolling } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideStorage, getStorage } from '@angular/fire/storage';
import { provideAnalytics, getAnalytics, ScreenTrackingService, UserTrackingService } from '@angular/fire/analytics';
import { provideFunctions, getFunctions } from '@angular/fire/functions';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { TenantService } from './services/tenant.service';
import { ThemeService } from './services/theme.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(),
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideFirestore(() => getFirestore()),
    provideAuth(() => getAuth()),
    provideStorage(() => getStorage()),
    provideFunctions(() => getFunctions()),
    provideAnalytics(() => getAnalytics()),
    ScreenTrackingService,
    UserTrackingService,
    provideAnimations(),
    provideRouter(routes,
      withHashLocation(),
      withRouterConfig({
        onSameUrlNavigation: 'reload'
      }),
      withInMemoryScrolling({
        scrollPositionRestoration: 'top'
      })
    ),
    // Multi-tenant initialization - resolve tenant and load theme before app starts
    {
      provide: APP_INITIALIZER,
      useFactory: (tenantService: TenantService, themeService: ThemeService) => {
        return async () => {
          try {
            console.log('[APP_INITIALIZER] Resolving tenant...');
            const tenant = await tenantService.resolveTenant();
            console.log('[APP_INITIALIZER] Tenant resolved:', tenant.businessName);

            console.log('[APP_INITIALIZER] Loading theme...');
            await themeService.loadThemeForTenant(tenant.id);
            console.log('[APP_INITIALIZER] Theme loaded successfully');
          } catch (error) {
            console.error('[APP_INITIALIZER] Failed to initialize tenant/theme:', error);
            // For development: allow app to continue even if tenant resolution fails
            // In production, you might want to redirect to a tenant selection page
          }
        };
      },
      deps: [TenantService, ThemeService],
      multi: true
    }
  ]
};
