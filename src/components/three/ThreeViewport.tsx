import { ReactNode, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  detectSoftwareWebGL,
  disposeObject3D,
  isWebGLAvailable,
  prefersReducedMotion,
  scheduleAfterDraw,
} from './threeUtils';

export interface SceneInitContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  requestRender: () => void;
}

export interface ThreeSceneHooks {
  onFrame?: (elapsed: number, delta: number) => void;
  onPointerMove?: (ndc: THREE.Vector2) => void;
  onPointerClick?: (ndc: THREE.Vector2) => void;
  onCleanup?: () => void;
}

export interface ThreeViewportProps {
  heightClassName?: string;
  ariaLabel: string;
  fallbackTitle?: string;
  fallbackDescription?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  continuous?: boolean;
  onInit: (ctx: SceneInitContext) => ThreeSceneHooks | void;
  overlay?: ReactNode;
}

export function ThreeViewport({
  heightClassName = 'h-[360px] sm:h-[420px]',
  ariaLabel,
  fallbackTitle = '3D Viewport Unavailable',
  fallbackDescription = 'WebGL rendering is unavailable or suspended on this device.',
  cameraPosition = [0, 1.4, 6],
  fov = 42,
  continuous = true,
  onInit,
  overlay,
}: ThreeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onInitRef = useRef(onInit);
  onInitRef.current = onInit;

  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!isWebGLAvailable()) {
      setStatus('fallback');
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const reducedMotion = prefersReducedMotion();

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let controls: OrbitControls | null = null;
    let scene: THREE.Scene | null = null;
    let cleanupCallback: (() => void) | undefined;
    let envTexture: THREE.Texture | null = null;

    try {
      const width = Math.max(container.clientWidth, 300);
      const height = Math.max(container.clientHeight, 240);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050914);
      scene.fog = new THREE.FogExp2(0x050914, 0.032);

      const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 120);
      camera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2]);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.setAttribute('aria-label', ariaLabel);
      container.innerHTML = '';
      container.appendChild(canvas);

      // Mandatory studio reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmrem.dispose();

      // Balanced 3-point laboratory lighting
      const hemi = new THREE.HemisphereLight(0x38bdf8, 0x050914, 0.7);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.45);
      keyLight.position.set(5, 8, 6);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.15);
      rimLight.position.set(-6, 3, -5);
      scene.add(rimLight);

      const accentFill = new THREE.PointLight(0x2563eb, 1.6, 20, 1.5);
      accentFill.position.set(2.5, -2.5, 4);
      scene.add(accentFill);

      const violetAccent = new THREE.PointLight(0x8b5cf6, 1.15, 22, 1.5);
      violetAccent.position.set(-4.5, 3.2, -3.5);
      scene.add(violetAccent);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.minDistance = 2.4;
      controls.maxDistance = 18;

      let renderBusy = false;
      let renderDirty = false;
      const clock = new THREE.Clock();

      const requestRender = () => {
        if (disposed || !renderer || !scene || !controls) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        rafId = requestAnimationFrame(() => {
          if (disposed || !renderer || !scene || !controls) return;
          renderDirty = false;
          controls.update();
          renderer.render(scene, camera);
          const done = () => {
            renderBusy = false;
            if (renderDirty && !disposed) requestRender();
          };
          if (isSoftwareGl) {
            scheduleAfterDraw(renderer, done, (id) => {
              timerId = id;
            });
          } else {
            done();
          }
        });
      };

      const hooks =
        onInitRef.current({
          scene,
          camera,
          renderer,
          controls,
          isSoftwareGl,
          reducedMotion,
          requestRender,
        }) || {};

      cleanupCallback = hooks.onCleanup;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
        requestRender();
      };
      canvas.addEventListener('webglcontextlost', handleContextLost);
      canvas.addEventListener('webglcontextrestored', handleContextRestored);

      const ndc = new THREE.Vector2();
      let lastMoveAt = 0;
      const updateNdc = (clientX: number, clientY: number) => {
        const rect = canvas.getBoundingClientRect();
        ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const handlePointerMove = (e: PointerEvent) => {
        if (!hooks.onPointerMove) return;
        const now = performance.now();
        if (now - lastMoveAt < 32) return;
        lastMoveAt = now;
        updateNdc(e.clientX, e.clientY);
        hooks.onPointerMove(ndc);
      };

      let pointerDownPos = { x: 0, y: 0 };
      const handlePointerDown = (e: PointerEvent) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      };
      const handlePointerUp = (e: PointerEvent) => {
        if (!hooks.onPointerClick) return;
        const dist = Math.hypot(
          e.clientX - pointerDownPos.x,
          e.clientY - pointerDownPos.y
        );
        if (dist < 6) {
          updateNdc(e.clientX, e.clientY);
          hooks.onPointerClick(ndc);
        }
      };

      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointerup', handlePointerUp);

      controls.addEventListener('change', () => {
        if (!continuous || reducedMotion) {
          requestRender();
        }
      });

      const resizeObserver = new ResizeObserver((entries) => {
        if (disposed || !renderer) return;
        const entry = entries[0];
        if (!entry) return;
        const nextW = Math.max(Math.floor(entry.contentRect.width), 200);
        const nextH = Math.max(Math.floor(entry.contentRect.height), 200);
        camera.aspect = nextW / nextH;
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, nextH);
        requestRender();
      });
      resizeObserver.observe(container);

      const tick = () => {
        if (disposed || !renderer || !scene || !controls) return;
        const delta = Math.min(clock.getDelta(), 0.08);
        const elapsed = clock.elapsedTime;
        if (hooks.onFrame) {
          hooks.onFrame(elapsed, delta);
        }
        controls.update();
        renderer.render(scene, camera);

        if (continuous && !reducedMotion) {
          if (isSoftwareGl) {
            scheduleAfterDraw(renderer, tick, (id) => {
              timerId = id;
            });
          } else {
            rafId = requestAnimationFrame(tick);
          }
        }
      };

      setStatus('ready');

      if (continuous && !reducedMotion) {
        rafId = requestAnimationFrame(tick);
      } else {
        // Render initial frame cleanly for reduced-motion or on-demand mode
        if (hooks.onFrame) hooks.onFrame(0, 0);
        requestRender();
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        resizeObserver.disconnect();
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored);
        if (cleanupCallback) cleanupCallback();
        controls?.dispose();
        if (scene) disposeObject3D(scene);
        if (envTexture) envTexture.dispose();
        renderer?.dispose();
      };
    } catch {
      setStatus('fallback');
      return () => {
        disposed = true;
      };
    }
  }, [ariaLabel, continuous, fov]);

  return (
    <div
      className={`relative w-full ${heightClassName} rounded-2xl overflow-hidden border border-slate-800/90 bg-[#050914]`}
    >
      {/* Dedicated isolated WebGL mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Loading Backdrop */}
      {status === 'loading' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050914] text-center px-6">
          <div className="w-10 h-10 rounded-full border-2 border-cyan-500/30 border-t-cyan-400 animate-spin mb-3" />
          <p className="text-xs font-medium text-cyan-300">
            Initializing 3D Laboratory Viewport...
          </p>
        </div>
      )}

      {/* WebGL Unavailable / Context Lost Fallback */}
      {(status === 'fallback' || contextLost) && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#070D1C] text-center px-6">
          <div className="w-12 h-12 rounded-xl border border-cyan-500/30 bg-[#0A1429] flex items-center justify-center mb-3">
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6 text-cyan-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <polygon points="12 2 20 7 20 17 12 22 4 17 4 7" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </div>
          <h3 className="font-display text-sm font-semibold text-slate-100">
            {contextLost ? '3D Graphics Context Suspended' : fallbackTitle}
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            {contextLost
              ? 'Hardware graphics context was interrupted and will restore automatically when available.'
              : fallbackDescription}
          </p>
        </div>
      )}

      {/* Semantic DOM HUD Overlay (solid/rgba surfaces, no backdrop-blur over WebGL) */}
      {status === 'ready' && !contextLost && overlay}
    </div>
  );
}
