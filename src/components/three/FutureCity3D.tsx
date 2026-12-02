import { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { Building2, Pause, Play, RotateCcw } from 'lucide-react';
import { Invention } from '../../types/invention';
import { SceneInitContext, ThreeSceneHooks, ThreeViewport } from './ThreeViewport';

interface FutureCity3DProps {
  inventions: Invention[];
  heightClassName?: string;
}

interface CityDistrict {
  id: string;
  name: string;
  sector: string;
  color: number;
  position: [number, number, number];
  size: [number, number, number];
  hypotheticalApplication: string;
  linkedDomainHint: string;
}

const CITY_DISTRICTS: CityDistrict[] = [
  {
    id: 'dist-energy',
    name: 'Apex Thermal Grid Spire',
    sector: 'Clean Energy Sector',
    color: 0x22d3ee,
    position: [-1.7, 0.95, -0.8],
    size: [0.68, 1.9, 0.68],
    hypotheticalApplication:
      'Hypothetical district-scale industrial exhaust & rooftop waste-heat harvesting array.',
    linkedDomainHint: 'Clean Energy',
  },
  {
    id: 'dist-water',
    name: 'AquaSphere Atmospheric Hub',
    sector: 'Civic Water Utility',
    color: 0x3b82f6,
    position: [0.0, 1.25, -1.2],
    size: [0.8, 2.5, 0.8],
    hypotheticalApplication:
      'Hypothetical passive moisture harvesting & stormwater microfiber interception plant.',
    linkedDomainHint: 'Acoustic Sensing',
  },
  {
    id: 'dist-med',
    name: 'BioNexus Cold-Chain Center',
    sector: 'Medical Logistics',
    color: 0x8b5cf6,
    position: [1.75, 0.85, -0.6],
    size: [0.65, 1.7, 0.65],
    hypotheticalApplication:
      'Hypothetical battery-free optical phase monitoring for regional biologic clinics.',
    linkedDomainHint: 'MedTech Hardware',
  },
  {
    id: 'dist-robotics',
    name: 'Mesh Autonomy Transit Yard',
    sector: 'Autonomous Logistics',
    color: 0x06b6d4,
    position: [-1.15, 0.65, 1.25],
    size: [0.75, 1.3, 0.65],
    hypotheticalApplication:
      'Hypothetical deterministic edge coordination for low-latency municipal service fleets.',
    linkedDomainHint: 'Distributed Systems',
  },
  {
    id: 'dist-materials',
    name: 'Circular Materials Foundry',
    sector: 'Eco-Acoustic District',
    color: 0x6366f1,
    position: [1.25, 0.72, 1.15],
    size: [0.7, 1.44, 0.7],
    hypotheticalApplication:
      'Hypothetical compostable bio-composite acoustic panels & recyclable civic modular blocks.',
    linkedDomainHint: 'Materials Engineering',
  },
];

export function FutureCity3D({
  inventions,
  heightClassName = 'h-[320px] sm:h-[360px]',
}: FutureCity3DProps) {
  const [selectedDistrict, setSelectedDistrict] = useState<CityDistrict>(CITY_DISTRICTS[0]);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;
  const resetRef = useRef<(() => void) | null>(null);

  const matchingInvention = inventions.find((inv) =>
    inv.domain.toLowerCase().includes(selectedDistrict.linkedDomainHint.toLowerCase().split(' ')[0])
  );

  const handleInit = useCallback(
    ({ scene, camera, controls, reducedMotion, requestRender }: SceneInitContext): ThreeSceneHooks => {
      camera.position.set(4.2, 3.3, 5.1);
      controls.target.set(0, 0.65, 0);
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.minDistance = 2.8;
      controls.maxDistance = 12;
      controls.update();

      const cityGroup = new THREE.Group();
      scene.add(cityGroup);

      // Ground urban grid
      const grid = new THREE.GridHelper(9, 18, 0x22d3ee, 0x0f1f3d);
      grid.position.y = 0;
      cityGroup.add(grid);

      const basePlate = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 4.4, 0.1, 48),
        new THREE.MeshStandardMaterial({
          color: 0x081024,
          metalness: 0.75,
          roughness: 0.35,
        })
      );
      basePlate.position.y = -0.06;
      cityGroup.add(basePlate);

      // Transit orbital ring
      const transitRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.025, 10, 72),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 })
      );
      transitRing.rotation.x = Math.PI / 2;
      transitRing.position.y = 0.25;
      cityGroup.add(transitRing);

      // Moving transit nodes
      const shuttleCount = 6;
      const shuttles = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.14, 0.06, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
        shuttleCount
      );
      cityGroup.add(shuttles);

      const pickables: THREE.Mesh[] = [];
      const edgeOverlays: THREE.LineSegments[] = [];

      CITY_DISTRICTS.forEach((dist) => {
        const geo = new THREE.BoxGeometry(dist.size[0], dist.size[1], dist.size[2]);
        const mat = new THREE.MeshStandardMaterial({
          color: 0x0d1b3a,
          emissive: dist.color,
          emissiveIntensity: 0.28,
          metalness: 0.75,
          roughness: 0.25,
        });
        const tower = new THREE.Mesh(geo, mat);
        tower.position.set(dist.position[0], dist.position[1], dist.position[2]);
        tower.userData = { district: dist };
        cityGroup.add(tower);
        pickables.push(tower);

        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color: dist.color, transparent: true, opacity: 0.8 })
        );
        edges.position.copy(tower.position);
        cityGroup.add(edges);
        edgeOverlays.push(edges);

        // Beacon spire cap
        const spire = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshBasicMaterial({ color: dist.color })
        );
        spire.position.set(
          dist.position[0],
          dist.position[1] + dist.size[1] / 2 + 0.18,
          dist.position[2]
        );
        cityGroup.add(spire);
      });

      // Decorative low-rise surrounding blocks
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2;
        const r = 3.25 + (i % 2) * 0.32;
        const h = 0.25 + (i % 3) * 0.22;
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, h, 0.32),
          new THREE.MeshStandardMaterial({
            color: 0x0b1630,
            metalness: 0.6,
            roughness: 0.4,
          })
        );
        block.position.set(Math.cos(angle) * r, h / 2, Math.sin(angle) * r);
        cityGroup.add(block);
      }

      const raycaster = new THREE.Raycaster();
      const dummy = new THREE.Object3D();

      resetRef.current = () => {
        camera.position.set(4.2, 3.3, 5.1);
        controls.target.set(0, 0.65, 0);
        controls.update();
        cityGroup.rotation.set(0, 0, 0);
        requestRender();
      };

      return {
        onFrame: (elapsed: number, delta: number) => {
          if (autoRotateRef.current && !reducedMotion) {
            cityGroup.rotation.y += (delta || 0.016) * 0.12;
          }
          for (let i = 0; i < shuttleCount; i++) {
            const ang = elapsed * 0.55 + (i / shuttleCount) * Math.PI * 2;
            dummy.position.set(Math.cos(ang) * 2.8, 0.28, Math.sin(ang) * 2.8);
            dummy.rotation.y = -ang;
            dummy.updateMatrix();
            shuttles.setMatrixAt(i, dummy.matrix);
          }
          shuttles.instanceMatrix.needsUpdate = true;
        },
        onPointerClick: (ndc: THREE.Vector2) => {
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(pickables, false);
          if (hits.length > 0) {
            const dist = hits[0].object.userData.district as CityDistrict;
            if (dist) {
              setSelectedDistrict(dist);
            }
          }
        },
      };
    },
    []
  );

  return (
    <div className="space-y-3">
      <ThreeViewport
        heightClassName={heightClassName}
        ariaLabel="3D Future City Invention Applications Preview"
        cameraPosition={[4.2, 3.3, 5.1]}
        onInit={handleInit}
        overlay={
          <>
            <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-sm px-3.5 py-2.5 rounded-lg bg-[#070D1C]/92 border border-slate-800/90 text-xs">
              <div className="flex items-center gap-1.5 font-display font-semibold text-cyan-300">
                <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{selectedDistrict.name}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {selectedDistrict.sector} · Click buildings to inspect use cases
              </div>
            </div>

            <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 p-1 rounded-lg bg-[#070D1C]/92 border border-slate-800/90">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoRotate ? 'Pause' : 'Rotate'}</span>
              </button>
              <button
                type="button"
                onClick={() => resetRef.current?.()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </>
        }
      />

      <div className="p-4 rounded-xl bg-[#050914] border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-cyan-300">
            {selectedDistrict.name} — {selectedDistrict.sector}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {selectedDistrict.hypotheticalApplication}
          </p>
        </div>
        {matchingInvention && (
          <div className="text-xs text-slate-400 shrink-0 sm:text-right">
            <div className="text-[11px] text-violet-300 font-medium">Workspace Match</div>
            <div className="font-mono text-slate-200">
              {matchingInvention.code} · {matchingInvention.title}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
