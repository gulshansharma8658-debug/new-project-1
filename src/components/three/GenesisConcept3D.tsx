import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { GenesisConcept } from '../../types/invention';
import { SceneInitContext, ThreeSceneHooks, ThreeViewport } from './ThreeViewport';

interface GenesisConcept3DProps {
  concept: GenesisConcept;
}

export function GenesisConcept3D({ concept }: GenesisConcept3DProps) {
  const conceptRef = useRef(concept);
  conceptRef.current = concept;
  const rebuildRef = useRef<(() => void) | null>(null);
  const resetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    rebuildRef.current?.();
  }, [concept]);

  const handleInit = useCallback(
    ({ scene, camera, controls, reducedMotion, requestRender }: SceneInitContext): ThreeSceneHooks => {
      camera.position.set(2.8, 2.1, 4.4);
      controls.target.set(0, 0.1, 0);
      controls.minDistance = 2.4;
      controls.maxDistance = 10;
      controls.update();

      const assembly = new THREE.Group();
      scene.add(assembly);

      const grid = new THREE.GridHelper(6, 12, 0x2563eb, 0x0f1f3d);
      grid.position.y = -1.25;
      scene.add(grid);

      let orbitingMeshes: THREE.Mesh[] = [];
      let coreMesh: THREE.Mesh | null = null;
      let haloRing: THREE.Mesh | null = null;

      const build = () => {
        while (assembly.children.length > 0) {
          const child = assembly.children[0];
          assembly.remove(child);
          const m = child as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        }
        orbitingMeshes = [];

        const c = conceptRef.current;
        const primaryColor =
          c.architectureKind === 'Thermal-Energy'
            ? 0x22d3ee
            : c.architectureKind === 'Bio-Sensor'
            ? 0x8b5cf6
            : c.architectureKind === 'Autonomous-System'
            ? 0x3b82f6
            : 0x06b6d4;

        const coreGeo =
          c.architectureKind === 'Thermal-Energy'
            ? new THREE.CylinderGeometry(0.65, 0.78, 1.0, 6)
            : c.architectureKind === 'Bio-Sensor'
            ? new THREE.OctahedronGeometry(0.7, 1)
            : c.architectureKind === 'Autonomous-System'
            ? new THREE.IcosahedronGeometry(0.7, 0)
            : new THREE.BoxGeometry(1.0, 0.85, 1.0);

        coreMesh = new THREE.Mesh(
          coreGeo,
          new THREE.MeshStandardMaterial({
            color: 0x0f254d,
            emissive: primaryColor,
            emissiveIntensity: 0.45,
            metalness: 0.75,
            roughness: 0.25,
          })
        );
        assembly.add(coreMesh);

        const coreWire = new THREE.LineSegments(
          new THREE.EdgesGeometry(coreGeo),
          new THREE.LineBasicMaterial({ color: primaryColor, transparent: true, opacity: 0.85 })
        );
        coreMesh.add(coreWire);

        haloRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.45, 0.022, 12, 64),
          new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.65 })
        );
        haloRing.rotation.x = Math.PI / 2.6;
        assembly.add(haloRing);

        const subCount = Math.max(3, Math.min(6, c.keySubsystems.length || 3));
        for (let i = 0; i < subCount; i++) {
          const angle = (i / subCount) * Math.PI * 2;
          const sub = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.24, 0.32),
            new THREE.MeshStandardMaterial({
              color: 0x22d3ee,
              emissive: 0x1d4ed8,
              emissiveIntensity: 0.55,
              metalness: 0.7,
              roughness: 0.25,
            })
          );
          sub.position.set(Math.cos(angle) * 1.45, Math.sin(angle * 2) * 0.25, Math.sin(angle) * 1.45);
          assembly.add(sub);
          orbitingMeshes.push(sub);
        }
      };

      build();
      rebuildRef.current = () => {
        build();
        requestRender();
      };

      resetRef.current = () => {
        camera.position.set(2.8, 2.1, 4.4);
        controls.target.set(0, 0.1, 0);
        controls.update();
        assembly.rotation.set(0, 0, 0);
        requestRender();
      };

      return {
        onFrame: (elapsed: number, delta: number) => {
          if (!reducedMotion) {
            assembly.rotation.y += (delta || 0.016) * 0.28;
            if (haloRing) haloRing.rotation.z += (delta || 0.016) * 0.4;
            orbitingMeshes.forEach((m, idx) => {
              m.position.y = Math.sin(elapsed * 1.5 + idx) * 0.22;
              m.rotation.y += (delta || 0.016) * 0.6;
            });
          }
        },
      };
    },
    []
  );

  return (
    <ThreeViewport
      heightClassName="h-[280px] sm:h-[320px]"
      ariaLabel="Project Genesis Conceptual 3D Visualization"
      cameraPosition={[2.8, 2.1, 4.4]}
      onInit={handleInit}
      overlay={
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-xs px-3.5 py-2 rounded-lg bg-[#070D1C]/92 border border-slate-800/90 text-xs">
            <div className="font-display font-semibold text-cyan-300 truncate">
              Conceptual 3D Model · {concept.architectureKind}
            </div>
            <div className="text-[11px] text-amber-300 mt-0.5">
              AI-generated conceptual visualization, not a physical CAD prototype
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
