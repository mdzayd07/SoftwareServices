import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type * as THREE from 'three';
import type { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  MountedThreeStage,
  ThreeModule,
  createShadowCatcherStage,
  mountThreeStage,
} from './three-scene-utils';

@Component({
  selector: 'site-estimator-3d',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="est-3d-wrap">
      <div class="est-3d-meta">
        <span>🧱 3D LIVE SCOPE STACK</span>
        <small>{{ platformName }} · {{ featureNames.length }} modules</small>
      </div>
      @if (!useFallback) {
        <div #canvasHost class="est-3d-canvas" role="img" aria-label="Interactive 3D scope stack preview"></div>
      } @else {
        <div class="est-3d-fallback">
          <span>{{ platformName }}</span>
          @for (f of featureNames; track f) {
            <span class="mod-chip">+ {{ f }}</span>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .est-3d-wrap {
      background: rgba(7, 13, 23, 0.72);
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 12px;
      padding: 0.65rem 0.75rem;
      margin-bottom: 1rem;
    }
    .est-3d-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.72rem;
      font-weight: 800;
      color: #7dd3fc;
      letter-spacing: 0.06em;
      margin-bottom: 0.45rem;
    }
    .est-3d-meta small {
      color: #94a3b8;
      font-weight: 500;
      letter-spacing: 0;
    }
    .est-3d-canvas {
      width: 100%;
      height: 155px;
      border-radius: 10px;
      background: radial-gradient(circle at 50% 50%, rgba(37, 99, 235, 0.2), rgba(7, 13, 23, 0.9));
      touch-action: none;
    }
    .est-3d-fallback {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      font-size: 0.78rem;
      color: #cbd5e1;
    }
    .mod-chip {
      background: rgba(56, 189, 248, 0.14);
      padding: 0.15rem 0.45rem;
      border-radius: 6px;
    }
    @media (max-width: 640px) {
      .est-3d-canvas { height: 135px; }
    }
  `],
})
export class Estimator3dComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('canvasHost') canvasHost?: ElementRef<HTMLElement>;

  @Input() platformIdName = 'custom_web_app';
  @Input() platformName = 'Custom Web Application';
  @Input() featureNames: string[] = [];
  @Input() timelineId = 'rapid_mvp';

  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  useFallback = !isPlatformBrowser(this.platformId);
  private stage?: MountedThreeStage;
  private threeMod?: ThreeModule;
  private roundedCtor?: typeof RoundedBoxGeometry;
  private stackGroup?: THREE.Group;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.canvasHost) {
      this.useFallback = true;
      return;
    }
    void this.initScene(this.canvasHost.nativeElement);
  }

  ngOnChanges(): void {
    this.rebuildStack();
  }

  private async initScene(host: HTMLElement): Promise<void> {
    this.stage = await mountThreeStage(
      host,
      this.ngZone,
      {
        fov: 36,
        position: [2.2, 1.75, 4.1],
        target: [0, 0.15, 0],
        environment: 'studio-neutral',
        environmentIntensity: 0.72,
        exposure: 1.06,
        bloom: { strength: 0.14, radius: 0.28, threshold: 0.95 },
      },
      ({ THREE, RoundedBoxGeometry, scene, isMobile, reducedMotion }) => {
        this.threeMod = THREE;
        this.roundedCtor = RoundedBoxGeometry;
        scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.55));
        const key = new THREE.DirectionalLight(0xf8fafc, 1.9);
        key.position.set(4, 7, 5);
        if (!isMobile) {
          key.castShadow = true;
          key.shadow.mapSize.set(1024, 1024);
        }
        scene.add(key);

        const shadowStage = createShadowCatcherStage(THREE, 2.2);
        shadowStage.position.y = -0.62;
        scene.add(shadowStage);

        const group = new THREE.Group();
        this.stackGroup = group;
        scene.add(group);
        this.rebuildStack();

        return {
          onFrame: (elapsed, delta) => {
            if (!reducedMotion && this.stackGroup) {
              this.stackGroup.rotation.y += delta * 0.32;
              this.stackGroup.children.forEach((child, idx) => {
                child.position.y = (idx - 1.5) * 0.24 + Math.sin(elapsed * 1.6 + idx * 0.6) * 0.02;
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

  private rebuildStack(): void {
    const THREE = this.threeMod;
    const grp = this.stackGroup;
    if (!THREE || !grp) return;

    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }

    const makeBox = (w: number, h: number, d: number, rad = 0.03) =>
      this.roundedCtor ? new this.roundedCtor(w, h, d, 4, rad) : new THREE.BoxGeometry(w, h, d);

    const baseColor =
      this.platformIdName === 'saas_product'
        ? 0xa855f7
        : this.platformIdName === 'backend_api'
          ? 0x22c55e
          : this.platformIdName === 'pos_integration'
            ? 0xf59e0b
            : 0x2563eb;

    const baseLayer = new THREE.Mesh(
      makeBox(1.8, 0.24, 1.3, 0.04),
      new THREE.MeshPhysicalMaterial({ color: baseColor, metalness: 0.72, roughness: 0.2, clearcoat: 0.8 }),
    );
    baseLayer.position.y = -0.35;
    grp.add(baseLayer);

    const count = Math.min(Math.max(this.featureNames.length, 1), 7);
    const colors = [0x38bdf8, 0x818cf8, 0x10b981, 0xf59e0b, 0xec4899, 0x60a5fa, 0xc084fc];
    for (let i = 0; i < count; i++) {
      const slab = new THREE.Mesh(
        makeBox(1.42 - i * 0.06, 0.14, 1.02 - i * 0.04, 0.03),
        new THREE.MeshPhysicalMaterial({
          color: colors[i % colors.length],
          emissive: colors[i % colors.length],
          emissiveIntensity: 0.3,
          metalness: 0.65,
          roughness: 0.18,
          clearcoat: 1.0,
        }),
      );
      slab.position.y = -0.1 + i * 0.21;
      grp.add(slab);
    }
  }

  ngOnDestroy(): void {
    this.stage?.destroy();
  }
}
