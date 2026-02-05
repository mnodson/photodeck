import { Component, input, output, signal, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * Color Picker with Alpha Support
 * Provides a color picker with transparency/opacity control
 */
@Component({
  selector: 'app-color-picker-alpha',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="color-picker-alpha" [class.has-label]="label()">
      @if (label()) {
        <label class="picker-label">{{ label() }}</label>
      }

      <div class="picker-row">
        <!-- Color Swatch Preview -->
        <div
          class="color-swatch"
          (click)="openColorPicker()">
          <div class="transparency-grid"></div>
          <div class="color-fill" [style.background-color]="currentColor()"></div>
        </div>

        <!-- Hidden native color picker -->
        <input
          #colorInput
          type="color"
          class="hidden-color-input"
          [value]="hexColor()"
          (input)="onColorInput($event)">

        <!-- Alpha Slider -->
        <div class="alpha-control">
          <input
            type="range"
            class="alpha-slider"
            min="0"
            max="100"
            [value]="alphaPercent()"
            (input)="onAlphaInput($event)">
          <span class="alpha-value">{{ alphaPercent() }}%</span>
        </div>
      </div>

      @if (helpText()) {
        <small class="help-text">{{ helpText() }}</small>
      }
    </div>
  `,
  styles: [`
    .color-picker-alpha {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;

      &.has-label {
        gap: 0.5rem;
      }
    }

    .picker-label {
      color: var(--light-purple, #e6d7ff);
      font-size: 0.8rem;
      font-weight: 500;
    }

    .picker-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .color-swatch {
      position: relative;
      width: 38px;
      height: 38px;
      border-radius: 8px;
      cursor: pointer;
      border: 2px solid rgba(192, 132, 252, 0.3);
      overflow: hidden;
      flex-shrink: 0;

      &:hover {
        border-color: var(--primary-purple, #c084fc);
      }

      .transparency-grid {
        position: absolute;
        inset: 0;
        background-image:
          linear-gradient(45deg, #ccc 25%, transparent 25%),
          linear-gradient(-45deg, #ccc 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, #ccc 75%),
          linear-gradient(-45deg, transparent 75%, #ccc 75%);
        background-size: 8px 8px;
        background-position: 0 0, 0 4px, 4px -4px, -4px 0px;
      }

      .color-fill {
        position: absolute;
        inset: 0;
      }
    }

    .hidden-color-input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }

    .alpha-control {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex: 1;

      .alpha-slider {
        flex: 1;
        height: 6px;
        -webkit-appearance: none;
        appearance: none;
        background: linear-gradient(to right,
          transparent,
          var(--primary-purple, #8b5cf6)
        );
        border-radius: 3px;
        cursor: pointer;

        &::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          background: var(--light-purple, #c084fc);
          border-radius: 50%;
          cursor: pointer;
          border: 2px solid rgba(15, 10, 25, 0.8);
        }

        &::-moz-range-thumb {
          width: 14px;
          height: 14px;
          background: var(--light-purple, #c084fc);
          border-radius: 50%;
          cursor: pointer;
          border: 2px solid rgba(15, 10, 25, 0.8);
        }
      }

      .alpha-value {
        color: var(--text-muted, #b8a9d1);
        font-size: 0.75rem;
        min-width: 32px;
        text-align: right;
      }
    }

    .help-text {
      color: var(--text-muted, #b8a9d1);
      font-size: 0.7rem;
      line-height: 1.3;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColorPickerAlphaComponent {
  // Inputs
  value = input<string | undefined>(undefined);
  label = input<string>('Color');
  helpText = input<string>('');
  defaultColor = input<string>('#8b5cf6');
  clearable = input<boolean>(true);

  // Output
  valueChange = output<string | undefined>();

  // Internal state
  hexColor = signal<string>('#8b5cf6');
  alphaPercent = signal<number>(100);
  currentColor = signal<string>('rgba(139, 92, 246, 1)');

  constructor() {
    // Sync from input value
    effect(() => {
      const val = this.value();
      if (val) {
        this.parseColor(val);
      } else {
        const defaultVal = this.defaultColor();
        this.parseColor(defaultVal);
      }
    });
  }

  private parseColor(color: string) {
    if (!color) {
      this.hexColor.set('#8b5cf6');
      this.alphaPercent.set(100);
      this.updateCurrentColor();
      return;
    }

    // Handle rgba format
    const rgbaMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (rgbaMatch) {
      const r = parseInt(rgbaMatch[1]);
      const g = parseInt(rgbaMatch[2]);
      const b = parseInt(rgbaMatch[3]);
      const a = rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 1;

      this.hexColor.set(this.rgbToHex(r, g, b));
      this.alphaPercent.set(Math.round(a * 100));
      this.updateCurrentColor();
      return;
    }

    // Handle hex format (with or without alpha)
    let hex = color;
    if (hex.startsWith('#')) {
      hex = hex.slice(1);
    }

    if (hex.length === 8) {
      // #RRGGBBAA
      const alpha = parseInt(hex.slice(6, 8), 16) / 255;
      this.hexColor.set('#' + hex.slice(0, 6));
      this.alphaPercent.set(Math.round(alpha * 100));
    } else if (hex.length === 6) {
      // #RRGGBB
      this.hexColor.set('#' + hex);
      this.alphaPercent.set(100);
    } else if (hex.length === 3) {
      // #RGB
      const expanded = hex.split('').map(c => c + c).join('');
      this.hexColor.set('#' + expanded);
      this.alphaPercent.set(100);
    }

    this.updateCurrentColor();
  }

  private rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  private updateCurrentColor() {
    const rgb = this.hexToRgb(this.hexColor());
    if (rgb) {
      const alpha = this.alphaPercent() / 100;
      this.currentColor.set(`rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`);
    }
  }

  openColorPicker() {
    const input = document.querySelector('.hidden-color-input') as HTMLInputElement;
    input?.click();
  }

  onColorInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.hexColor.set(input.value);
    this.updateCurrentColor();
    this.emitValue();
  }

  onAlphaInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.alphaPercent.set(parseInt(input.value));
    this.updateCurrentColor();
    this.emitValue();
  }

  onTextInput(event: Event) {
    const input = event.target as HTMLInputElement;
    const value = input.value.trim();
    if (value) {
      this.parseColor(value);
      this.emitValue();
    }
  }

  clearColor() {
    this.valueChange.emit(undefined);
  }

  private emitValue() {
    this.valueChange.emit(this.currentColor());
  }
}
