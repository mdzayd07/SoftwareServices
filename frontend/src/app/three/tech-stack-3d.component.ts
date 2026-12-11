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
import type * as THREE from 'three';
import {
  MountedThreeStage,
  createAtmosphericBacklight,
  createShadowCatcherStage,
  createSvgBadgeTexture,
  mountThreeStage,
} from './three-scene-utils';

export interface TechStackItem {
  id: string;
  name: string;
  role: string;
  accent: string;
  description: string;
  svg: string;
}

const TECH_ITEMS: TechStackItem[] = [
  {
    id: 'java',
    name: 'Java 21',
    role: 'Core Backend Language',
    accent: '#f97316',
    description: 'Type-safe enterprise engineering with virtual threads, strict validation, and battle-tested JVM stability.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M24 44c8 2 18 1 20-3-3 1-11 2-17 0-6-2-6-5 0-7-10 1-11 8-3 10zm2-16c-4-5 5-9 7-15 2-4-1-7-1-7s7 3 4 10c-2 6-8 8-6 13 1 3 4 5 4 5s-5-2-8-6zm12 1c3-4 0-8 0-8s5 2 3 8c-1 3-4 5-4 5s0-2 1-5z" fill="#fb923c"/><path d="M18 49h28c2 0 3 2 1 3-6 4-24 4-30 0-2-1-1-3 1-3z" fill="#38bdf8"/></svg>`,
  },
  {
    id: 'spring-boot',
    name: 'Spring Boot',
    role: 'API & Microservices',
    accent: '#22c55e',
    description: 'Spring Boot 4 REST APIs, Spring Security RBAC/JWT, ACID transactions, and Actuator production observability.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M32 6l22 12.7v26.6L32 58 10 45.3V18.7L32 6z" fill="#14532d" stroke="#4ade80" stroke-width="4"/><path d="M32 18v14m0 0a10 10 0 1 0 9 5.5" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'angular',
    name: 'Angular 22',
    role: 'Web & SSR Framework',
    accent: '#ef4444',
    description: 'Standalone components, strict templates, Server-Side Rendering (SSR), and responsive enterprise dashboards.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M32 6l24 8.5-3.7 31.8L32 58 11.7 46.3 8 14.5 32 6z" fill="#dc2626"/><path d="M32 13L18 44h5.3l2.8-7h11.8l2.8 7H46L32 13zm0 11.4l4.1 9.6h-8.2L32 24.4z" fill="#ffffff"/></svg>`,
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    role: 'Strict Frontend Types',
    accent: '#3b82f6',
    description: 'Compile-time contract safety across UI components, reactive forms, and backend API DTOs.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="8" width="48" height="48" rx="8" fill="#2563eb"/><path d="M18 28h14v4h-5v16h-4V32h-5v-4zm19 15.2c1.4 1.1 3.3 1.8 5.4 1.8 2.1 0 3.2-.8 3.2-2.1 0-1.3-.9-1.9-3.6-2.8-3.8-1.3-5.7-3-5.7-6 0-3.5 2.9-5.9 7.3-5.9 2.3 0 4.3.5 5.6 1.2l-1.2 3.5c-1.1-.6-2.7-1.1-4.4-1.1-1.9 0-2.9.8-2.9 1.9 0 1.2 1 1.8 3.9 2.8 3.8 1.3 5.5 3.1 5.5 6.1 0 3.7-2.9 6.2-7.8 6.2-2.7 0-5.1-.7-6.5-1.7l1.2-3.9z" fill="#ffffff"/></svg>`,
  },
  {
    id: 'docker',
    name: 'Docker',
    role: 'Portable Containers',
    accent: '#0ea5e9',
    description: 'Reproducible multi-container images with Compose & CI/CD so staging and production behave identically.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><g fill="#38bdf8"><rect x="14" y="28" width="7" height="7" rx="1"/><rect x="23" y="28" width="7" height="7" rx="1"/><rect x="32" y="28" width="7" height="7" rx="1"/><rect x="23" y="19" width="7" height="7" rx="1"/><rect x="32" y="19" width="7" height="7" rx="1"/></g><path d="M10 38h38c4 0 7-2 8-5-3-1-5 0-6 1-1-4-4-6-4-6s-2 4-1 7H10c0 9 7 15 19 15 11 0 21-5 25-12H10z" fill="#0284c7"/></svg>`,
  },
  {
    id: 'aws',
    name: 'AWS',
    role: 'Cloud Infrastructure',
    accent: '#f59e0b',
    description: 'EC2, RDS, S3 encrypted backups, IAM security boundaries, and automated CloudWatch uptime monitoring.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><text x="32" y="34" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="18" fill="#ffffff">AWS</text><path d="M14 42c11 8 25 8 36 0" fill="none" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/><path d="M46 39l5 2-2 5" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    role: 'Relational Ledger DB',
    accent: '#60a5fa',
    description: 'Primary transactional database with Flyway migrations, strict constraints, and JSONB flexibility.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="18" rx="18" ry="7" fill="#3b82f6" stroke="#93c5fd" stroke-width="2.5"/><path d="M14 18v26c0 4 8 7 18 7s18-3 18-7V18" fill="#1d4ed8" stroke="#93c5fd" stroke-width="2.5"/><path d="M14 31c0 4 8 7 18 7s18-3 18-7" fill="none" stroke="#93c5fd" stroke-width="2.5"/></svg>`,
  },
  {
    id: 'mysql',
    name: 'MySQL',
    role: 'Compatible RDBMS',
    accent: '#06b6d4',
    description: 'Legacy system migrations, high-read reporting replicas, and InnoDB transactional performance tuning.',
    svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="18" rx="17" ry="6.5" fill="#0891b2" stroke="#67e8f9" stroke-width="2.5"/><path d="M15 18v24c0 3.6 7.6 6.5 17 6.5s17-2.9 17-6.5V18" fill="#164e63" stroke="#67e8f9" stroke-width="2.5"/><text x="32" y="39" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="11" fill="#ffffff">SQL</text></svg>`,
  },
];

@Component({
  selector: 'site-tech-stack-3d',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="tech-3d-shell">
      <div class="tech-stage-grid">
        <div class="tech-canvas-card">
          <div class="tech-topbar">
            <span>⚡ 3D TECHNOLOGY SHOWCASE</span>
            <small>Drag to spin · Hover &amp; Click any token</small>
          </div>

          @if (!useFallback) {
            <div #canvasHost class="tech-canvas-host" role="img" aria-label="Interactive 3D showcase of Java, Spring Boot, Angular, TypeScript, Docker, AWS, PostgreSQL, and MySQL"></div>
          } @else {
            <div class="tech-fallback-grid">
              @for (item of items; track item.id) {
                <button type="button" class="fallback-chip" [class.active]="selectedTech.id === item.id" (click)="selectTech(item.id)">
                  {{ item.name }}
                </button>
              }
            </div>
          }

          @if (hoveredTech && !useFallback) {
            <div class="tech-hover-pill" aria-hidden="true">{{ hoveredTech.name }} — {{ hoveredTech.role }}</div>
          }
        </div>

        <div class="tech-detail-col">
          <div class="tech-pills-wrap" role="tablist" aria-label="Technology stack">
            @for (item of items; track item.id) {
              <button
                type="button"
                role="tab"
                class="tech-select-pill"
                [class.active]="selectedTech.id === item.id"
                [attr.aria-selected]="selectedTech.id === item.id"
                (click)="selectTech(item.id)">
                {{ item.name }}
              </button>
            }
          </div>

          <article class="tech-info-card" [style.borderColor]="selectedTech.accent">
            <span class="tech-role-badge" [style.color]="selectedTech.accent">{{ selectedTech.role }}</span>
            <h3>{{ selectedTech.name }}</h3>
            <p>{{ selectedTech.description }}</p>
          </article>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .tech-3d-shell {
      max-width: 1200px;
      margin: 0 auto;
    }
    .tech-stage-grid {
      display: grid;
      grid-template-columns: 1.25fr 0.75fr;
      gap: 1.25rem;
      align-items: center;
    }
    .tech-canvas-card {
      position: relative;
      background: linear-gradient(155deg, rgba(11, 18, 34, 0.88), rgba(7, 11, 22, 0.96));
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 18px;
      padding: 0.85rem;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 20px 46px rgba(0, 0, 0, 0.42);
    }
    .tech-topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.7rem;
      font-weight: 600;
      color: #93c5fd;
      letter-spacing: 0.06em;
      padding: 0 0.25rem 0.5rem;
    }
    .tech-topbar small {
      color: #64748b;
      font-weight: 500;
      letter-spacing: 0;
    }
    .tech-canvas-host {
      width: 100%;
      height: 345px;
      border-radius: 12px;
      background: radial-gradient(circle at 50% 48%, rgba(59, 130, 246, 0.12), rgba(7, 11, 22, 0.65) 75%);
      border: 1px solid rgba(255, 255, 255, 0.04);
      touch-action: none;
    }
    .tech-hover-pill {
      position: absolute;
      bottom: 1.4rem;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(12, 20, 38, 0.92);
      border: 1px solid rgba(148, 163, 184, 0.35);
      color: #f8fafc;
      font-size: 0.76rem;
      font-weight: 600;
      padding: 0.3rem 0.85rem;
      border-radius: 9999px;
      pointer-events: none;
      white-space: nowrap;
      backdrop-filter: blur(10px);
    }
    .tech-detail-col {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .tech-pills-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }
    .tech-select-pill {
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid rgba(148, 163, 184, 0.16);
      color: #cbd5e1;
      border-radius: 9999px;
      padding: 0.42rem 0.85rem;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .tech-select-pill:hover {
      border-color: rgba(148, 163, 184, 0.45);
      color: #ffffff;
    }
    .tech-select-pill.active {
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      border-color: #60a5fa;
      color: #ffffff;
    }
    .tech-info-card {
      background: rgba(13, 21, 38, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.28);
      border-radius: 16px;
      padding: 1.4rem;
      transition: border-color 0.25s ease;
      backdrop-filter: blur(12px);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }
    .tech-role-badge {
      display: block;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 0.35rem;
    }
    .tech-info-card h3 {
      margin: 0 0 0.55rem 0;
      font-size: 1.32rem;
      color: #ffffff;
    }
    .tech-info-card p {
      margin: 0;
      font-size: 0.88rem;
      color: #cbd5e1;
      line-height: 1.55;
    }
    .tech-fallback-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;
      padding: 0.75rem 0;
    }
    .fallback-chip {
      background: rgba(30, 41, 59, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #f8fafc;
      border-radius: 8px;
      padding: 0.65rem;
      font-weight: 700;
      cursor: pointer;
    }
    .fallback-chip.active { border-color: #38bdf8; }

    @media (max-width: 900px) {
      .tech-stage-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media (max-width: 640px) {
      .tech-canvas-host {
        height: 245px;
        touch-action: pan-y;
      }
      .tech-topbar small {
        display: none;
      }
      .tech-pills-wrap {
        flex-wrap: nowrap;
        overflow-x: auto;
        padding-bottom: 0.3rem;
        scrollbar-width: none;
      }
      .tech-select-pill {
        flex-shrink: 0;
      }
    }
  `],
})
export class TechStack3dComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvasHost') canvasHost?: ElementRef<HTMLElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly items = TECH_ITEMS;
  selectedTech: TechStackItem = TECH_ITEMS[0];
  hoveredTech: TechStackItem | null = null;
  useFallback = !isPlatformBrowser(this.platformId);

  private stage?: MountedThreeStage;
  private plaqueGroups = new Map<string, THREE.Group>();
  private hoveredId: string | null = null;
  private focusAlignRemaining = 0;
  private targetCarouselAngle = 0;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.canvasHost) {
      this.useFallback = true;
      return;
    }
    void this.initScene(this.canvasHost.nativeElement);
  }

  selectTech(id: string): void {
    const idx = TECH_ITEMS.findIndex((t) => t.id === id);
    if (idx >= 0) {
      this.selectedTech = TECH_ITEMS[idx];
      // Rotate carousel (+Y turns Z toward X) so selected token swings to front (+Z)
      const tokenAngle = (idx / TECH_ITEMS.length) * Math.PI * 2;
      this.targetCarouselAngle = tokenAngle - Math.PI / 2;
      this.focusAlignRemaining = 3.2;
    }
  }

  private async initScene(host: HTMLElement): Promise<void> {
    this.stage = await mountThreeStage(
      host,
      this.ngZone,
      {
        fov: 37,
        position: [0, 1.45, 6.2],
        target: [0, 0.05, 0],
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

        const rimBlue = new THREE.DirectionalLight(0x60a5fa, 0.85);
        rimBlue.position.set(-4, 2, -2);
        scene.add(rimBlue);

        const backlight = createAtmosphericBacklight(THREE, 3.2, '#1d4ed8', '#4f46e5');
        backlight.position.set(0, 0.35, -3.2);
        scene.add(backlight);

        const shadowStage = createShadowCatcherStage(THREE, 4.2);
        shadowStage.position.y = -0.92;
        scene.add(shadowStage);

        const carousel = new THREE.Group();
        scene.add(carousel);

        // Brushed titanium orbital guide rail (replaces bright neon ring)
        const rail = new THREE.Mesh(
          new THREE.TorusGeometry(2.4, 0.014, 12, 96),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.25 }),
        );
        rail.rotation.x = Math.PI / 2;
        rail.position.y = -0.35;
        carousel.add(rail);

        // Central dual-gyroscope architectural steel & sapphire core
        const coreGrp = new THREE.Group();
        const centerPrism = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.36, 0),
          new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, metalness: 0.35, roughness: 0.12, clearcoat: 1 }),
        );
        const gyro1 = new THREE.Mesh(
          new THREE.TorusGeometry(0.56, 0.016, 12, 48),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.16 }),
        );
        const gyro2 = new THREE.Mesh(
          new THREE.TorusGeometry(0.68, 0.012, 12, 48),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.2 }),
        );
        gyro2.rotation.x = Math.PI / 3;
        coreGrp.add(centerPrism, gyro1, gyro2);
        carousel.add(coreGrp);

        const bezelMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          metalness: 0.88,
          roughness: 0.2,
          clearcoat: 0.85,
        });

        const radius = 2.4;
        TECH_ITEMS.forEach((item, idx) => {
          const angle = (idx / TECH_ITEMS.length) * Math.PI * 2;
          const tex = createSvgBadgeTexture(THREE, item.svg, item.name, item.accent);
          const tokenGrp = new THREE.Group();

          const monolith = new THREE.Mesh(
            new RoundedBoxGeometry(1.02, 1.02, 0.15, 4, 0.04),
            bezelMat,
          );
          monolith.castShadow = true;
          tokenGrp.add(monolith);

          // Matte anti-glare museum finish keeps SVG logos crisp dead-front without mirror blowout
          const faceMat = new THREE.MeshStandardMaterial({
            map: tex,
            metalness: 0.04,
            roughness: 0.78,
          });
          const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), faceMat);
          frontFace.position.z = 0.078;
          const backFace = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), faceMat);
          backFace.position.z = -0.078;
          backFace.rotation.y = Math.PI;
          tokenGrp.add(frontFace, backFace);

          tokenGrp.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
          tokenGrp.userData['interactiveId'] = item.id;
          tokenGrp.userData['baseY'] = idx % 2 === 0 ? 0.12 : -0.12;
          this.plaqueGroups.set(item.id, tokenGrp);
          interactiveMeshes.push(tokenGrp);
          carousel.add(tokenGrp);
        });

        return {
          onHover: (hit) => {
            const id = hit?.userData['interactiveId'] as string | undefined;
            this.hoveredId = id ?? null;
            const found = TECH_ITEMS.find((t) => t.id === id) ?? null;
            if (found !== this.hoveredTech) {
              this.ngZone.run(() => {
                this.hoveredTech = found;
                this.cdr.markForCheck();
              });
            }
          },
          onClick: (hit) => {
            const id = hit?.userData['interactiveId'] as string | undefined;
            if (id) {
              this.ngZone.run(() => {
                this.selectTech(id);
                this.cdr.markForCheck();
              });
            }
          },
          onFrame: (elapsed, delta) => {
            if (this.focusAlignRemaining > 0) {
              this.focusAlignRemaining = Math.max(0, this.focusAlignRemaining - delta);
              const diff = Math.atan2(
                Math.sin(this.targetCarouselAngle - carousel.rotation.y),
                Math.cos(this.targetCarouselAngle - carousel.rotation.y),
              );
              carousel.rotation.y += diff * Math.min(1, delta * 5.5);
            } else if (!reducedMotion && !this.hoveredId) {
              carousel.rotation.y += delta * 0.2;
            }

            if (!reducedMotion) {
              gyro1.rotation.x += delta * 0.45;
              gyro1.rotation.y += delta * 0.3;
              gyro2.rotation.y -= delta * 0.55;
            }

            this.plaqueGroups.forEach((grp, id) => {
              grp.lookAt(camera.position);
              const isHovered = this.hoveredId === id;
              const isSelected = this.selectedTech.id === id;
              const targetScale = isHovered ? 1.2 : isSelected ? 1.12 : 0.96;
              grp.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
              const baseY = Number(grp.userData['baseY'] ?? 0);
              const targetY = baseY + (isHovered || isSelected ? 0.24 : 0) + (reducedMotion ? 0 : Math.sin(elapsed * 1.4 + baseY * 5) * 0.04);
              grp.position.y += (targetY - grp.position.y) * 0.12;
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
