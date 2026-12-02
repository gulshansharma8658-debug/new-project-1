import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { Invention, ResearchEntry } from '../../types/invention';
import { SceneInitContext, ThreeViewport } from './ThreeViewport';

interface KnowledgeUniverse3DProps {
  research: ResearchEntry[];
  inventions: Invention[];
  onSelectDomainFilter?: (domain: string) => void;
  onInspectInvention?: (id: string) => void;
}

interface UniverseNode {
  id: string;
  label: string;
  sublabel: string;
  domain: string;
  kind: 'Research' | 'Invention';
  inventionId?: string;
  pos: THREE.Vector3;
}

export function KnowledgeUniverse3D({
  research,
  inventions,
  onSelectDomainFilter,
  onInspectInvention,
}: KnowledgeUniverse3DProps) {
  const [selected, setSelected] = useState<UniverseNode | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const rebuildRef = useRef<(() => void) | null>(null);

  const universe = useMemo(() => {
    const coreDisciplines = [
      'Science',
      'Technology',
      'Engineering',
      'Biology',
      'Space',
      'Mathematics',
    ];
    const domains = Array.from(
      new Set([
        ...coreDisciplines,
        ...research.map((r) => r.domain),
        ...inventions.map((i) => i.domain),
      ])
    );

    const nodes: UniverseNode[] = [];
    const edges: [number, number][] = [];

    const domainCenters = new Map<string, THREE.Vector3>();
    domains.forEach((d, idx) => {
      const angle = (idx / Math.max(1, domains.length)) * Math.PI * 2;
      const center = new THREE.Vector3(
        Math.cos(angle) * 2.45,
        idx % 2 === 0 ? 0.4 : -0.4,
        Math.sin(angle) * 2.45
      );
      domainCenters.set(d, center);
      if (coreDisciplines.includes(d)) {
        nodes.push({
          id: `disc-${d.toLowerCase()}`,
          label: d,
          sublabel: `Core Knowledge Pillar · ${d}`,
          domain: d,
          kind: 'Research',
          pos: center.clone(),
        });
      }
    });

    inventions.forEach((inv, idx) => {
      const center = domainCenters.get(inv.domain) || new THREE.Vector3(0, 0, 0);
      const offset = new THREE.Vector3(
        Math.cos(idx * 2.1) * 0.45,
        0.55,
        Math.sin(idx * 2.1) * 0.45
      );
      nodes.push({
        id: inv.id,
        label: `${inv.code}: ${inv.title}`,
        sublabel: `${inv.domain} · ${inv.stage}`,
        domain: inv.domain,
        kind: 'Invention',
        inventionId: inv.id,
        pos: center.clone().add(offset),
      });
    });

    research.forEach((res, idx) => {
      const center = domainCenters.get(res.domain) || new THREE.Vector3(0, 0, 0);
      const angle = idx * 1.85;
      const offset = new THREE.Vector3(
        Math.cos(angle) * 0.95,
        -0.45 + (idx % 3) * 0.28,
        Math.sin(angle) * 0.95
      );
      const nodeIdx = nodes.length;
      nodes.push({
        id: res.id,
        label: res.title,
        sublabel: `${res.sourceType} · ${res.domain}`,
        domain: res.domain,
        kind: 'Research',
        inventionId: res.linkedInventionId,
        pos: center.clone().add(offset),
      });

      if (res.linkedInventionId) {
        const invIdx = nodes.findIndex((n) => n.id === res.linkedInventionId);
        if (invIdx !== -1) edges.push([nodeIdx, invIdx]);
      }

      // Link research nodes sharing the same domain
      for (let prev = 0; prev < nodeIdx; prev++) {
        if (nodes[prev].kind === 'Research' && nodes[prev].domain === res.domain) {
          edges.push([prev, nodeIdx]);
        }
      }
    });

    return { nodes, edges };
  }, [research, inventions]);

  const universeRef = useRef(universe);
  universeRef.current = universe;

  useEffect(() => {
    rebuildRef.current?.();
  }, [universe]);

  const handleInit = useCallback(
    ({ scene, camera, controls, reducedMotion, requestRender }: SceneInitContext) => {
      camera.position.set(0, 2.4, 6.8);
      controls.target.set(0, 0, 0);
      controls.minDistance = 3;
      controls.maxDistance = 14;
      controls.update();

      const rootGroup = new THREE.Group();
      scene.add(rootGroup);

      // Subtle background starfield via InstancedMesh
      const starCount = 120;
      const stars = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.02, 6, 6),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.4,
        }),
        starCount
      );
      const dummy = new THREE.Object3D();
      for (let i = 0; i < starCount; i++) {
        const theta = i * 2.39996;
        const r = 4.5 + (i % 7) * 0.85;
        dummy.position.set(
          Math.cos(theta) * r,
          ((i * 19) % 10 - 5) * 0.55,
          Math.sin(theta) * r
        );
        dummy.updateMatrix();
        stars.setMatrixAt(i, dummy.matrix);
      }
      stars.instanceMatrix.needsUpdate = true;
      stars.computeBoundingSphere();
      rootGroup.add(stars);

      const graphGroup = new THREE.Group();
      rootGroup.add(graphGroup);

      const raycaster = new THREE.Raycaster();
      let pickables: THREE.Mesh[] = [];

      const buildUniverse = () => {
        while (graphGroup.children.length > 0) {
          const child = graphGroup.children[0];
          graphGroup.remove(child);
          const m = child as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        }
        pickables = [];

        const { nodes, edges } = universeRef.current;

        nodes.forEach((node) => {
          const isInvention = node.kind === 'Invention';
          const mesh = new THREE.Mesh(
            isInvention
              ? new THREE.OctahedronGeometry(0.24, 0)
              : new THREE.SphereGeometry(0.16, 14, 14),
            new THREE.MeshStandardMaterial({
              color: isInvention ? 0x3b82f6 : 0x22d3ee,
              emissive: isInvention ? 0x1d4ed8 : 0x06b6d4,
              emissiveIntensity: 0.75,
              roughness: 0.2,
              metalness: 0.65,
            })
          );
          mesh.position.copy(node.pos);
          mesh.userData = { node };
          graphGroup.add(mesh);
          pickables.push(mesh);
        });

        const posArr: number[] = [];
        edges.forEach(([a, b]) => {
          if (!nodes[a] || !nodes[b]) return;
          posArr.push(
            nodes[a].pos.x,
            nodes[a].pos.y,
            nodes[a].pos.z,
            nodes[b].pos.x,
            nodes[b].pos.y,
            nodes[b].pos.z
          );
        });

        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
        graphGroup.add(
          new THREE.LineSegments(
            lineGeo,
            new THREE.LineBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.38,
            })
          )
        );
      };

      buildUniverse();
      rebuildRef.current = () => {
        buildUniverse();
        requestRender();
      };

      resetRef.current = () => {
        camera.position.set(0, 2.4, 6.8);
        controls.target.set(0, 0, 0);
        controls.update();
        rootGroup.rotation.set(0, 0, 0);
        setSelected(null);
        requestRender();
      };

      return {
        onFrame: (_elapsed: number, delta: number) => {
          if (!reducedMotion) {
            rootGroup.rotation.y += delta * 0.12;
          }
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(pickables, false);
          if (hits.length > 0) {
            const node = hits[0].object.userData.node as UniverseNode;
            setSelected(node);
            if (node.kind === 'Research' && onSelectDomainFilter) {
              onSelectDomainFilter(node.domain);
            } else if (node.kind === 'Invention' && node.inventionId && onInspectInvention) {
              onInspectInvention(node.inventionId);
            }
          }
        },
      };
    },
    [onInspectInvention, onSelectDomainFilter]
  );

  return (
    <ThreeViewport
      heightClassName="h-[300px] sm:h-[340px]"
      ariaLabel="3D Research Knowledge Universe"
      cameraPosition={[0, 2.4, 6.8]}
      onInit={handleInit}
      overlay={
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-xs sm:max-w-md px-3.5 py-2 rounded-lg bg-[#070D1C]/90 border border-slate-800/90 text-xs">
            <div className="font-display font-semibold text-cyan-300 truncate">
              {selected ? selected.label : '3D Knowledge Universe'}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5 truncate">
              {selected
                ? selected.sublabel
                : 'Cyan spheres: Research · Blue octahedra: Inventions · Click to explore'}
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
