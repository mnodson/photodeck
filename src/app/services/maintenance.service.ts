import { Injectable, signal, computed, inject, effect } from '@angular/core';
import {
  Firestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  Timestamp,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs
} from '@angular/fire/firestore';
import { AuthService } from './auth.service';

export interface MaintenanceConfig {
  enabled: boolean;
  message?: string;
  activatedAt?: Date;
  activatedBy?: string;
  sessionId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MaintenanceService {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  // Signals
  isMaintenanceMode = signal<boolean>(false);
  maintenanceConfig = signal<MaintenanceConfig | null>(null);
  loading = signal<boolean>(false);

  // Computed
  canBypass = computed(() => this.authService.isSuperAdmin());

  shouldShowMaintenancePage = computed(() =>
    this.isMaintenanceMode() && !this.canBypass()
  );

  constructor() {
    // Subscribe to maintenance status changes
    this.subscribeToMaintenanceStatus();
  }

  /**
   * Subscribe to real-time updates from Firestore
   */
  private subscribeToMaintenanceStatus(): void {
    const maintenanceDocRef = doc(this.firestore, 'settings/maintenance');

    onSnapshot(maintenanceDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        this.isMaintenanceMode.set(data['enabled'] || false);

        if (data['enabled']) {
          this.maintenanceConfig.set({
            enabled: data['enabled'],
            message: data['message'] || '',
            activatedAt: data['activatedAt']?.toDate(),
            activatedBy: data['activatedBy'] || '',
            sessionId: data['sessionId'] || ''
          });
        } else {
          this.maintenanceConfig.set(null);
        }
      } else {
        // Document doesn't exist - default to NOT in maintenance
        // The document will be created when a super admin enables maintenance
        this.isMaintenanceMode.set(false);
        this.maintenanceConfig.set(null);
      }
    });
  }

  /**
   * Enable maintenance mode
   */
  async enableMaintenance(message?: string): Promise<void> {
    const maintenanceDocRef = doc(this.firestore, 'settings/maintenance');
    const userProfile = this.authService.userProfile();
    const now = Timestamp.now();
    const sessionId = `maint-${now.toMillis()}`; // Generate unique session ID

    this.loading.set(true);

    try {
      await setDoc(maintenanceDocRef, {
        enabled: true,
        message: message || 'We\'re currently performing maintenance to improve your experience. We\'ll be back soon!',
        activatedAt: now,
        activatedBy: userProfile?.email || 'Unknown',
        sessionId
      });

      // Log the event to history
      await this.logMaintenanceEvent({
        type: 'enabled',
        timestamp: now,
        message: message || 'We\'re currently performing maintenance to improve your experience. We\'ll be back soon!',
        activatedBy: userProfile?.email || 'Unknown',
        sessionId
      });
    } catch (error) {
      console.error('Error enabling maintenance mode:', error);
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Disable maintenance mode
   */
  async disableMaintenance(): Promise<void> {
    const maintenanceDocRef = doc(this.firestore, 'settings/maintenance');
    const currentConfig = this.maintenanceConfig();
    const now = Timestamp.now();

    this.loading.set(true);

    try {
      // Calculate duration if we have activation time
      let duration = 0;
      if (currentConfig?.activatedAt) {
        duration = now.toMillis() - Timestamp.fromDate(currentConfig.activatedAt).toMillis();
      }

      await setDoc(maintenanceDocRef, {
        enabled: false,
        message: '',
        activatedAt: null,
        activatedBy: '',
        sessionId: ''
      });

      // Log the event to history
      await this.logMaintenanceEvent({
        type: 'disabled',
        timestamp: now,
        duration,
        message: 'Maintenance completed. All functionality has been restored.',
        sessionId: currentConfig?.sessionId || ''
      });
    } catch (error) {
      console.error('Error disabling maintenance mode:', error);
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Update the maintenance message
   */
  async updateMaintenanceMessage(message: string): Promise<void> {
    const maintenanceDocRef = doc(this.firestore, 'settings/maintenance');
    const currentConfig = this.maintenanceConfig();
    const userProfile = this.authService.userProfile();
    const now = Timestamp.now();

    if (!currentConfig || !currentConfig.enabled) {
      throw new Error('Maintenance mode is not currently enabled');
    }

    this.loading.set(true);

    try {
      await setDoc(maintenanceDocRef, {
        ...currentConfig,
        message: message,
        activatedAt: currentConfig.activatedAt ? Timestamp.fromDate(currentConfig.activatedAt) : now,
        sessionId: currentConfig.sessionId || ''
      });

      // Log the message update event
      await this.logMaintenanceEvent({
        type: 'updated',
        timestamp: now,
        message: message,
        activatedBy: userProfile?.email || 'Unknown',
        sessionId: currentConfig.sessionId || ''
      });
    } catch (error) {
      console.error('Error updating maintenance message:', error);
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Log maintenance event to history collection
   */
  private async logMaintenanceEvent(event: {
    type: 'enabled' | 'disabled' | 'updated';
    timestamp: Timestamp;
    message?: string;
    duration?: number;
    activatedBy?: string;
    sessionId?: string;
  }): Promise<void> {
    try {
      const eventsRef = collection(this.firestore, 'maintenance-events');
      await addDoc(eventsRef, event);
    } catch (error) {
      // Don't throw - logging failure shouldn't break the main operation
      console.error('Error logging maintenance event:', error);
    }
  }
}
