import { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { IdeaRecord, Invention, ResearchEntry } from '../../types/invention';
import { SceneInitContext, ThreeSceneHooks, ThreeViewport } from './ThreeViewport';

export type KnowledgeNodeCategory =
  | 'Problem'
  | 'Scientific Concept'
  | 'Research Source'
  | 'Technology'
  | 'Invention Idea'
  | 'Component'
  | 'Application';

export interface KnowledgeGraphNode {
  id: string;
  label: string;
  category: KnowledgeNodeCategory;
  detail: string;
  domain: string;
  relatedLabels: string[];
  pos: THREE.Vector3;
}

interface GlobalKnowledgeMap3DProps {
  inventions: Invention[];
  ideas: IdeaRecord[];
  research: ResearchEntry[];
  activeCategories: Set<KnowledgeNodeCategory>;
  selectedNodeId: string | null;
  onSelectNode: (node: KnowledgeGraphNode | null) => void;
}

const CATEGORY_COLORS: Record<KnowledgeNodeCategory, number> = {
  Problem: 0xf59e0b,
  'Scientific Concept': 0x8b5cf6,
  'Research Source': 0x22d3ee,
  Technology: 0x3b82f6,
  'Invention Idea': 0x10b981,
  Component: 0x6366f1,
  Application: 0xec4899,
};

export function GlobalKnowledgeMap3D({
  inventions,
  ideas,
  research,
  activeCategories,
  selectedNodeId,
  onSelectNode,
}: GlobalKnowledgeMap3DProps) {
  const rebuildRef = useRef<(() => void) | null>(null);
  const resetRef = useRef<(() => void) | null>(null);

  const graph = useMemo(() => {
    const nodes: KnowledgeGraphNode[] = [];
    const edges: [number, number][] = [];

    const addNode = (node: Omit<KnowledgeGraphNode, 'pos'>, ringRadius: number, angle: number, yOffset: number) => {
      const idx = nodes.length;
      nodes.push({
        ...node,
        pos: new THREE.Vector3(
          Math.cos(angle) * ringRadius,
          yOffset,
          Math.sin(angle) * ringRadius
        ),
      });
      return idx;
    };

    // Core scientific concepts
    const concepts = [
      { label: 'Thermoelectric Seebeck Gradient', domain: 'Clean Energy' },
      { label: 'Cross-Spectral Acoustic Damping', domain: 'Acoustic Sensing' },
      { label: 'Eutectic Optical Phase Shift', domain: 'MedTech Hardware' },
      { label: 'Deterministic CRDT Capability Leases', domain: 'Distributed Systems' },
    ];
    const conceptIndices = concepts.map((c, idx) =>
      addNode(
        {
          id: `km-concept-${idx}`,
          label: c.label,
          category: 'Scientific Concept',
          detail: `Foundational scientific/engineering principle powering ${c.domain} concepts.`,
          domain: c.domain,
          relatedLabels: [c.domain],
        },
        1.1,
        (idx / concepts.length) * Math.PI * 2,
        1.2
      )
    );

    // Inventions -> Problems, Technologies, Components, Applications
    inventions.slice(0, 6).forEach((inv, idx) => {
      const baseAngle = (idx / Math.max(1, inventions.length)) * Math.PI * 2;
      const techIdx = addNode(
        {
          id: `km-tech-${inv.id}`,
          label: `${inv.code}: ${inv.title}`,
          category: 'Technology',
          detail: inv.coreMechanism,
          domain: inv.domain,
          relatedLabels: [inv.stage, inv.domain],
        },
        2.1,
        baseAngle,
        0.2
      );

      const probIdx = addNode(
        {
          id: `km-prob-${inv.id}`,
          label: `Problem: ${inv.title.split(' ').slice(0, 3).join(' ')}`,
          category: 'Problem',
          detail: inv.problemStatement,
          domain: inv.domain,
          relatedLabels: [inv.code],
        },
        3.15,
        baseAngle - 0.25,
        0.85
      );
      edges.push([probIdx, techIdx]);

      const appIdx = addNode(
        {
          id: `km-app-${inv.id}`,
          label: `Deploy: ${inv.domain} Field Unit`,
          category: 'Application',
          detail: inv.summary,
          domain: inv.domain,
          relatedLabels: [inv.code],
        },
        3.35,
        baseAngle + 0.25,
        -0.75
      );
      edges.push([techIdx, appIdx]);

      // Link matching scientific concept
      const matchedConcept = conceptIndices.find(
        (ci) => nodes[ci].domain.toLowerCase() === inv.domain.toLowerCase()
      );
      if (matchedConcept !== undefined) {
        edges.push([matchedConcept, techIdx]);
      }

      inv.subsystems.slice(0, 2).forEach((sub, sIdx) => {
        const compIdx = addNode(
          {
            id: `km-comp-${sub.id}`,
            label: sub.name,
            category: 'Component',
            detail: `${sub.materialOrStack} — ${sub.role}`,
            domain: inv.domain,
            relatedLabels: [inv.code],
          },
          2.65,
          baseAngle + (sIdx === 0 ? -0.14 : 0.14),
          -0.45
        );
        edges.push([techIdx, compIdx]);
      });
    });

    // Ideas
    ideas.slice(0, 5).forEach((idea, idx) => {
      const iIdx = addNode(
        {
          id: `km-idea-${idea.id}`,
          label: idea.title,
          category: 'Invention Idea',
          detail: idea.hypothesis,
          domain: idea.domain,
          relatedLabels: [idea.domain],
        },
        3.9,
        (idx / Math.max(1, ideas.length)) * Math.PI * 2 + 0.4,
        0.45
      );
      const matchTech = nodes.findIndex(
        (n) => n.category === 'Technology' && n.domain === idea.domain
      );
      if (matchTech !== -1) edges.push([iIdx, matchTech]);
    });

    // Research Sources
    research.slice(0, 6).forEach((res, idx) => {
      const rIdx = addNode(
        {
          id: `km-res-${res.id}`,
          label: res.title,
          category: 'Research Source',
          detail: res.keyTakeaway,
          domain: res.domain,
          relatedLabels: [res.sourceType, res.isSampleRecord ? 'Sample Record' : 'Verified / User Note'],
        },
        2.85,
        (idx / Math.max(1, research.length)) * Math.PI * 2 + 0.7,
        -1.05
      );
      if (res.linkedInventionId) {
        const tIdx = nodes.findIndex((n) => n.id === `km-tech-${res.linkedInventionId}`);
        if (tIdx !== -1) edges.push([rIdx, tIdx]);
      }
    });

    const visibleIndices = new Set<number>();
    nodes.forEach((n, idx) => {
      if (activeCategories.has(n.category)) visibleIndices.add(idx);
    });

    return { nodes, edges, visibleIndices };
  }, [inventions, ideas, research, activeCategories]);

  const graphRef = useRef(graph);
  graphRef.current = graph;
  const selectedIdRef = useRef(selectedNodeId);
  selectedIdRef.current = selectedNodeId;

  useEffect(() => {
    rebuildRef.current?.();
  }, [graph, selectedNodeId]);

  const handleInit = useCallback(
    ({ scene, camera, controls, reducedMotion, requestRender }: SceneInitContext): ThreeSceneHooks => {
      camera.position.set(0, 3.2, 7.6);
      controls.target.set(0, 0, 0);
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.minDistance = 2.8;
      controls.maxDistance = 15;
      controls.update();

      const root = new THREE.Group();
      scene.add(root);

      const grid = new THREE.GridHelper(10, 20, 0x2563eb, 0x0f1f3d);
      grid.position.y = -1.65;
      scene.add(grid);

      const raycaster = new THREE.Raycaster();
      let pickables: THREE.Mesh[] = [];

      const build = () => {
        while (root.children.length > 0) {
          const ch = root.children[0];
          root.remove(ch);
          const m = ch as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        }
        pickables = [];

        const { nodes, edges, visibleIndices } = graphRef.current;

        nodes.forEach((node, idx) => {
          if (!visibleIndices.has(idx)) return;
          const isSelected = node.id === selectedIdRef.current;
          const color = CATEGORY_COLORS[node.category];

          const geo =
            node.category === 'Technology'
              ? new THREE.OctahedronGeometry(isSelected ? 0.28 : 0.21, 0)
              : node.category === 'Problem'
              ? new THREE.BoxGeometry(isSelected ? 0.34 : 0.25, isSelected ? 0.34 : 0.25, isSelected ? 0.34 : 0.25)
              : new THREE.SphereGeometry(isSelected ? 0.22 : 0.15, 14, 14);

          const mesh = new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial({
              color,
              emissive: color,
              emissiveIntensity: isSelected ? 1.2 : 0.55,
              roughness: 0.25,
              metalness: 0.65,
            })
          );
          mesh.position.copy(node.pos);
          mesh.userData = { node };
          root.add(mesh);
          pickables.push(mesh);

          if (isSelected) {
            const halo = new THREE.Mesh(
              new THREE.TorusGeometry(0.35, 0.015, 8, 32),
              new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
            );
            halo.position.copy(node.pos);
            halo.rotation.x = Math.PI / 2;
            root.add(halo);
          }
        });

        const coords: number[] = [];
        edges.forEach(([a, b]) => {
          if (!visibleIndices.has(a) || !visibleIndices.has(b)) return;
          coords.push(
            nodes[a].pos.x,
            nodes[a].pos.y,
            nodes[a].pos.z,
            nodes[b].pos.x,
            nodes[b].pos.y,
            nodes[b].pos.z
          );
        });
        if (coords.length > 0) {
          const lineGeo = new THREE.BufferGeometry();
          lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
          root.add(
            new THREE.LineSegments(
              lineGeo,
              new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
            )
          );
        }
      };

      build();
      rebuildRef.current = () => {
        build();
        requestRender();
      };

      resetRef.current = () => {
        camera.position.set(0, 3.2, 7.6);
        controls.target.set(0, 0, 0);
        controls.update();
        root.rotation.set(0, 0, 0);
        onSelectNode(null);
        requestRender();
      };

      return {
        onFrame: (_elapsed: number, delta: number) => {
          if (!reducedMotion) {
            root.rotation.y += (delta || 0.016) * 0.09;
          }
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(pickables, false);
          if (hits.length > 0) {
            const node = hits[0].object.userData.node as KnowledgeGraphNode;
            if (node) onSelectNode(node);
          }
        },
      };
    },
    [onSelectNode]
  );

  return (
    <ThreeViewport
      heightClassName="h-[380px] sm:h-[440px]"
      ariaLabel="Global 3D Innovation Knowledge Map"
      cameraPosition={[0, 3.2, 7.6]}
      onInit={handleInit}
      overlay={
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-sm px-3.5 py-2 rounded-lg bg-[#070D1C]/92 border border-slate-800/90 text-xs">
            <div className="font-display font-semibold text-cyan-300">
              Global 3D Knowledge Map
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              Click any node to inspect links across Problems, Science, Research &amp; Systems
            </div>
          </div>

          <div className="absolute bottom-3 right-3 z-10">
            <button
              type="button"
              onClick={() => resetRef.current?.()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#070D1C]/92 border border-slate-800/90 text-xs font-medium text-slate-200 hover:text-cyan-300 transition-colors cursor-pointer"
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
