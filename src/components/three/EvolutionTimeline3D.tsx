import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { EvolutionEntry, EvolutionHorizonVersion, STAGE_ORDER } from '../../types/invention';
import { SceneInitContext, ThreeSceneHooks, ThreeViewport } from './ThreeViewport';

interface EvolutionTimeline3DProps {
  entries: EvolutionEntry[];
  selectedRevisionId: string | null;
  onSelectRevision: (entryId: string) => void;
  horizonVersions?: EvolutionHorizonVersion[];
  activeHorizonTag?: 'V1' | 'V2' | 'V3' | 'V4' | 'V5';
  onSelectHorizon?: (tag: 'V1' | 'V2' | 'V3' | 'V4' | 'V5') => void;
}

export function EvolutionTimeline3D({
  entries,
  selectedRevisionId,
  onSelectRevision,
  horizonVersions = [],
  activeHorizonTag = 'V1',
  onSelectHorizon,
}: EvolutionTimeline3DProps) {
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const selectedRef = useRef(selectedRevisionId);
  selectedRef.current = selectedRevisionId;
  const horizonRef = useRef(horizonVersions);
  horizonRef.current = horizonVersions;
  const activeTagRef = useRef(activeHorizonTag);
  activeTagRef.current = activeHorizonTag;

  const rebuildRef = useRef<(() => void) | null>(null);
  const resetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    rebuildRef.current?.();
  }, [entries, selectedRevisionId, horizonVersions, activeHorizonTag]);

  const handleInit = useCallback(
    ({ scene, camera, controls, reducedMotion, requestRender }: SceneInitContext): ThreeSceneHooks => {
      camera.position.set(0, 2.0, 6.2);
      controls.target.set(0, 0.25, 0);
      controls.minDistance = 2.6;
      controls.maxDistance = 13;
      controls.update();

      const chamberGroup = new THREE.Group();
      scene.add(chamberGroup);

      const grid = new THREE.GridHelper(9, 18, 0x8b5cf6, 0x0f1f3d);
      grid.position.y = -1.0;
      scene.add(grid);

      // Evolution Chamber Pedestal Ring
      const chamberBase = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.025, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 })
      );
      chamberBase.rotation.x = Math.PI / 2;
      chamberBase.position.y = -0.98;
      scene.add(chamberBase);

      const raycaster = new THREE.Raycaster();
      let pickables: THREE.Mesh[] = [];
      let morphGroup: THREE.Group | null = null;

      const buildChamber = () => {
        while (chamberGroup.children.length > 0) {
          const ch = chamberGroup.children[0];
          chamberGroup.remove(ch);
          const m = ch as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        }
        pickables = [];

        // 1. Conceptual Morphing Core representing active V1-V5 evolution tier
        const tierIndex = ['V1', 'V2', 'V3', 'V4', 'V5'].indexOf(activeTagRef.current);
        const tier = tierIndex >= 0 ? tierIndex + 1 : 1;

        morphGroup = new THREE.Group();
        morphGroup.position.set(0, 0.75, -0.5);
        chamberGroup.add(morphGroup);

        const coreGeo =
          tier === 1
            ? new THREE.BoxGeometry(0.65, 0.65, 0.65)
            : tier === 2
            ? new THREE.CylinderGeometry(0.45, 0.55, 0.8, 6)
            : tier === 3
            ? new THREE.OctahedronGeometry(0.62, 0)
            : tier === 4
            ? new THREE.DodecahedronGeometry(0.64, 0)
            : new THREE.IcosahedronGeometry(0.68, 1);

        const tierColor = tier >= 4 ? 0x8b5cf6 : tier >= 2 ? 0x22d3ee : 0x3b82f6;
        const morphCore = new THREE.Mesh(
          coreGeo,
          new THREE.MeshStandardMaterial({
            color: 0x0f254d,
            emissive: tierColor,
            emissiveIntensity: 0.65,
            metalness: 0.78,
            roughness: 0.2,
          })
        );
        morphGroup.add(morphCore);

        morphGroup.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(coreGeo),
            new THREE.LineBasicMaterial({ color: tierColor, transparent: true, opacity: 0.9 })
          )
        );

        // Add nested evolution orbital rings proportional to V1-V5 tier
        for (let r = 0; r < tier; r++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.85 + r * 0.14, 0.014, 8, 48),
            new THREE.MeshBasicMaterial({
              color: r % 2 === 0 ? 0x22d3ee : 0x8b5cf6,
              transparent: true,
              opacity: 0.55,
            })
          );
          ring.rotation.x = Math.PI / 2 + r * 0.35;
          ring.rotation.y = r * 0.45;
          morphGroup.add(ring);
        }

        // 2. V1-V5 Horizon Selector Nodes along front arc (if present)
        if (horizonRef.current.length > 0) {
          horizonRef.current.forEach((hv, idx) => {
            const x = -2.0 + idx * 1.0;
            const isActiveTag = hv.versionTag === activeTagRef.current;
            const hvMesh = new THREE.Mesh(
              new THREE.OctahedronGeometry(isActiveTag ? 0.2 : 0.14, 0),
              new THREE.MeshStandardMaterial({
                color: isActiveTag ? 0x8b5cf6 : 0x22d3ee,
                emissive: isActiveTag ? 0x7c3aed : 0x0891b2,
                emissiveIntensity: isActiveTag ? 1.15 : 0.5,
                metalness: 0.7,
                roughness: 0.25,
              })
            );
            hvMesh.position.set(x, -0.58, 1.35);
            hvMesh.userData = { horizonTag: hv.versionTag };
            chamberGroup.add(hvMesh);
            pickables.push(hvMesh);
          });
        }

        // 3. Recorded Revision Lineage Nodes
        const ordered = [...entriesRef.current].reverse();
        if (ordered.length > 0) {
          const span = Math.max(2.2, (ordered.length - 1) * 1.35);
          const startX = -span / 2;
          const points: THREE.Vector3[] = [];

          ordered.forEach((entry, idx) => {
            const x = ordered.length === 1 ? 0 : startX + (idx / (ordered.length - 1)) * span;
            const stageIdx = Math.max(0, STAGE_ORDER.indexOf(entry.stageAtRevision));
            const y = -0.35 + stageIdx * 0.22;
            const z = 0.35 + Math.sin(idx * 0.9) * 0.35;
            const pos = new THREE.Vector3(x, y, z);
            points.push(pos);

            const isSelected = entry.id === selectedRef.current;
            const node = new THREE.Mesh(
              new THREE.SphereGeometry(isSelected ? 0.2 : 0.14, 14, 14),
              new THREE.MeshStandardMaterial({
                color: isSelected ? 0x22d3ee : 0x3b82f6,
                emissive: isSelected ? 0x06b6d4 : 0x1d4ed8,
                emissiveIntensity: isSelected ? 1.1 : 0.5,
                roughness: 0.25,
                metalness: 0.65,
              })
            );
            node.position.copy(pos);
            node.userData = { entryId: entry.id };
            chamberGroup.add(node);
            pickables.push(node);
          });

          if (points.length > 1) {
            const curve = new THREE.CatmullRomCurve3(points);
            const tubeMesh = new THREE.Mesh(
              new THREE.TubeGeometry(curve, 32, 0.018, 8, false),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
            );
            chamberGroup.add(tubeMesh);
          }
        }
      };

      buildChamber();
      rebuildRef.current = () => {
        buildChamber();
        requestRender();
      };

      resetRef.current = () => {
        camera.position.set(0, 2.0, 6.2);
        controls.target.set(0, 0.25, 0);
        controls.update();
        requestRender();
      };

      return {
        onFrame: (_elapsed: number, delta: number) => {
          if (!reducedMotion) {
            if (morphGroup) {
              morphGroup.rotation.y += (delta || 0.016) * 0.45;
            }
            pickables.forEach((node) => {
              node.rotation.y += (delta || 0.016) * 0.45;
            });
          }
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(pickables, false);
          if (hits.length > 0) {
            const data = hits[0].object.userData as {
              entryId?: string;
              horizonTag?: 'V1' | 'V2' | 'V3' | 'V4' | 'V5';
            };
            if (data.horizonTag && onSelectHorizon) {
              onSelectHorizon(data.horizonTag);
            } else if (data.entryId) {
              onSelectRevision(data.entryId);
            }
          }
        },
      };
    },
    [onSelectHorizon, onSelectRevision]
  );

  const selectedEntry = entries.find((e) => e.id === selectedRevisionId) || entries[0];

  return (
    <ThreeViewport
      heightClassName="h-[300px] sm:h-[340px]"
      ariaLabel="3D Invention Evolution Chamber"
      cameraPosition={[0, 2.0, 6.2]}
      onInit={handleInit}
      overlay={
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-md px-3.5 py-2 rounded-lg bg-[#070D1C]/92 border border-slate-800/90 text-xs">
            <div className="font-display font-semibold text-cyan-300 truncate">
              3D Evolution Chamber · {activeHorizonTag} Morph +{' '}
              {selectedEntry ? selectedEntry.revision : 'Lineage'}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5 truncate">
              Click foreground V1–V5 nodes or timeline spheres to inspect evolution stages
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
