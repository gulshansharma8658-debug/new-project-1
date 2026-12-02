import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import {
  Invention,
  NoveltyAnalysisReport,
  ResearchEntry,
} from '../../types/invention';
import { SceneInitContext, ThreeSceneHooks, ThreeViewport } from './ThreeViewport';

interface NoveltyComparison3DProps {
  invention: Invention;
  report: NoveltyAnalysisReport | null;
  linkedResearch: ResearchEntry[];
}

interface ComparisonNode {
  id: string;
  label: string;
  category: 'Target Invention' | 'Verified Web Source' | 'Workspace Sample Data' | 'Innovation Gap';
  detail: string;
  metricLabel?: string;
  pos: THREE.Vector3;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecLerp = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export function NoveltyComparison3D({
  invention,
  report,
  linkedResearch,
}: NoveltyComparison3DProps) {
  const [selectedNode, setSelectedNode] = useState<ComparisonNode | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const rebuildRef = useRef<(() => void) | null>(null);

  const graphData = useMemo(() => {
    const nodes: ComparisonNode[] = [
      {
        id: invention.id,
        label: `${invention.code}: ${invention.title}`,
        category: 'Target Invention',
        detail: invention.coreMechanism,
        metricLabel: invention.domain,
        pos: new THREE.Vector3(0, 0.1, 0),
      },
    ];
    const edges: [number, number][] = [];

    if (report && report.similarTechnologies.length > 0) {
      const techs = report.similarTechnologies.slice(0, 8);
      techs.forEach((tech, idx) => {
        const angle = (idx / Math.max(1, techs.length)) * Math.PI * 2;
        const overlap = Math.max(0, Math.min(100, tech.approximateSimilarityPercent));
        // Closer radial distance indicates higher approximate conceptual overlap
        const radius = 1.4 + ((100 - overlap) / 100) * 1.95;
        const yOffset = Math.sin(idx * 1.5) * 0.45 - 0.15;
        const nodeIdx = nodes.length;
        nodes.push({
          id: tech.id,
          label: tech.title,
          category:
            tech.sourceType === 'Verified Web Source'
              ? 'Verified Web Source'
              : 'Workspace Sample Data',
          detail: tech.description,
          metricLabel: `~${overlap}% approx. overlap (not legal)`,
          pos: new THREE.Vector3(
            Math.cos(angle) * radius,
            yOffset,
            Math.sin(angle) * radius
          ),
        });
        edges.push([0, nodeIdx]);
      });

      const gaps = report.innovationGaps.slice(0, 4);
      gaps.forEach((gap, idx) => {
        const angle = (idx / Math.max(1, gaps.length)) * Math.PI * 2 + 0.4;
        const radius = 1.35;
        const nodeIdx = nodes.length;
        nodes.push({
          id: `gap-${idx}`,
          label: gap.gapTitle,
          category: 'Innovation Gap',
          detail: gap.suggestedInvestigation,
          metricLabel: 'Unaddressed Gap Opportunity',
          pos: new THREE.Vector3(
            Math.cos(angle) * radius,
            1.25 + (idx % 2) * 0.25,
            Math.sin(angle) * radius
          ),
        });
        edges.push([0, nodeIdx]);
      });
    } else {
      const refs = linkedResearch.slice(0, 6);
      refs.forEach((entry, idx) => {
        const angle = (idx / Math.max(1, refs.length)) * Math.PI * 2;
        const radius = 2.35;
        const nodeIdx = nodes.length;
        nodes.push({
          id: entry.id,
          label: entry.title,
          category: 'Workspace Sample Data',
          detail: entry.keyTakeaway,
          metricLabel: entry.sourceType,
          pos: new THREE.Vector3(
            Math.cos(angle) * radius,
            Math.sin(idx * 1.2) * 0.4,
            Math.sin(angle) * radius
          ),
        });
        edges.push([0, nodeIdx]);
      });
    }

    return { nodes, edges };
  }, [invention, report, linkedResearch]);

  const graphRef = useRef(graphData);
  graphRef.current = graphData;

  useEffect(() => {
    setSelectedNode(null);
    rebuildRef.current?.();
  }, [graphData]);

  const handleInit = useCallback(
    ({
      scene,
      camera,
      controls,
      reducedMotion,
      requestRender,
    }: SceneInitContext): ThreeSceneHooks => {
      camera.position.set(0, 2.2, 6.4);
      controls.target.set(0, 0.2, 0);
      controls.minDistance = 3.2;
      controls.maxDistance = 13;
      controls.update();

      const group = new THREE.Group();
      scene.add(group);

      // Calibration proximity rings on laboratory floor
      const ringRadii = [1.5, 2.45, 3.4];
      ringRadii.forEach((r, idx) => {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(r, r + 0.025, 64),
          new THREE.MeshBasicMaterial({
            color: idx === 0 ? 0x22d3ee : 0x1d4ed8,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: idx === 0 ? 0.35 : 0.22,
          })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.95;
        scene.add(ring);
      });

      const raycaster = new THREE.Raycaster();
      let pickables: THREE.Mesh[] = [];
      let pulseMesh: THREE.InstancedMesh | null = null;
      let activeEdges: [number, number][] = [];
      let activeNodes: ComparisonNode[] = [];

      const buildScene = () => {
        while (group.children.length > 0) {
          const child = group.children[0];
          group.remove(child);
          const mesh = child as THREE.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => m.dispose());
            } else {
              mesh.material.dispose();
            }
          }
        }
        pickables = [];

        const { nodes, edges } = graphRef.current;
        activeNodes = nodes;
        activeEdges = edges;

        nodes.forEach((node) => {
          const isCenter = node.category === 'Target Invention';
          const isVerified = node.category === 'Verified Web Source';
          const isGap = node.category === 'Innovation Gap';

          const colorHex = isCenter
            ? 0x22d3ee
            : isVerified
            ? 0x3b82f6
            : isGap
            ? 0x34d399
            : 0xf59e0b;

          const geometry = isCenter
            ? new THREE.IcosahedronGeometry(0.32, 2)
            : isGap
            ? new THREE.OctahedronGeometry(0.16, 0)
            : new THREE.IcosahedronGeometry(0.19, 1);

          const mesh = new THREE.Mesh(
            geometry,
            new THREE.MeshStandardMaterial({
              color: colorHex,
              emissive: colorHex,
              emissiveIntensity: isCenter ? 0.8 : 0.55,
              roughness: 0.28,
              metalness: 0.58,
            })
          );
          mesh.position.copy(node.pos);
          mesh.userData = { node };
          group.add(mesh);
          pickables.push(mesh);

          if (isCenter) {
            const halo = new THREE.Mesh(
              new THREE.TorusGeometry(0.5, 0.016, 8, 40),
              new THREE.MeshBasicMaterial({
                color: 0x67e8f9,
                transparent: true,
                opacity: 0.55,
              })
            );
            halo.position.copy(node.pos);
            halo.rotation.x = Math.PI / 2.2;
            group.add(halo);
          }
        });

        // Connection filaments
        if (edges.length > 0) {
          const linePositions: number[] = [];
          edges.forEach(([a, b]) => {
            if (!nodes[a] || !nodes[b]) return;
            linePositions.push(
              nodes[a].pos.x,
              nodes[a].pos.y,
              nodes[a].pos.z,
              nodes[b].pos.x,
              nodes[b].pos.y,
              nodes[b].pos.z
            );
          });
          const lineGeo = new THREE.BufferGeometry();
          lineGeo.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(linePositions, 3)
          );
          const lineSegs = new THREE.LineSegments(
            lineGeo,
            new THREE.LineBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.38,
            })
          );
          group.add(lineSegs);

          const count = Math.min(28, edges.length * 2);
          pulseMesh = new THREE.InstancedMesh(
            new THREE.SphereGeometry(0.04, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xa5f3fc }),
            count
          );
          pulseMesh.frustumCulled = false;
          group.add(pulseMesh);
        } else {
          pulseMesh = null;
        }
      };

      buildScene();
      rebuildRef.current = () => {
        buildScene();
        requestRender();
      };

      resetRef.current = () => {
        camera.position.set(0, 2.2, 6.4);
        controls.target.set(0, 0.2, 0);
        controls.update();
        group.rotation.set(0, 0, 0);
        setSelectedNode(null);
        requestRender();
      };

      return {
        onFrame: (elapsed: number, delta: number) => {
          if (!reducedMotion) {
            group.rotation.y += delta * 0.12;
            if (pulseMesh && activeEdges.length > 0) {
              const count = pulseMesh.count;
              for (let i = 0; i < count; i++) {
                const pair = activeEdges[i % activeEdges.length];
                const nA = activeNodes[pair[0]];
                const nB = activeNodes[pair[1]];
                if (!nA || !nB) continue;
                _vecA.copy(nA.pos);
                _vecB.copy(nB.pos);
                const t = (elapsed * 0.42 + i * 0.23) % 1;
                _vecLerp.lerpVectors(_vecA, _vecB, t);
                _dummy.position.copy(_vecLerp);
                _dummy.scale.setScalar(0.75 + Math.sin(t * Math.PI) * 0.4);
                _dummy.updateMatrix();
                pulseMesh.setMatrixAt(i, _dummy.matrix);
              }
              pulseMesh.instanceMatrix.needsUpdate = true;
            }
          }
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(pickables, false);
          if (hits.length > 0) {
            const node = hits[0].object.userData.node as ComparisonNode;
            setSelectedNode(node);
          }
        },
      };
    },
    []
  );

  return (
    <ThreeViewport
      heightClassName="h-[320px] sm:h-[360px]"
      ariaLabel="3D Novelty and Existing Technology Comparison Map"
      cameraPosition={[0, 2.2, 6.4]}
      onInit={handleInit}
      overlay={
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-xs sm:max-w-md px-3.5 py-2.5 rounded-lg bg-[#070D1C]/90 border border-slate-800/90 text-xs">
            <div className="font-display font-semibold text-cyan-300 truncate">
              {selectedNode
                ? `${selectedNode.category}: ${selectedNode.label}`
                : report
                ? '3D Prior-Art Proximity & Gap Map'
                : '3D Baseline Reference Topology'}
            </div>
            {selectedNode?.metricLabel && (
              <div className="text-[11px] font-mono text-blue-300 mt-0.5">
                {selectedNode.metricLabel}
              </div>
            )}
            <div className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
              {selectedNode
                ? selectedNode.detail
                : 'Cyan Core: Your Invention · Blue: Verified Web · Amber: Workspace Sample · Emerald: Innovation Gaps · Closer = higher overlap'}
            </div>
          </div>

          <div className="absolute bottom-3 right-3 z-10">
            <button
              type="button"
              onClick={() => resetRef.current?.()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#070D1C]/90 border border-slate-800/90 text-xs font-medium text-slate-200 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset View</span>
            </button>
          </div>
        </>
      }
    />
  );
}
