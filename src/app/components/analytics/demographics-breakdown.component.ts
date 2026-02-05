import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DemographicBreakdown, DemographicEntry } from '../../models/analytics-pro.model';

@Component({
  selector: 'app-demographics-breakdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="demographics-container">
      <h3 class="section-title">{{ title() }}</h3>

      @if (data().totalEvents === 0) {
        <div class="empty-state">
          <p>No demographic data available for this period</p>
        </div>
      } @else {
        <div class="demographics-grid">
          <!-- Device Breakdown -->
          <div class="demographic-card">
            <h4 class="card-title">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                <line x1="12" y1="18" x2="12.01" y2="18"></line>
              </svg>
              Device
            </h4>
            <div class="breakdown-list">
              @for (entry of data().byDevice; track entry.label) {
                <div class="breakdown-item">
                  <div class="item-info">
                    <span class="item-label">{{ entry.label }}</span>
                    <span class="item-count">{{ entry.count }}</span>
                  </div>
                  <div class="item-bar-container">
                    <div class="item-bar" [style.width.%]="entry.percentage"></div>
                  </div>
                  <span class="item-percentage">{{ entry.percentage | number:'1.0-0' }}%</span>
                </div>
              }
              @if (data().byDevice.length === 0) {
                <div class="no-data">No device data</div>
              }
            </div>
          </div>

          <!-- Browser Breakdown -->
          <div class="demographic-card">
            <h4 class="card-title">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="4"></circle>
                <line x1="21.17" y1="8" x2="12" y2="8"></line>
                <line x1="3.95" y1="6.06" x2="8.54" y2="14"></line>
                <line x1="10.88" y1="21.94" x2="15.46" y2="14"></line>
              </svg>
              Browser
            </h4>
            <div class="breakdown-list">
              @for (entry of data().byBrowser.slice(0, 5); track entry.label) {
                <div class="breakdown-item">
                  <div class="item-info">
                    <span class="item-label">{{ entry.label }}</span>
                    <span class="item-count">{{ entry.count }}</span>
                  </div>
                  <div class="item-bar-container">
                    <div class="item-bar browser" [style.width.%]="entry.percentage"></div>
                  </div>
                  <span class="item-percentage">{{ entry.percentage | number:'1.0-0' }}%</span>
                </div>
              }
              @if (data().byBrowser.length === 0) {
                <div class="no-data">No browser data</div>
              }
            </div>
          </div>

          <!-- Referrer Breakdown -->
          <div class="demographic-card">
            <h4 class="card-title">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
              </svg>
              Traffic Source
            </h4>
            <div class="breakdown-list">
              @for (entry of data().byReferrer; track entry.label) {
                <div class="breakdown-item">
                  <div class="item-info">
                    <span class="item-label">{{ entry.label }}</span>
                    <span class="item-count">{{ entry.count }}</span>
                  </div>
                  <div class="item-bar-container">
                    <div class="item-bar referrer" [style.width.%]="entry.percentage"></div>
                  </div>
                  <span class="item-percentage">{{ entry.percentage | number:'1.0-0' }}%</span>
                </div>
              }
              @if (data().byReferrer.length === 0) {
                <div class="no-data">No referrer data</div>
              }
            </div>
          </div>

          <!-- Location Breakdown -->
          <div class="demographic-card">
            <h4 class="card-title">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="2" y1="12" x2="22" y2="12"></line>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
              </svg>
              Location
            </h4>
            <div class="breakdown-list">
              @for (entry of data().byLocation.slice(0, 5); track entry.label) {
                <div class="breakdown-item">
                  <div class="item-info">
                    <span class="item-label">{{ entry.label }}</span>
                    <span class="item-count">{{ entry.count }}</span>
                  </div>
                  <div class="item-bar-container">
                    <div class="item-bar location" [style.width.%]="entry.percentage"></div>
                  </div>
                  <span class="item-percentage">{{ entry.percentage | number:'1.0-0' }}%</span>
                </div>
              }
              @if (data().byLocation.length === 0) {
                <div class="no-data">No location data</div>
              }
            </div>
          </div>
        </div>

        <div class="total-events">
          Based on {{ data().totalEvents }} events
        </div>
      }
    </div>
  `,
  styles: [`
    .demographics-container {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .section-title {
      font-size: 1.2rem;
      color: #e6d7ff;
      margin: 0 0 1.5rem 0;
      font-weight: 400;
    }

    .demographics-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.5rem;
    }

    .demographic-card {
      background: rgba(192, 132, 252, 0.05);
      border: 1px solid rgba(192, 132, 252, 0.1);
      border-radius: 12px;
      padding: 1rem;
    }

    .card-title {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.95rem;
      color: #e6d7ff;
      margin: 0 0 1rem 0;
      font-weight: 500;

      svg {
        color: #c084fc;
      }
    }

    .breakdown-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .breakdown-item {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.5rem;
      align-items: center;
    }

    .item-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      grid-column: 1 / -1;
    }

    .item-label {
      font-size: 0.85rem;
      color: #e6d7ff;
    }

    .item-count {
      font-size: 0.8rem;
      color: #b8a9d1;
    }

    .item-bar-container {
      height: 6px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 3px;
      overflow: hidden;
      flex: 1;
    }

    .item-bar {
      height: 100%;
      border-radius: 3px;
      background: linear-gradient(90deg, #c084fc, #8b5cf6);
      transition: width 0.5s ease;

      &.browser {
        background: linear-gradient(90deg, #10b981, #059669);
      }

      &.referrer {
        background: linear-gradient(90deg, #f59e0b, #d97706);
      }

      &.location {
        background: linear-gradient(90deg, #3b82f6, #1d4ed8);
      }
    }

    .item-percentage {
      font-size: 0.8rem;
      color: #b8a9d1;
      width: 35px;
      text-align: right;
    }

    .no-data {
      font-size: 0.85rem;
      color: #8b7aa8;
      text-align: center;
      padding: 1rem;
    }

    .total-events {
      text-align: center;
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 0.85rem;
      color: #8b7aa8;
    }

    .empty-state {
      text-align: center;
      padding: 2rem;
      color: #b8a9d1;

      p {
        margin: 0;
      }
    }

    @media (max-width: 768px) {
      .demographics-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DemographicsBreakdownComponent {
  data = input.required<DemographicBreakdown>();
  title = input<string>('Visitor Demographics');
}
