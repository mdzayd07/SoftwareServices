import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { caseStudyDrafts, packagedTiers, serviceDrafts } from './content-drafts';
import { ProjectEstimatorComponent } from './project-estimator.component';
import { SiteSettingsService } from './site-settings.service';
import { Architecture3dComponent } from './three/architecture-3d.component';
import { HeroWorkspace3dComponent } from './three/hero-workspace-3d.component';
import { ServiceObject3dComponent } from './three/service-object-3d.component';
import { TechStack3dComponent } from './three/tech-stack-3d.component';

@Component({
  selector: 'site-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ProjectEstimatorComponent,
    HeroWorkspace3dComponent,
    ServiceObject3dComponent,
    Architecture3dComponent,
    TechStack3dComponent,
  ],
  template: `
    <!-- High-Converting Cosmic Hero Section -->
    <section class="home-hero-section">
      <div class="hero home-hero">
        <div class="hero-copy">
          <div class="hero-top-badge">
            <span class="badge-dot" aria-hidden="true"></span>
            <span>ENTERPRISE FULL-STACK DEVELOPMENT · SENIOR ENGINEERING TEAM</span>
          </div>
          <h1 class="hero-main-title">
            Custom Software &amp; <span class="gradient-accent">Scalable SaaS</span> — Built to Deliver Business Results.
          </h1>
          <p class="intro">
            We engineer high-performance web applications, Java / Spring Boot APIs, and Angular portals with complete source code handover and 40/40/20 milestone billing.
          </p>

          <!-- Direct Hero Action Pill Buttons -->
          <div class="hero-actions">
            <a class="hero-pill-primary" routerLink="/pricing" fragment="estimator">
              Calculate Project Cost &amp; Scope <span aria-hidden="true">↓</span>
            </a>
            <a class="hero-pill-whatsapp" [href]="settings.whatsappUrl" target="_blank" rel="noopener noreferrer">
              Chat on WhatsApp 💬
            </a>
          </div>

          <!-- Hero Commercial / Trust Strip (3-Column Metric & Assurance Bar) -->
          <div class="hero-trust-strip">
            <div class="trust-strip-item">
              <div class="trust-strip-primary">
                <span class="trust-metric">100%</span>
                <span class="trust-title">Code &amp; IP Handover</span>
              </div>
              <p class="trust-sub">Full Git repo &amp; Docker scripts yours on final delivery</p>
            </div>
            <div class="trust-strip-item">
              <div class="trust-strip-primary">
                <span class="trust-metric">40/40/20</span>
                <span class="trust-title">Milestone Billing</span>
              </div>
              <p class="trust-sub">Pay only as verified staging increments are approved</p>
            </div>
            <div class="trust-strip-item">
              <div class="trust-strip-primary">
                <span class="trust-metric">&lt;24h</span>
                <span class="trust-title">Direct Architect SLA</span>
              </div>
              <p class="trust-sub">Zero sales rep middleman · Direct WhatsApp technical lead</p>
            </div>
          </div>
        </div>

        <!-- Right Column: Interactive 3D Engineering Workspace -->
        <site-hero-workspace-3d></site-hero-workspace-3d>
      </div>

      <!-- Signature Curved Divider Transition -->
      <div class="hero-curve-separator" aria-hidden="true">
        <svg viewBox="0 0 1440 70" fill="none" preserveAspectRatio="none">
          <path d="M0,50 C400,5 1040,5 1440,50 L1440,70 L0,70 Z" fill="#0b1120"/>
        </svg>
      </div>
    </section>

    <!-- Interactive Project Scope & Cost Estimator Component -->
    <site-project-estimator [mobileCollapsible]="true"></site-project-estimator>

    <nav class="mobile-home-links" aria-label="Quick navigation">
      <a routerLink="/services">Services →</a>
      <a routerLink="/pricing">Pricing →</a>
      <a routerLink="/portfolio">Works →</a>
      <a routerLink="/contact">Contact →</a>
    </nav>

    <!-- Core Services Overview Grid -->
    <section class="content-section home-services" id="services">
      <div class="section-heading">
        <div>
          <p class="eyebrow">SERVICES &amp; SPECIALTIES</p>
          <h2>End-to-End Software Engineering for Modern Businesses.</h2>
        </div>
        <div class="section-heading-actions">
          <p>From initial architecture blueprints to multi-tenant SaaS and hardware integrations.</p>
          <div class="section-inline-links">
            <button type="button" class="inline-filter-btn" (click)="showAllServices = !showAllServices">
              {{ showAllServices ? 'Show top 3 services' : 'Preview all ' + services.length + ' here' }}
            </button>
            <a routerLink="/services" class="section-more-link">Full catalog →</a>
          </div>
        </div>
      </div>

      <site-service-object-3d
        [activeServiceSlug]="activeService3d"
        (serviceSelected)="activeService3d = $event">
      </site-service-object-3d>

      <div class="service-grid">
        @for (service of visibleServices; track service.slug) {
          <article class="service-card modern-service-card" [class.mobile-featured-service]="isMobileFeaturedService(service.slug)" [class.active-3d-card]="activeService3d === service.slug">
            <div class="card-header-row">
              <span class="card-category-tag">{{ service.category }}</span>
              <span class="card-est-badge">{{ service.timeline }}</span>
            </div>
            <h3>{{ service.title }}</h3>
            <p class="card-tagline">{{ service.tagline }}</p>
            <button
              type="button"
              class="mobile-expand-toggle"
              [attr.aria-expanded]="isServiceExpanded(service.slug)"
              [attr.aria-controls]="'service-details-' + service.slug"
              (click)="toggleServiceDetails(service.slug)">
              {{ isServiceExpanded(service.slug) ? 'Hide service details' : 'What’s included' }}
              <span aria-hidden="true">{{ isServiceExpanded(service.slug) ? '−' : '+' }}</span>
            </button>
            <div class="mobile-service-details" [class.mobile-expanded]="isServiceExpanded(service.slug)" [id]="'service-details-' + service.slug">
              <p class="card-problem">{{ service.problem }}</p>
              <ul class="card-feature-list">
                @for (feat of service.features.slice(0, 3); track feat) {
                  <li><span class="check-icon">✓</span> {{ feat }}</li>
                }
              </ul>
            </div>
            <div class="card-bottom-action">
              <button type="button" class="inspect-3d-btn" (click)="activeService3d = service.slug">3D View</button>
              <a [routerLink]="['/services', service.slug]" class="service-link">Details <span aria-hidden="true">&rarr;</span></a>
            </div>
          </article>
        }
      </div>
    </section>

    <!-- Packaged Tiers & Pricing Models -->
    <section class="pricing-section" id="pricing">
      <div class="section-heading pricing-heading">
        <div>
          <p class="eyebrow">TRANSPARENT PACKAGES · NO HIDDEN COSTS</p>
          <h2>Predictable Pricing Built on Milestone Deliverables.</h2>
        </div>
        <p>Fixed-scope delivery packages or monthly engineering pods. <a routerLink="/pricing" class="section-more-link">See all web, mobile &amp; SaaS packages →</a></p>
      </div>

      <div class="pricing-grid">
        @for (tier of tiers; track tier.id) {
          <article class="price-card" [class.featured-price]="tier.featured">
            @if (tier.badge) {
              <div class="featured-badge">{{ tier.badge }}</div>
            }
            <p class="price-label">{{ tier.name }}</p>
            <p class="price-value">{{ tier.priceINR }}</p>
            <p class="price-unit">{{ tier.duration }} · 40/40/20 milestone billing</p>
            <p class="tier-tagline">{{ tier.tagline }}</p>

            <button
              type="button"
              class="mobile-expand-toggle"
              [attr.aria-expanded]="isTierExpanded(tier.id)"
              [attr.aria-controls]="'tier-details-' + tier.id"
              (click)="toggleTierDetails(tier.id)">
              {{ isTierExpanded(tier.id) ? 'Hide deliverables' : 'View key deliverables' }}
              <span aria-hidden="true">{{ isTierExpanded(tier.id) ? '−' : '+' }}</span>
            </button>
            <div class="mobile-tier-details" [class.mobile-expanded]="isTierExpanded(tier.id)" [id]="'tier-details-' + tier.id">
              <div class="tier-deliverables">
                <strong>Key Deliverables:</strong>
                <ul>
                  @for (d of tier.deliverables.slice(0, 4); track d) {
                    <li>✓ {{ d }}</li>
                  }
                </ul>
              </div>
            </div>

            <a class="button tier-cta-btn" routerLink="/contact" [queryParams]="{ package: tier.id }">
              {{ tier.ctaText }} <span aria-hidden="true">↗</span>
            </a>
          </article>
        }
      </div>
      <p class="pricing-footnote">
        * Estimates in INR. All fixed projects include 100% source code handover, deployment scripts, and a 30-day post-launch warranty.
      </p>
    </section>

    <!-- Interactive 3D Software Architecture Pipeline -->
    <section class="content-section home-architecture-section" id="architecture">
      <div class="section-heading">
        <div>
          <p class="eyebrow">INTERACTIVE 3D SYSTEM ARCHITECTURE</p>
          <h2>Explore How Our End-to-End Stack Communicates.</h2>
        </div>
        <div class="section-heading-actions">
          <p>Rotate the 3D architecture or click any layer to inspect security, data integrity, and DevOps capabilities.</p>
          <a routerLink="/banking-domain-experience" class="section-more-link">HLD &amp; LLD blueprints →</a>
        </div>
      </div>
      <site-architecture-3d></site-architecture-3d>
    </section>

    <!-- Interactive 3D Technology Stack Showcase -->
    <section class="content-section home-tech-section" id="tech-stack">
      <div class="section-heading">
        <div>
          <p class="eyebrow">PRODUCTION TECHNOLOGY STACK</p>
          <h2>Battle-Tested Technologies You Own 100%.</h2>
        </div>
        <div class="section-heading-actions">
          <p>Hover or click any 3D technology emblem to explore how we apply it in enterprise delivery.</p>
        </div>
      </div>
      <site-tech-stack-3d></site-tech-stack-3d>
    </section>

    <!-- Compact Tabbed Engineering Rigor & Why Northline Section -->
    <section class="content-section engineering-craftsmanship-section" id="engineering-rigor">
      <div class="section-heading">
        <div>
          <p class="eyebrow">SENIOR IT EXPERTISE · WHY NORTHLINE</p>
          <h2>Built on Architectural Rigor, Explained in Plain Language</h2>
        </div>
        <div class="section-heading-actions">
          <p>Banking-grade precision, HLD/LLD blueprints before code, Docker portability, and 100% IP ownership.</p>
          <a routerLink="/banking-domain-experience" class="section-more-link">Explore domain experience →</a>
        </div>
      </div>

      <div class="craft-tabs-shell">
        <div class="craft-tabs-bar" role="tablist" aria-label="Engineering pillars">
          <button
            type="button"
            role="tab"
            class="craft-tab-btn"
            [class.active]="activeCraftTab === 'fintech'"
            [attr.aria-selected]="activeCraftTab === 'fintech'"
            (click)="activeCraftTab = 'fintech'">
            🏦 Banking &amp; Fintech Precision
          </button>
          <button
            type="button"
            role="tab"
            class="craft-tab-btn"
            [class.active]="activeCraftTab === 'architecture'"
            [attr.aria-selected]="activeCraftTab === 'architecture'"
            (click)="activeCraftTab = 'architecture'">
            📐 HLD &amp; LLD Blueprints First
          </button>
          <button
            type="button"
            role="tab"
            class="craft-tab-btn"
            [class.active]="activeCraftTab === 'devops'"
            [attr.aria-selected]="activeCraftTab === 'devops'"
            (click)="activeCraftTab = 'devops'">
            🐳 Docker &amp; Direct WhatsApp Access
          </button>
        </div>

        <div class="craft-tab-panel">
          @if (activeCraftTab === 'fintech') {
            <div class="craft-panel-grid">
              <div class="craft-panel-copy">
                <span class="craft-badge badge-blue">FINTECH &amp; CORE BANKING</span>
                <h3>Bank-Grade Precision &amp; Ledger Integrity</h3>
                <p class="craft-desc">
                  Our senior developers have engineered transaction reconciliation engines, payment clearing integrations (UPI, IMPS, NEFT), and immutable ledger audit trails processing over 1,000,000 daily records.
                </p>
                <div class="craft-points">
                  <div class="point-item">✓ <strong>ACID Transaction Boundaries:</strong> No duplicate charges or corrupted totals.</div>
                  <div class="point-item">✓ <strong>Cryptographic Audit Trails:</strong> Every financial action is permanently traceable.</div>
                  <div class="point-item">✓ <strong>Enterprise Security:</strong> Stateless JWT, OAuth2, and strict RBAC.</div>
                </div>
                <div class="plain-lang-box">
                  <span class="plain-label">💡 In Plain Language:</span>
                  <p>If our architecture safely balances millions of banking transactions, your business data, inventory, and payments are in the safest hands possible.</p>
                </div>
              </div>

              <div class="bento-sprint-widget">
                <div class="sprint-widget-top">
                  <span class="sprint-tag"><span class="pulse-dot"></span> Sprint 03 • Current (Week 5–6)</span>
                  <span class="sprint-pct">87% Complete</span>
                </div>
                <div class="sprint-progress-bar">
                  <div class="sprint-progress-fill" style="width: 87%;"></div>
                </div>
                <div class="sprint-tasks-list">
                  <div class="sprint-task done">
                    <span class="task-chk">✓</span>
                    <span class="task-text">HLD / LLD Architecture Blueprint &amp; DB Schema Approved</span>
                  </div>
                  <div class="sprint-task done">
                    <span class="task-chk">✓</span>
                    <span class="task-text">Spring Boot 4 Transaction &amp; Reconciliation Engine Built</span>
                  </div>
                  <div class="sprint-task in-progress">
                    <span class="task-arrow">→</span>
                    <span class="task-text">Staging UAT Deployment &amp; Milestone 2 Verification</span>
                  </div>
                </div>
              </div>
            </div>
          }

          @if (activeCraftTab === 'architecture') {
            <div class="craft-panel-grid">
              <div class="craft-panel-copy">
                <span class="craft-badge badge-purple">ARCHITECTURE BEFORE CODE</span>
                <h3>High-Quality HLD &amp; LLD Blueprints</h3>
                <p class="craft-desc">
                  We design before we build—preparing complete system architecture (HLD) and database/API schemas (LLD) that you review and approve before coding starts.
                </p>
                <div class="design-split">
                  <div class="design-col">
                    <h4>HLD (High-Level Design)</h4>
                    <p>System map: how apps, microservices, databases, gateways, and firewalls communicate securely.</p>
                  </div>
                  <div class="design-col">
                    <h4>LLD (Low-Level Design)</h4>
                    <p>Exact recipe: relational schemas, API contracts, validation constraints, and error recovery.</p>
                  </div>
                </div>
                <div class="plain-lang-box">
                  <span class="plain-label">💡 In Plain Language:</span>
                  <p>Zero surprises, zero budget waste, and complete architectural documentation with 100% IP ownership.</p>
                </div>
              </div>

              <div class="bento-timeline-widget">
                <span class="timeline-widget-label">DELIVERY ROADMAP · SPRINT ITERATIONS</span>
                <div class="timeline-pills-row">
                  <div class="timeline-pill completed">
                    <span class="wk-label">Wk 1</span>
                    <span class="wk-title">Discovery</span>
                    <span class="wk-status">✓ Blueprint</span>
                  </div>
                  <div class="timeline-pill active">
                    <span class="wk-label">Wk 2</span>
                    <span class="wk-title">DB &amp; APIs</span>
                    <span class="wk-status">⚡ In Sprint</span>
                  </div>
                  <div class="timeline-pill upcoming">
                    <span class="wk-label">Wk 3–5</span>
                    <span class="wk-title">UI Portals</span>
                    <span class="wk-status">Milestone 2</span>
                  </div>
                  <div class="timeline-pill upcoming">
                    <span class="wk-label">Wk 6</span>
                    <span class="wk-title">Launch</span>
                    <span class="wk-status">IP Transfer</span>
                  </div>
                </div>
              </div>
            </div>
          }

          @if (activeCraftTab === 'devops') {
            <div class="craft-panel-grid">
              <div class="craft-panel-copy">
                <span class="craft-badge badge-green">PORTABILITY &amp; PLAIN-LANGUAGE ACCESS</span>
                <h3>Docker Containerized &amp; Direct Architect Support</h3>
                <p class="craft-desc">
                  Every web app, API, and database migration ships inside production-hardened Docker containers—with direct WhatsApp access to your lead architect in plain business terms.
                </p>
                <div class="craft-points">
                  <div class="point-item">✓ <strong>Zero Cloud Lock-In:</strong> Deploy on AWS, GCP, DigitalOcean, or private VPS.</div>
                  <div class="point-item">✓ <strong>100% Code &amp; IP Ownership:</strong> Full Git repository &amp; deployment scripts transferred on launch.</div>
                  <div class="point-item">✓ <strong>40/40/20 Milestone Billing:</strong> Release payments only as verified staging increments are approved.</div>
                </div>
                <div class="plain-lang-box">
                  <span class="plain-label">💡 In Plain Language:</span>
                  <p>We translate technical choices into clear cost, speed, and reliability trade-offs—no confusing jargon.</p>
                </div>
              </div>

              <div class="bento-chat-widget">
                <div class="chat-widget-header">
                  <span class="chat-user-avatar">👨‍💼</span>
                  <div class="chat-header-info">
                    <strong>Direct Architect WhatsApp Channel</strong>
                    <small>WhatsApp Business · Active Now</small>
                  </div>
                  <span class="chat-online-badge">Online 🟢</span>
                </div>
                <div class="chat-dialog-area">
                  <div class="chat-bubble user-bubble">
                    <p>Can we support offline table billing when restaurant internet drops?</p>
                    <span class="bubble-time">10:42 AM</span>
                  </div>
                  <div class="chat-bubble lead-bubble">
                    <p>Yes. We built an IndexedDB offline queue that syncs automatically on reconnection, with ESC/POS thermal printing. Staging link is ready.</p>
                    <span class="bubble-time">10:44 AM · Delivered <span class="read-ticks">✓✓</span></span>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- Proven Project Case Studies -->
    <section class="content-section case-studies-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">PROVEN PRODUCTION WORKS</p>
          <h2>Real-World Systems Engineered for High Performance.</h2>
        </div>
        <div class="section-heading-actions">
          <p>Selected production deployments across POS, fintech, and logistics.</p>
          <div class="section-inline-links">
            <button type="button" class="inline-filter-btn" (click)="showAllCaseStudies = !showAllCaseStudies">
              {{ showAllCaseStudies ? 'Show top 3 systems' : 'Preview all ' + caseStudies.length + ' here' }}
            </button>
            <a routerLink="/portfolio" class="section-more-link">View all {{ caseStudies.length }} case studies →</a>
          </div>
        </div>
      </div>

      <div class="case-study-grid">
        @for (study of visibleCaseStudies; track study.slug) {
          <article class="case-study-card" [class.mobile-expanded]="isCaseStudyExpanded(study.slug)" [class.mobile-featured-case-study]="study.slug === 'restaurant-pos-saas'">
            <div class="case-study-meta">
              <span class="industry-tag">{{ study.industry }}</span>
              <span class="metric-badge">{{ study.metric }}</span>
            </div>
            <h3>{{ study.title }}</h3>
            <p class="case-study-summary">{{ study.summary }}</p>

            <button
              type="button"
              class="mobile-expand-toggle"
              [attr.aria-expanded]="isCaseStudyExpanded(study.slug)"
              [attr.aria-controls]="'case-details-' + study.slug"
              (click)="toggleCaseStudyDetails(study.slug)">
              {{ isCaseStudyExpanded(study.slug) ? 'Hide project details' : 'Outcomes and technology' }}
              <span aria-hidden="true">{{ isCaseStudyExpanded(study.slug) ? '−' : '+' }}</span>
            </button>
            <div class="mobile-case-details" [class.mobile-expanded]="isCaseStudyExpanded(study.slug)" [id]="'case-details-' + study.slug">
              <div class="case-study-outcomes">
                <strong>Measurable Outcomes:</strong>
                <ul>
                  @for (outcome of study.keyOutcomes.slice(0, 2); track outcome) {
                    <li>✓ {{ outcome }}</li>
                  }
                </ul>
              </div>

              <div class="case-study-stack">
                @for (tech of study.stack; track tech) {
                  <span class="stack-badge">{{ tech }}</span>
                }
              </div>
            </div>

            <div class="case-study-actions">
              <a [routerLink]="['/contact']" [queryParams]="{ service: study.slug }" class="button cs-quick-btn">
                Build a Similar System ↗
              </a>
              <a routerLink="/portfolio" class="cs-view-more">Case Study →</a>
            </div>
          </article>
        }
      </div>
    </section>

    <!-- Structured 4-Step Milestone Process -->
    <section class="approach-section home-approach">
      <div class="section-heading">
        <div>
          <p class="eyebrow">OUR 4-STEP DELIVERY PROCESS</p>
          <h2>How We Work: Transparent, Milestone-Driven Delivery.</h2>
        </div>
        <p>Zero risk of runaway budgets. Review and approve working software increments every week.</p>
      </div>

      <div class="approach-steps">
        <article>
          <span class="step-num">01</span>
          <h3>1. Discovery &amp; Blueprint</h3>
          <p>Map user journeys, API schema, database ERD, and agree a fixed milestone quote.</p>
        </article>
        <article>
          <span class="step-num">02</span>
          <h3>2. Milestone Sprints</h3>
          <p>Build in reviewable 2-week iterations on private staging environments.</p>
        </article>
        <article>
          <span class="step-num">03</span>
          <h3>3. Production Launch</h3>
          <p>Automated database migrations, SSL setup, and Docker deployment on your cloud.</p>
        </article>
        <article>
          <span class="step-num">04</span>
          <h3>4. Handover &amp; Warranty</h3>
          <p>Full Git repository and IP transfer, documentation, and 30-day support SLA.</p>
        </article>
      </div>
    </section>

    <!-- Final High-Converting Call to Action -->
    <section class="final-cta">
      <p class="eyebrow">READY TO BUILD?</p>
      <h2>Let’s Turn Your Software Requirements Into a Working Product.</h2>
      <p>Schedule a free 30-minute technical roadmap call or send us your project overview. We review and respond within 1 business day.</p>
      <div class="final-cta-actions">
        <a class="button primary-cta" routerLink="/contact">Get Free Project Quote <span aria-hidden="true">↗</span></a>
        <a class="button wa-cta" [href]="settings.whatsappUrl" target="_blank" rel="noopener noreferrer">Chat Directly on WhatsApp 💬</a>
      </div>
      <p class="final-cta-note">Mutual NDA signed before sharing specifications on request · No obligation</p>
    </section>
  `,
  styles: [`
    /* Cosmic Hero Wrapper */
    .home-hero-section {
      position: relative;
      background: radial-gradient(circle at 35% 20%, #1e3a8a 0%, #0d1b33 55%, #070d17 100%);
      padding-top: 1.25rem;
      overflow: hidden;
    }

    .home-hero {
      display: grid;
      grid-template-columns: 0.98fr 1.02fr;
      align-items: center;
      gap: 2rem;
      max-width: 1240px;
      margin: 0 auto;
      padding: 1.75rem max(5vw, 20px) 2.25rem;
      position: relative;
      z-index: 3;
    }

    .hero-main-title {
      font-size: clamp(2.3rem, 4.5vw, 3.5rem);
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.03em;
      line-height: 1.15;
      margin: 0 0 1.25rem 0;
    }

    .gradient-accent {
      background: linear-gradient(135deg, #60a5fa 0%, #c084fc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      display: inline-block;
    }

    .hero-top-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      background: rgba(30, 41, 59, 0.75);
      border: 1px solid rgba(56, 189, 248, 0.28);
      padding: 0.4rem 1.1rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: #cbd5e1;
      margin-bottom: 1.5rem;
      backdrop-filter: blur(8px);
    }

    .badge-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #38bdf8;
      box-shadow: 0 0 8px #38bdf8;
    }

    /* Hero Action Pill Buttons */
    .hero-actions {
      display: flex;
      align-items: center;
      gap: 1.1rem;
      flex-wrap: wrap;
      margin: 2rem 0;
    }

    .hero-pill-primary {
      background: #2563eb;
      color: #ffffff !important;
      font-weight: 700;
      font-size: 1rem;
      padding: 0.9rem 2.2rem;
      border-radius: 9999px;
      text-decoration: none;
      box-shadow: 0 4px 18px rgba(37, 99, 235, 0.45);
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }

    .hero-pill-primary:hover {
      background: #1d4ed8;
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(37, 99, 235, 0.55);
    }

    .hero-pill-whatsapp {
      background: #16a34a;
      color: #ffffff !important;
      font-weight: 700;
      font-size: 1rem;
      padding: 0.9rem 2rem;
      border-radius: 9999px;
      text-decoration: none;
      box-shadow: 0 4px 16px rgba(22, 163, 74, 0.4);
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }

    .hero-pill-whatsapp:hover {
      background: #15803d;
      transform: translateY(-2px);
      box-shadow: 0 8px 22px rgba(22, 163, 74, 0.55);
    }

    /* Hero Commercial / Trust Strip (3-Column Metric & Assurance Bar) */
    .hero-trust-strip {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1.5rem;
      margin-top: 2rem;
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 16px;
      padding: 1.35rem 1.75rem;
      backdrop-filter: blur(10px);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.25);
    }

    .trust-strip-item {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      position: relative;
    }

    .trust-strip-item:not(:last-child)::after {
      content: '';
      position: absolute;
      right: -0.75rem;
      top: 15%;
      height: 70%;
      width: 1px;
      background: rgba(255, 255, 255, 0.1);
    }

    .trust-strip-primary {
      display: flex;
      align-items: baseline;
      gap: 0.6rem;
      flex-wrap: wrap;
    }

    .trust-metric {
      font-size: 1.35rem;
      font-weight: 900;
      color: #38bdf8;
      letter-spacing: -0.02em;
    }

    .trust-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #ffffff;
      line-height: 1.2;
    }

    .trust-sub {
      color: #94a3b8;
      font-size: 0.8rem;
      line-height: 1.45;
      margin: 0;
    }

    @media (max-width: 768px) {
      .hero-trust-strip {
        grid-template-columns: 1fr;
        gap: 1.25rem;
        padding: 1.25rem;
      }
      .trust-strip-item:not(:last-child)::after {
        display: none;
      }
    }

    /* Right Spec Card */
    .hero-panel {
      background: rgba(30, 41, 59, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 20px;
      padding: 1.75rem 1.6rem;
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(14px);
      position: relative;
      overflow: hidden;
    }

    .panel-topline {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 1.5rem;
      font-size: 0.75rem;
      font-weight: 800;
      color: #cbd5e1;
      letter-spacing: 0.1em;
    }

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 10px #10b981;
    }

    .panel-badge-avail {
      font-size: 0.72rem;
      font-weight: 700;
      background: rgba(16, 185, 129, 0.2);
      color: #34d399;
      border: 1px solid rgba(52, 211, 153, 0.35);
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
      margin-left: auto;
    }

    .panel-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.8rem 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 0.88rem;
    }

    .panel-label {
      color: #94a3b8;
      font-weight: 600;
      flex-shrink: 0;
      font-size: 0.84rem;
    }

    .panel-stack-tags {
      display: flex;
      gap: 0.35rem;
      flex-wrap: nowrap;
      justify-content: flex-end;
    }

    .tech-tag {
      background: rgba(37, 99, 235, 0.15);
      border: 1px solid rgba(56, 189, 248, 0.25);
      color: #93c5fd;
      padding: 0.18rem 0.5rem;
      border-radius: 6px;
      font-size: 0.76rem;
      font-weight: 600;
      white-space: nowrap;
    }

    .panel-value {
      color: #f8fafc;
      font-weight: 700;
      text-align: right;
      font-size: 0.88rem;
    }

    .panel-highlight-box {
      margin-top: 1.5rem;
      background: rgba(37, 99, 235, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 12px;
      padding: 1rem 1.15rem;
    }

    .panel-highlight-box p {
      color: #cbd5e1;
      font-size: 0.86rem;
      line-height: 1.5;
      margin: 0;
    }

    /* Curved Bottom Separator */
    .hero-curve-separator {
      position: relative;
      margin-top: -1px;
      width: 100%;
      height: 40px;
      overflow: hidden;
      pointer-events: none;
    }

    .hero-curve-separator svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .section-heading-actions {
      max-width: 460px;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .section-heading-actions p {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.5;
    }
    .section-inline-links {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .inline-filter-btn {
      background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.35);
      color: #7dd3fc;
      border-radius: 9999px;
      padding: 0.3rem 0.85rem;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s ease, border-color 0.2s ease;
    }
    .inline-filter-btn:hover {
      background: rgba(56, 189, 248, 0.2);
      border-color: #38bdf8;
    }
    .section-more-link {
      color: #38bdf8;
      font-size: 0.88rem;
      font-weight: 700;
      text-decoration: underline;
    }
    .modern-service-card {
      display: flex;
      flex-direction: column;
      padding: 1.35rem;
    }
    .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.55rem;
    }
    .card-category-tag {
      font-size: 0.78rem;
      font-weight: 700;
      color: #60a5fa;
      letter-spacing: 0.04em;
    }
    .card-est-badge {
      font-size: 0.75rem;
      color: #94a3b8;
      background: rgba(255, 255, 255, 0.05);
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
    }
    .card-tagline {
      color: #cbd5e1;
      font-weight: 500;
      font-size: 0.9rem;
      margin: 0.2rem 0 0.55rem 0;
    }
    .card-problem {
      color: #94a3b8;
      font-size: 0.84rem;
      line-height: 1.45;
      margin-bottom: 0.85rem;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
    }
    .card-feature-list {
      list-style: none;
      padding: 0;
      margin: 0 0 1rem 0;
      flex-grow: 1;
    }
    .card-feature-list li {
      font-size: 0.85rem;
      color: #cbd5e1;
      margin-bottom: 0.5rem;
      display: flex;
      gap: 0.5rem;
      align-items: flex-start;
    }
    .check-icon {
      color: #10b981;
      font-weight: bold;
    }
    .card-bottom-action {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .service-price-hint {
      font-size: 0.85rem;
      color: #38bdf8;
      font-weight: 600;
    }
    .service-link {
      font-size: 0.9rem;
      color: #60a5fa;
      text-decoration: none;
      font-weight: 600;
    }
    .inspect-3d-btn {
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.35);
      color: #7dd3fc;
      border-radius: 9999px;
      padding: 0.28rem 0.72rem;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
    }
    .inspect-3d-btn:hover {
      background: rgba(56, 189, 248, 0.25);
    }
    .active-3d-card {
      border-color: rgba(56, 189, 248, 0.65) !important;
      box-shadow: 0 10px 28px rgba(56, 189, 248, 0.16);
    }
    .home-architecture-section {
      background: #0b1120;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
    }
    .home-tech-section {
      background: #0f172a;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
    }
    .service-link:hover {
      text-decoration: underline;
    }
    .tier-tagline {
      color: #94a3b8;
      font-size: 0.9rem;
      margin-bottom: 1.25rem;
    }
    .tier-deliverables {
      margin-bottom: 1.5rem;
      flex-grow: 1;
    }
    .tier-deliverables strong {
      display: block;
      color: #e2e8f0;
      font-size: 0.88rem;
      margin-bottom: 0.5rem;
    }
    .tier-deliverables ul {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .tier-deliverables li {
      color: #cbd5e1;
      font-size: 0.85rem;
      margin-bottom: 0.4rem;
    }
    .tier-cta-btn {
      width: 100%;
      text-align: center;
      margin-top: auto;
    }
    .pricing-footnote {
      max-width: 1200px;
      margin: 1.5rem auto 0 auto;
      text-align: center;
      color: #94a3b8;
      font-size: 0.85rem;
    }
    .case-study-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 1.5rem;
      max-width: 1200px;
      margin: 0 auto;
    }
    .case-study-card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 14px;
      padding: 1.35rem;
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .case-study-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }
    .industry-tag {
      font-size: 0.78rem;
      font-weight: 700;
      color: #60a5fa;
      letter-spacing: 0.04em;
    }
    .metric-badge {
      font-size: 0.8rem;
      font-weight: 700;
      color: #34d399;
      background: rgba(16, 185, 129, 0.12);
      padding: 0.3rem 0.6rem;
      border-radius: 6px;
    }
    .case-study-card h3 {
      font-size: 1.15rem;
      margin: 0 0 0.55rem 0;
      color: #fff;
    }
    .case-study-summary {
      color: #94a3b8;
      font-size: 0.86rem;
      line-height: 1.5;
      margin-bottom: 0.9rem;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
    }
    .case-study-outcomes strong {
      display: block;
      color: #e2e8f0;
      font-size: 0.88rem;
      margin-bottom: 0.5rem;
    }
    .case-study-outcomes ul {
      list-style: none;
      padding: 0;
      margin: 0 0 1.25rem 0;
    }
    .case-study-outcomes li {
      color: #cbd5e1;
      font-size: 0.85rem;
      margin-bottom: 0.4rem;
    }
    .case-study-stack {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin-top: auto;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .case-study-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-top: 1.25rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }
    .cs-quick-btn {
      font-size: 0.85rem;
      font-weight: 700;
      padding: 0.5rem 0.9rem;
    }
    .cs-view-more {
      font-size: 0.85rem;
      color: #38bdf8;
      font-weight: 600;
      text-decoration: none;
    }
    .cs-view-more:hover {
      text-decoration: underline;
    }

    /* Compact Tabbed Engineering Rigor & Why Northline */
    .engineering-craftsmanship-section {
      background: #070d17;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding: 2.75rem max(6vw, 24px);
    }
    .craft-tabs-shell {
      max-width: 1200px;
      margin: 0 auto;
    }
    .craft-tabs-bar {
      display: flex;
      gap: 0.65rem;
      margin-bottom: 1.15rem;
      flex-wrap: wrap;
    }
    .craft-tab-btn {
      background: rgba(30, 41, 59, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      border-radius: 9999px;
      padding: 0.6rem 1.15rem;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .craft-tab-btn:hover {
      border-color: rgba(56, 189, 248, 0.45);
      color: #ffffff;
    }
    .craft-tab-btn.active {
      background: linear-gradient(135deg, #2563eb 0%, #0284c7 100%);
      border-color: #38bdf8;
      color: #ffffff;
      box-shadow: 0 6px 18px rgba(37, 99, 235, 0.35);
    }
    .craft-tab-panel {
      background: rgba(30, 41, 59, 0.55);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 16px;
      padding: 1.5rem 1.75rem;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
    }
    .craft-panel-grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 1.75rem;
      align-items: center;
    }
    .craft-panel-copy h3 {
      font-size: 1.25rem;
      font-weight: 800;
      color: #ffffff;
      margin: 0.65rem 0 0.5rem 0;
      line-height: 1.3;
    }
    .craft-badge {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      padding: 0.25rem 0.65rem;
      border-radius: 6px;
    }
    .badge-blue {
      background: rgba(37, 99, 235, 0.2);
      color: #93c5fd;
      border: 1px solid rgba(59, 130, 246, 0.4);
    }
    .badge-purple {
      background: rgba(168, 85, 247, 0.2);
      color: #d8b4fe;
      border: 1px solid rgba(168, 85, 247, 0.4);
    }
    .badge-green {
      background: rgba(16, 185, 129, 0.2);
      color: #6ee7b7;
      border: 1px solid rgba(16, 185, 129, 0.4);
    }
    .craft-desc {
      font-size: 0.9rem;
      color: #94a3b8;
      line-height: 1.55;
      margin: 0 0 0.85rem 0;
    }
    .craft-points {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      margin-bottom: 1rem;
      font-size: 0.85rem;
      color: #cbd5e1;
    }
    .point-item strong {
      color: #f1f5f9;
    }

    /* Bento Grid: Sprint Progress Mini Widget */
    .bento-sprint-widget {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(56, 189, 248, 0.22);
      border-radius: 12px;
      padding: 1rem 1.15rem;
      margin-bottom: 1.35rem;
      box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.05);
    }
    .sprint-widget-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.65rem;
    }
    .sprint-tag {
      font-size: 0.76rem;
      font-weight: 700;
      color: #38bdf8;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px #10b981;
      animation: pulse-glow 2s infinite ease-in-out;
    }
    .sprint-pct {
      font-size: 0.74rem;
      font-weight: 800;
      color: #34d399;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 2px 8px;
      border-radius: 9999px;
    }
    .sprint-progress-bar {
      height: 6px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 9999px;
      overflow: hidden;
      margin-bottom: 0.85rem;
    }
    .sprint-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #1d70f5, #10b981);
      border-radius: 9999px;
    }
    .sprint-tasks-list {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .sprint-task {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      font-size: 0.78rem;
      line-height: 1.35;
    }
    .task-chk {
      color: #10b981;
      font-weight: 900;
      flex-shrink: 0;
    }
    .task-arrow {
      color: #38bdf8;
      font-weight: 900;
      flex-shrink: 0;
    }
    .sprint-task.done .task-text {
      color: #94a3b8;
    }
    .sprint-task.in-progress .task-text {
      color: #f1f5f9;
      font-weight: 600;
    }

    /* Bento Grid: Horizontal Week-by-Week Timeline Pill Stack */
    .bento-timeline-widget {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(168, 85, 247, 0.25);
      border-radius: 12px;
      padding: 1rem 1.15rem;
      margin-bottom: 1.35rem;
      box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.05);
    }
    .timeline-widget-label {
      font-size: 0.72rem;
      font-weight: 800;
      color: #c084fc;
      letter-spacing: 0.08em;
      display: block;
      margin-bottom: 0.75rem;
    }
    .timeline-pills-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.5rem;
    }
    .timeline-pill {
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 0.55rem 0.45rem;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .timeline-pill.completed {
      border-color: rgba(16, 185, 129, 0.35);
      background: rgba(16, 185, 129, 0.08);
    }
    .timeline-pill.completed .wk-status {
      color: #34d399;
      font-weight: 700;
    }
    .timeline-pill.active {
      border-color: rgba(29, 112, 245, 0.45);
      background: rgba(29, 112, 245, 0.12);
    }
    .timeline-pill.active .wk-status {
      color: #38bdf8;
      font-weight: 700;
    }
    .wk-label {
      font-size: 0.68rem;
      font-weight: 800;
      color: #94a3b8;
      text-transform: uppercase;
    }
    .wk-title {
      font-size: 0.75rem;
      font-weight: 700;
      color: #f8fafc;
    }
    .wk-status {
      font-size: 0.65rem;
      color: #64748b;
    }

    /* Bento Grid: Mini Chat / Support Preview Widget */
    .bento-chat-widget {
      width: 100%;
      margin-top: 1.25rem;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3);
    }
    .chat-widget-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: rgba(30, 41, 59, 0.7);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .chat-user-avatar {
      font-size: 1.35rem;
    }
    .chat-header-info strong {
      display: block;
      font-size: 0.84rem;
      color: #f8fafc;
      font-weight: 700;
    }
    .chat-header-info small {
      color: #38bdf8;
      font-size: 0.74rem;
    }
    .chat-online-badge {
      margin-left: auto;
      font-size: 0.72rem;
      color: #34d399;
      font-weight: 700;
    }
    .chat-dialog-area {
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .chat-bubble {
      max-width: 88%;
      padding: 0.7rem 0.95rem;
      border-radius: 12px;
      font-size: 0.84rem;
      line-height: 1.45;
    }
    .user-bubble {
      background: rgba(51, 65, 85, 0.7);
      color: #f1f5f9;
      align-self: flex-start;
      border-bottom-left-radius: 2px;
    }
    .lead-bubble {
      background: linear-gradient(135deg, #1d70f5 0%, #0284c7 100%);
      color: #ffffff;
      align-self: flex-end;
      border-bottom-right-radius: 2px;
      box-shadow: 0 4px 14px rgba(29, 112, 245, 0.3);
    }
    .lead-bubble p,
    .user-bubble p {
      margin: 0;
      color: inherit;
    }
    .bubble-time {
      display: block;
      font-size: 0.68rem;
      margin-top: 4px;
      opacity: 0.8;
      text-align: right;
    }
    .read-ticks {
      color: #93c5fd;
      font-weight: 900;
      margin-left: 2px;
    }
    .design-split {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .design-col {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 8px;
      padding: 0.75rem 0.85rem;
    }
    .design-col h4 {
      font-size: 0.82rem;
      font-weight: 700;
      color: #c084fc;
      margin: 0 0 0.3rem 0;
    }
    .design-col p {
      font-size: 0.78rem;
      color: #94a3b8;
      line-height: 1.45;
      margin: 0;
    }
    .plain-lang-box {
      margin-top: auto;
      background: rgba(37, 99, 235, 0.08);
      border-left: 3px solid #38bdf8;
      border-radius: 0 8px 8px 0;
      padding: 0.85rem 1rem;
    }
    .plain-label {
      font-size: 0.75rem;
      font-weight: 800;
      color: #38bdf8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      display: block;
      margin-bottom: 0.25rem;
    }
    .plain-lang-box p {
      font-size: 0.85rem;
      color: #e2e8f0;
      line-height: 1.5;
      margin: 0;
      font-style: italic;
    }
    /* Structured 4-Step Milestone Process (Compact 4-Column Row) */
    .home-approach {
      display: block;
      max-width: 1200px;
      margin: 0 auto;
      padding: 2.75rem max(6vw, 24px);
    }
    .home-approach .approach-steps {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1rem;
    }
    .home-approach .approach-steps article {
      padding: 1.15rem;
    }
    .stack-badge {
      font-size: 0.75rem;
      background: rgba(255, 255, 255, 0.06);
      color: #cbd5e1;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
    }
    .step-num {
      font-size: 1.4rem;
      font-weight: 800;
      color: #38bdf8;
      display: block;
      margin-bottom: 0.35rem;
    }
    .final-cta-actions {
      display: flex;
      justify-content: center;
      gap: 1.25rem;
      flex-wrap: wrap;
      margin-top: 1.4rem;
    }
    .final-cta-note {
      color: #94a3b8;
      font-size: 0.85rem;
      margin-top: 1rem;
    }
    .mobile-expand-toggle,
    .mobile-home-links {
      display: none;
    }
    @media (max-width: 960px) {
      .craft-panel-grid {
        grid-template-columns: 1fr;
      }
      .home-approach .approach-steps {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 900px) {
      .home-hero {
        grid-template-columns: 1fr;
        gap: 2.5rem;
      }
    }
    @media (max-width: 640px) {
      .hero-guarantees-grid {
        grid-template-columns: 1fr;
      }

      .home-hero-section {
        padding-top: 0;
      }

      .home-hero {
        padding: 1.25rem 1rem 1rem;
        gap: 0.75rem;
      }

      .hero-top-badge {
        max-width: 100%;
        font-size: 0.6rem;
        letter-spacing: 0.05em;
        line-height: 1.35;
        padding: 0.3rem 0.6rem;
        margin-bottom: 0.6rem;
      }

      .hero-main-title {
        font-size: clamp(1.65rem, 7.5vw, 2.15rem);
        line-height: 1.08;
        margin-bottom: 0.55rem;
      }

      .hero-copy .intro {
        font-size: 0.88rem;
        line-height: 1.42;
        margin-bottom: 0.5rem;
      }

      .hero-actions {
        gap: 0.5rem;
        margin: 0.7rem 0;
      }

      .hero-pill-primary,
      .hero-pill-whatsapp {
        width: 100%;
        justify-content: center;
        padding: 0.68rem 0.95rem;
        font-size: 0.86rem;
      }

      .hero-trust-strip {
        gap: 0.35rem;
        margin-top: 0.75rem;
        padding: 0.65rem 0.85rem;
        border-radius: 10px;
      }

      .trust-strip-item {
        gap: 0;
      }

      .trust-strip-primary {
        align-items: center;
        gap: 0.45rem;
        flex-wrap: nowrap;
      }

      .trust-metric {
        font-size: 1rem;
        flex-shrink: 0;
      }

      .trust-title {
        font-size: 0.78rem;
      }

      .trust-sub {
        display: none;
      }

      .hero-panel {
        display: none;
      }

      site-project-estimator {
        display: block;
        padding: 0 0.85rem;
      }

      .panel-topline {
        margin-bottom: 0.6rem;
      }

      .panel-row {
        display: block;
        padding: 0.55rem 0;
      }

      .panel-label {
        display: block;
        margin-bottom: 0.15rem;
        font-size: 0.72rem;
      }

      .panel-stack-tags {
        justify-content: flex-start;
        flex-wrap: wrap;
      }

      .panel-value {
        display: block;
        text-align: left;
      }

      .panel-highlight-box {
        margin-top: 0.85rem;
        padding: 0.8rem;
      }

      .hero-curve-separator {
        height: 28px;
      }

      .mobile-expand-toggle {
        display: flex;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin: 0.35rem 0 0.75rem;
        padding: 0.65rem 0;
        border: 0;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        background: transparent;
        color: #7dd3fc;
        font: inherit;
        font-size: 0.86rem;
        font-weight: 700;
        text-align: left;
        cursor: pointer;
      }

      .mobile-expand-toggle span {
        font-size: 1.1rem;
        line-height: 1;
      }

      .mobile-service-details:not(.mobile-expanded),
      .mobile-tier-details:not(.mobile-expanded),
      .mobile-case-details:not(.mobile-expanded) {
        display: none;
      }

      .mobile-service-details .card-problem {
        margin: 0 0 0.75rem;
      }

      .mobile-service-details .card-feature-list,
      .mobile-tier-details .tier-deliverables {
        margin-bottom: 0.9rem;
      }

      .mobile-home-links {
        display: flex;
        overflow-x: auto;
        gap: 0.5rem;
        padding: 0.65rem 1rem;
        background: #0f172a;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        scrollbar-width: none;
      }

      .mobile-home-links a {
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        padding: 0.42rem 0.85rem;
        border: 1px solid rgba(56, 189, 248, 0.28);
        border-radius: 9999px;
        background: rgba(56, 189, 248, 0.08);
        color: #bae6fd;
        font-size: 0.78rem;
        font-weight: 700;
        text-decoration: none;
      }

      /* Keep full card content available without stacking every card vertically. */
      .service-grid,
      .pricing-grid,
      .case-study-grid {
        display: flex;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        -webkit-overflow-scrolling: touch;
        gap: 0.85rem;
        padding: 0.1rem 0.1rem 0.85rem;
        scrollbar-width: thin;
        scrollbar-color: rgba(56, 189, 248, 0.55) rgba(255, 255, 255, 0.08);
      }

      .section-heading-actions p {
        display: none;
      }

      .service-card,
      .price-card,
      .case-study-card {
        flex: 0 0 min(84%, 320px);
        max-width: min(84%, 320px);
        scroll-snap-align: start;
        padding: 0.95rem;
      }

      .price-value {
        font-size: 1.65rem;
      }

      .tier-tagline {
        font-size: 0.82rem;
        margin-bottom: 0.6rem;
      }

      .case-study-card h3,
      .service-card h3 {
        font-size: 1.05rem;
        margin-bottom: 0.35rem;
      }

      .service-card {
        min-height: 0;
      }

      .card-feature-list,
      .tier-deliverables {
        margin-bottom: 0.9rem;
      }

      .pricing-footnote {
        margin-top: 0.8rem;
        text-align: left;
      }

      .engineering-craftsmanship-section {
        padding: 1.65rem 1rem;
      }

      .craft-tabs-bar {
        flex-wrap: nowrap;
        overflow-x: auto;
        padding-bottom: 0.35rem;
      }

      .craft-tab-btn {
        flex-shrink: 0;
        padding: 0.45rem 0.8rem;
        font-size: 0.78rem;
      }

      .craft-tab-panel {
        padding: 1rem;
      }

      .craft-panel-copy h3 {
        font-size: 1.04rem;
      }

      .craft-panel-copy .plain-lang-box {
        display: none;
      }

      .bento-sprint-widget,
      .bento-timeline-widget,
      .bento-chat-widget {
        display: none;
      }

      .case-study-card {
        height: auto;
      }

      .case-study-summary {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
        overflow: hidden;
      }

      .case-study-card.mobile-expanded .case-study-summary {
        display: block;
      }

      .case-study-actions {
        align-items: stretch;
        flex-direction: column;
      }

      .cs-quick-btn {
        justify-content: center;
      }

      .home-approach {
        display: block;
        padding: 1.65rem 1rem;
      }

      .home-approach .section-heading {
        margin-bottom: 1.25rem;
      }

      .home-approach .approach-steps {
        display: flex;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        -webkit-overflow-scrolling: touch;
        gap: 0.75rem;
        padding: 0.1rem 0.1rem 0.75rem;
        scrollbar-width: thin;
        scrollbar-color: rgba(56, 189, 248, 0.55) rgba(255, 255, 255, 0.08);
      }

      .home-approach .approach-steps article {
        flex: 0 0 min(84%, 320px);
        scroll-snap-align: start;
        padding: 1rem;
      }

      .home-approach .approach-steps h3 {
        font-size: 0.95rem;
      }

      .home-approach .approach-steps p {
        font-size: 0.82rem;
        line-height: 1.45;
      }

      .final-cta-actions {
        display: grid;
        gap: 0.65rem;
        margin-top: 1.1rem;
      }

      .final-cta-actions .button {
        width: 100%;
      }
    }
  `]
})
export class HomeComponent {
  readonly settings = inject(SiteSettingsService);
  readonly services = serviceDrafts;
  readonly tiers = packagedTiers;
  readonly caseStudies = caseStudyDrafts;
  activeCraftTab: 'fintech' | 'architecture' | 'devops' = 'fintech';
  activeService3d = 'custom-software-development';
  showAllServices = false;
  showAllCaseStudies = false;
  private readonly expandedServices = new Set<string>();
  private readonly expandedTiers = new Set<string>();
  private readonly expandedCaseStudies = new Set<string>();

  get visibleServices() {
    return this.showAllServices ? this.services : this.services.slice(0, 3);
  }

  get visibleCaseStudies() {
    if (this.showAllCaseStudies) {
      return this.caseStudies;
    }
    return this.caseStudies.filter((s) =>
      ['restaurant-pos-saas', 'fintech-reconciliation-portal', 'logistics-inventory-system'].includes(s.slug),
    );
  }

  isMobileFeaturedService(slug: string): boolean {
    return ['custom-software-development', 'saas-development', 'spring-boot-apis'].includes(slug);
  }

  isServiceExpanded(slug: string): boolean {
    return this.expandedServices.has(slug);
  }

  toggleServiceDetails(slug: string): void {
    this.toggleExpanded(this.expandedServices, slug);
  }

  isTierExpanded(id: string): boolean {
    return this.expandedTiers.has(id);
  }

  toggleTierDetails(id: string): void {
    this.toggleExpanded(this.expandedTiers, id);
  }

  isCaseStudyExpanded(slug: string): boolean {
    return this.expandedCaseStudies.has(slug);
  }

  toggleCaseStudyDetails(slug: string): void {
    this.toggleExpanded(this.expandedCaseStudies, slug);
  }

  private toggleExpanded(expanded: Set<string>, key: string): void {
    if (expanded.has(key)) {
      expanded.delete(key);
    } else {
      expanded.add(key);
    }
  }
}
