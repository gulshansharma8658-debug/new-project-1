import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { IdeaAnalysisResult, IdeaRecord } from '../../types/invention';
import { SceneInitContext, ThreeViewport } from './ThreeViewport';

interface IdeaNetwork3DProps {
  ideas: IdeaRecord[];
  activeAnalysis: IdeaAnalysisResult | null;
  onSelectIdea?: (idea: IdeaRecord) => void;
}

interface GraphNode {
  id: string;
  label: string;
  kind: 'Problem' | 'Concept' | 'Solution';
  detail: string;
  pos: THREE.Vector3;
  ideaRef?: IdeaRecord;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecLerp = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export function IdeaNetwork3D({
  ideas,
  activeAnalysis,
  onSelectIdea,
}: IdeaNetwork3DProps) {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const rebuildRef = useRef<(() => void) | null>(null);

  const graphData = useMemo(() => {
    const nodes: GraphNode[] = [];
    const edges: [number, number][] = [];

    if (activeAnalysis) {
      nodes.push({
        id: 'center-concept',
        label: activeAnalysis.suggestedTitle,
        kind: 'Concept',
        detail: `${activeAnalysis.suggestedDomain} · Active AI Analysis`,
        pos: new THREE.Vector3(0, 0.25, 0),
      });

      nodes.push({
        id: 'problem-node',
        label: 'Problem Bottleneck',
        kind: 'Problem',
        detail: activeAnalysis.problemIdentification,
        pos: new THREE.Vector3(-2.3, 0.7, 0.5),
      });
      edges.push([1, 0]);

      nodes.push({
        id: 'root-cause-node',
        label: 'Root Cause',
        kind: 'Problem',
        detail: activeAnalysis.rootCauseAnalysis,
        pos: new THREE.Vector3(-2.1, -0.65, -0.5),
      });
      edges.push([2, 0]);
      edges.push([1, 2]);

      activeAnalysis.possibleSolutions.slice(0, 4).forEach((sol, idx) => {
        const angle = (idx / Math.max(1, Math.min(4, activeAnalysis.possibleSolutions.length))) * Math.PI * 1.2 - 0.6;
        const idxNode = nodes.length;
        nodes.push({
          id: `sol-${idx}`,
          label: `Solution Pathway ${idx + 1}`,
          kind: 'Solution',
          detail: sol,
          pos: new THREE.Vector3(2.15, Math.sin(angle) * 1.25, Math.cos(angle) * 0.9 - 0.3),
        });
        edges.push([0, idxNode]);
      });
    } else {
      const items = ideas.slice(0, 6);
      items.forEach((idea, idx) => {
        const angle = (idx / Math.max(1, items.length)) * Math.PI * 2;
        const radius = 1.95;
        const cx = Math.cos(angle) * radius;
        const cz = Math.sin(angle) * radius;
        const conceptIdx = nodes.length;
        nodes.push({
          id: idea.id,
          label: idea.title,
          kind: 'Concept',
          detail: `${idea.domain} · ${idea.hypothesis}`,
          pos: new THREE.Vector3(cx, 0.25 * Math.sin(idx * 1.4), cz),
          ideaRef: idea,
        });

        const probIdx = nodes.length;
        nodes.push({
          id: `${idea.id}-prob`,
          label: `Problem · ${idea.domain}`,
          kind: 'Problem',
          detail: idea.problem,
          pos: new THREE.Vector3(cx * 1.38, -0.55, cz * 1.38),
          ideaRef: idea,
        });

        edges.push([probIdx, conceptIdx]);
        if (idx > 0) {
          edges.push([conceptIdx, (idx - 1) * 2]);
        }
      });
    }

    return { nodes, edges };
  }, [ideas, activeAnalysis]);

  const graphRef = useRef(graphData);
  graphRef.current = graphData;

  useEffect(() => {
    rebuildRef.current?.();
  }, [graphData]);

  const handleInit = useCallback(
    ({ scene, camera, controls, reducedMotion, requestRender }: SceneInitContext) => {
      camera.position.set(0, 1.8, 6.2);
      controls.target.set(0, 0, 0);
      controls.minDistance = 3;
      controls.maxDistance = 12;
      controls.update();

      const networkGroup = new THREE.Group();
      scene.add(networkGroup);

      // Subtle dark reference ring
      const gridRing = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 2.63, 64),
        new THREE.MeshBasicMaterial({
          color: 0x1d4ed8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.35,
        })
      );
      gridRing.rotation.x = Math.PI / 2;
      gridRing.position.y = -1.05;
      scene.add(gridRing);

      const raycaster = new THREE.Raycaster();
      let pickables: THREE.Mesh[] = [];
      let pulseMesh: THREE.InstancedMesh | null = null;
      let activeEdges: [number, number][] = [];
      let activeNodes: GraphNode[] = [];

      const buildGraph = () => {
        while (networkGroup.children.length > 0) {
          const child = networkGroup.children[0];
          networkGroup.remove(child);
          const m = child as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        }
        pickables = [];

        const { nodes, edges } = graphRef.current;
        activeNodes = nodes;
        activeEdges = edges;

        if (nodes.length === 0) return;

        // Build nodes
        nodes.forEach((node) => {
          const colorHex =
            node.kind === 'Concept'
              ? 0x22d3ee
              : node.kind === 'Solution'
              ? 0x3b82f6
              : 0xf59e0b;

          const size = node.kind === 'Concept' ? 0.24 : 0.17;
          const mesh = new THREE.Mesh(
            new THREE.IcosahedronGeometry(size, 1),
            new THREE.MeshStandardMaterial({
              color: colorHex,
              emissive: colorHex,
              emissiveIntensity: 0.65,
              roughness: 0.25,
              metalness: 0.6,
            })
          );
          mesh.position.copy(node.pos);
          mesh.userData = { node };
          networkGroup.add(mesh);
          pickables.push(mesh);

          if (node.kind === 'Concept') {
            const halo = new THREE.Mesh(
              new THREE.TorusGeometry(0.36, 0.014, 8, 32),
              new THREE.MeshBasicMaterial({
                color: 0x67e8f9,
                transparent: true,
                opacity: 0.5,
              })
            );
            halo.position.copy(node.pos);
            halo.rotation.x = Math.PI / 2.4;
            networkGroup.add(halo);
          }
        });

        // Build connection lines
        const positions: number[] = [];
        edges.forEach(([a, b]) => {
          if (!nodes[a] || !nodes[b]) return;
          positions.push(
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
          new THREE.Float32BufferAttribute(positions, 3)
        );
        const lines = new THREE.LineSegments(
          lineGeo,
          new THREE.LineBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.42,
          })
        );
        networkGroup.add(lines);

        // Animated flow packets along edges
        if (edges.length > 0) {
          const count = Math.min(24, edges.length * 2);
          pulseMesh = new THREE.InstancedMesh(
            new THREE.SphereGeometry(0.045, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xa5f3fc }),
            count
          );
          pulseMesh.frustumCulled = false;
          networkGroup.add(pulseMesh);
        } else {
          pulseMesh = null;
        }
      };

      buildGraph();
      rebuildRef.current = () => {
        buildGraph();
        requestRender();
      };

      resetRef.current = () => {
        camera.position.set(0, 1.8, 6.2);
        controls.target.set(0, 0, 0);
        controls.update();
        networkGroup.rotation.set(0, 0, 0);
        setSelectedNode(null);
        requestRender();
      };

      return {
        onFrame: (elapsed: number, delta: number) => {
          if (!reducedMotion) {
            networkGroup.rotation.y += delta * 0.14;
            if (pulseMesh && activeEdges.length > 0) {
              const count = pulseMesh.count;
              for (let i = 0; i < count; i++) {
                const pair = activeEdges[i % activeEdges.length];
                const nA = activeNodes[pair[0]];
                const nB = activeNodes[pair[1]];
                if (!nA || !nB) continue;
                _vecA.copy(nA.pos);
                _vecB.copy(nB.pos);
                const t = (elapsed * 0.45 + i * 0.27) % 1;
                _vecLerp.lerpVectors(_vecA, _vecB, t);
                _dummy.position.copy(_vecLerp);
                _dummy.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.4);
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
            const node = hits[0].object.userData.node as GraphNode;
            setSelectedNode(node);
            if (node.ideaRef && onSelectIdea) {
              onSelectIdea(node.ideaRef);
            }
          }
        },
      };
    },
    [onSelectIdea]
  );

  return (
    <ThreeViewport
      heightClassName="h-[300px] sm:h-[340px]"
      ariaLabel="3D Idea Relationship Visualization"
      cameraPosition={[0, 1.8, 6.2]}
      onInit={handleInit}
      overlay={
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-xs sm:max-w-md px-3.5 py-2 rounded-lg bg-[#070D1C]/90 border border-slate-800/90 text-xs">
            <div className="font-display font-semibold text-cyan-300 truncate">
              {selectedNode
                ? `${selectedNode.kind}: ${selectedNode.label}`
                : activeAnalysis
                ? '3D Concept Relationship Graph'
                : '3D Backlog Idea Network'}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
              {selectedNode
                ? selectedNode.detail
                : 'Amber: Problems · Cyan: Concepts · Blue: Solutions · Click any node to inspect'}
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
