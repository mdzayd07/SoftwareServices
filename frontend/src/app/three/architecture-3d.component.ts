import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type * as THREE from 'three';
import {
  MountedThreeStage,
  createAtmosphericBacklight,
  createDashboardTexture,
  createFrostedUiCard,
  createLabelPlaqueTexture,
  createShadowCatcherStage,
  mountThreeStage,
} from './three-scene-utils';

export interface ArchLayerSpec {
  id: 'frontend' | 'gateway' | 'backend' | 'database' | 'docker' | 'aws';
  step: string;
  title: string;
  tech: string;
  accent: string;
  description: string;
  highlights: string[];
  route: string;
  xPos: number;
}

const ARCH_LAYERS: ArchLayerSpec[] = [
  {
    id: 'frontend',
    step: '01',
    title: 'Angular Frontend',
    tech: 'Angular 22 · SSR · TypeScript',
    accent: '#38bdf8',
    description: 'Accessible, SEO-indexed Angular portals engineered with strict typing, instant hydration, and mobile-first UX.',
    highlights: ['Server-Side Rendering (SSR)', 'Reactive Forms & Error Mapping', 'Responsive Design System'],
    route: '/services/angular-frontend',
    xPos: -4.25,
  },
  {
    id: 'gateway',
    step: '02',
    title: 'API Gateway',
    tech: 'Nginx · TLS 1.3 · Rate Limiting',
    accent: '#818cf8',
    description: 'High-throughput reverse proxy routing, automated SSL termination, JWT gatekeeping, and strict CORS enforcement.',
    highlights: ['TLS 1.3 & Reverse Proxy', 'Per-IP Rate Limiting', 'Payload Sanitization'],
    route: '/banking-domain-experience',
    xPos: -2.55,
  },
  {
    id: 'backend',
    step: '03',
    title: 'Java Spring Boot',
    tech: 'Java 21 · Spring Boot 4',
    accent: '#34d399',
    description: 'Modular domain services engineered with ACID transaction boundaries, stateless RBAC security, and HikariCP pooling.',
    highlights: ['Spring Security & RBAC', 'ACID Ledger Transactions', 'OpenAPI / REST Contracts'],
    route: '/services/spring-boot-apis',
    xPos: -0.85,
  },
  {
    id: 'database',
    step: '04',
    title: 'PostgreSQL Database',
    tech: 'PostgreSQL 16 · Flyway',
    accent: '#60a5fa',
    description: 'Relational data modeling with versioned Flyway migrations, composite indexing, and immutable financial audit trails.',
    highlights: ['Flyway Schema Versioning', 'HikariCP Connection Tuning', 'Encrypted Daily Backups'],
    route: '/banking-domain-experience',
    xPos: 0.85,
  },
  {
    id: 'docker',
    step: '05',
    title: 'Docker Containers',
    tech: 'Docker Compose · OCI Images',
    accent: '#38bdf8',
    description: 'Reproducible multi-container images isolating frontend SSR, Java runtime, and PostgreSQL for predictable zero-drift staging.',
    highlights: ['Multi-Stage Minimal Builds', 'Healthcheck Orchestration', 'Zero Environment Drift'],
    route: '/services/cloud-devops-deployment',
    xPos: 2.55,
  },
  {
    id: 'aws',
    step: '06',
    title: 'AWS Cloud',
    tech: 'EC2 · RDS · S3 · CloudWatch',
    accent: '#a78bfa',
    description: 'Scalable cloud topology with private subnets, automated off-site S3 snapshots, and proactive uptime alerts with zero lock-in.',
    highlights: ['Zero Vendor Lock-In Handover', 'Automated Off-Site Snapshots', 'Actuator & CloudWatch Probes'],
    route: '/services/cloud-devops-deployment',
    xPos: 4.25,
  },
];

@Component({
  selector: 'site-architecture-3d',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="arch-3d-wrapper">
      <div class="arch-pipeline-bar" role="tablist" aria-label="Software architecture layers">
        @for (layer of layers; track layer.id; let idx = $index) {
          <button
            type="button"
            role="tab"
            class="arch-step-btn"
            [class.active]="activeLayer.id === layer.id"
            [attr.aria-selected]="activeLayer.id === layer.id"
            (click)="selectLayer(layer.id, true)">
            <span class="step-tag">{{ layer.step }}</span>
            <span>{{ layer.title }}</span>
          </button>
          @if (idx < layers.length - 1) {
            <span class="pipeline-arrow" aria-hidden="true">→</span>
          }
        }
      </div>

      <div class="arch-stage-grid">
        <div class="arch-canvas-card">
          <div class="canvas-topbar">
            <span>🔄 6-TIER 3D SYSTEM ARCHITECTURE</span>
            <div class="topbar-ctrls">
              @if (!useFallback) {
                <button
                  type="button"
                  class="arch-ctrl-btn"
                  [class.active]="isExploded"
                  (click)="toggleExplode()">
                  {{ isExploded ? 'Collapse Stack' : 'Explode Stack' }}
                </button>
                <button type="button" class="arch-ctrl-btn" (click)="resetView()">Reset</button>
              }
              <small>Drag to orbit · Click any tier</small>
            </div>
          </div>

          @if (!useFallback) {
            <div #canvasHost class="arch-canvas-host" role="img" aria-label="Interactive 3D software architecture showing Angular Frontend, API Gateway, Java Spring Boot, PostgreSQL Database, Docker Containers, and AWS Cloud"></div>
          } @else {
            <div class="arch-fallback">
              @for (layer of layers; track layer.id) {
                <div class="fallback-node" [class.active]="activeLayer.id === layer.id" (click)="selectLayer(layer.id)">
                  <strong>{{ layer.title }}</strong>
                  <small>{{ layer.tech }}</small>
                </div>
              }
            </div>
          }

          @if (hoveredTitle && !useFallback) {
            <div class="arch-hover-badge" aria-hidden="true">{{ hoveredTitle }}</div>
          }
        </div>

        <aside class="arch-inspector-panel">
          <span class="inspector-eyebrow">TIER {{ activeLayer.step }} · {{ activeLayer.tech }}</span>
          <h3>{{ activeLayer.title }}</h3>
          <p class="inspector-desc">{{ activeLayer.description }}</p>
          <ul class="inspector-list">
            @for (item of activeLayer.highlights; track item) {
              <li><span class="chk">✓</span> {{ item }}</li>
            }
          </ul>
          <a [routerLink]="activeLayer.route" class="button inspector-cta">
            Explore {{ activeLayer.title }} Capabilities ↗
          </a>
        </aside>
      </div>
    </div>
  `,
  styles: [`
    .arch-3d-wrapper {
      max-width: 1200px;
      margin: 0 auto;
    }
    .arch-pipeline-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      flex-wrap: wrap;
      margin-bottom: 1.25rem;
    }
    .arch-step-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid rgba(148, 163, 184, 0.16);
      color: #cbd5e1;
      border-radius: 9999px;
      padding: 0.44rem 0.86rem;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .arch-step-btn:hover {
      border-color: rgba(148, 163, 184, 0.45);
      color: #ffffff;
    }
    .arch-step-btn.active {
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      border-color: #60a5fa;
      color: #ffffff;
      box-shadow: 0 6px 18px rgba(37, 99, 235, 0.32);
    }
    .step-tag {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.68rem;
      background: rgba(255, 255, 255, 0.14);
      padding: 0.1rem 0.38rem;
      border-radius: 9999px;
    }
    .pipeline-arrow {
      color: #64748b;
      font-weight: 700;
      font-size: 0.85rem;
    }
    .arch-stage-grid {
      display: grid;
      grid-template-columns: 1.42fr 0.58fr;
      gap: 1.25rem;
      align-items: stretch;
    }
    .arch-canvas-card {
      position: relative;
      background: linear-gradient(160deg, rgba(11, 18, 34, 0.88), rgba(7, 11, 22, 0.96));
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 18px;
      padding: 0.85rem;
      overflow: hidden;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 22px 48px rgba(0, 0, 0, 0.42);
    }
    .canvas-topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.7rem;
      font-weight: 600;
      color: #93c5fd;
      letter-spacing: 0.06em;
      padding: 0 0.25rem 0.55rem;
    }
    .topbar-ctrls {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .arch-ctrl-btn {
      background: rgba(30, 41, 59, 0.72);
      border: 1px solid rgba(148, 163, 184, 0.24);
      color: #e2e8f0;
      font-size: 0.7rem;
      font-weight: 600;
      padding: 0.22rem 0.58rem;
      border-radius: 9999px;
      cursor: pointer;
    }
    .arch-ctrl-btn.active {
      background: rgba(59, 130, 246, 0.22);
      border-color: #60a5fa;
      color: #dbeafe;
    }
    .canvas-topbar small {
      font-family: inherit;
      color: #64748b;
      font-weight: 500;
      letter-spacing: 0;
    }
    .arch-canvas-host {
      width: 100%;
      height: 365px;
      border-radius: 12px;
      background: radial-gradient(circle at 50% 48%, rgba(59, 130, 246, 0.12), rgba(7, 11, 22, 0.65) 75%);
      border: 1px solid rgba(255, 255, 255, 0.04);
      touch-action: none;
    }
    .arch-hover-badge {
      position: absolute;
      bottom: 1.4rem;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(12, 20, 38, 0.92);
      border: 1px solid rgba(148, 163, 184, 0.35);
      color: #f1f5f9;
      padding: 0.3rem 0.85rem;
      border-radius: 9999px;
      font-size: 0.76rem;
      font-weight: 600;
      pointer-events: none;
      backdrop-filter: blur(10px);
    }
    .arch-inspector-panel {
      background: rgba(13, 21, 38, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 18px;
      padding: 1.45rem;
      display: flex;
      flex-direction: column;
      backdrop-filter: blur(12px);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }
    .inspector-eyebrow {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: #38bdf8;
      text-transform: uppercase;
      margin-bottom: 0.45rem;
    }
    .arch-inspector-panel h3 {
      font-size: 1.32rem;
      color: #ffffff;
      margin: 0 0 0.6rem 0;
    }
    .inspector-desc {
      font-size: 0.88rem;
      color: #cbd5e1;
      line-height: 1.55;
      margin: 0 0 1rem 0;
    }
    .inspector-list {
      list-style: none;
      padding: 0;
      margin: 0 0 1.25rem 0;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      flex-grow: 1;
    }
    .inspector-list li {
      font-size: 0.84rem;
      color: #e2e8f0;
    }
    .chk {
      color: #10b981;
      font-weight: 800;
      margin-right: 0.35rem;
    }
    .inspector-cta {
      width: 100%;
      text-align: center;
    }
    .arch-fallback {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 0.6rem;
      padding: 1rem 0;
    }
    .fallback-node {
      background: rgba(30, 41, 59, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 10px;
      padding: 0.75rem;
      cursor: pointer;
    }
    .fallback-node.active {
      border-color: #38bdf8;
    }
    .fallback-node strong { display: block; color: #f8fafc; font-size: 0.85rem; }
    .fallback-node small { color: #94a3b8; font-size: 0.72rem; }

    @media (max-width: 900px) {
      .arch-stage-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media (max-width: 640px) {
      .arch-pipeline-bar {
        flex-wrap: nowrap;
        justify-content: flex-start;
        overflow-x: auto;
        padding-bottom: 0.35rem;
        scrollbar-width: none;
      }
      .arch-step-btn {
        flex-shrink: 0;
        padding: 0.4rem 0.75rem;
        font-size: 0.76rem;
      }
      .pipeline-arrow {
        flex-shrink: 0;
      }
      .arch-canvas-host {
        height: 245px;
        touch-action: pan-y;
      }
      .canvas-topbar small {
        display: none;
      }
    }
  `],
})
export class Architecture3dComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvasHost') canvasHost?: ElementRef<HTMLElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly layers = ARCH_LAYERS;
  activeLayer: ArchLayerSpec = ARCH_LAYERS[0];
  hoveredTitle: string | null = null;
  useFallback = !isPlatformBrowser(this.platformId);
  isExploded = false;

  private stage?: MountedThreeStage;
  private nodeGroups = new Map<string, THREE.Group>();
  private hoveredId: string | null = null;
  private explodeCurrent = 0;
  private explodeTarget = 0;
  private scrollKillFn?: () => void;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.canvasHost) {
      this.useFallback = true;
      return;
    }
    void this.initScene(this.canvasHost.nativeElement);
  }

  selectLayer(id: ArchLayerSpec['id'], glideCamera = false): void {
    const found = ARCH_LAYERS.find((l) => l.id === id);
    if (found) {
      this.activeLayer = found;
      if (glideCamera) {
        this.stage?.focusCamera([found.xPos * 0.62, 1.95, 6.9], [found.xPos * 0.68, 0.1, 0]);
      }
    }
  }

  toggleExplode(): void {
    this.isExploded = !this.isExploded;
    this.explodeTarget = this.isExploded ? 1 : 0;
  }

  resetView(): void {
    this.isExploded = false;
    this.explodeTarget = 0;
    this.activeLayer = ARCH_LAYERS[0];
    this.stage?.resetCamera();
  }

  private async initScene(host: HTMLElement): Promise<void> {
    const scrollState = { progress: 1 };
    try {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      gsap.registerPlugin(ScrollTrigger);
      this.ngZone.runOutsideAngular(() => {
        scrollState.progress = 0.25;
        const tween = gsap.to(scrollState, {
          progress: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: host,
            start: 'top 90%',
            end: 'top 35%',
            scrub: 0.6,
          },
        });
        this.scrollKillFn = () => {
          tween.scrollTrigger?.kill();
          tween.kill();
        };
      });
    } catch {
      scrollState.progress = 1;
    }

    this.stage = await mountThreeStage(
      host,
      this.ngZone,
      {
        fov: 36,
        position: [0, 2.25, 9.15],
        target: [0, 0.05, 0],
        environment: 'studio-neutral',
        environmentIntensity: 0.72,
        exposure: 1.06,
        bloom: { strength: 0.14, radius: 0.32, threshold: 0.95 },
      },
      ({ THREE, RoundedBoxGeometry, scene, isMobile, reducedMotion, interactiveMeshes, focusCamera }) => {
        scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.55));
        const dir = new THREE.DirectionalLight(0xf8fafc, 2.0);
        dir.position.set(4, 8, 5);
        if (!isMobile) {
          dir.castShadow = true;
          dir.shadow.mapSize.set(1024, 1024);
        }
        scene.add(dir);

        const blueFill = new THREE.DirectionalLight(0x60a5fa, 0.85);
        blueFill.position.set(-5, 3, -2);
        scene.add(blueFill);

        const root = new THREE.Group();
        scene.add(root);

        const backlight = createAtmosphericBacklight(THREE, 5.2, '#2563eb', '#6366f1');
        backlight.position.set(0, 0.5, -2.2);
        root.add(backlight);

        const shadowStage = createShadowCatcherStage(THREE, 6.2);
        shadowStage.position.y = -0.95;
        root.add(shadowStage);

        const metalMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          metalness: 0.88,
          roughness: 0.22,
          clearcoat: 0.4,
        });
        const chromeMat = new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          metalness: 0.92,
          roughness: 0.18,
        });

        const gatewayRingRef: THREE.Mesh[] = [];
        const backendBlades: THREE.Mesh[] = [];
        let orbitalRingRef: THREE.Mesh | null = null;

        ARCH_LAYERS.forEach((layer) => {
          const grp = new THREE.Group();
          grp.position.set(layer.xPos, 0.12, 0);
          grp.userData['interactiveId'] = layer.id;

          // Subtle grounded chamfered plinth
          const pedestal = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.58, 0.1, 32),
            metalMat,
          );
          pedestal.position.y = -0.78;
          pedestal.castShadow = true;
          pedestal.receiveShadow = true;
          grp.add(pedestal);

          if (layer.id === 'frontend') {
            const uiTex = createDashboardTexture(THREE, {
              title: 'Angular 22 SSR',
              accent: '#38bdf8',
              badge: 'UI PORTAL',
              lines: ['Hydration · Type-Safe UI'],
            });
            const card = createFrostedUiCard(THREE, RoundedBoxGeometry, 1.02, 0.66, uiTex);
            card.position.y = 0.06;
            grp.add(card);
            const stand = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.04, 0.3, 2, 0.01), chromeMat);
            stand.position.set(0, -0.34, 0.04);
            grp.add(stand);
          } else if (layer.id === 'gateway') {
            const outerTorus = new THREE.Mesh(
              new THREE.TorusGeometry(0.42, 0.055, 18, 48),
              metalMat,
            );
            const innerTorus = new THREE.Mesh(
              new THREE.TorusGeometry(0.3, 0.03, 14, 40),
              chromeMat,
            );
            innerTorus.rotation.x = Math.PI / 3;
            gatewayRingRef.push(outerTorus, innerTorus);
            const prism = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.2, 0),
              new THREE.MeshPhysicalMaterial({ color: 0x6366f1, metalness: 0.3, roughness: 0.12, clearcoat: 1 }),
            );
            grp.add(outerTorus, innerTorus, prism);
          } else if (layer.id === 'backend') {
            for (let b = 0; b < 3; b++) {
              const blade = new THREE.Mesh(
                new RoundedBoxGeometry(0.88, 0.17, 0.62, 4, 0.022),
                metalMat,
              );
              blade.position.y = (b - 1) * 0.24;
              blade.castShadow = true;
              grp.add(blade);
              backendBlades.push(blade);

              const dot = new THREE.Mesh(
                new THREE.SphereGeometry(0.02, 8, 8),
                new THREE.MeshBasicMaterial({ color: b === 1 ? 0x60a5fa : 0x34d399 }),
              );
              dot.position.set(-0.34, blade.position.y, 0.32);
              grp.add(dot);
            }
          } else if (layer.id === 'database') {
            const glassShell = new THREE.Mesh(
              new THREE.CylinderGeometry(0.44, 0.44, 0.7, 36),
              new THREE.MeshPhysicalMaterial({
                color: 0x1e293b,
                roughness: 0.12,
                clearcoat: 1,
                transparent: true,
                opacity: 0.32,
              }),
            );
            glassShell.castShadow = true;
            grp.add(glassShell);
            for (let d = 0; d < 3; d++) {
              const disc = new THREE.Mesh(
                new THREE.CylinderGeometry(0.35, 0.35, 0.11, 32),
                new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, metalness: 0.78, roughness: 0.2 }),
              );
              disc.position.y = (d - 1) * 0.19;
              grp.add(disc);
            }
          } else if (layer.id === 'docker') {
            const skid = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.07, 0.62, 3, 0.02), chromeMat);
            skid.position.y = -0.3;
            grp.add(skid);
            const pods: Array<[number, number, number]> = [
              [-0.2, -0.06, 0.08],
              [0.2, -0.06, -0.06],
              [0, 0.24, 0],
            ];
            pods.forEach(([px, py, pz]) => {
              const box = new THREE.Mesh(
                new RoundedBoxGeometry(0.32, 0.24, 0.32, 4, 0.03),
                new THREE.MeshPhysicalMaterial({ color: 0x0284c7, metalness: 0.68, roughness: 0.2, clearcoat: 0.6 }),
              );
              box.position.set(px, py, pz);
              box.castShadow = true;
              grp.add(box);
            });
          } else {
            const podMat = new THREE.MeshPhysicalMaterial({
              color: 0xcbd5e1,
              metalness: 0.2,
              roughness: 0.18,
              clearcoat: 0.9,
              transparent: true,
              opacity: 0.88,
            });
            [
              [0, 0.06, 0, 0.28],
              [-0.24, -0.04, 0.05, 0.2],
              [0.24, -0.04, -0.05, 0.2],
            ].forEach(([cx, cy, cz, cr]) => {
              const pod = new THREE.Mesh(new THREE.SphereGeometry(cr, 24, 24), podMat);
              pod.position.set(cx, cy, cz);
              pod.castShadow = true;
              grp.add(pod);
            });
            orbitalRingRef = new THREE.Mesh(
              new THREE.TorusGeometry(0.48, 0.014, 12, 48),
              chromeMat,
            );
            orbitalRingRef.rotation.x = Math.PI / 2.6;
            grp.add(orbitalRingRef);
          }

          // Clean beveled base label plaque
          const labelTex = createLabelPlaqueTexture(THREE, layer.title, layer.tech.split(' · ')[0], layer.accent);
          const labelPlaque = new THREE.Mesh(
            new RoundedBoxGeometry(1.12, 0.4, 0.036, 3, 0.014),
            metalMat,
          );
          labelPlaque.position.set(0, -0.58, 0.45);
          labelPlaque.rotation.x = -0.32;
          const labelFace = new THREE.Mesh(
            new THREE.PlaneGeometry(1.06, 0.36),
            new THREE.MeshBasicMaterial({ map: labelTex }),
          );
          labelFace.position.z = 0.02;
          labelPlaque.add(labelFace);
          grp.add(labelPlaque);

          this.nodeGroups.set(layer.id, grp);
          interactiveMeshes.push(grp);
          root.add(grp);
        });

        // Restrained optical traces + travelling data pulses between all 6 tiers
        const packets: Array<{ curve: THREE.CatmullRomCurve3; mesh: THREE.Mesh; offset: number }> = [];
        for (let i = 0; i < ARCH_LAYERS.length - 1; i++) {
          const from = new THREE.Vector3(ARCH_LAYERS[i].xPos + 0.42, 0.12, 0);
          const to = new THREE.Vector3(ARCH_LAYERS[i + 1].xPos - 0.42, 0.12, 0);
          const mid = from.clone().add(to).multiplyScalar(0.5);
          mid.y += 0.22;
          const curve = new THREE.CatmullRomCurve3([from, mid, to]);
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 18, 0.01, 8, false),
            new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.3 }),
          );
          root.add(tube);

          const packet = new THREE.Mesh(
            new THREE.SphereGeometry(0.036, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
          );
          root.add(packet);
          packets.push({ curve, mesh: packet, offset: i * 0.18 });
        }

        return {
          onHover: (hit) => {
            const id = hit?.userData['interactiveId'] as ArchLayerSpec['id'] | undefined;
            this.hoveredId = id ?? null;
            const found = ARCH_LAYERS.find((l) => l.id === id);
            const title = found ? `${found.title} · ${found.tech}` : null;
            if (title !== this.hoveredTitle) {
              this.ngZone.run(() => {
                this.hoveredTitle = title;
                this.cdr.markForCheck();
              });
            }
          },
          onClick: (hit) => {
            const id = hit?.userData['interactiveId'] as ArchLayerSpec['id'] | undefined;
            if (id) {
              const found = ARCH_LAYERS.find((l) => l.id === id);
              if (found) {
                focusCamera([found.xPos * 0.62, 1.95, 6.9], [found.xPos * 0.68, 0.1, 0]);
              }
              this.ngZone.run(() => {
                this.selectLayer(id, false);
                this.cdr.markForCheck();
              });
            }
          },
          onFrame: (elapsed, delta, pointerX) => {
            this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, delta * 7);
            const ex = this.explodeCurrent;
            const sp = reducedMotion ? 1 : scrollState.progress;

            backendBlades.forEach((b, idx) => {
              b.position.y = (idx - 1) * (0.24 + ex * 0.16);
            });

            if (!reducedMotion) {
              packets.forEach((p) => {
                const t = ((elapsed * 0.36 + p.offset) % 1 + 1) % 1;
                p.curve.getPointAt(t, p.mesh.position);
              });
              root.rotation.y = pointerX * 0.06;
              gatewayRingRef.forEach((r, idx) => {
                r.rotation.y = elapsed * (idx === 0 ? 0.45 : -0.7);
              });
              if (orbitalRingRef) {
                orbitalRingRef.rotation.z = elapsed * 0.35;
              }
            }

            this.nodeGroups.forEach((grp, id) => {
              const isSel = this.activeLayer.id === id;
              const isHov = this.hoveredId === id;
              const targetScale = isHov ? 1.1 : isSel ? 1.06 : 0.96;
              grp.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
              const idx = ARCH_LAYERS.findIndex((l) => l.id === id);
              const layer = ARCH_LAYERS[idx];
              const spreadX = (idx - 2.5) * ex * 0.24;
              const staggerRise = (1 - sp) * (0.35 + idx * 0.08);
              grp.position.x = layer.xPos + spreadX;
              grp.position.y = (isSel ? 0.22 : 0.12) + ex * 0.1 - staggerRise + (reducedMotion ? 0 : Math.sin(elapsed * 1.2 + idx) * 0.028);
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
    this.scrollKillFn?.();
    this.stage?.destroy();
  }
}
