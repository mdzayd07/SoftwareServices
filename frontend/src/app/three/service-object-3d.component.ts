import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnDestroy,
  Output,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import type * as THREE from 'three';
import type { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  MountedThreeStage,
  ThreeModule,
  createAtmosphericBacklight,
  createDashboardTexture,
  createFrostedUiCard,
  createShadowCatcherStage,
  mountThreeStage,
} from './three-scene-utils';

export interface Service3dPreset {
  slug: string;
  shortLabel: string;
  title: string;
  accent: string;
  caption: string;
  route?: string;
}

const SERVICE_3D_PRESETS: Service3dPreset[] = [
  {
    slug: 'custom-software-development',
    shortLabel: 'Custom Software',
    title: 'Custom Software Development',
    accent: '#38bdf8',
    caption: 'Interactive 3D workstation with modular operational portals and workflow automation.',
    route: '/services/custom-software-development',
  },
  {
    slug: 'saas-development',
    shortLabel: 'SaaS Platforms',
    title: 'SaaS Product Development',
    accent: '#a855f7',
    caption: 'Multi-tenant 3D dashboard layers with isolated tenant provisioning and subscription billing.',
    route: '/services/saas-development',
  },
  {
    slug: 'spring-boot-apis',
    shortLabel: 'Backend APIs',
    title: 'Java & Spring Boot Backend',
    accent: '#22c55e',
    caption: '3D server blade cluster with high-throughput REST endpoints and security boundaries.',
    route: '/services/spring-boot-apis',
  },
  {
    slug: 'angular-frontend',
    shortLabel: 'Frontend UI',
    title: 'Angular Frontend Engineering',
    accent: '#f43f5e',
    caption: '3D browser frame with layered standalone UI components and SSR hydration.',
    route: '/services/angular-frontend',
  },
  {
    slug: 'cloud-devops-deployment',
    shortLabel: 'Cloud & DevOps',
    title: 'Cloud Hosting & Docker DevOps',
    accent: '#0ea5e9',
    caption: '3D containerized infrastructure cluster with automated CI/CD pipeline flows.',
    route: '/services/cloud-devops-deployment',
  },
  {
    slug: 'system-hardware-integration',
    shortLabel: 'POS & Hardware',
    title: 'Barcode & POS Integration',
    accent: '#f59e0b',
    caption: '3D retail POS terminal paired with barcode scan beam and ESC/POS printer sync.',
    route: '/services/system-hardware-integration',
  },
  {
    slug: 'database-engineering',
    shortLabel: 'Database Eng.',
    title: 'Database Engineering (PostgreSQL / MySQL)',
    accent: '#60a5fa',
    caption: '3D relational cylinder clusters connected to distributed read/audit nodes with live data flow.',
    route: '/banking-domain-experience',
  },
  {
    slug: 'ai-integration',
    shortLabel: 'AI Integration',
    title: 'AI Workflow & LLM Integration',
    accent: '#c084fc',
    caption: '3D neural network topology with pulsing inference nodes and enterprise API guardrails.',
    route: '/contact',
  },
  {
    slug: 'technical-discovery',
    shortLabel: 'HLD/LLD Blueprint',
    title: 'Technical Discovery & Architecture',
    accent: '#2dd4bf',
    caption: 'Interactive 3D architectural wireframe blueprint drafted before sprint execution.',
    route: '/services/technical-discovery',
  },
];

@Component({
  selector: 'site-service-object-3d',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="svc-3d-shell">
      @if (showSelector) {
        <div class="svc-preset-bar" role="tablist" aria-label="Interactive 3D service objects">
          @for (preset of presets; track preset.slug) {
            <button
              type="button"
              role="tab"
              class="svc-preset-btn"
              [class.active]="currentPreset.slug === preset.slug"
              [attr.aria-selected]="currentPreset.slug === preset.slug"
              (click)="selectPreset(preset.slug)">
              {{ preset.shortLabel }}
            </button>
          }
        </div>
      }

      <div class="svc-3d-stage" [class.compact-stage]="!showSelector">
        <div class="svc-stage-header">
          <span class="stage-tag" [style.color]="currentPreset.accent">● INTERACTIVE 3D OBJECT</span>
          <small>Drag / Touch to rotate · Click object to pulse</small>
        </div>

        @if (!useFallback) {
          <div #canvasHost class="svc-canvas-host" role="img" [attr.aria-label]="'Interactive 3D visualization for ' + currentPreset.title"></div>
        } @else {
          <div class="svc-fallback-box">
            <strong>{{ currentPreset.title }}</strong>
            <p>{{ currentPreset.caption }}</p>
          </div>
        }

        <div class="svc-stage-footer">
          <div>
            <strong>{{ currentPreset.title }}</strong>
            <p>{{ currentPreset.caption }}</p>
          </div>
          @if (currentPreset.route && showSelector) {
            <a [routerLink]="currentPreset.route" class="svc-detail-link">View Service Details →</a>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .svc-3d-shell {
      max-width: 1200px;
      margin: 0 auto 1.5rem auto;
    }
    .svc-preset-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-bottom: 0.9rem;
    }
    .svc-preset-btn {
      background: rgba(30, 41, 59, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      border-radius: 9999px;
      padding: 0.4rem 0.85rem;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .svc-preset-btn:hover {
      border-color: rgba(56, 189, 248, 0.5);
      color: #ffffff;
    }
    .svc-preset-btn.active {
      background: linear-gradient(135deg, #2563eb, #0284c7);
      border-color: #38bdf8;
      color: #ffffff;
    }
    .svc-3d-stage {
      background: linear-gradient(155deg, rgba(15, 23, 42, 0.92), rgba(7, 13, 23, 0.98));
      border: 1px solid rgba(56, 189, 248, 0.24);
      border-radius: 16px;
      padding: 0.85rem;
    }
    .svc-stage-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 0 0.25rem 0.5rem;
    }
    .svc-stage-header small {
      color: #94a3b8;
      font-weight: 500;
      letter-spacing: 0;
    }
    .svc-canvas-host {
      width: 100%;
      height: 270px;
      border-radius: 12px;
      background: radial-gradient(circle at 50% 48%, rgba(37, 99, 235, 0.2), rgba(7, 13, 23, 0.85) 75%);
      border: 1px solid rgba(255, 255, 255, 0.06);
      touch-action: none;
    }
    .compact-stage .svc-canvas-host {
      height: 250px;
    }
    .svc-stage-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.75rem 0.35rem 0.15rem;
    }
    .svc-stage-footer strong {
      display: block;
      font-size: 0.95rem;
      color: #f8fafc;
      margin-bottom: 0.15rem;
    }
    .svc-stage-footer p {
      margin: 0;
      font-size: 0.82rem;
      color: #94a3b8;
    }
    .svc-detail-link {
      flex-shrink: 0;
      color: #38bdf8;
      font-size: 0.84rem;
      font-weight: 700;
      text-decoration: none;
      white-space: nowrap;
    }
    .svc-detail-link:hover {
      text-decoration: underline;
    }
    .svc-fallback-box {
      padding: 1.5rem;
      text-align: center;
      color: #cbd5e1;
    }
    @media (max-width: 640px) {
      .svc-preset-bar {
        flex-wrap: nowrap;
        overflow-x: auto;
        padding-bottom: 0.3rem;
        scrollbar-width: none;
      }
      .svc-preset-btn {
        flex-shrink: 0;
      }
      .svc-canvas-host {
        height: 220px;
      }
      .svc-stage-header small {
        display: none;
      }
      .svc-stage-footer {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.45rem;
      }
    }
  `],
})
export class ServiceObject3dComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvasHost') canvasHost?: ElementRef<HTMLElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly presets = SERVICE_3D_PRESETS;
  currentPreset: Service3dPreset = SERVICE_3D_PRESETS[0];
  useFallback = !isPlatformBrowser(this.platformId);

  @Input() showSelector = true;
  @Input() set activeServiceSlug(slug: string | null) {
    if (slug) {
      this.selectPreset(slug, false);
    }
  }
  @Output() serviceSelected = new EventEmitter<string>();

  private stage?: MountedThreeStage;
  private threeMod?: ThreeModule;
  private roundedCtor?: typeof RoundedBoxGeometry;
  private modelPivot?: THREE.Group;
  private animatedPackets: Array<{ curve: THREE.CatmullRomCurve3; mesh: THREE.Mesh; speed: number; offset: number }> = [];
  private fresnelMats: THREE.ShaderMaterial[] = [];
  private pulseBoost = 0;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.canvasHost) {
      this.useFallback = true;
      return;
    }
    void this.initScene(this.canvasHost.nativeElement);
  }

  selectPreset(slug: string, emit = true): void {
    const found = SERVICE_3D_PRESETS.find((p) => p.slug === slug);
    if (found) {
      this.currentPreset = found;
      this.rebuildActiveModel();
      if (emit) {
        this.serviceSelected.emit(slug);
      }
    }
  }

  private async initScene(host: HTMLElement): Promise<void> {
    this.stage = await mountThreeStage(
      host,
      this.ngZone,
      {
        fov: 37,
        position: [0.4, 1.8, 5.2],
        target: [0, 0.08, 0],
        environment: 'studio-neutral',
        environmentIntensity: 0.72,
        exposure: 1.06,
        bloom: { strength: 0.14, radius: 0.3, threshold: 0.95 },
      },
      ({ THREE, RoundedBoxGeometry, scene, isMobile, reducedMotion, interactiveMeshes }) => {
        this.threeMod = THREE;
        this.roundedCtor = RoundedBoxGeometry;
        scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.55));
        const key = new THREE.DirectionalLight(0xf8fafc, 2.0);
        key.position.set(4, 7, 5);
        if (!isMobile) {
          key.castShadow = true;
          key.shadow.mapSize.set(1024, 1024);
        }
        scene.add(key);

        const backlight = createAtmosphericBacklight(THREE, 2.8, '#2563eb', '#6366f1');
        backlight.position.set(0, 0.3, -2.2);
        scene.add(backlight);

        const pivot = new THREE.Group();
        pivot.userData['interactiveId'] = 'service-model';
        this.modelPivot = pivot;
        scene.add(pivot);
        interactiveMeshes.push(pivot);

        const shadowStage = createShadowCatcherStage(THREE, 2.8);
        shadowStage.position.y = -1.05;
        scene.add(shadowStage);

        this.rebuildActiveModel();

        return {
          onClick: () => {
            this.pulseBoost = 1.0;
          },
          onFrame: (elapsed, delta) => {
            if (!reducedMotion && this.modelPivot) {
              this.modelPivot.rotation.y += delta * (0.28 + this.pulseBoost * 1.4);
              this.modelPivot.position.y = Math.sin(elapsed * 1.3) * 0.04;
            }
            if (this.pulseBoost > 0) {
              this.pulseBoost = Math.max(0, this.pulseBoost - delta * 1.8);
            }
            if (this.modelPivot) {
              const s = 1 + this.pulseBoost * 0.08;
              this.modelPivot.scale.set(s, s, s);
            }
            if (!reducedMotion) {
              this.animatedPackets.forEach((pkt) => {
                const t = ((elapsed * pkt.speed + pkt.offset) % 1 + 1) % 1;
                pkt.curve.getPointAt(t, pkt.mesh.position);
              });
            }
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

  private rebuildActiveModel(): void {
    const THREE = this.threeMod;
    const pivot = this.modelPivot;
    if (!THREE || !pivot) return;

    while (pivot.children.length > 0) {
      pivot.remove(pivot.children[0]);
    }
    this.animatedPackets = [];
    this.fresnelMats = [];

    const makeBox = (w: number, h: number, d: number, rad = 0.03) =>
      this.roundedCtor ? new this.roundedCtor(w, h, d, 4, rad) : new THREE.BoxGeometry(w, h, d);

    const slug = this.currentPreset.slug;
    const accentHex = parseInt(this.currentPreset.accent.replace('#', ''), 16);
    const anodized = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      metalness: 0.88,
      roughness: 0.18,
      clearcoat: 0.55,
    });
    const chrome = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.94, roughness: 0.14 });

    if (slug === 'custom-software-development') {
      const base = new THREE.Mesh(makeBox(2.05, 0.09, 1.32, 0.035), anodized);
      base.position.y = -0.35;
      pivot.add(base);
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 20), chrome);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(0, -0.3, -0.6);
      pivot.add(hinge);
      const lid = new THREE.Mesh(makeBox(2.05, 1.26, 0.055, 0.024), anodized);
      lid.position.set(0, 0.28, -0.62);
      lid.rotation.x = -0.22;
      pivot.add(lid);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.88, 1.12),
        new THREE.MeshBasicMaterial({
          map: createDashboardTexture(THREE, {
            title: 'Enterprise Operations ERP',
            accent: '#38bdf8',
            badge: 'CUSTOM',
            lines: ['GST Billing · RBAC Audit', 'Order Sync: 100% Verified'],
          }),
        }),
      );
      screen.position.set(0, 0.28, -0.585);
      screen.rotation.x = -0.22;
      pivot.add(screen);
    } else if (slug === 'saas-development') {
      const mainTex = createDashboardTexture(THREE, {
        title: 'Multi-Tenant SaaS Console',
        accent: '#818cf8',
        badge: 'SUBSCRIPTIONS',
        lines: ['Active Tenants: 320', 'Stripe / Razorpay: Live ✓'],
      });
      const mainCard = createFrostedUiCard(THREE, this.roundedCtor!, 2.05, 1.24, mainTex);
      pivot.add(mainCard);
      [-1.24, 1.24].forEach((x, idx) => {
        const wingTex = createDashboardTexture(THREE, {
          title: idx === 0 ? 'Tenant Billing' : 'Role RBAC',
          accent: idx === 0 ? '#38bdf8' : '#a78bfa',
          badge: idx === 0 ? 'MRR' : 'AUTH',
          lines: [idx === 0 ? 'GST / Invoices: Auto' : 'Tenant Isolation: Strict'],
        });
        const wing = createFrostedUiCard(THREE, this.roundedCtor!, 0.72, 0.48, wingTex);
        wing.position.set(x, 0.14, 0.34);
        wing.rotation.y = idx === 0 ? 0.34 : -0.34;
        pivot.add(wing);
      });
    } else if (slug === 'spring-boot-apis') {
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(makeBox(1.45, 0.24, 0.92, 0.028), anodized);
        blade.position.y = (i - 1.5) * 0.32;
        pivot.add(blade);
        const rail = new THREE.Mesh(makeBox(1.32, 0.15, 0.02, 0.008), chrome);
        rail.position.set(0, blade.position.y, 0.455);
        pivot.add(rail);
        const led = new THREE.Mesh(
          new THREE.SphereGeometry(0.022, 10, 10),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x34d399 : 0x60a5fa }),
        );
        led.position.set(-0.56, blade.position.y, 0.475);
        pivot.add(led);
      }
      this.addCurvePacket(THREE, pivot, new THREE.Vector3(-1.35, -0.4, 0.4), new THREE.Vector3(0, 0.65, 0), 0x34d399, 0);
      this.addCurvePacket(THREE, pivot, new THREE.Vector3(1.35, -0.4, 0.4), new THREE.Vector3(0, 0.65, 0), 0x60a5fa, 0.5);
    } else if (slug === 'angular-frontend') {
      const uiTex = createDashboardTexture(THREE, {
        title: 'Angular 22 Standalone UI',
        accent: '#f43f5e',
        badge: 'SSR',
        lines: ['Lighthouse: Fast Hydration', 'Responsive Layout: 390px+'],
      });
      const mainBrowser = createFrostedUiCard(THREE, this.roundedCtor!, 2.05, 1.24, uiTex);
      mainBrowser.position.z = -0.22;
      pivot.add(mainBrowser);
      [-0.56, 0.56].forEach((x, idx) => {
        const layerCard = new THREE.Mesh(
          makeBox(0.76, 0.5, 0.04, 0.02),
          new THREE.MeshPhysicalMaterial({
            color: idx === 0 ? 0x1e3a8a : 0x312e81,
            roughness: 0.14,
            clearcoat: 1,
            transparent: true,
            opacity: 0.78,
          }),
        );
        layerCard.position.set(x, idx === 0 ? 0.25 : -0.22, 0.28);
        pivot.add(layerCard);
      });
    } else if (slug === 'cloud-devops-deployment') {
      const podMat = new THREE.MeshPhysicalMaterial({
        color: 0xcbd5e1,
        metalness: 0.22,
        roughness: 0.18,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.88,
      });
      [
        [0, 0.32, 0, 0.42],
        [-0.36, 0.18, 0.08, 0.3],
        [0.36, 0.18, -0.06, 0.28],
      ].forEach(([cx, cy, cz, cr]) => {
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(cr, 28, 28), podMat);
        sphere.position.set(cx, cy, cz);
        pivot.add(sphere);
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.016, 12, 64), chrome);
      ring.rotation.x = Math.PI / 2.6;
      ring.position.y = 0.22;
      pivot.add(ring);
      for (let i = 0; i < 3; i++) {
        const container = new THREE.Mesh(
          makeBox(0.42, 0.32, 0.42, 0.04),
          new THREE.MeshPhysicalMaterial({ color: 0x0284c7, metalness: 0.72, roughness: 0.2, clearcoat: 0.7 }),
        );
        const angle = (i * Math.PI * 2) / 3;
        container.position.set(Math.cos(angle) * 0.86, -0.34, Math.sin(angle) * 0.86);
        pivot.add(container);
      }
    } else if (slug === 'system-hardware-integration') {
      const stand = new THREE.Mesh(makeBox(1.15, 0.22, 1.32, 0.035), anodized);
      stand.position.y = -0.45;
      pivot.add(stand);
      const posScreen = createFrostedUiCard(
        THREE,
        this.roundedCtor!,
        1.14,
        0.82,
        createDashboardTexture(THREE, {
          title: 'POS & Zebra HID Sync',
          accent: '#f59e0b',
          badge: 'ESC/POS',
          lines: ['Barcode Scan: 45ms', 'Thermal Print: Ready ✓'],
        }),
      );
      posScreen.position.set(0, 0.25, -0.2);
      posScreen.rotation.x = -0.25;
      pivot.add(posScreen);
      const laser = new THREE.Mesh(makeBox(1.25, 0.02, 0.02, 0.008), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      laser.position.set(0, -0.2, 0.72);
      pivot.add(laser);
    } else if (slug === 'database-engineering') {
      const outerGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 1.0, 36),
        new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.32 }),
      );
      pivot.add(outerGlass);
      const dbMat = new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, metalness: 0.78, roughness: 0.2 });
      for (let i = 0; i < 3; i++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.18, 32), dbMat);
        disc.position.y = (i - 1) * 0.28;
        pivot.add(disc);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.014, 10, 48), chrome);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = (i - 1) * 0.28 + 0.05;
        pivot.add(halo);
      }
      [-1.35, 1.35].forEach((x, idx) => {
        const node = new THREE.Mesh(makeBox(0.38, 0.46, 0.38, 0.045), anodized);
        node.position.set(x, 0, 0.3);
        pivot.add(node);
        this.addCurvePacket(THREE, pivot, new THREE.Vector3(0, 0, 0), node.position.clone(), 0x60a5fa, idx * 0.5);
      });
    } else if (slug === 'ai-integration') {
      const layersX = [-1.15, 0, 1.15];
      const nodes: THREE.Vector3[] = [];
      layersX.forEach((lx, lIdx) => {
        const count = lIdx === 1 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const ly = (i - (count - 1) / 2) * 0.62;
          const pos = new THREE.Vector3(lx, ly, (lIdx - 1) * 0.2);
          nodes.push(pos);
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 20, 20),
            new THREE.MeshPhysicalMaterial({
              color: 0xa78bfa,
              metalness: 0.45,
              roughness: 0.14,
              clearcoat: 1,
            }),
          );
          sphere.position.copy(pos);
          pivot.add(sphere);
        }
      });
      for (let i = 0; i < nodes.length - 1; i++) {
        if (Math.abs(nodes[i].x - nodes[i + 1].x) > 0.2) {
          this.addCurvePacket(THREE, pivot, nodes[i], nodes[i + 1], 0xa78bfa, (i * 0.25) % 1);
        }
      }
    } else {
      const inner = new THREE.Mesh(
        makeBox(0.9, 0.9, 0.9, 0.08),
        new THREE.MeshPhysicalMaterial({ color: accentHex, metalness: 0.65, roughness: 0.18, clearcoat: 0.9 }),
      );
      pivot.add(inner);
      const orbital = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.018, 12, 48), chrome);
      orbital.rotation.x = Math.PI / 3;
      pivot.add(orbital);
    }
  }

  private addCurvePacket(
    THREE: ThreeModule,
    parent: THREE.Group,
    from: THREE.Vector3,
    to: THREE.Vector3,
    colorHex: number,
    offset: number,
  ): void {
    const mid = from.clone().add(to).multiplyScalar(0.5);
    mid.y += 0.25;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.02, 8, false),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.5 }),
    );
    parent.add(tube);

    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    parent.add(pulse);
    this.animatedPackets.push({ curve, mesh: pulse, speed: 0.45, offset });
  }

  ngOnDestroy(): void {
    this.stage?.destroy();
  }
}
