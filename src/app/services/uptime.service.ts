import { Injectable, inject, signal, computed } from '@angular/core';
import {
  Firestore,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  Timestamp
} from '@angular/fire/firestore';

export interface MaintenanceEvent {
  id: string;
  type: 'enabled' | 'disabled' | 'updated';
  timestamp: Date;
  message?: string;
  duration?: number; // in milliseconds
  activatedBy?: string;
  sessionId?: string;
}

export interface UptimeStats {
  uptimePercentage: number;
  totalDowntime: number; // in milliseconds
  incidentCount: number;
  lastIncident?: MaintenanceEvent;
  averageIncidentDuration: number; // in milliseconds
}

@Injectable({
  providedIn: 'root'
})
export class UptimeService {
  private firestore = inject(Firestore);

  events = signal<MaintenanceEvent[]>([]);
  loading = signal<boolean>(false);

  // Computed uptime statistics
  stats = computed<UptimeStats>(() => {
    const eventList = this.events();
    if (eventList.length === 0) {
      return {
        uptimePercentage: 100,
        totalDowntime: 0,
        incidentCount: 0,
        averageIncidentDuration: 0
      };
    }

    // Calculate stats from events
    const disabledEvents = eventList.filter(e => e.type === 'disabled');
    const totalDowntime = disabledEvents.reduce((sum, e) => sum + (e.duration || 0), 0);
    const incidentCount = disabledEvents.length;

    // Calculate uptime percentage over last 90 days
    const now = Date.now();
    const ninetyDaysAgo = now - (90 * 24 * 60 * 60 * 1000);
    const totalTime = now - ninetyDaysAgo;
    const uptimePercentage = ((totalTime - totalDowntime) / totalTime) * 100;

    const lastIncident = disabledEvents[0]; // First one is most recent due to ordering

    return {
      uptimePercentage: Math.max(0, Math.min(100, uptimePercentage)),
      totalDowntime,
      incidentCount,
      lastIncident,
      averageIncidentDuration: incidentCount > 0 ? totalDowntime / incidentCount : 0
    };
  });

  /**
   * Fetch maintenance events from Firestore
   */
  async fetchMaintenanceEvents(maxEvents = 90): Promise<void> {
    this.loading.set(true);

    try {
      const eventsRef = collection(this.firestore, 'maintenance-events');
      const q = query(
        eventsRef,
        orderBy('timestamp', 'desc'),
        limit(maxEvents)
      );

      const snapshot = await getDocs(q);
      const events: MaintenanceEvent[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        events.push({
          id: doc.id,
          type: data['type'],
          timestamp: data['timestamp']?.toDate() || new Date(),
          message: data['message'],
          duration: data['duration'],
          activatedBy: data['activatedBy'],
          sessionId: data['sessionId']
        });
      });

      this.events.set(events);
    } catch (error) {
      console.error('Error fetching maintenance events:', error);
      this.events.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Get events grouped by date for timeline view
   */
  getEventsByDate(): Map<string, MaintenanceEvent[]> {
    const eventList = this.events();
    const grouped = new Map<string, MaintenanceEvent[]>();

    eventList.forEach(event => {
      const dateKey = event.timestamp.toLocaleDateString();
      if (!grouped.has(dateKey)) {
        grouped.set(dateKey, []);
      }
      grouped.get(dateKey)!.push(event);
    });

    return grouped;
  }

  /**
   * Format duration in human-readable form
   */
  formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ${hours % 24}h`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }
}
