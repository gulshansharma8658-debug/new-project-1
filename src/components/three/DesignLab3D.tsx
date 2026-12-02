import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Layers, RotateCcw, Upload } from 'lucide-react';
import { Invention, SubsystemSpec } from '../../types/invention';
import { createRadialGlowTexture } from './threeUtils';
import { SceneInitContext, ThreeSceneHooks, ThreeViewport } from './ThreeViewport';

interface DesignLab3DProps {
  invention: Invention;
  selectedSubsystemId?: string | null;
  onSelectSubsystem?: (subsystemId: string | null) => void;
}

type CameraPreset = 'iso' | 'top' | 'side' | 'front';

interface SelectedPartInfo {
  label: string;
  subsystem?: SubsystemSpec;
}

export function DesignLab3D({
  invention,
  selectedSubsystemId,
  onSelectSubsystem,
}: DesignLab3DProps) {
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [cadFileName, setCadFileName] = useState<string | null>(null);
  const [selectedPart, setSelectedPart] = useState<SelectedPartInfo | null>(null);

  const explodeRef = useRef(0);
  explodeRef.current = explodeFactor;
  const wireframeRef = useRef(false);
  wireframeRef.current = wireframeMode;
  const inventionRef = useRef(invention);
  inventionRef.current = invention;
  const selectedSubRef = useRef<string | null>(selectedSubsystemId ?? null);
  selectedSubRef.current = selectedSubsystemId ?? null;
  const onSelectSubsystemRef = useRef(onSelectSubsystem);
  onSelectSubsystemRef.current = onSelectSubsystem;

  const setPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const rebuildModelRef = useRef<(() => void) | null>(null);
  const applyWireframeRef = useRef<(() => void) | null>(null);
  const highlightSelectionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSelectedPart(null);
    rebuildModelRef.current?.();
  }, [invention.id, invention.subsystems, invention.domain]);

  useEffect(() => {
    applyWireframeRef.current?.();
  }, [wireframeMode]);

  useEffect(() => {
    if (!selectedSubsystemId) {
      highlightSelectionRef.current?.();
      return;
    }
    const matched = invention.subsystems.find((s) => s.id === selectedSubsystemId);
    if (matched) {
      setSelectedPart({ label: matched.name, subsystem: matched });
    }
    highlightSelectionRef.current?.();
  }, [selectedSubsystemId, invention.subsystems]);

  const handleCadUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCadFileName(file.name);
    }
  };

  const handleInit = useCallback(
    ({
      scene,
      camera,
      controls,
      isSoftwareGl,
      reducedMotion,
      requestRender,
    }: SceneInitContext): ThreeSceneHooks => {
      camera.position.set(3.8, 2.5, 4.4);
      controls.target.set(0, 0.2, 0);
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.minDistance = 2.2;
      controls.maxDistance = 14;
      controls.update();

      // Grounding studio platform + contact shadow glow
      const glowTex = createRadialGlowTexture(
        'rgba(37, 99, 235, 0.38)',
        'rgba(34, 211, 238, 0.12)',
        'rgba(5, 9, 20, 0)'
      );
      const groundGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(7.5, 7.5),
        new THREE.MeshBasicMaterial({
          map: glowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.75,
        })
      );
      groundGlow.rotation.x = -Math.PI / 2;
      groundGlow.position.y = -0.92;
      scene.add(groundGlow);

      const gridHelper = new THREE.GridHelper(6.5, 16, 0x1d4ed8, 0x0f1f3d);
      gridHelper.position.y = -0.9;
      (gridHelper.material as THREE.Material).polygonOffset = true;
      (gridHelper.material as THREE.Material).polygonOffsetFactor = -1;
      scene.add(gridHelper);

      const assemblyGroup = new THREE.Group();
      scene.add(assemblyGroup);

      interface ExplodablePart {
        mesh: THREE.Mesh;
        basePos: THREE.Vector3;
        explodeDir: THREE.Vector3;
        baseEmissiveHex: number;
        baseEmissiveIntensity: number;
        subsystemId?: string;
      }

      let parts: ExplodablePart[] = [];
      let pickables: THREE.Mesh[] = [];
      let currentExplode = 0;

      const materialsToToggle: THREE.MeshStandardMaterial[] = [];

      const makeMat = (
        color: number,
        metalness: number,
        roughness: number,
        emissive = 0x000000,
        emissiveIntensity = 0
      ) => {
        const mat = new THREE.MeshStandardMaterial({
          color,
          metalness,
          roughness,
          emissive,
          emissiveIntensity,
          wireframe: wireframeRef.current,
        });
        materialsToToggle.push(mat);
        return mat;
      };

      const registerPart = (
        mesh: THREE.Mesh,
        basePos: THREE.Vector3,
        explodeDir: THREE.Vector3,
        partLabel: string,
        subsystem?: SubsystemSpec
      ) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mesh.position.copy(basePos);
        mesh.userData = {
          partLabel,
          subsystem,
        };
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        pickables.push(mesh);
        assemblyGroup.add(mesh);
        parts.push({
          mesh,
          basePos,
          explodeDir,
          baseEmissiveHex: mat.emissive.getHex(),
          baseEmissiveIntensity: mat.emissiveIntensity,
          subsystemId: subsystem?.id,
        });
      };

      const applyHighlight = (activeSubId: string | null, activeLabel?: string) => {
        parts.forEach((p) => {
          const mat = p.mesh.material as THREE.MeshStandardMaterial;
          const isMatch =
            (activeSubId && p.subsystemId === activeSubId) ||
            (activeLabel && p.mesh.userData.partLabel === activeLabel);
          if (isMatch) {
            mat.emissive.setHex(0x22d3ee);
            mat.emissiveIntensity = 0.85;
          } else {
            mat.emissive.setHex(p.baseEmissiveHex);
            mat.emissiveIntensity = p.baseEmissiveIntensity;
          }
        });
      };

      const buildCompositeModel = () => {
        while (assemblyGroup.children.length > 0) {
          const ch = assemblyGroup.children[0];
          assemblyGroup.remove(ch);
          const m = ch as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        }
        parts = [];
        pickables = [];
        materialsToToggle.length = 0;

        const inv = inventionRef.current;
        const domain = inv.domain.toLowerCase();
        const subs = inv.subsystems;

        // Base structural mounting chassis
        const chassis = new THREE.Mesh(
          new THREE.CylinderGeometry(1.55, 1.65, 0.14, domain.includes('energy') ? 6 : 36),
          makeMat(0x0d1b38, 0.85, 0.28)
        );
        registerPart(
          chassis,
          new THREE.Vector3(0, -0.55, 0),
          new THREE.Vector3(0, -0.75, 0),
          'Structural Chassis Base (Conceptual)'
        );

        if (domain.includes('energy')) {
          const absorber = new THREE.Mesh(
            new THREE.CylinderGeometry(1.28, 1.28, 0.16, 6),
            makeMat(0x1e293b, 0.9, 0.2)
          );
          registerPart(
            absorber,
            new THREE.Vector3(0, 0.65, 0),
            new THREE.Vector3(0, 1.15, 0),
            subs[0]?.name || 'Hot-Side Heat Spreader Plate',
            subs[0]
          );

          const coupler = new THREE.Mesh(
            new THREE.TorusGeometry(0.92, 0.07, 12, 6),
            makeMat(0x0ea5e9, 0.55, 0.35, 0x0369a1, 0.35)
          );
          coupler.rotation.x = Math.PI / 2;
          registerPart(
            coupler,
            new THREE.Vector3(0, 0.35, 0),
            new THREE.Vector3(0, 0.6, 0),
            subs[0]?.name || 'Compliant Wave-Spring Coupler',
            subs[0]
          );

          for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const px = Math.cos(angle) * 0.72;
            const pz = Math.sin(angle) * 0.72;
            const tile = new THREE.Mesh(
              new THREE.BoxGeometry(0.46, 0.24, 0.46),
              makeMat(0x1d4ed8, 0.75, 0.25, 0x06b6d4, 0.25)
            );
            tile.rotation.y = -angle;
            const mappedSub = subs[1] || subs[i % Math.max(1, subs.length)];
            registerPart(
              tile,
              new THREE.Vector3(px, 0.0, pz),
              new THREE.Vector3(px * 0.9, 0, pz * 0.9),
              mappedSub?.name || `Segmented Cartridge ${i + 1}`,
              mappedSub
            );
          }

          const busRing = new THREE.Mesh(
            new THREE.TorusGeometry(1.36, 0.04, 12, 48),
            makeMat(0x22d3ee, 0.85, 0.15, 0x06b6d4, 0.65)
          );
          busRing.rotation.x = Math.PI / 2;
          registerPart(
            busRing,
            new THREE.Vector3(0, -0.25, 0),
            new THREE.Vector3(0, -0.4, 0),
            subs[2]?.name || 'Magnetic DC Bus Rail',
            subs[2]
          );

          // Additional user-added subsystems beyond initial 3
          subs.slice(3).forEach((extraSub, idx) => {
            const extraMesh = new THREE.Mesh(
              new THREE.BoxGeometry(0.65, 0.18, 0.65),
              makeMat(0x2563eb, 0.68, 0.28, 0x1d4ed8, 0.2)
            );
            registerPart(
              extraMesh,
              new THREE.Vector3(0, 0.95 + idx * 0.26, 0),
              new THREE.Vector3(0, 1.45 + idx * 0.4, 0),
              extraSub.name,
              extraSub
            );
          });
        } else if (domain.includes('acoustic')) {
          const pipe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.68, 0.68, 3.2, 32),
            makeMat(0x1e293b, 0.88, 0.24)
          );
          pipe.rotation.z = Math.PI / 2;
          registerPart(
            pipe,
            new THREE.Vector3(0, 0.05, 0),
            new THREE.Vector3(0, 0, 0),
            'Target Conduit Reference (Sample)'
          );

          const saddleTop = new THREE.Mesh(
            new THREE.TorusGeometry(0.78, 0.12, 16, 32, Math.PI),
            makeMat(0x0f2957, 0.7, 0.35)
          );
          registerPart(
            saddleTop,
            new THREE.Vector3(0, 0.08, 0),
            new THREE.Vector3(0, 0.95, 0),
            subs[0]?.name || 'Upper Acoustic Saddle Clamp',
            subs[0]
          );

          const sensorA = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.26, 0.36, 20),
            makeMat(0x22d3ee, 0.6, 0.2, 0x0891b2, 0.55)
          );
          registerPart(
            sensorA,
            new THREE.Vector3(-0.65, 0.92, 0),
            new THREE.Vector3(-0.5, 1.3, 0),
            subs[0]?.name || 'Differential Piezo Element A',
            subs[0]
          );

          const sensorB = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.26, 0.36, 20),
            makeMat(0x3b82f6, 0.6, 0.2, 0x1d4ed8, 0.55)
          );
          registerPart(
            sensorB,
            new THREE.Vector3(0.65, 0.92, 0),
            new THREE.Vector3(0.5, 1.3, 0),
            subs[0]?.name || 'Differential Piezo Element B',
            subs[0]
          );

          const filterModule = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.22, 0.62),
            makeMat(0x172554, 0.5, 0.45)
          );
          registerPart(
            filterModule,
            new THREE.Vector3(0, 1.28, 0),
            new THREE.Vector3(0, 1.75, 0),
            subs[1]?.name || 'Ultra-Low-Power Filter Board',
            subs[1]
          );

          subs.slice(2).forEach((extraSub, idx) => {
            const extraMesh = new THREE.Mesh(
              new THREE.BoxGeometry(0.75, 0.16, 0.5),
              makeMat(0x2563eb, 0.65, 0.3)
            );
            registerPart(
              extraMesh,
              new THREE.Vector3(0, 1.56 + idx * 0.24, 0),
              new THREE.Vector3(0, 2.0 + idx * 0.35, 0),
              extraSub.name,
              extraSub
            );
          });
        } else {
          const count = Math.max(3, Math.min(8, subs.length + 1));
          for (let i = 0; i < count; i++) {
            const yPos = -0.2 + i * 0.36;
            const sub = subs[i];
            const isCore = i === Math.floor(count / 2);
            const geo = isCore
              ? new THREE.CylinderGeometry(0.85, 0.95, 0.28, 8)
              : new THREE.BoxGeometry(1.4 - i * 0.08, 0.2, 1.15 - i * 0.07);
            const mat = isCore
              ? makeMat(0x22d3ee, 0.7, 0.2, 0x06b6d4, 0.45)
              : makeMat(i % 2 === 0 ? 0x1e3a8a : 0x0f294a, 0.75, 0.3);
            const part = new THREE.Mesh(geo, mat);
            registerPart(
              part,
              new THREE.Vector3(0, yPos, 0),
              new THREE.Vector3(0, (i - count / 2) * 0.65, 0),
              sub ? sub.name : `Conceptual Layer ${i + 1}`,
              sub
            );
          }
        }

        applyHighlight(selectedSubRef.current);
      };

      buildCompositeModel();
      rebuildModelRef.current = () => {
        buildCompositeModel();
        requestRender();
      };

      highlightSelectionRef.current = () => {
        applyHighlight(selectedSubRef.current);
        requestRender();
      };

      applyWireframeRef.current = () => {
        materialsToToggle.forEach((mat) => {
          mat.wireframe = wireframeRef.current;
          mat.needsUpdate = true;
        });
        requestRender();
      };

      // Camera presets with smooth damped transition
      let camTargetPos: THREE.Vector3 | null = null;
      const presetMap: Record<CameraPreset, THREE.Vector3> = {
        iso: new THREE.Vector3(3.8, 2.5, 4.4),
        top: new THREE.Vector3(0.01, 5.4, 0.01),
        side: new THREE.Vector3(5.2, 0.6, 0),
        front: new THREE.Vector3(0, 0.8, 5.2),
      };

      setPresetRef.current = (preset: CameraPreset) => {
        camTargetPos = presetMap[preset].clone();
        controls.target.set(0, 0.2, 0);
        requestRender();
      };

      controls.addEventListener('start', () => {
        camTargetPos = null;
      });

      const raycaster = new THREE.Raycaster();

      return {
        onFrame: (_elapsed: number, delta: number) => {
          const dt = delta || 0.016;
          currentExplode = THREE.MathUtils.damp(
            currentExplode,
            explodeRef.current,
            6.5,
            dt
          );
          parts.forEach(({ mesh, basePos, explodeDir }) => {
            mesh.position.set(
              basePos.x + explodeDir.x * currentExplode,
              basePos.y + explodeDir.y * currentExplode,
              basePos.z + explodeDir.z * currentExplode
            );
          });

          if (camTargetPos) {
            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              camTargetPos.x,
              6,
              dt
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              camTargetPos.y,
              6,
              dt
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              camTargetPos.z,
              6,
              dt
            );
            if (camera.position.distanceTo(camTargetPos) < 0.02) {
              camTargetPos = null;
            }
          }

          if (!reducedMotion && !camTargetPos) {
            assemblyGroup.rotation.y += dt * 0.1;
          }
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(pickables, false);
          if (hits.length > 0) {
            const hitObj = hits[0].object;
            const partLabel = (hitObj.userData.partLabel as string) || 'Conceptual Part';
            const subsystem = hitObj.userData.subsystem as SubsystemSpec | undefined;
            setSelectedPart({ label: partLabel, subsystem });
            applyHighlight(subsystem?.id ?? null, partLabel);
            onSelectSubsystemRef.current?.(subsystem?.id ?? null);
          }
        },
        onCleanup: () => {
          glowTex.dispose();
        },
      };
    },
    []
  );

  return (
    <div className="space-y-3">
      <ThreeViewport
        heightClassName="h-[360px] sm:h-[420px]"
        ariaLabel={`3D Conceptual Design Viewer for ${invention.title}`}
        cameraPosition={[3.8, 2.5, 4.4]}
        onInit={handleInit}
        overlay={
          <>
            {/* Top-left conceptual label + selected component detail HUD */}
            <div className="pointer-events-none absolute top-3 left-3 z-10 px-3.5 py-2.5 rounded-lg bg-[#070D1C]/92 border border-slate-800/90 text-xs max-w-sm space-y-1">
              <div className="font-display font-semibold text-cyan-300 truncate">
                {invention.code} · Conceptual 3D Design Model
              </div>
              <div className="text-[11px] text-amber-300/90">
                Conceptual Sample Visualization — Not a Manufactured Prototype
              </div>
              {selectedPart ? (
                <div className="pt-1 border-t border-slate-800/80 space-y-0.5">
                  <div className="font-medium text-slate-100 truncate">
                    Selected: {selectedPart.label}
                  </div>
                  {selectedPart.subsystem ? (
                    <>
                      <div className="text-[11px] text-slate-300 line-clamp-2">
                        {selectedPart.subsystem.role}
                      </div>
                      <div className="text-[11px] text-cyan-300 truncate">
                        Material: {selectedPart.subsystem.materialOrStack}
                      </div>
                      {typeof selectedPart.subsystem.estimatedCostUsd === 'number' && (
                        <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                          Est. Cost: ~${selectedPart.subsystem.estimatedCostUsd} USD (rough estimate)
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-[11px] text-slate-400">
                      Supporting structural geometry in conceptual sample model.
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-slate-300 truncate">
                  {cadFileName
                    ? `CAD Staged: ${cadFileName} (Local Ready)`
                    : 'Drag: rotate · Right/Shift-drag: pan · Scroll: zoom · Click part'}
                </div>
              )}
            </div>

            {/* Unified Bottom Control Dock */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[94%] max-w-3xl px-3 py-2 rounded-xl bg-[#070D1C]/92 border border-slate-800/90 flex flex-wrap items-center justify-between gap-3">
              {/* Exploded View Slider */}
              <div className="flex items-center gap-2.5 min-w-[180px]">
                <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                <label htmlFor="explode-slider" className="text-[11px] text-slate-300 whitespace-nowrap">
                  Explode
                </label>
                <input
                  id="explode-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={explodeFactor}
                  onChange={(e) => setExplodeFactor(Number.parseFloat(e.target.value))}
                  className="w-24 accent-cyan-400 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setExplodeFactor((v) => (v > 0.2 ? 0 : 0.85))}
                  className="px-2 py-0.5 rounded text-[11px] font-medium text-cyan-300 hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {explodeFactor > 0.2 ? 'Collapse' : 'Explode'}
                </button>
              </div>

              {/* Camera Angle Presets */}
              <div className="flex items-center gap-1">
                {(['iso', 'top', 'side', 'front'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPresetRef.current?.(preset)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium text-slate-300 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors capitalize cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {/* Wireframe & Future CAD Upload Slot */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setWireframeMode((w) => !w)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    wireframeMode
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  <span>Wireframe</span>
                </button>

                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 text-[11px] font-medium text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer">
                  <Upload className="w-3 h-3" aria-hidden="true" />
                  <span>{cadFileName ? 'CAD Ready' : 'Stage CAD'}</span>
                  <input
                    type="file"
                    accept=".step,.stp,.iges,.igs,.gltf,.glb,.obj,.stl"
                    onChange={handleCadUpload}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setExplodeFactor(0);
                    setSelectedPart(null);
                    onSelectSubsystem?.(null);
                    setPresetRef.current?.('iso');
                  }}
                  aria-label="Reset camera and assembly"
                  className="p-1.5 rounded-md text-slate-300 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        }
      />
    </div>
  );
}
