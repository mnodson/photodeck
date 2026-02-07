import { Component, computed, inject, signal, effect, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MaintenanceService } from '../../../services/maintenance.service';
import { AuthService } from '../../../services/auth.service';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-super-admin-maintenance',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './maintenance.component.html',
  styleUrl: './maintenance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SuperAdminMaintenanceComponent {
  private fb = inject(FormBuilder);
  private firestore = inject(Firestore);
  private cdr = inject(ChangeDetectorRef);
  maintenanceService = inject(MaintenanceService);
  authService = inject(AuthService);

  // UI state
  isSaving = signal<boolean>(false);
  saveSuccess = signal<boolean>(false);
  saveError = signal<string | null>(null);

  // Diagnostic info
  diagnosticInfo = signal<{
    uid: string | null;
    email: string | null;
    superAdminDocExists: boolean | null;
    errorDetails: string | null;
  }>({
    uid: null,
    email: null,
    superAdminDocExists: null,
    errorDetails: null
  });

  // Form
  maintenanceForm = this.fb.group({
    enabled: [false],
    message: ['', [Validators.maxLength(500)]]
  });

  // Computed signals
  config = computed(() => this.maintenanceService.maintenanceConfig());
  isEnabled = computed(() => this.maintenanceService.isMaintenanceMode());
  loading = computed(() => this.maintenanceService.loading());

  constructor() {
    // Keep form synchronized with maintenance state in real-time
    effect(() => {
      const currentConfig = this.config();
      const isEnabled = this.isEnabled();

      // Update form to match current state from Firestore
      this.maintenanceForm.patchValue({
        enabled: isEnabled,
        message: currentConfig?.message || ''
      }, { emitEvent: false }); // emitEvent: false prevents infinite loops

      // Manually trigger change detection since we're using OnPush
      this.cdr.markForCheck();
    });

    // Run diagnostics on init
    this.runDiagnostics();
  }

  async runDiagnostics(): Promise<void> {
    try {
      const userProfile = this.authService.userProfile();
      const uid = userProfile?.uid || null;
      const email = userProfile?.email || null;

      let superAdminDocExists = false;

      if (uid) {
        // Check if super admin document exists with UID as document ID
        const superAdminDocRef = doc(this.firestore, `super-admins/${uid}`);
        const superAdminDoc = await getDoc(superAdminDocRef);
        superAdminDocExists = superAdminDoc.exists();

        console.log('🔍 Diagnostic Check:', {
          uid,
          email,
          superAdminDocExists,
          superAdminDocPath: `super-admins/${uid}`,
          isSuperAdmin: this.authService.isSuperAdmin()
        });
      }

      this.diagnosticInfo.set({
        uid,
        email,
        superAdminDocExists,
        errorDetails: null
      });
    } catch (error: any) {
      console.error('❌ Error running diagnostics:', error);
      this.diagnosticInfo.set({
        uid: null,
        email: null,
        superAdminDocExists: null,
        errorDetails: error.message || 'Unknown error'
      });
    }
  }

  async toggleMaintenance(): Promise<void> {
    const formValue = this.maintenanceForm.value;
    // Use the ACTUAL maintenance state, not the form toggle value
    const currentlyEnabled = this.isEnabled();
    const shouldEnable = !currentlyEnabled; // Toggle to opposite state

    this.isSaving.set(true);
    this.saveSuccess.set(false);
    this.saveError.set(null);

    // Log attempt details
    const diagnostics = this.diagnosticInfo();
    console.log('🔧 Attempting to toggle maintenance...', {
      currentlyEnabled,
      shouldEnable,
      uid: diagnostics.uid,
      email: diagnostics.email,
      superAdminDocExists: diagnostics.superAdminDocExists,
      isSuperAdmin: this.authService.isSuperAdmin()
    });

    try {
      if (shouldEnable) {
        await this.maintenanceService.enableMaintenance(formValue.message || undefined);
      } else {
        await this.maintenanceService.disableMaintenance();
      }

      console.log('✅ Maintenance toggle successful!');
      this.saveSuccess.set(true);

      // Hide success message after 3 seconds
      setTimeout(() => {
        this.saveSuccess.set(false);
      }, 3000);
    } catch (error: any) {
      console.error('❌ Error toggling maintenance:', error);
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        name: error.name,
        fullError: error
      });

      // Update diagnostic info with error details
      this.diagnosticInfo.update(info => ({
        ...info,
        errorDetails: `${error.code}: ${error.message}`
      }));

      this.saveError.set(`Failed: ${error.code || error.message}`);

      // Hide error message after 5 seconds
      setTimeout(() => {
        this.saveError.set(null);
      }, 5000);
    } finally {
      this.isSaving.set(false);
    }
  }

  async updateMessage(): Promise<void> {
    const message = this.maintenanceForm.value.message || '';

    if (!this.isEnabled()) {
      return;
    }

    this.isSaving.set(true);
    this.saveSuccess.set(false);
    this.saveError.set(null);

    try {
      await this.maintenanceService.updateMaintenanceMessage(message);
      this.saveSuccess.set(true);

      setTimeout(() => {
        this.saveSuccess.set(false);
      }, 3000);
    } catch (error) {
      this.saveError.set('Failed to update message. Please try again.');
      console.error('Error updating message:', error);

      setTimeout(() => {
        this.saveError.set(null);
      }, 5000);
    } finally {
      this.isSaving.set(false);
    }
  }

  formatDate(date: Date | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  }
}
