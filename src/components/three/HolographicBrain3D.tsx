import { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ModuleId } from '../../types/invention';
import { createRadialGlowTexture } from './threeUtils';
import { SceneInitContext, ThreeViewport } from './ThreeViewport';

interface HolographicBrain3DProps {
  totalInventions: number;
  ideasCount: number;
  researchCount: number;
  onNavigateModule: (moduleId: ModuleId) => void;
}

interface NeuralClusterInfo {
  label: string;
  metric: string;
  moduleId: ModuleId;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function sculptHemisphere(side: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1.08, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Flatten medial wall facing corpus callosum and elongate anterior-posterior axis
    if (side === -1 && x > 0) x *= 0.22;
    if (side === 1 && x < 0) x *= 0.22;

    const fold =
      1 +
      0.065 * Math.sin(x * 5.2 + y * 3.8) +
      0.045 * Math.cos(z * 4.4 - y * 3.2);

    x = x * 0.78 * fold + side * 0.16;
    y = y * 0.88 * fold + 0.12;
    z = z * 1.18 * fold;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function HolographicBrain3D({
  totalInventions,
  ideasCount,
  researchCount,
  onNavigateModule,
}: HolographicBrain3DProps) {
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

  const [hoveredCluster, setHoveredCluster] = useState<NeuralClusterInfo | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);

  const clusters: NeuralClusterInfo[] = [
    {
      label: 'Invention Pipeline',
      metric: `${totalInventions} active projects`,
      moduleId: ModuleId.PrototypeBuilder,
    },
    {
      label: 'Idea Intelligence',
      metric: `${ideasCount} captured concepts`,
      moduleId: ModuleId.IdeaIntelligence,
    },
    {
      label: 'Research Universe',
      metric: `${researchCount} logged references`,
      moduleId: ModuleId.ResearchExplorer,
    },
    {
      label: 'Design & Simulation',
      metric: '3D Engineering Lab',
      moduleId: ModuleId.DesignStudio,
    },
  ];

  const clustersRef = useRef(clusters);
  clustersRef.current = clusters;

  const handleInit = useCallback(
    ({ scene, camera, controls, isSoftwareGl, reducedMotion, requestRender }: SceneInitContext) => {
      camera.position.set(0.2, 0.75, 4.45);
      controls.target.set(0, 0.05, 0);
      controls.minDistance = 2.6;
      controls.maxDistance = 8.5;
      controls.update();

      const brainGroup = new THREE.Group();
      scene.add(brainGroup);

      // Grounding pedestal & radial holographic emitter ring
      const glowTex = createRadialGlowTexture(
        'rgba(34, 211, 238, 0.45)',
        'rgba(37, 99, 235, 0.18)',
        'rgba(5, 9, 20, 0)'
      );
      const baseGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 4.6),
        new THREE.MeshBasicMaterial({
          map: glowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.7,
        })
      );
      baseGlow.rotation.x = -Math.PI / 2;
      baseGlow.position.y = -1.25;
      scene.add(baseGlow);

      const pedestalMat = new THREE.MeshStandardMaterial({
        color: 0x0b1630,
        metalness: 0.85,
        roughness: 0.25,
      });
      const emitterRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.022, 12, 64),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee })
      );
      emitterRing.rotation.x = Math.PI / 2;
      emitterRing.position.y = -1.18;
      scene.add(emitterRing);

      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(1.62, 0.012, 10, 64),
        new THREE.MeshBasicMaterial({
          color: 0x8b5cf6,
          transparent: true,
          opacity: 0.65,
        })
      );
      outerHalo.rotation.x = Math.PI / 2;
      outerHalo.position.y = -1.2;
      scene.add(outerHalo);

      const pedestalBase = new THREE.Mesh(
        new THREE.CylinderGeometry(1.25, 1.45, 0.08, 48),
        pedestalMat
      );
      pedestalBase.position.y = -1.24;
      scene.add(pedestalBase);

      // Cortical hemispheres (translucent glass core + crisp wireframe lattice)
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: 0x091d42,
        emissive: 0x07244d,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.15,
        transparent: true,
        opacity: isSoftwareGl ? 0.34 : 0.26,
        depthWrite: false,
      });

      const wireMat = new THREE.LineBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.48,
      });

      const leftGeo = sculptHemisphere(-1);
      const rightGeo = sculptHemisphere(1);

      const leftShell = new THREE.Mesh(leftGeo, shellMat);
      const rightShell = new THREE.Mesh(rightGeo, shellMat);
      const leftWire = new THREE.LineSegments(new THREE.EdgesGeometry(leftGeo, 12), wireMat);
      const rightWire = new THREE.LineSegments(new THREE.EdgesGeometry(rightGeo, 12), wireMat);

      brainGroup.add(leftShell, rightShell, leftWire, rightWire);

      // Central synaptic core + corpus bridge
      const coreMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x06b6d4,
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.7,
        })
      );
      coreMesh.position.set(0, 0.08, 0);
      brainGroup.add(coreMesh);

      // Deterministic cortical neural nodes inside both hemispheres
      const nodePositions: THREE.Vector3[] = [];
      const nodeCount = 44;
      for (let i = 0; i < nodeCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const phi = Math.acos(1 - (2 * ((i + 0.5) / nodeCount)));
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = 0.52 + ((i * 37) % 10) * 0.036;

        const nx = side * (0.2 + Math.abs(Math.sin(phi) * Math.cos(theta)) * 0.52 * r);
        const ny = Math.cos(phi) * 0.68 * r + 0.12;
        const nz = Math.sin(phi) * Math.sin(theta) * 0.95 * r;
        nodePositions.push(new THREE.Vector3(nx, ny, nz));
      }

      const nodeMesh = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.038, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x22d3ee,
          emissiveIntensity: 1.25,
          roughness: 0.2,
          metalness: 0.3,
        }),
        nodeCount
      );
      for (let i = 0; i < nodeCount; i++) {
        _dummy.position.copy(nodePositions[i]);
        _dummy.scale.setScalar(i < 4 ? 1.45 : 0.85 + (i % 3) * 0.18);
        _dummy.updateMatrix();
        nodeMesh.setMatrixAt(i, _dummy.matrix);
      }
      nodeMesh.instanceMatrix.needsUpdate = true;
      nodeMesh.computeBoundingSphere();
      brainGroup.add(nodeMesh);

      // Neural connection edges
      const edgePairs: [number, number][] = [];
      const lineCoords: number[] = [];
      for (let i = 0; i < nodeCount; i++) {
        for (let j = i + 1; j < nodeCount; j++) {
          const dist = nodePositions[i].distanceTo(nodePositions[j]);
          if (dist < 0.72 || (i < 4 && j % 7 === 0)) {
            edgePairs.push([i, j]);
            lineCoords.push(
              nodePositions[i].x,
              nodePositions[i].y,
              nodePositions[i].z,
              nodePositions[j].x,
              nodePositions[j].y,
              nodePositions[j].z
            );
          }
        }
      }

      const connectionGeo = new THREE.BufferGeometry();
      connectionGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(lineCoords, 3)
      );
      const connectionLines = new THREE.LineSegments(
        connectionGeo,
        new THREE.LineBasicMaterial({
          color: 0x3b82f6,
          transparent: true,
          opacity: 0.45,
        })
      );
      brainGroup.add(connectionLines);

      // Animated data packets traveling along neural connections
      const packetCount = Math.min(32, Math.max(12, edgePairs.length));
      const packetMesh = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
        packetCount
      );
      packetMesh.frustumCulled = false;
      brainGroup.add(packetMesh);

      // 4 interactive cluster proxy beacons (layer 1 raycastable)
      const raycaster = new THREE.Raycaster();
      const clusterBeacons: THREE.Mesh[] = [];
      const beaconOffsets = [
        new THREE.Vector3(-0.52, 0.45, 0.55),
        new THREE.Vector3(0.55, 0.42, 0.52),
        new THREE.Vector3(-0.48, 0.25, -0.58),
        new THREE.Vector3(0.5, 0.2, -0.55),
      ];
      beaconOffsets.forEach((pos, idx) => {
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 12, 12),
          new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.16,
            depthWrite: false,
          })
        );
        beacon.position.copy(pos);
        beacon.userData = { clusterIndex: idx };
        brainGroup.add(beacon);
        clusterBeacons.push(beacon);
      });

      let targetTiltX = 0;
      let targetTiltY = 0;

      resetCameraRef.current = () => {
        camera.position.set(0.2, 0.75, 4.45);
        controls.target.set(0, 0.05, 0);
        controls.update();
        brainGroup.rotation.set(0, 0, 0);
        requestRender();
      };

      return {
        onFrame: (elapsed: number, delta: number) => {
          if (autoRotateRef.current && !reducedMotion) {
            brainGroup.rotation.y += delta * 0.22;
          }
          brainGroup.rotation.x = THREE.MathUtils.damp(
            brainGroup.rotation.x,
            targetTiltX,
            4.5,
            delta || 0.016
          );
          brainGroup.rotation.z = THREE.MathUtils.damp(
            brainGroup.rotation.z,
            targetTiltY,
            4.5,
            delta || 0.016
          );

          coreMesh.rotation.y -= delta * 0.55;
          coreMesh.rotation.x += delta * 0.3;

          if (!reducedMotion && edgePairs.length > 0) {
            for (let i = 0; i < packetCount; i++) {
              const pair = edgePairs[i % edgePairs.length];
              _vecA.copy(nodePositions[pair[0]]);
              _vecB.copy(nodePositions[pair[1]]);
              const t = (elapsed * (0.45 + (i % 5) * 0.11) + i * 0.19) % 1;
              _vecPos.lerpVectors(_vecA, _vecB, t);
              _dummy.position.copy(_vecPos);
              _dummy.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.5);
              _dummy.updateMatrix();
              packetMesh.setMatrixAt(i, _dummy.matrix);
            }
            packetMesh.instanceMatrix.needsUpdate = true;
          }
        },
        onPointerMove: (ndc: THREE.Vector2) => {
          targetTiltY = -ndc.x * 0.08;
          targetTiltX = ndc.y * 0.08;

          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(clusterBeacons, false);
          if (hits.length > 0) {
            const idx = hits[0].object.userData.clusterIndex as number;
            setHoveredCluster(clustersRef.current[idx] || null);
          } else {
            setHoveredCluster(null);
          }
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(clusterBeacons, false);
          if (hits.length > 0) {
            const idx = hits[0].object.userData.clusterIndex as number;
            const target = clustersRef.current[idx];
            if (target) {
              onNavigateModule(target.moduleId);
            }
          }
        },
        onCleanup: () => {
          glowTex.dispose();
        },
      };
    },
    [onNavigateModule]
  );

  return (
    <ThreeViewport
      heightClassName="h-[300px] sm:h-[340px] lg:h-[360px]"
      ariaLabel="Interactive 3D Holographic AI Brain"
      fallbackTitle="3D AI Brain Preview"
      fallbackDescription="WebGL is unavailable on this browser; standard 2D workspace tools remain fully active."
      onInit={handleInit}
      overlay={
        <>
          {/* Top-left minimal label */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-[#070D1C]/90 border border-slate-800/90 text-xs">
            <div className="font-display font-semibold text-cyan-300">
              {hoveredCluster ? hoveredCluster.label : 'Holographic AI Brain'}
            </div>
            <div className="text-[11px] text-slate-400">
              {hoveredCluster
                ? `${hoveredCluster.metric} · Click node to open`
                : 'Drag to orbit · Scroll to zoom · Click nodes'}
            </div>
          </div>

          {/* Bottom compact dock */}
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 p-1 rounded-lg bg-[#070D1C]/90 border border-slate-800/90">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-label={autoRotate ? 'Pause brain rotation' : 'Resume brain rotation'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              {autoRotate ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{autoRotate ? 'Pause' : 'Rotate'}</span>
            </button>
            <button
              type="button"
              onClick={() => resetCameraRef.current?.()}
              aria-label="Reset 3D camera"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </>
      }
    />
  );
}
