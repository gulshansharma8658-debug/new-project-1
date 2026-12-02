import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Pause, Play, RefreshCw, RotateCcw } from 'lucide-react';
import { Invention } from '../../types/invention';
import { SceneInitContext, ThreeSceneHooks, ThreeViewport } from './ThreeViewport';

interface SimulationScene3DProps {
  invention: Invention;
  isRunning: boolean;
  runNonce: number;
  inputLevel: number;
  loadFactor: number;
  ambientStress: number;
  dampingEfficiency: number;
  speed: 0.5 | 1 | 2;
  onToggleRun: () => void;
  onResetSim: () => void;
  onRunAgain: () => void;
  onSpeedChange: (spd: 0.5 | 1 | 2) => void;
}

interface StageNodeInfo {
  label: string;
  stage: 'Input' | 'Processing Component' | 'Output';
  detail: string;
  pos: THREE.Vector3;
}

const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecLerp = new THREE.Vector3();

export function SimulationScene3D({
  invention,
  isRunning,
  runNonce,
  inputLevel,
  loadFactor,
  ambientStress,
  dampingEfficiency,
  speed,
  onToggleRun,
  onResetSim,
  onRunAgain,
  onSpeedChange,
}: SimulationScene3DProps) {
  const [selectedStage, setSelectedStage] = useState<StageNodeInfo | null>(null);

  const isRunningRef = useRef(isRunning);
  isRunningRef.current = isRunning;
  const inputRef = useRef(inputLevel);
  inputRef.current = inputLevel;
  const loadRef = useRef(loadFactor);
  loadRef.current = loadFactor;
  const stressRef = useRef(ambientStress);
  stressRef.current = ambientStress;
  const dampingRef = useRef(dampingEfficiency);
  dampingRef.current = dampingEfficiency;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const inventionRef = useRef(invention);
  inventionRef.current = invention;

  const rebuildRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const resetTimeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSelectedStage(null);
    rebuildRef.current?.();
  }, [invention.id, invention.domain, invention.subsystems]);

  useEffect(() => {
    resetTimeRef.current?.();
  }, [runNonce]);

  const handleInit = useCallback(
    ({
      scene,
      camera,
      controls,
      reducedMotion,
      requestRender,
    }: SceneInitContext): ThreeSceneHooks => {
      camera.position.set(0, 2.5, 6.2);
      controls.target.set(0, 0.15, 0);
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.minDistance = 2.8;
      controls.maxDistance = 14;
      controls.update();

      const rigGroup = new THREE.Group();
      scene.add(rigGroup);

      // Laboratory floor grid
      const grid = new THREE.GridHelper(8, 20, 0x0ea5e9, 0x0f1f3d);
      grid.position.y = -0.95;
      scene.add(grid);

      const raycaster = new THREE.Raycaster();
      let pickables: THREE.Mesh[] = [];
      let pathNodes: StageNodeInfo[] = [];
      let particleInstanced: THREE.InstancedMesh | null = null;
      let corePulseRings: THREE.Mesh[] = [];
      let processingMeshes: THREE.Mesh[] = [];
      let simTime = 0;

      const buildRig = () => {
        while (rigGroup.children.length > 0) {
          const ch = rigGroup.children[0];
          rigGroup.remove(ch);
          const m = ch as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        }
        pickables = [];
        pathNodes = [];
        corePulseRings = [];
        processingMeshes = [];

        const inv = inventionRef.current;
        const subs = inv.subsystems.slice(0, 4);

        // 1. Input Stage (-X)
        const inputInfo: StageNodeInfo = {
          label: `${inv.domain} Input Excitation`,
          stage: 'Input',
          detail: 'Adjustable excitation & boundary input entering the system.',
          pos: new THREE.Vector3(-2.35, 0.1, 0),
        };
        pathNodes.push(inputInfo);

        const inputMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 1),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xd97706,
            emissiveIntensity: 0.55,
            metalness: 0.65,
            roughness: 0.25,
          })
        );
        inputMesh.position.copy(inputInfo.pos);
        inputMesh.userData = { stageInfo: inputInfo };
        rigGroup.add(inputMesh);
        pickables.push(inputMesh);

        // 2. Processing Components (center chain)
        const procCount = Math.max(1, subs.length);
        for (let i = 0; i < procCount; i++) {
          const sub = subs[i];
          const xPos =
            procCount === 1
              ? 0
              : -1.05 + (i / (procCount - 1)) * 2.1;
          const yPos = Math.sin(i * 1.4) * 0.18 + 0.12;
          const zPos = Math.cos(i * 1.3) * 0.28;
          const info: StageNodeInfo = {
            label: sub ? sub.name : 'Core Conversion Stage',
            stage: 'Processing Component',
            detail: sub ? sub.role : inv.coreMechanism,
            pos: new THREE.Vector3(xPos, yPos, zPos),
          };
          pathNodes.push(info);

          const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.32, 0.34, 8),
            new THREE.MeshStandardMaterial({
              color: 0x2563eb,
              emissive: 0x0ea5e9,
              emissiveIntensity: 0.5,
              metalness: 0.72,
              roughness: 0.25,
            })
          );
          mesh.position.copy(info.pos);
          mesh.userData = { stageInfo: info };
          rigGroup.add(mesh);
          pickables.push(mesh);
          processingMeshes.push(mesh);

          // Stress / activity halo around each component
          const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.45, 0.016, 8, 36),
            new THREE.MeshBasicMaterial({
              color: 0x22d3ee,
              transparent: true,
              opacity: 0.5,
            })
          );
          halo.position.copy(info.pos);
          halo.rotation.x = Math.PI / 2;
          rigGroup.add(halo);
          corePulseRings.push(halo);
        }

        // 3. Output Stage (+X)
        const outputInfo: StageNodeInfo = {
          label: 'Projected System Output',
          stage: 'Output',
          detail: 'Estimated response curve & stability behavior (conceptual only).',
          pos: new THREE.Vector3(2.35, 0.1, 0),
        };
        pathNodes.push(outputInfo);

        const outputMesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.32, 1),
          new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 0.55,
            metalness: 0.65,
            roughness: 0.25,
          })
        );
        outputMesh.position.copy(outputInfo.pos);
        outputMesh.userData = { stageInfo: outputInfo };
        rigGroup.add(outputMesh);
        pickables.push(outputMesh);

        // Connection pipelines along Input -> Components -> Output
        const linePositions: number[] = [];
        for (let i = 0; i < pathNodes.length - 1; i++) {
          const a = pathNodes[i].pos;
          const b = pathNodes[i + 1].pos;
          linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(linePositions, 3)
        );
        rigGroup.add(
          new THREE.LineSegments(
            lineGeo,
            new THREE.LineBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.55,
            })
          )
        );

        // Animated flow particles streaming across segments
        const pCount = 48;
        particleInstanced = new THREE.InstancedMesh(
          new THREE.SphereGeometry(0.042, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
          pCount
        );
        particleInstanced.frustumCulled = false;
        rigGroup.add(particleInstanced);
      };

      buildRig();
      rebuildRef.current = () => {
        buildRig();
        requestRender();
      };

      resetTimeRef.current = () => {
        simTime = 0;
        requestRender();
      };

      resetCamRef.current = () => {
        camera.position.set(0, 2.5, 6.2);
        controls.target.set(0, 0.15, 0);
        controls.update();
        requestRender();
      };

      return {
        onFrame: (_elapsed: number, delta: number) => {
          const dt = delta || 0.016;
          if (isRunningRef.current && !reducedMotion) {
            const flowSpeed = (0.55 + inputRef.current * 0.85) * speedRef.current;
            simTime += dt * flowSpeed;
          }

          const stress = stressRef.current;
          const damping = dampingRef.current;
          const load = loadRef.current;

          // Update component stress/activity rings & core glow
          processingMeshes.forEach((mesh, idx) => {
            const mat = mesh.material as THREE.MeshStandardMaterial;
            const loadPressure = Math.max(0, load * 0.7 + stress * 0.5 - damping * 0.4);
            mat.emissiveIntensity = 0.35 + inputRef.current * 0.45 + loadPressure * 0.35;
            if (isRunningRef.current && !reducedMotion) {
              mesh.rotation.y += dt * (0.4 + load * 0.8) * (idx % 2 === 0 ? 1 : -1);
            }
          });

          corePulseRings.forEach((ring, idx) => {
            const phase = (simTime * 0.7 + idx * 0.28) % 1;
            const scale = 0.85 + phase * (0.45 + stress * 0.5);
            ring.scale.setScalar(scale);
            const mat = ring.material as THREE.MeshBasicMaterial;
            mat.opacity = (1 - phase) * 0.65;
            // Shift ring tint toward amber under high unmitigated stress
            const highStress = stress > 0.72 && damping < 0.5;
            mat.color.setHex(highStress ? 0xf59e0b : 0x22d3ee);
          });

          // Stream particles sequentially from Input -> Processing -> Output
          if (particleInstanced && pathNodes.length >= 2) {
            const segments = pathNodes.length - 1;
            const total = particleInstanced.count;
            const activeRatio = Math.max(0.25, inputRef.current);
            for (let i = 0; i < total; i++) {
              const globalT = (simTime * 0.35 + i / total) % 1;
              const segFloat = globalT * segments;
              const segIdx = Math.min(segments - 1, Math.floor(segFloat));
              const localT = segFloat - segIdx;
              _vecA.copy(pathNodes[segIdx].pos);
              _vecB.copy(pathNodes[segIdx + 1].pos);
              _vecLerp.lerpVectors(_vecA, _vecB, localT);
              // Subtle vertical wave modulated by damping vs stress
              const jitter = (1 - damping) * stress * 0.14;
              _vecLerp.y += Math.sin(globalT * Math.PI * 6 + i) * jitter;
              _dummy.position.copy(_vecLerp);
              const sizeScale = (0.6 + activeRatio * 0.7) * (0.75 + Math.sin(localT * Math.PI) * 0.4);
              _dummy.scale.setScalar(sizeScale);
              _dummy.updateMatrix();
              particleInstanced.setMatrixAt(i, _dummy.matrix);
            }
            particleInstanced.instanceMatrix.needsUpdate = true;
          }
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(pickables, false);
          if (hits.length > 0) {
            const info = hits[0].object.userData.stageInfo as StageNodeInfo | undefined;
            if (info) setSelectedStage(info);
          }
        },
      };
    },
    []
  );

  return (
    <ThreeViewport
      heightClassName="h-[340px] sm:h-[390px]"
      ariaLabel={`3D Flow Simulation Scene for ${invention.title}`}
      cameraPosition={[0, 2.5, 6.2]}
      onInit={handleInit}
      overlay={
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-md px-3.5 py-2.5 rounded-lg bg-[#070D1C]/92 border border-amber-500/40 text-xs space-y-0.5">
            <div className="font-display font-semibold text-amber-300">
              Conceptual 3D Simulation — Not Real-World Test Proof
            </div>
            {selectedStage ? (
              <div className="pt-1 border-t border-slate-800/80">
                <div className="font-medium text-cyan-300">
                  {selectedStage.stage}: {selectedStage.label}
                </div>
                <div className="text-[11px] text-slate-300 line-clamp-2">
                  {selectedStage.detail}
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-300 truncate">
                Amber: Input · Blue: Processing Components · Emerald: Output · Click nodes to inspect
              </div>
            )}
          </div>

          {/* Bottom Dock synced with Start / Pause / Reset / Run Again */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[94%] max-w-2xl px-3 py-2 rounded-xl bg-[#070D1C]/92 border border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleRun}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                {isRunning ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isRunning ? 'Pause' : 'Start'}</span>
              </button>

              <button
                type="button"
                onClick={onRunAgain}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Run Again</span>
              </button>

              <button
                type="button"
                onClick={onResetSim}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              {([0.5, 1, 2] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSpeedChange(spd)}
                  className={`px-2 py-1 rounded-md font-mono text-[11px] transition-colors cursor-pointer ${
                    speed === spd
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
              <button
                type="button"
                onClick={() => resetCamRef.current?.()}
                aria-label="Reset camera angle"
                className="p-1.5 rounded-md text-slate-300 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors cursor-pointer ml-1"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      }
    />
  );
}
