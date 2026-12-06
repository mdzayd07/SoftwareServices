import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type * as THREE from 'three';
import {
  MountedThreeStage,
  createAtmosphericBacklight,
  createLabelPlaqueTexture,
  createShadowCatcherStage,
  mountThreeStage,
} from './three-scene-utils';

export interface DomainOrAboutNode {
  id: string;
  label: string;
  badge: string;
  accent: string;
  summary: string;
}

const DOMAIN_NODES: DomainOrAboutNode[] = [
  {
    id: 'fintech',
    label: 'FinTech & Banking',
    badge: 'ACID LEDGERS · UPI / NEFT',
    accent: '#38bdf8',
    summary: 'Double-entry ledger engines, payment clearing reconciliation, immutable audit trails, and zero rounding drift.',
  },
  {
    id: 'healthcare',
    label: 'Healthcare & Telemed',
    badge: 'EHR · PRIVACY & RBAC',
    accent: '#10b981',
    summary: 'Role-restricted patient records, appointment workflows, encrypted document storage, and audit-compliant access.',
  },
  {
    id: 'ecommerce',
    label: 'E-Commerce & Retail',
    badge: 'CHECKOUT · GST & POS',
    accent: '#f59e0b',
    summary: 'High-concurrency catalogs, Razorpay/Stripe checkout, GST invoicing, and multi-counter POS sync.',
  },
  {
    id: 'saas',
    label: 'Enterprise SaaS',
    badge: 'MULTI-TENANT CLOUD',
    accent: '#a855f7',
    summary: 'Tenant-isolated data models, recurring billing engines, custom domains, and operator admin consoles.',
  },
  {
    id: 'logistics',
    label: 'Logistics & Warehousing',
    badge: 'BARCODE · FLEET SYNC',
    accent: '#06b6d4',
    summary: 'Zebra HID barcode scanning, offline-tolerant hub inventory, dispatch routing, and live stock reconciliation.',
  },
  {
    id: 'education',
    label: 'Education & EdTech',
    badge: 'LMS · PORTALS',
    accent: '#ec4899',
    summary: 'Interactive student/faculty portals, assessment workflows, fee billing, and real-time progress analytics.',
  },
];

const ABOUT_NODES: DomainOrAboutNode[] = [
  {
    id: 'excellence',
    label: 'Engineering Excellence',
    badge: 'JAVA 21 · ANGULAR 22',
    accent: '#38bdf8',
    summary: 'Senior hands-on architects writing clean, strongly typed, maintainable production code from day one.',
  },
  {
    id: 'collaboration',
    label: 'Direct Collaboration',
    badge: 'PLAIN LANGUAGE · WHATSAPP',
    accent: '#22c55e',
    summary: 'Zero agency middlemen. Direct architect reviews explained in clear cost, speed, and reliability trade-offs.',
  },
  {
    id: 'architecture',
    label: 'Software Architecture',
    badge: 'HLD & LLD BLUEPRINTS',
    accent: '#a855f7',
    summary: 'Relational ERDs, API contracts, and system diagrams approved before coding begins—preventing costly rewrites.',
  },
  {
    id: 'product',
    label: 'Product Development',
    badge: '40/40/20 MILESTONES',
    accent: '#f59e0b',
    summary: 'Outcome-driven sprints with working staging previews every week and 100% source code & IP ownership.',
  },
  {
    id: 'delivery',
    label: 'Continuous Delivery',
    badge: 'DOCKER · CI/CD SLA',
    accent: '#60a5fa',
    summary: 'Containerized deployments, Flyway database migrations, automated backups, and 30-day post-launch warranty.',
  },
];

@Component({
  selector: 'site-domain-about-3d',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="da-3d-shell">
      <div class="da-grid">
        <div class="da-canvas-box">
          <div class="da-topbar">
            <span>{{ mode === 'domains' ? '🌐 INTERACTIVE 3D DOMAIN EXPLORER' : '💎 3D ENGINEERING PILLARS' }}</span>
            <small>Drag / Touch to rotate · Click node</small>
          </div>
          @if (!useFallback) {
            <div #canvasHost class="da-canvas-host" role="img" [attr.aria-label]="mode === 'domains' ? 'Interactive 3D domain experience objects' : 'Interactive 3D engineering pillars'"></div>
          } @else {
            <div class="da-fallback">
              @for (item of nodes; track item.id) {
                <button type="button" class="da-pill" [class.active]="selectedNode.id === item.id" (click)="selectNode(item.id)">
                  {{ item.label }}
                </button>
              }
            </div>
          }
          @if (hoveredLabel && !useFallback) {
            <div class="da-hover-chip">{{ hoveredLabel }}</div>
          }
        </div>

        <div class="da-info-col">
          <div class="da-pills" role="tablist">
            @for (item of nodes; track item.id) {
              <button
                type="button"
                role="tab"
                class="da-pill"
                [class.active]="selectedNode.id === item.id"
                [attr.aria-selected]="selectedNode.id === item.id"
                (click)="selectNode(item.id)">
                {{ item.label }}
              </button>
            }
          </div>
          <article class="da-card" [style.borderColor]="selectedNode.accent">
            <span class="da-badge" [style.color]="selectedNode.accent">{{ selectedNode.badge }}</span>
            <h3>{{ selectedNode.label }}</h3>
            <p>{{ selectedNode.summary }}</p>
          </article>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .da-3d-shell {
      max-width: 1200px;
      margin: 0 auto 2rem auto;
    }
    .da-grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 1.25rem;
      align-items: center;
    }
    .da-canvas-box {
      position: relative;
      background: linear-gradient(155deg, rgba(15, 23, 42, 0.92), rgba(7, 13, 23, 0.98));
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 16px;
      padding: 0.8rem;
    }
    .da-topbar {
      display: flex;
      justify-content: space-between;
      font-size: 0.72rem;
      font-weight: 800;
      color: #7dd3fc;
      letter-spacing: 0.06em;
      padding: 0 0.2rem 0.5rem;
    }
    .da-topbar small {
      color: #94a3b8;
      font-weight: 500;
      letter-spacing: 0;
    }
    .da-canvas-host {
      width: 100%;
      height: 270px;
      border-radius: 12px;
      background: radial-gradient(circle at 50% 50%, rgba(37, 99, 235, 0.2), rgba(7, 13, 23, 0.88) 75%);
      touch-action: none;
    }
    .da-hover-chip {
      position: absolute;
      bottom: 1.25rem;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.94);
      border: 1px solid rgba(56, 189, 248, 0.5);
      color: #e0f2fe;
      font-size: 0.76rem;
      font-weight: 700;
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
      pointer-events: none;
    }
    .da-info-col {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .da-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }
    .da-pill {
      background: rgba(30, 41, 59, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      border-radius: 9999px;
      padding: 0.4rem 0.85rem;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }
    .da-pill.active {
      background: linear-gradient(135deg, #2563eb, #0284c7);
      border-color: #38bdf8;
      color: #ffffff;
    }
    .da-card {
      background: rgba(30, 41, 59, 0.65);
      border: 1px solid rgba(56, 189, 248, 0.35);
      border-radius: 14px;
      padding: 1.25rem;
    }
    .da-badge {
      display: block;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      margin-bottom: 0.3rem;
    }
    .da-card h3 {
      margin: 0 0 0.45rem 0;
      font-size: 1.25rem;
      color: #ffffff;
    }
    .da-card p {
      margin: 0;
      font-size: 0.9rem;
      color: #cbd5e1;
      line-height: 1.55;
    }
    .da-fallback {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      padding: 0.75rem;
    }
    @media (max-width: 900px) {
      .da-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .da-canvas-host { height: 220px; }
      .da-topbar small { display: none; }
      .da-pills { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 0.3rem; }
      .da-pill { flex-shrink: 0; }
    }
  `],
})
export class DomainAbout3dComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvasHost') canvasHost?: ElementRef<HTMLElement>;

  @Input() mode: 'domains' | 'about' = 'domains';

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  hoveredLabel: string | null = null;
  useFallback = !isPlatformBrowser(this.platformId);
  selectedNode: DomainOrAboutNode = DOMAIN_NODES[0];

  private stage?: MountedThreeStage;
  private nodeGroups = new Map<string, THREE.Group>();
  private hoveredId: string | null = null;

  get nodes(): DomainOrAboutNode[] {
    return this.mode === 'about' ? ABOUT_NODES : DOMAIN_NODES;
  }

  ngAfterViewInit(): void {
    this.selectedNode = this.nodes[0];
    if (!isPlatformBrowser(this.platformId) || !this.canvasHost) {
      this.useFallback = true;
      return;
    }
    void this.initScene(this.canvasHost.nativeElement);
  }

  selectNode(id: string): void {
    const found = this.nodes.find((n) => n.id === id);
    if (found) {
      this.selectedNode = found;
    }
  }

  private async initScene(host: HTMLElement): Promise<void> {
    const list = this.nodes;
    this.stage = await mountThreeStage(
      host,
      this.ngZone,
      {
        fov: 37,
        position: [0, 1.72, 5.9],
        target: [0, 0, 0],
        environment: 'studio-neutral',
        environmentIntensity: 0.72,
        exposure: 1.06,
        bloom: { strength: 0.14, radius: 0.3, threshold: 0.95 },
      },
      ({ THREE, RoundedBoxGeometry, scene, camera, isMobile, reducedMotion, interactiveMeshes }) => {
        scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.55));
        const key = new THREE.DirectionalLight(0xf8fafc, 2.0);
        key.position.set(4, 7, 5);
        if (!isMobile) {
          key.castShadow = true;
          key.shadow.mapSize.set(1024, 1024);
        }
        scene.add(key);

        const backlight = createAtmosphericBacklight(THREE, 3.6, '#2563eb', '#6366f1');
        backlight.position.set(0, 0.35, -2.5);
        scene.add(backlight);

        const shadowStage = createShadowCatcherStage(THREE, 4.0);
        shadowStage.position.y = -0.98;
        scene.add(shadowStage);

        const group = new THREE.Group();
        scene.add(group);

        const chromeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.18 });
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.65, 32),
          new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, metalness: 0.7, roughness: 0.18, clearcoat: 1 }),
        );
        const gyro = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.016, 12, 48), chromeMat);
        group.add(core, gyro);

        const metalMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          metalness: 0.88,
          roughness: 0.2,
          clearcoat: 0.55,
        });

        const radius = 2.1;
        list.forEach((item, idx) => {
          const angle = (idx / list.length) * Math.PI * 2;
          const nodeGrp = new THREE.Group();
          nodeGrp.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
          nodeGrp.userData['interactiveId'] = item.id;

          const colorHex = parseInt(item.accent.replace('#', ''), 16);
          // Architectural sculpted glass-and-titanium monolith pillar instead of raw Platonic shapes
          const monolith = new THREE.Mesh(
            new RoundedBoxGeometry(0.62, 0.72, 0.22, 4, 0.045),
            metalMat,
          );
          monolith.castShadow = true;
          const cap = new THREE.Mesh(
            new RoundedBoxGeometry(0.44, 0.14, 0.26, 3, 0.02),
            new THREE.MeshPhysicalMaterial({ color: colorHex, metalness: 0.45, roughness: 0.16, clearcoat: 1 }),
          );
          cap.position.y = 0.24;
          nodeGrp.add(monolith, cap);

          const plaqueHolder = new THREE.Group();
          plaqueHolder.position.y = -0.62;
          const plaqueRim = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.42, 0.04, 3, 0.015), metalMat);
          const plaqueFace = new THREE.Mesh(
            new THREE.PlaneGeometry(1.08, 0.38),
            new THREE.MeshBasicMaterial({
              map: createLabelPlaqueTexture(THREE, item.label, item.badge.split(' · ')[0], item.accent),
            }),
          );
          plaqueFace.position.z = 0.022;
          plaqueHolder.add(plaqueRim, plaqueFace);
          nodeGrp.add(plaqueHolder);

          this.nodeGroups.set(item.id, nodeGrp);
          interactiveMeshes.push(nodeGrp);
          group.add(nodeGrp);
        });

        return {
          onHover: (hit) => {
            const id = hit?.userData['interactiveId'] as string | undefined;
            this.hoveredId = id ?? null;
            const found = list.find((n) => n.id === id);
            const next = found ? found.label : null;
            if (next !== this.hoveredLabel) {
              this.ngZone.run(() => {
                this.hoveredLabel = next;
                this.cdr.markForCheck();
              });
            }
          },
          onClick: (hit) => {
            const id = hit?.userData['interactiveId'] as string | undefined;
            if (id) {
              this.ngZone.run(() => {
                this.selectNode(id);
                this.cdr.markForCheck();
              });
            }
          },
          onFrame: (elapsed, delta) => {
            if (!reducedMotion && !this.hoveredId) {
              group.rotation.y += delta * 0.2;
              gyro.rotation.x += delta * 0.55;
            }
            this.nodeGroups.forEach((grp, id) => {
              grp.lookAt(camera.position.x, grp.position.y, camera.position.z);
              const isHov = this.hoveredId === id;
              const isSel = this.selectedNode.id === id;
              const targetScale = isHov ? 1.2 : isSel ? 1.12 : 0.96;
              grp.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
              grp.position.y = (isSel ? 0.2 : 0) + (reducedMotion ? 0 : Math.sin(elapsed * 1.3) * 0.035);
            });
          },
        };
      },
      () => {
        this.ngZone.run(() => {
          this.useFallback = true;
          this.cdr.markForCheck();
        });
      },
    );
  }

  ngOnDestroy(): void {
    this.stage?.destroy();
  }
}
