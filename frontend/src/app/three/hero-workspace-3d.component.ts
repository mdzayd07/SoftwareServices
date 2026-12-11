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
  createShadowCatcherStage,
  loadGltfAsset,
  mountThreeStage,
} from './three-scene-utils';

interface WorkspaceNodeInfo {
  id: string;
  label: string;
  badge: string;
  summary: string;
  route: string;
  cta: string;
  camPos: [number, number, number];
  camTarget: [number, number, number];
}

const WORKSPACE_NODES: Record<string, WorkspaceNodeInfo> = {
  laptop: {
    id: 'laptop',
    label: 'Angular 22 + SSR Workstation',
    badge: 'FRONTEND & WORKSPACE',
    summary: 'Strict-typed Angular portals, live KDS/ERP consoles, and server-side rendering for instant load times.',
    route: '/services/angular-frontend',
    cta: 'Explore Frontend →',
    camPos: [-0.1, 1.45, 4.15],
    camTarget: [-0.15, -0.1, 0.48],
  },
  dashboard: {
    id: 'dashboard',
    label: 'Multi-Tenant SaaS Dashboard',
    badge: 'PRODUCT ANALYTICS',
    summary: 'Real-time billing telemetry, subscription tiers, GST reporting, and operator admin consoles.',
    route: '/services/saas-development',
    cta: 'Explore SaaS →',
    camPos: [-2.45, 1.5, 3.8],
    camTarget: [-1.72, 0.72, -0.32],
  },
  backend: {
    id: 'backend',
    label: 'Java 21 & Spring Boot 4 APIs',
    badge: 'MICROSERVICES CORE',
    summary: 'High-throughput REST APIs, stateless JWT security, ACID transaction boundaries, and OpenAPI docs.',
    route: '/services/spring-boot-apis',
    cta: 'Explore Backend →',
    camPos: [2.75, 1.35, 3.85],
    camTarget: [1.74, 0.42, -0.15],
  },
  database: {
    id: 'database',
    label: 'PostgreSQL + Flyway Storage',
    badge: 'IMMUTABLE DATA',
    summary: 'Versioned database migrations, HikariCP connection pooling, and audit-safe financial ledgers.',
    route: '/banking-domain-experience',
    cta: 'Domain Rigor →',
    camPos: [2.55, 0.85, 3.65],
    camTarget: [1.58, -0.58, 0.45],
  },
  cloud: {
    id: 'cloud',
    label: 'Docker & AWS Cloud Cluster',
    badge: 'PORTABLE DEVOPS',
    summary: 'Containerized deployments, Nginx SSL termination, CI/CD pipelines, and automated daily backups.',
    route: '/services/cloud-devops-deployment',
    cta: 'Explore DevOps →',
    camPos: [0.25, 2.25, 3.95],
    camTarget: [0.14, 1.35, -0.78],
  },
};

@Component({
  selector: 'site-hero-workspace-3d',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="hero-3d-shell" [class.is-fallback]="useFallback" aria-label="Interactive 3D Software Engineering Workspace">
      <div class="hero-3d-topbar">
        <span class="status-pill"><span class="live-dot"></span> LIVE 3D ARCHITECTURE</span>
        <div class="topbar-actions">
          @if (!useFallback) {
            <button
              type="button"
              class="mini-ctrl-btn"
              title="Zoom in"
              aria-label="Zoom in 3D view"
              (click)="zoomIn()">
              +
            </button>
            <button
              type="button"
              class="mini-ctrl-btn"
              title="Zoom out"
              aria-label="Zoom out 3D view"
              (click)="zoomOut()">
              −
            </button>
            <button
              type="button"
              class="mini-ctrl-btn"
              [class.active]="isExploded"
              (click)="toggleExplode()">
              {{ isExploded ? 'Assemble' : 'Explode' }}
            </button>
            <button
              type="button"
              class="mini-ctrl-btn"
              (click)="resetView()">
              Reset
            </button>
          }
          <span class="hint-text">Drag to orbit · Scroll for story</span>
        </div>
      </div>

      @if (!useFallback) {
        <div
          #canvasHost
          class="hero-3d-canvas-host"
          role="img"
          aria-label="3D Space Black MacBook Pro workstation surrounded by frosted-glass SaaS dashboards, Spring Boot server cabinet, PostgreSQL glass storage tier, and sculpted cloud cluster"></div>
      } @else {
        <!-- Accessible SSR / non-WebGL Capacity Snapshot Fallback -->
        <aside class="hero-panel-fallback" aria-label="Engineering Capacity Snapshot">
          <div class="panel-topline">
            <span class="status-dot"></span>
            <span>CAPACITY STATUS</span>
            <span class="panel-badge-avail">Q4 SLOTS OPEN</span>
          </div>
          <div class="panel-row">
            <span class="panel-label">Primary Stack</span>
            <div class="panel-stack-tags">
              <span class="tech-tag">Java 21</span>
              <span class="tech-tag">Spring Boot 4</span>
              <span class="tech-tag">Angular 22</span>
            </div>
          </div>
          <div class="panel-row">
            <span class="panel-label">Design Rigor</span>
            <strong class="panel-value">HLD &amp; LLD Blueprints First</strong>
          </div>
          <div class="panel-row">
            <span class="panel-label">Cloud &amp; DevOps</span>
            <div class="panel-stack-tags">
              <span class="tech-tag">Docker</span>
              <span class="tech-tag">AWS</span>
              <span class="tech-tag">PostgreSQL</span>
            </div>
          </div>
          <div class="panel-highlight-box">
            <p>🎯 <strong>Free 30-Minute Architecture Review:</strong> Discuss database schema, tech stack trade-offs, and fixed milestone pricing.</p>
          </div>
        </aside>
      }

      @if (hoveredLabel && !useFallback) {
        <div class="hover-chip" aria-hidden="true">{{ hoveredLabel }}</div>
      }

      <!-- Compact Linear-style Floating Glass HUD Dock -->
      <div class="workspace-hud">
        <div class="hud-pills" role="group" aria-label="Inspect 3D workspace components">
          @for (item of nodeList; track item.id) {
            <button
              type="button"
              class="hud-pill"
              [class.active]="selectedNode.id === item.id"
              (click)="selectNode(item.id, true)">
              {{ item.label.split(' ')[0] }}
            </button>
          }
        </div>
        <div class="hud-detail">
          <div class="hud-detail-text">
            <span class="hud-badge">{{ selectedNode.badge }}</span>
            <strong>{{ selectedNode.label }}</strong>
            <p>{{ selectedNode.summary }}</p>
          </div>
          <a [routerLink]="selectedNode.route" class="hud-link">{{ selectedNode.cta }}</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .hero-3d-shell {
      position: relative;
      display: flex;
      flex-direction: column;
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
      background: transparent;
      border-radius: 22px;
      padding: 0.25rem;
    }
    .hero-3d-shell.is-fallback {
      background: linear-gradient(155deg, rgba(15, 23, 42, 0.88), rgba(7, 13, 23, 0.94));
      border: 1px solid rgba(148, 163, 184, 0.2);
      padding: 1rem;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
    }
    .hero-3d-topbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.45rem;
      padding: 0 0.25rem 0.35rem;
      font-size: 0.72rem;
    }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: #cbd5e1;
      background: rgba(12, 20, 38, 0.6);
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 9999px;
      padding: 0.24rem 0.65rem;
      backdrop-filter: blur(8px);
    }
    .live-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 6px rgba(16, 185, 129, 0.7);
    }
    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      flex-wrap: wrap;
    }
    .mini-ctrl-btn {
      background: rgba(15, 23, 42, 0.62);
      border: 1px solid rgba(148, 163, 184, 0.22);
      color: #e2e8f0;
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.22rem 0.56rem;
      border-radius: 9999px;
      cursor: pointer;
      backdrop-filter: blur(8px);
      transition: all 0.2s ease;
    }
    .mini-ctrl-btn:hover {
      border-color: rgba(148, 163, 184, 0.52);
      color: #ffffff;
    }
    .mini-ctrl-btn.active {
      background: rgba(59, 130, 246, 0.22);
      border-color: #60a5fa;
      color: #dbeafe;
    }
    .hint-text {
      color: #94a3b8;
      font-weight: 500;
    }
    .hero-3d-canvas-host {
      width: 100%;
      height: clamp(410px, 48vh, 510px);
      position: relative;
      overflow: hidden;
      touch-action: none;
      -webkit-mask-image: linear-gradient(to bottom, #000 84%, transparent 100%);
      mask-image: linear-gradient(to bottom, #000 84%, transparent 100%);
    }
    .hover-chip {
      position: absolute;
      top: 3rem;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(12, 20, 38, 0.92);
      border: 1px solid rgba(148, 163, 184, 0.32);
      color: #f1f5f9;
      font-size: 0.76rem;
      font-weight: 600;
      padding: 0.28rem 0.85rem;
      border-radius: 9999px;
      pointer-events: none;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(12px);
      white-space: nowrap;
      z-index: 4;
    }
    .workspace-hud {
      margin-top: -0.75rem;
      position: relative;
      z-index: 3;
      background: rgba(10, 17, 34, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 16px;
      padding: 0.72rem 0.92rem;
      backdrop-filter: blur(16px);
      box-shadow: 0 20px 44px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }
    .hud-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-bottom: 0.5rem;
    }
    .hud-pill {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      border-radius: 9999px;
      padding: 0.2rem 0.65rem;
      font-size: 0.72rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .hud-pill:hover {
      border-color: rgba(148, 163, 184, 0.45);
      color: #ffffff;
    }
    .hud-pill.active {
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      border-color: #60a5fa;
      color: #ffffff;
    }
    .hud-detail {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 0.75rem;
    }
    .hud-detail-text {
      min-width: 0;
    }
    .hud-badge {
      display: block;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.62rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: #93c5fd;
      margin-bottom: 0.1rem;
    }
    .hud-detail-text strong {
      display: block;
      font-size: 0.88rem;
      color: #f8fafc;
      margin-bottom: 0.1rem;
    }
    .hud-detail-text p {
      margin: 0;
      font-size: 0.76rem;
      color: #94a3b8;
      line-height: 1.4;
    }
    .hud-link {
      flex-shrink: 0;
      color: #93c5fd;
      font-size: 0.78rem;
      font-weight: 600;
      text-decoration: none;
      white-space: nowrap;
    }
    .hud-link:hover {
      text-decoration: underline;
    }

    /* Fallback card styles */
    .hero-panel-fallback { padding: 0.5rem; }
    .panel-topline {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.76rem;
      font-weight: 700;
      color: #94a3b8;
      margin-bottom: 0.6rem;
    }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: #10b981; }
    .panel-badge-avail {
      margin-left: auto;
      background: rgba(16, 185, 129, 0.14);
      color: #34d399;
      padding: 0.2rem 0.5rem;
      border-radius: 9999px;
    }
    .panel-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      font-size: 0.82rem;
    }
    .panel-label { color: #94a3b8; }
    .panel-value { color: #f8fafc; }
    .panel-stack-tags { display: flex; gap: 0.35rem; flex-wrap: wrap; }
    .tech-tag {
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.28);
      color: #bae6fd;
      font-size: 0.72rem;
      padding: 0.15rem 0.45rem;
      border-radius: 6px;
    }
    .panel-highlight-box {
      margin-top: 0.65rem;
      padding: 0.65rem 0.75rem;
      border-radius: 10px;
      background: rgba(37, 99, 235, 0.14);
      font-size: 0.78rem;
      color: #cbd5e1;
    }
    .panel-highlight-box p { margin: 0; }

    @media (max-width: 640px) {
      .hero-3d-shell {
        background: rgba(11, 19, 36, 0.52);
        border: 1px solid rgba(148, 163, 184, 0.16);
        padding: 0.65rem;
      }
      .hero-3d-canvas-host {
        height: 265px;
        touch-action: pan-y;
      }
      .workspace-hud {
        margin-top: 0.3rem;
      }
      .hint-text {
        display: none;
      }
      .hud-detail {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.4rem;
      }
    }
  `],
})
export class HeroWorkspace3dComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvasHost') canvasHost?: ElementRef<HTMLElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly nodeList = Object.values(WORKSPACE_NODES);
  selectedNode: WorkspaceNodeInfo = WORKSPACE_NODES['laptop'];
  hoveredLabel: string | null = null;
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

  selectNode(id: string, focusCam = false): void {
    const info = WORKSPACE_NODES[id];
    if (info) {
      this.selectedNode = info;
      if (focusCam) {
        this.stage?.focusCamera(info.camPos, info.camTarget);
      }
    }
  }

  zoomIn(): void {
    this.stage?.zoomBy(0.84);
  }

  zoomOut(): void {
    this.stage?.zoomBy(1.18);
  }

  toggleExplode(): void {
    this.isExploded = !this.isExploded;
    this.explodeTarget = this.isExploded ? 1 : 0;
  }

  resetView(): void {
    this.isExploded = false;
    this.explodeTarget = 0;
    this.selectedNode = WORKSPACE_NODES['laptop'];
    this.stage?.resetCamera();
  }

  private async initScene(host: HTMLElement): Promise<void> {
    const scrollState = { progress: 0 };

    // Bind GSAP ScrollTrigger cleanly outside Angular Zone
    try {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      gsap.registerPlugin(ScrollTrigger);
      this.ngZone.runOutsideAngular(() => {
        const triggerEl = host.closest('.home-hero-section') ?? host;
        const tween = gsap.to(scrollState, {
          progress: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: triggerEl,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.75,
          },
        });
        this.scrollKillFn = () => {
          tween.scrollTrigger?.kill();
          tween.kill();
        };
      });
    } catch {
      scrollState.progress = 0;
    }

    this.stage = await mountThreeStage(
      host,
      this.ngZone,
      {
        fov: 38,
        position: [0.22, 1.88, 6.25],
        target: [0.05, 0.08, 0],
        environment: 'studio-neutral',
        environmentIntensity: 0.74,
        exposure: 1.08,
        minZoom: 2.8,
        maxZoom: 8.8,
        bloom: { strength: 0.14, radius: 0.32, threshold: 0.95 },
      },
      ({ THREE, RoundedBoxGeometry, scene, isMobile, reducedMotion, interactiveMeshes, focusCamera }) => {
        scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.55));

        const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.15);
        keyLight.position.set(4.5, 7.5, 5.2);
        if (!isMobile) {
          keyLight.castShadow = true;
          keyLight.shadow.mapSize.set(2048, 2048);
          keyLight.shadow.camera.near = 1;
          keyLight.shadow.camera.far = 20;
          keyLight.shadow.camera.left = -4.5;
          keyLight.shadow.camera.right = 4.5;
          keyLight.shadow.camera.top = 4.5;
          keyLight.shadow.camera.bottom = -4.5;
          keyLight.shadow.bias = -0.0005;
        }
        scene.add(keyLight);

        // Cursor-reactive soft key accent light (Lusion / Vercel atmosphere)
        const cursorLight = new THREE.PointLight(0x60a5fa, 3.2, 9);
        cursorLight.position.set(0, 1.8, 3.2);
        scene.add(cursorLight);

        const indigoRim = new THREE.DirectionalLight(0x818cf8, 0.9);
        indigoRim.position.set(3.5, 2.5, -5);
        scene.add(indigoRim);

        const root = new THREE.Group();
        scene.add(root);

        // Vercel/Linear subtle radial atmospheric eclipse behind hardware silhouette
        const backlight = createAtmosphericBacklight(THREE, 3.4, '#3b82f6', '#7c3aed');
        backlight.position.set(0, 0.45, -1.85);
        root.add(backlight);

        // Grounded shadow-catching studio floor
        const shadowStage = createShadowCatcherStage(THREE, 3.85);
        shadowStage.position.y = -1.04;
        root.add(shadowStage);

        const registerInteractive = (id: string, grp: THREE.Group) => {
          grp.userData['interactiveId'] = id;
          this.nodeGroups.set(id, grp);
          interactiveMeshes.push(grp);
        };

        const titaniumMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          metalness: 0.86,
          roughness: 0.24,
          clearcoat: 0.35,
          clearcoatRoughness: 0.25,
        });
        const brushedSteelMat = new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          metalness: 0.92,
          roughness: 0.22,
        });

        // 1. Centerpiece Rigged Space Black MacBook Pro M3 (.glb)
        const laptopGrp = new THREE.Group();
        laptopGrp.position.set(-0.15, -0.68, 0.56);
        registerInteractive('laptop', laptopGrp);
        root.add(laptopGrp);

        // Default CanvasTexture flipY (true) maps upright onto glTF Screen UVs
        const laptopScreenTex = createDashboardTexture(THREE, {
          title: 'Northline Angular 22 SSR',
          accent: '#60a5fa',
          badge: 'LIVE PROD',
          lines: [
            'GET /api/v1/services 200 (12ms)',
            'HLD Blueprint: Approved · v4.2',
            'Docker Health: 3/3 Pods UP ✓',
          ],
        });

        let macRig: {
          pivot: THREE.Object3D;
          hingeY: number;
          relY: number;
          relZ: number;
          targetY: number;
          openX: number;
          closedX: number;
        } | null = null;

        const placeholder = new THREE.Mesh(
          new RoundedBoxGeometry(1.9, 0.06, 1.25, 3, 0.025),
          titaniumMat,
        );
        laptopGrp.add(placeholder);

        void loadGltfAsset(THREE, '/models/macbook-rigged.glb')
          .then((gltf) => {
            const model = gltf.scene;
            const pivot = model.getObjectByName('LidPivot');
            const screenMesh = model.getObjectByName('Screen') as THREE.Mesh | undefined;

            if (screenMesh?.isMesh) {
              screenMesh.material = new THREE.MeshBasicMaterial({
                map: laptopScreenTex,
                toneMapped: false,
              });
            }

            if (pivot) {
              const e = pivot.userData as Record<string, number>;
              const hingeY = pivot.position.y;
              const hingeZ = pivot.position.z;
              macRig = {
                pivot,
                hingeY,
                relY: (e['screenBottomY'] ?? 1.25) - hingeY,
                relZ: (e['screenBottomZ'] ?? -13.2) - hingeZ,
                targetY: e['seatTargetY'] ?? 0.7,
                openX: e['lidOpenX'] ?? 0,
                closedX: e['lidClosedX'] ?? 1.94,
              };
              pivot.rotation.x = macRig.closedX + (macRig.openX - macRig.closedX) * 0.9;
            }

            model.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            const scale = 2.02 / (Math.max(size.x, size.y, size.z) || 1);

            const innerWrapper = new THREE.Group();
            innerWrapper.scale.setScalar(scale);
            model.position.set(-center.x, -box.min.y, -center.z);
            innerWrapper.add(model);

            laptopGrp.remove(placeholder);
            placeholder.geometry.dispose();
            laptopGrp.add(innerWrapper);
          })
          .catch(() => {});

        // 2. Layered Frosted Glass SaaS Dashboards (Left Wing, unobstructed)
        const dashGrp = new THREE.Group();
        dashGrp.position.set(-1.72, 0.72, -0.32);
        dashGrp.rotation.y = 0.28;

        const mainUiTex = createDashboardTexture(THREE, {
          title: 'Multi-Tenant SaaS Console',
          accent: '#818cf8',
          badge: '99.98% SLA',
          bars: [0.58, 0.76, 0.66, 0.91, 0.85, 0.96],
          lines: [
            'Active Tenants: 142 · Billing OK',
            'Razorpay Webhook: Verified ✓',
          ],
        });
        const primaryGlassPanel = createFrostedUiCard(THREE, RoundedBoxGeometry, 1.38, 0.86, mainUiTex);
        dashGrp.add(primaryGlassPanel);

        const kpiTex = createDashboardTexture(THREE, {
          title: 'Realtime Checkout API',
          accent: '#38bdf8',
          badge: '11ms p99',
          bars: [0.64, 0.82, 0.74, 0.95],
          lines: ['Throughput: 4.8k req/s'],
        });
        const secondaryGlassPanel = createFrostedUiCard(THREE, RoundedBoxGeometry, 0.82, 0.52, kpiTex);
        secondaryGlassPanel.position.set(0.42, -0.34, 0.18);
        dashGrp.add(secondaryGlassPanel);

        registerInteractive('dashboard', dashGrp);
        root.add(dashGrp);

        // 3. Detailed Spring Boot Server Rack Cabinet (Right Upper Wing)
        const backendGrp = new THREE.Group();
        backendGrp.position.set(1.74, 0.42, -0.15);
        const rackFrameMat = new THREE.MeshPhysicalMaterial({
          color: 0x111827,
          metalness: 0.85,
          roughness: 0.28,
          clearcoat: 0.25,
        });
        [-0.52, 0.52].forEach((rx) => {
          const post = new THREE.Mesh(
            new RoundedBoxGeometry(0.055, 0.96, 0.72, 2, 0.015),
            brushedSteelMat,
          );
          post.position.set(rx, 0, 0);
          post.castShadow = true;
          backendGrp.add(post);
        });
        const blades: THREE.Group[] = [];
        for (let i = 0; i < 3; i++) {
          const unit = new THREE.Group();
          unit.position.y = (i - 1) * 0.28;
          const chassis = new THREE.Mesh(
            new RoundedBoxGeometry(0.98, 0.2, 0.68, 4, 0.022),
            rackFrameMat,
          );
          chassis.castShadow = true;
          unit.add(chassis);
          const louverBar = new THREE.Mesh(
            new RoundedBoxGeometry(0.76, 0.08, 0.02, 2, 0.006),
            brushedSteelMat,
          );
          louverBar.position.set(0.05, 0, 0.345);
          unit.add(louverBar);
          const statusDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.018, 10, 10),
            new THREE.MeshBasicMaterial({ color: i === 1 ? 0x60a5fa : 0x34d399 }),
          );
          statusDot.position.set(-0.39, 0, 0.352);
          unit.add(statusDot);
          blades.push(unit);
          backendGrp.add(unit);
        }
        registerInteractive('backend', backendGrp);
        root.add(backendGrp);

        // 4. Frosted Crystal PostgreSQL Storage Cluster (Right Foreground — Unobstructed)
        const dbGrp = new THREE.Group();
        dbGrp.position.set(1.58, -0.58, 0.45);
        const glassHousing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 0.74, 40),
          new THREE.MeshPhysicalMaterial({
            color: 0x1e293b,
            metalness: 0.08,
            roughness: 0.14,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.34,
          }),
        );
        glassHousing.castShadow = true;
        dbGrp.add(glassHousing);

        const platterMat = new THREE.MeshPhysicalMaterial({
          color: 0x1d4ed8,
          metalness: 0.76,
          roughness: 0.22,
          clearcoat: 0.5,
        });
        for (let i = 0; i < 3; i++) {
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.11, 36), platterMat);
          disc.position.y = (i - 1) * 0.2;
          dbGrp.add(disc);
          const collar = new THREE.Mesh(
            new THREE.TorusGeometry(0.38, 0.011, 10, 48),
            brushedSteelMat,
          );
          collar.rotation.x = Math.PI / 2;
          collar.position.y = (i - 1) * 0.2 + 0.045;
          dbGrp.add(collar);
        }
        registerInteractive('database', dbGrp);
        root.add(dbGrp);

        // 5. Sculpted Cloud Cluster (Top Center-Right — Clear of MacBook lid)
        const cloudGrp = new THREE.Group();
        cloudGrp.position.set(0.14, 1.35, -0.78);
        const cloudPodMat = new THREE.MeshPhysicalMaterial({
          color: 0xcbd5e1,
          metalness: 0.22,
          roughness: 0.18,
          clearcoat: 0.9,
          transparent: true,
          opacity: 0.86,
        });
        const podSpecs: Array<[number, number, number, number]> = [
          [0, 0.08, 0, 0.31],
          [-0.26, -0.02, 0.06, 0.23],
          [0.26, -0.02, -0.05, 0.22],
          [0.08, 0.15, -0.16, 0.19],
        ];
        podSpecs.forEach(([px, py, pz, pr]) => {
          const pod = new THREE.Mesh(new THREE.SphereGeometry(pr, 28, 28), cloudPodMat);
          pod.position.set(px, py, pz);
          pod.castShadow = true;
          cloudGrp.add(pod);
        });
        const orbitalRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.56, 0.013, 12, 64),
          brushedSteelMat,
        );
        orbitalRing.rotation.x = Math.PI / 2.6;
        orbitalRing.rotation.y = 0.25;
        cloudGrp.add(orbitalRing);
        registerInteractive('cloud', cloudGrp);
        root.add(cloudGrp);

        // 6. Subtle Architectural Fiber Traces & Data Packets
        const connections: Array<[THREE.Vector3, THREE.Vector3]> = [
          [new THREE.Vector3(-0.15, -0.22, 0.56), dashGrp.position.clone()],
          [new THREE.Vector3(-0.15, -0.22, 0.56), backendGrp.position.clone()],
          [backendGrp.position.clone(), dbGrp.position.clone()],
          [backendGrp.position.clone(), cloudGrp.position.clone()],
          [dashGrp.position.clone(), cloudGrp.position.clone()],
        ];
        const packets: Array<{ curve: THREE.CatmullRomCurve3; mesh: THREE.Mesh; speed: number; offset: number }> = [];
        const traceMats: THREE.MeshBasicMaterial[] = [];

        connections.forEach(([from, to], idx) => {
          const mid = from.clone().add(to).multiplyScalar(0.5);
          mid.y += 0.24;
          const curve = new THREE.CatmullRomCurve3([from, mid, to]);
          const traceMat = new THREE.MeshBasicMaterial({
            color: idx % 2 === 0 ? 0x60a5fa : 0x818cf8,
            transparent: true,
            opacity: 0.26,
          });
          traceMats.push(traceMat);
          root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.008, 8, false), traceMat));

          const pulse = new THREE.Mesh(
            new THREE.SphereGeometry(0.032, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
          );
          root.add(pulse);
          packets.push({ curve, mesh: pulse, speed: 0.24 + idx * 0.03, offset: idx * 0.2 });
        });

        const baseNodeVec = new Map<string, THREE.Vector3>();
        this.nodeGroups.forEach((grp, id) => baseNodeVec.set(id, grp.position.clone()));

        const explodeOffsets: Record<string, [number, number, number]> = {
          laptop: [0, -0.04, 0.4],
          dashboard: [-0.45, 0.28, -0.22],
          backend: [0.48, 0.16, 0.18],
          database: [0.42, -0.2, 0.35],
          cloud: [0, 0.44, -0.35],
        };

        return {
          onHover: (hit) => {
            const id = hit?.userData['interactiveId'] as string | undefined;
            this.hoveredId = id ?? null;
            const nextLabel = id ? WORKSPACE_NODES[id]?.label ?? null : null;
            if (nextLabel !== this.hoveredLabel) {
              this.ngZone.run(() => {
                this.hoveredLabel = nextLabel;
                this.cdr.markForCheck();
              });
            }
          },
          onClick: (hit) => {
            const id = hit?.userData['interactiveId'] as string | undefined;
            if (id && WORKSPACE_NODES[id]) {
              const info = WORKSPACE_NODES[id];
              focusCamera(info.camPos, info.camTarget);
              this.ngZone.run(() => {
                this.selectNode(id, false);
                this.cdr.markForCheck();
              });
            }
          },
          onFrame: (elapsed, delta, pointerX, pointerY) => {
            this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, delta * 7);
            const ex = this.explodeCurrent;
            const sp = reducedMotion ? 0 : scrollState.progress;

            // Smooth cursor-reactive light position
            cursorLight.position.x += (pointerX * 2.8 - cursorLight.position.x) * 0.08;
            cursorLight.position.y += (1.6 + pointerY * 1.1 - cursorLight.position.y) * 0.08;

            if (macRig) {
              const openAmt = Math.min(1, 0.88 + sp * 0.12);
              macRig.pivot.rotation.x = macRig.closedX + (macRig.openX - macRig.closedX) * openAmt;
              const theta = macRig.pivot.rotation.x;
              const screenBottomY =
                macRig.hingeY + macRig.relY * Math.cos(theta) - macRig.relZ * Math.sin(theta);
              macRig.pivot.position.y = macRig.hingeY + Math.max(0, macRig.targetY - screenBottomY);
            }

            secondaryGlassPanel.position.z = 0.18 + ex * 0.25 + sp * 0.14;
            blades.forEach((b, i) => {
              b.position.y = (i - 1) * (0.28 + ex * 0.14 + sp * 0.06);
            });
            traceMats.forEach((m) => {
              m.opacity = 0.22 + sp * 0.22;
            });

            if (!reducedMotion) {
              root.rotation.y = Math.sin(elapsed * 0.16) * 0.07 + pointerX * 0.09 + sp * 0.35;
              root.rotation.x = pointerY * 0.04;
              orbitalRing.rotation.z = elapsed * 0.28 + sp * 0.8;

              packets.forEach((pkt) => {
                const t = ((elapsed * pkt.speed + pkt.offset) % 1 + 1) % 1;
                pkt.curve.getPointAt(t, pkt.mesh.position);
              });
            }

            this.nodeGroups.forEach((grp, id) => {
              const isSelected = this.selectedNode.id === id;
              const isHovered = this.hoveredId === id;
              const targetScale = isHovered ? 1.07 : isSelected ? 1.03 : 1.0;
              grp.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);

              const base = baseNodeVec.get(id)!;
              const off = explodeOffsets[id] ?? [0, 0, 0];
              const scrollDriftY = id === 'cloud' ? sp * 0.2 : id === 'dashboard' ? sp * 0.12 : 0;
              const subtleFloat =
                id === 'laptop' || reducedMotion
                  ? 0
                  : Math.sin(elapsed * 1.1 + base.y * 2) * 0.025;
              grp.position.set(
                base.x + off[0] * ex,
                base.y + off[1] * ex + scrollDriftY + subtleFloat,
                base.z + off[2] * ex,
              );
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
