import { Component, computed, inject, signal, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MaintenanceService } from '../../services/maintenance.service';
import { TenantService } from '../../services/tenant.service';

@Component({
  selector: 'app-maintenance',
  imports: [CommonModule],
  templateUrl: './maintenance.component.html',
  styleUrl: './maintenance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MaintenanceComponent {
  private router = inject(Router);
  maintenanceService = inject(MaintenanceService);
  tenantService = inject(TenantService);

  // State signals
  showWeAreBack = signal(false);
  countdown = signal(5);
  progress = signal(0);

  // Computed signals
  config = computed(() => this.maintenanceService.maintenanceConfig());
  businessName = computed(() => this.tenantService.currentTenant()?.businessName || 'PhotoDeck');
  customMessage = computed(() =>
    this.config()?.message || 'We\'re currently performing maintenance to improve your experience. We\'ll be back soon!'
  );

  features = [
    {
      icon: 'speed',
      title: 'Performance Boost',
      description: 'Optimizing gallery loading and image processing for lightning-fast browsing'
    },
    {
      icon: 'security',
      title: 'Enhanced Security',
      description: 'Implementing the latest security updates to keep your photos safe'
    },
    {
      icon: 'auto_awesome',
      title: 'New Features',
      description: 'Adding exciting new tools to help you manage and showcase your work'
    }
  ];

  constructor() {
    // Watch for maintenance mode being disabled
    effect(() => {
      const isMaintenanceMode = this.maintenanceService.isMaintenanceMode();

      // If maintenance was disabled while on this page
      if (!isMaintenanceMode && !this.showWeAreBack()) {
        this.startWeAreBackSequence();
      }
    });
  }

  private startWeAreBackSequence(): void {
    this.showWeAreBack.set(true);

    const totalDuration = 5000; // 5 seconds
    const intervalMs = 50; // Update every 50ms for smooth animation
    const totalSteps = totalDuration / intervalMs;
    let currentStep = 0;

    const interval = setInterval(() => {
      currentStep++;

      // Update progress (0-100)
      const progressPercent = (currentStep / totalSteps) * 100;
      this.progress.set(progressPercent);

      // Update countdown (5, 4, 3, 2, 1)
      const secondsLeft = Math.ceil((totalSteps - currentStep) / (1000 / intervalMs));
      this.countdown.set(Math.max(0, secondsLeft));

      // Redirect when complete
      if (currentStep >= totalSteps) {
        clearInterval(interval);
        this.router.navigate(['/home']);
      }
    }, intervalMs);
  }
}
