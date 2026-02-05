import { Component, input, output, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  PageTemplate,
  corePageTemplates,
  customPageTemplates,
  getTemplatesForPage,
  applyTemplate
} from '../../config/page-templates.config';
import { ContentBlock } from '../../models/page-layout.model';

/**
 * Template Selector Component
 * Allows users to select a page template to apply to their page
 */
@Component({
  selector: 'app-template-selector',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="template-selector-overlay" (click)="close.emit()">
      <div class="template-selector-modal" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="modal-header">
          <div class="header-content">
            <h2>Choose a Template</h2>
            <p>Select a template to get started quickly, or start with a blank page</p>
          </div>
          <button class="close-btn" (click)="close.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Tabs -->
        <div class="tabs">
          <button
            class="tab"
            [class.active]="activeTab() === 'suggested'"
            (click)="activeTab.set('suggested')"
            [class.hidden]="suggestedTemplates().length === 0">
            Suggested
            @if (suggestedTemplates().length > 0) {
              <span class="badge">{{ suggestedTemplates().length }}</span>
            }
          </button>
          <button
            class="tab"
            [class.active]="activeTab() === 'core'"
            (click)="activeTab.set('core')">
            Core Pages
          </button>
          <button
            class="tab"
            [class.active]="activeTab() === 'custom'"
            (click)="activeTab.set('custom')">
            Custom Pages
          </button>
        </div>

        <!-- Template Grid -->
        <div class="templates-grid">
          @for (template of displayedTemplates(); track template.id) {
            <div
              class="template-card"
              [class.selected]="selectedTemplate()?.id === template.id"
              (click)="selectTemplate(template)">
              <div class="template-preview">
                <svg class="wireframe" viewBox="0 0 200 140" preserveAspectRatio="xMidYMid meet">
                  @switch (template.id) {
                    @case ('blank') {
                      <!-- Blank template - plus icon -->
                      <rect x="70" y="40" width="60" height="60" rx="8" fill="none" stroke="rgba(125,211,252,0.45)" stroke-width="2" stroke-dasharray="4 2"/>
                      <line x1="100" y1="58" x2="100" y2="82" stroke="rgba(125,211,252,0.5)" stroke-width="2"/>
                      <line x1="88" y1="70" x2="112" y2="70" stroke="rgba(125,211,252,0.5)" stroke-width="2"/>
                    }
                    @case ('home-classic') {
                      <!-- Hero -->
                      <rect x="10" y="8" width="180" height="40" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="60" y="20" width="80" height="6" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <rect x="75" y="30" width="50" height="4" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <!-- Text section -->
                      <rect x="50" y="54" width="100" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="40" y="62" width="120" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <!-- Gallery grid -->
                      <rect x="10" y="72" width="58" height="35" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.35)" stroke-width="1"/>
                      <rect x="72" y="72" width="58" height="35" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.35)" stroke-width="1"/>
                      <rect x="134" y="72" width="56" height="35" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.35)" stroke-width="1"/>
                      <!-- CTA -->
                      <rect x="10" y="114" width="180" height="18" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <rect x="80" y="120" width="40" height="6" rx="3" fill="rgba(34,211,238,0.4)"/>
                    }
                    @case ('home-minimal') {
                      <!-- Full hero -->
                      <rect x="10" y="8" width="180" height="55" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.35)" stroke-width="1"/>
                      <rect x="50" y="28" width="100" height="6" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <rect x="70" y="40" width="60" height="4" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <!-- Masonry gallery -->
                      <rect x="10" y="70" width="58" height="30" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="10" y="104" width="58" height="28" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="72" y="70" width="58" height="40" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="72" y="114" width="58" height="18" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="134" y="70" width="56" height="25" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="134" y="99" width="56" height="33" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                    }
                    @case ('home-editorial') {
                      <!-- Hero left aligned -->
                      <rect x="10" y="8" width="180" height="35" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="20" y="18" width="70" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <rect x="20" y="27" width="40" height="3" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <!-- Asymmetric content -->
                      <rect x="10" y="50" width="105" height="35" rx="2" fill="rgba(34,211,238,0.12)"/>
                      <rect x="18" y="55" width="60" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="18" y="62" width="90" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <rect x="18" y="68" width="85" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <rect x="120" y="50" width="70" height="35" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.35)" stroke-width="1"/>
                      <!-- Featured gallery -->
                      <rect x="10" y="92" width="58" height="40" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <rect x="72" y="92" width="58" height="18" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <rect x="134" y="92" width="56" height="18" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <rect x="72" y="114" width="118" height="18" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                    }
                    @case ('about-story') {
                      <!-- Hero -->
                      <rect x="10" y="8" width="180" height="28" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="70" y="18" width="60" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <!-- Photo + Bio grid -->
                      <rect x="10" y="42" width="65" height="50" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.35)" stroke-width="1"/>
                      <rect x="82" y="45" width="105" height="5" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="82" y="54" width="100" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <rect x="82" y="60" width="95" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <rect x="82" y="66" width="90" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <!-- Quote -->
                      <rect x="10" y="98" width="180" height="14" rx="2" fill="rgba(56,189,248,0.12)"/>
                      <rect x="35" y="103" width="130" height="3" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <!-- 3 cards -->
                      <rect x="10" y="118" width="58" height="16" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="72" y="118" width="58" height="16" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="134" y="118" width="56" height="16" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                    }
                    @case ('packages-pricing') {
                      <!-- Hero small -->
                      <rect x="10" y="8" width="180" height="22" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="55" y="15" width="90" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <!-- 3 pricing cards -->
                      <rect x="10" y="38" width="58" height="55" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="18" y="45" width="40" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="18" y="52" width="28" height="8" rx="1" fill="rgba(34,211,238,0.28)"/>
                      <rect x="18" y="64" width="42" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="18" y="69" width="36" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="18" y="74" width="40" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="18" y="82" width="42" height="6" rx="3" fill="rgba(56,189,248,0.35)"/>

                      <rect x="72" y="35" width="58" height="60" rx="3" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.45)" stroke-width="1.5"/>
                      <rect x="80" y="42" width="40" height="4" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <rect x="80" y="49" width="28" height="8" rx="1" fill="rgba(34,211,238,0.35)"/>
                      <rect x="80" y="61" width="42" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="80" y="66" width="36" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="80" y="71" width="40" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="80" y="76" width="34" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="80" y="84" width="42" height="6" rx="3" fill="rgba(56,189,248,0.45)"/>

                      <rect x="134" y="38" width="56" height="55" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="142" y="45" width="40" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="142" y="52" width="28" height="8" rx="1" fill="rgba(34,211,238,0.28)"/>
                      <rect x="142" y="64" width="40" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="142" y="69" width="36" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="142" y="74" width="38" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="142" y="82" width="40" height="6" rx="3" fill="rgba(56,189,248,0.35)"/>
                      <!-- CTA -->
                      <rect x="10" y="104" width="180" height="26" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <rect x="60" y="110" width="80" height="4" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <rect x="80" y="120" width="40" height="6" rx="3" fill="rgba(34,211,238,0.4)"/>
                    }
                    @case ('contact-form') {
                      <!-- Hero small -->
                      <rect x="10" y="8" width="180" height="22" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="70" y="15" width="60" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <!-- Form + Info side by side -->
                      <rect x="10" y="38" width="115" height="60" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="20" y="45" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="20" y="54" width="95" height="8" rx="1" fill="rgba(125,211,252,0.15)" stroke="rgba(125,211,252,0.22)" stroke-width="1"/>
                      <rect x="20" y="66" width="95" height="8" rx="1" fill="rgba(125,211,252,0.15)" stroke="rgba(125,211,252,0.22)" stroke-width="1"/>
                      <rect x="20" y="78" width="95" height="14" rx="1" fill="rgba(125,211,252,0.15)" stroke="rgba(125,211,252,0.22)" stroke-width="1"/>
                      <rect x="130" y="38" width="60" height="40" rx="3" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="138" y="45" width="44" height="3" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <rect x="138" y="52" width="38" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <rect x="138" y="59" width="42" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <rect x="138" y="66" width="36" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <!-- FAQ grid -->
                      <rect x="10" y="106" width="88" height="26" rx="2" fill="rgba(56,189,248,0.1)"/>
                      <rect x="18" y="112" width="55" height="3" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <rect x="18" y="118" width="72" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="123" width="68" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="102" y="106" width="88" height="26" rx="2" fill="rgba(56,189,248,0.1)"/>
                      <rect x="110" y="112" width="55" height="3" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <rect x="110" y="118" width="72" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="110" y="123" width="68" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                    }
                    @case ('gallery-showcase') {
                      <!-- Hero -->
                      <rect x="10" y="8" width="180" height="28" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="75" y="18" width="50" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <!-- Masonry 4-col -->
                      <rect x="10" y="42" width="43" height="30" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="10" y="76" width="43" height="25" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="57" y="42" width="43" height="38" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="57" y="84" width="43" height="17" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="104" y="42" width="43" height="22" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="104" y="68" width="43" height="33" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="151" y="42" width="39" height="35" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="151" y="81" width="39" height="20" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <!-- CTA -->
                      <rect x="10" y="110" width="180" height="22" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <rect x="80" y="118" width="40" height="6" rx="3" fill="rgba(34,211,238,0.4)"/>
                    }
                    @case ('gallery-categorized') {
                      <!-- Hero small -->
                      <rect x="10" y="8" width="180" height="18" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <!-- Category 1 -->
                      <rect x="10" y="32" width="42" height="25" rx="1" fill="rgba(125,211,252,0.1)"/>
                      <rect x="16" y="38" width="30" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="16" y="45" width="25" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="56" y="32" width="44" height="25" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="104" y="32" width="44" height="25" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="152" y="32" width="38" height="25" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <!-- Category 2 -->
                      <rect x="10" y="62" width="54" height="30" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="68" y="62" width="54" height="30" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="126" y="62" width="64" height="30" rx="1" fill="rgba(125,211,252,0.1)"/>
                      <rect x="134" y="68" width="48" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="142" y="75" width="38" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <!-- Category 3 -->
                      <rect x="10" y="98" width="42" height="34" rx="1" fill="rgba(125,211,252,0.1)"/>
                      <rect x="16" y="104" width="30" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="56" y="98" width="67" height="34" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="127" y="98" width="63" height="34" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                    }
                    @case ('services-detailed') {
                      <!-- Hero -->
                      <rect x="10" y="8" width="180" height="24" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="60" y="16" width="80" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <!-- 6 service cards (3x2) -->
                      <rect x="10" y="38" width="58" height="28" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="18" y="44" width="38" height="3" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="18" y="50" width="46" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="55" width="42" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="72" y="38" width="58" height="28" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="80" y="44" width="38" height="3" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="80" y="50" width="46" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="80" y="55" width="42" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="134" y="38" width="56" height="28" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="142" y="44" width="38" height="3" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="142" y="50" width="44" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="142" y="55" width="40" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="10" y="70" width="58" height="28" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="72" y="70" width="58" height="28" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="134" y="70" width="56" height="28" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <!-- Process steps -->
                      <circle cx="35" cy="112" r="8" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.35)" stroke-width="1"/>
                      <line x1="43" y1="112" x2="67" y2="112" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <circle cx="75" cy="112" r="8" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.35)" stroke-width="1"/>
                      <line x1="83" y1="112" x2="107" y2="112" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <circle cx="115" cy="112" r="8" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.35)" stroke-width="1"/>
                      <line x1="123" y1="112" x2="147" y2="112" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <circle cx="155" cy="112" r="8" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.35)" stroke-width="1"/>
                      <!-- CTA -->
                      <rect x="10" y="126" width="180" height="10" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                    }
                    @case ('testimonials') {
                      <!-- Hero small -->
                      <rect x="10" y="8" width="180" height="18" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <!-- Featured quote -->
                      <rect x="10" y="32" width="180" height="25" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <rect x="25" y="38" width="150" height="3" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <rect x="35" y="44" width="130" height="3" rx="1" fill="rgba(125,211,252,0.22)"/>
                      <rect x="75" y="50" width="50" height="2" rx="0.5" fill="rgba(125,211,252,0.3)"/>
                      <!-- 4 quote cards (2x2) -->
                      <rect x="10" y="64" width="88" height="28" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="18" y="70" width="72" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="18" y="75" width="68" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="82" width="42" height="2" rx="0.5" fill="rgba(125,211,252,0.3)"/>
                      <rect x="102" y="64" width="88" height="28" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="110" y="70" width="72" height="2" rx="0.5" fill="rgba(125,211,252,0.22)"/>
                      <rect x="110" y="75" width="68" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="110" y="82" width="42" height="2" rx="0.5" fill="rgba(125,211,252,0.3)"/>
                      <!-- Stats row -->
                      <rect x="10" y="98" width="58" height="16" rx="2" fill="rgba(56,189,248,0.1)"/>
                      <rect x="28" y="102" width="22" height="5" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="25" y="109" width="28" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="72" y="98" width="58" height="16" rx="2" fill="rgba(56,189,248,0.1)"/>
                      <rect x="90" y="102" width="22" height="5" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="87" y="109" width="28" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="134" y="98" width="56" height="16" rx="2" fill="rgba(56,189,248,0.1)"/>
                      <rect x="150" y="102" width="22" height="5" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="147" y="109" width="28" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <!-- CTA -->
                      <rect x="10" y="120" width="180" height="14" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                    }
                    @case ('faq') {
                      <!-- Hero small -->
                      <rect x="10" y="8" width="180" height="18" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <!-- 4 FAQ category cards (2x2) -->
                      <rect x="10" y="32" width="88" height="46" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="18" y="38" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="18" y="46" width="75" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="51" width="70" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="56" width="73" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="61" width="68" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="66" width="64" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="102" y="32" width="88" height="46" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="110" y="38" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="110" y="46" width="75" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="110" y="51" width="70" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="110" y="56" width="73" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="110" y="61" width="68" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="10" y="84" width="88" height="46" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="18" y="90" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="18" y="98" width="75" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="103" width="70" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="108" width="73" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="102" y="84" width="88" height="46" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="110" y="90" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="110" y="98" width="75" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="110" y="103" width="70" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="110" y="108" width="73" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                    }
                    @case ('wedding-photography') {
                      <!-- Hero large -->
                      <rect x="10" y="8" width="180" height="35" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="50" y="18" width="100" height="6" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <rect x="65" y="28" width="70" height="4" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <!-- Text + Image -->
                      <rect x="10" y="50" width="88" height="28" rx="1" fill="rgba(125,211,252,0.1)"/>
                      <rect x="18" y="55" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="18" y="62" width="75" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="18" y="67" width="70" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="102" y="50" width="88" height="28" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <!-- Process steps -->
                      <circle cx="35" cy="92" r="6" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <line x1="41" y1="92" x2="63" y2="92" stroke="rgba(56,189,248,0.18)" stroke-width="1"/>
                      <circle cx="70" cy="92" r="6" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <line x1="76" y1="92" x2="98" y2="92" stroke="rgba(56,189,248,0.18)" stroke-width="1"/>
                      <circle cx="105" cy="92" r="6" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <line x1="111" y1="92" x2="133" y2="92" stroke="rgba(56,189,248,0.18)" stroke-width="1"/>
                      <circle cx="140" cy="92" r="6" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                      <!-- 3 pricing cards -->
                      <rect x="10" y="104" width="58" height="28" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="72" y="102" width="58" height="32" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.38)" stroke-width="1"/>
                      <rect x="134" y="104" width="56" height="28" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                    }
                    @case ('behind-the-scenes') {
                      <!-- Hero -->
                      <rect x="10" y="8" width="180" height="28" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="55" y="16" width="90" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <!-- Text + Image grid -->
                      <rect x="10" y="42" width="105" height="22" rx="1" fill="rgba(125,211,252,0.1)"/>
                      <rect x="18" y="48" width="65" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="18" y="55" width="90" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="120" y="42" width="70" height="30" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <!-- Carousel -->
                      <rect x="10" y="78" width="180" height="24" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <!-- 3 info cards -->
                      <rect x="10" y="108" width="58" height="24" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="72" y="108" width="58" height="24" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="134" y="108" width="56" height="24" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                    }
                    @case ('portfolio-showcase') {
                      <!-- Hero -->
                      <rect x="10" y="8" width="180" height="20" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <!-- Featured project 8/4 split -->
                      <rect x="10" y="34" width="125" height="35" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="139" y="34" width="51" height="35" rx="1" fill="rgba(125,211,252,0.1)"/>
                      <rect x="145" y="40" width="40" height="3" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="145" y="46" width="38" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <!-- 3 portrait images -->
                      <rect x="10" y="75" width="58" height="35" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="72" y="75" width="58" height="35" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="134" y="75" width="56" height="35" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <!-- 6 square grid -->
                      <rect x="10" y="116" width="28" height="18" rx="1" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="42" y="116" width="28" height="18" rx="1" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="74" y="116" width="28" height="18" rx="1" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="106" y="116" width="28" height="18" rx="1" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="138" y="116" width="28" height="18" rx="1" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="170" y="116" width="20" height="18" rx="1" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                    }
                    @case ('mini-sessions') {
                      <!-- Hero large -->
                      <rect x="10" y="8" width="180" height="32" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="45" y="16" width="110" height="6" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <rect x="55" y="26" width="90" height="4" rx="1" fill="rgba(125,211,252,0.3)"/>
                      <!-- 4 stat boxes -->
                      <rect x="10" y="46" width="43" height="22" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="20" y="51" width="23" height="5" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="57" y="46" width="43" height="22" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="67" y="51" width="23" height="5" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="104" y="46" width="43" height="22" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="114" y="51" width="23" height="5" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="151" y="46" width="39" height="22" rx="2" fill="rgba(34,211,238,0.22)" stroke="rgba(34,211,238,0.4)" stroke-width="1"/>
                      <rect x="161" y="51" width="20" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <!-- Gallery row -->
                      <rect x="10" y="74" width="44" height="30" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="58" y="74" width="44" height="30" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="106" y="74" width="44" height="30" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="154" y="74" width="36" height="30" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <!-- 2 info cards -->
                      <rect x="10" y="110" width="88" height="24" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="102" y="110" width="88" height="24" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                    }
                    @case ('investment-guide') {
                      <!-- Hero small -->
                      <rect x="10" y="8" width="180" height="18" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <!-- Image + Pricing alternating -->
                      <rect x="10" y="32" width="88" height="40" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="102" y="32" width="88" height="40" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="112" y="38" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="112" y="45" width="35" height="6" rx="1" fill="rgba(34,211,238,0.28)"/>
                      <rect x="112" y="55" width="70" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="112" y="60" width="65" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="10" y="78" width="88" height="40" rx="3" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.25)" stroke-width="1"/>
                      <rect x="20" y="84" width="55" height="4" rx="1" fill="rgba(125,211,252,0.35)"/>
                      <rect x="20" y="91" width="35" height="6" rx="1" fill="rgba(34,211,238,0.28)"/>
                      <rect x="20" y="101" width="70" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="20" y="106" width="65" height="2" rx="0.5" fill="rgba(125,211,252,0.18)"/>
                      <rect x="102" y="78" width="88" height="40" rx="2" fill="rgba(34,211,238,0.18)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <!-- CTA -->
                      <rect x="10" y="124" width="180" height="10" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                    }
                    @default {
                      <!-- Generic template preview -->
                      <rect x="10" y="8" width="180" height="30" rx="2" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.4)" stroke-width="1"/>
                      <rect x="60" y="18" width="80" height="5" rx="1" fill="rgba(125,211,252,0.45)"/>
                      <rect x="10" y="45" width="180" height="40" rx="2" fill="rgba(34,211,238,0.15)" stroke="rgba(34,211,238,0.28)" stroke-width="1"/>
                      <rect x="10" y="92" width="88" height="25" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="102" y="92" width="88" height="25" rx="2" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.22)" stroke-width="1"/>
                      <rect x="10" y="122" width="180" height="12" rx="2" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.28)" stroke-width="1"/>
                    }
                  }
                </svg>
              </div>
              <div class="template-info">
                <h3>{{ template.name }}</h3>
                <p>{{ template.description }}</p>
                <div class="template-meta">
                  <span class="block-count">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="7" height="7"/>
                      <rect x="14" y="3" width="7" height="7"/>
                      <rect x="3" y="14" width="7" height="7"/>
                      <rect x="14" y="14" width="7" height="7"/>
                    </svg>
                    {{ template.blocks.length }} blocks
                  </span>
                </div>
              </div>
              @if (selectedTemplate()?.id === template.id) {
                <div class="selected-indicator">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
              }
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <button class="btn-secondary" (click)="close.emit()">Cancel</button>
          <button
            class="btn-primary"
            [disabled]="!selectedTemplate()"
            (click)="applySelectedTemplate()">
            @if (selectedTemplate()?.id === 'blank') {
              Start Blank
            } @else {
              Apply Template
            }
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .template-selector-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 2rem;
    }

    .template-selector-modal {
      background: linear-gradient(135deg, #1a0a2e, #0f0a19);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 16px;
      width: 100%;
      max-width: 1000px;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 1.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.2);

      .header-content {
        h2 {
          margin: 0;
          font-size: 1.5rem;
          color: #e6d7ff;
        }

        p {
          margin: 0.5rem 0 0;
          color: #b8a9d1;
          font-size: 0.9rem;
        }
      }

      .close-btn {
        background: transparent;
        border: none;
        color: #b8a9d1;
        cursor: pointer;
        padding: 0.5rem;
        border-radius: 8px;
        transition: all 0.2s;

        svg {
          width: 20px;
          height: 20px;
        }

        &:hover {
          background: rgba(192, 132, 252, 0.1);
          color: #e6d7ff;
        }
      }
    }

    .tabs {
      display: flex;
      gap: 0.5rem;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.1);

      .tab {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.6rem 1rem;
        background: transparent;
        border: 1px solid transparent;
        border-radius: 8px;
        color: #b8a9d1;
        font-size: 0.875rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;

        &:hover:not(.active) {
          background: rgba(192, 132, 252, 0.1);
        }

        &.active {
          background: rgba(192, 132, 252, 0.2);
          border-color: rgba(192, 132, 252, 0.3);
          color: #e6d7ff;
        }

        &.hidden {
          display: none;
        }

        .badge {
          background: var(--primary-purple, #a855f7);
          color: white;
          font-size: 0.7rem;
          padding: 0.15rem 0.4rem;
          border-radius: 10px;
        }
      }
    }

    .templates-grid {
      flex: 1;
      overflow-y: auto;
      padding: 1.5rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1rem;
    }

    .template-card {
      position: relative;
      background: rgba(15, 10, 25, 0.6);
      border: 2px solid rgba(192, 132, 252, 0.15);
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        border-color: rgba(192, 132, 252, 0.4);
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);

        .wireframe {
          opacity: 1;
        }
      }

      &.selected {
        border-color: var(--primary-purple, #a855f7);
        box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.3);
      }
    }

    .template-preview {
      height: 160px;
      background: linear-gradient(145deg, #0c1929, #0a1420);
      display: flex;
      align-items: center;
      justify-content: center;
      border-bottom: 1px solid rgba(56, 189, 248, 0.15);
      border-radius: 10px 10px 0 0;
      padding: 0.75rem;
    }

    .wireframe {
      width: 100%;
      height: 100%;
      opacity: 0.95;
      transition: opacity 0.2s;
    }

    .template-info {
      padding: 0.875rem 1rem;

      h3 {
        margin: 0;
        font-size: 0.9rem;
        color: #e6d7ff;
        font-weight: 600;
        line-height: 1.3;
      }

      p {
        margin: 0.35rem 0 0;
        font-size: 0.75rem;
        color: #b8a9d1;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    }

    .template-meta {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-top: 0.5rem;

      .block-count {
        display: flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.75rem;
        color: rgba(184, 169, 209, 0.7);

        svg {
          width: 12px;
          height: 12px;
        }
      }
    }

    .selected-indicator {
      position: absolute;
      top: 0.75rem;
      right: 0.75rem;
      width: 28px;
      height: 28px;
      background: var(--primary-purple, #a855f7);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 16px;
        height: 16px;
        color: white;
      }
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-top: 1px solid rgba(192, 132, 252, 0.2);
      background: rgba(10, 5, 20, 0.5);
    }

    .btn-secondary {
      padding: 0.6rem 1.25rem;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 8px;
      color: #b8a9d1;
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: rgba(192, 132, 252, 0.5);
      }
    }

    .btn-primary {
      padding: 0.6rem 1.5rem;
      background: linear-gradient(135deg, #a855f7, #8b5cf6);
      border: none;
      border-radius: 8px;
      color: white;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;

      &:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(168, 85, 247, 0.4);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  `]
})
export class TemplateSelectorComponent {
  pageSlug = input<string>('');
  pageType = input<'core' | 'custom'>('custom');

  close = output<void>();
  templateSelected = output<ContentBlock[]>();

  activeTab = signal<'suggested' | 'core' | 'custom'>('suggested');
  selectedTemplate = signal<PageTemplate | null>(null);

  suggestedTemplates = computed(() => {
    const slug = this.pageSlug();
    if (!slug) return [];
    return getTemplatesForPage(slug);
  });

  displayedTemplates = computed(() => {
    const tab = this.activeTab();

    // If suggested tab has no templates, switch to appropriate default
    if (tab === 'suggested' && this.suggestedTemplates().length === 0) {
      this.activeTab.set(this.pageType() === 'core' ? 'core' : 'custom');
      return this.pageType() === 'core' ? corePageTemplates : customPageTemplates;
    }

    switch (tab) {
      case 'suggested':
        return this.suggestedTemplates();
      case 'core':
        return corePageTemplates;
      case 'custom':
        return customPageTemplates;
      default:
        return customPageTemplates;
    }
  });

  constructor() {
    // Auto-select first suggested template if available
    const suggested = this.suggestedTemplates();
    if (suggested.length > 0) {
      this.selectedTemplate.set(suggested[0]);
    }
  }

  selectTemplate(template: PageTemplate): void {
    this.selectedTemplate.set(template);
  }

  applySelectedTemplate(): void {
    const template = this.selectedTemplate();
    if (!template) return;

    const blocks = applyTemplate(template);
    this.templateSelected.emit(blocks);
  }
}
