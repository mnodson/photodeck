import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UptimeService } from '../../services/uptime.service';
import { MaintenanceEvent } from '../../services/uptime.service';

@Component({
  selector: 'app-uptime',
  imports: [CommonModule],
  templateUrl: './uptime.component.html',
  styleUrl: './uptime.component.scss'
})
export class UptimeComponent implements OnInit {
  uptimeService = inject(UptimeService);

  // Computed values from service
  stats = computed(() => this.uptimeService.stats());
  events = computed(() => this.uptimeService.events());
  loading = computed(() => this.uptimeService.loading());
  eventsByDate = computed(() => this.uptimeService.getEventsByDate());

  async ngOnInit(): Promise<void> {
    await this.uptimeService.fetchMaintenanceEvents();
  }

  formatDuration(milliseconds: number): string {
    return this.uptimeService.formatDuration(milliseconds);
  }

  formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getEventIcon(type: 'enabled' | 'disabled' | 'updated'): string {
    if (type === 'enabled') return 'construction';
    if (type === 'disabled') return 'check_circle';
    return 'edit'; // 'updated' type
  }

  getEventLabel(type: 'enabled' | 'disabled' | 'updated'): string {
    if (type === 'enabled') return 'Maintenance Started';
    if (type === 'disabled') return 'Maintenance Ended';
    return 'Status Update'; // 'updated' type
  }

  getUptimeColor(): string {
    const percentage = this.stats().uptimePercentage;
    if (percentage >= 99.9) return '#22c55e'; // Green
    if (percentage >= 99.0) return '#86efac'; // Light green
    if (percentage >= 95.0) return '#fbbf24'; // Yellow
    return '#f87171'; // Red
  }

  // Check if event should show session grouping (first in session)
  // In a newest-first timeline, this is the 'enabled' event at the bottom of the visual group
  isSessionStart(event: MaintenanceEvent, events: MaintenanceEvent[]): boolean {
    // Only 'enabled' events with valid sessionIds can be session starts
    if (event.type !== 'enabled' || !event.sessionId || event.sessionId.trim() === '') {
      return false;
    }

    const index = events.indexOf(event);

    // Look for any related events that come after (newer) this one
    let foundRelated = false;
    for (let i = index - 1; i >= 0; i--) {
      // Skip events with empty or undefined sessionIds
      const otherSessionId = events[i].sessionId;
      if (otherSessionId && otherSessionId.trim() !== '' && otherSessionId === event.sessionId) {
        foundRelated = true;
        break;
      }
    }

    return foundRelated;
  }

  // Check if event should show session grouping (last in session)
  // In a newest-first timeline, this is the 'disabled' event at the top of the visual group
  isSessionEnd(event: MaintenanceEvent, events: MaintenanceEvent[]): boolean {
    // Only 'disabled' events with valid sessionIds can be session ends
    if (event.type !== 'disabled' || !event.sessionId || event.sessionId.trim() === '') {
      return false;
    }

    const index = events.indexOf(event);

    // Look for any related events that come before (older) this one
    let foundRelated = false;
    for (let i = index + 1; i < events.length; i++) {
      // Skip events with empty or undefined sessionIds
      const otherSessionId = events[i].sessionId;
      if (otherSessionId && otherSessionId.trim() !== '' && otherSessionId === event.sessionId) {
        foundRelated = true;
        break;
      }
    }

    return foundRelated;
  }
}
