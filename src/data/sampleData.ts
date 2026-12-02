import {
  IdeaRecord,
  Invention,
  InventionStage,
  InventionStatus,
  ResearchEntry,
  WorkspaceState,
} from '../types/invention';

export const SAMPLE_INVENTIONS: Invention[] = [
  {
    id: 'inv-01',
    code: 'INV-041',
    title: 'Modular Solid-State Thermal Harvester',
    summary:
      'Passive waste-heat recovery tiles using segmented bismuth-telluride couples with tool-free magnetic thermal busbars.',
    domain: 'Clean Energy',
    stage: InventionStage.Prototype,
    status: InventionStatus.Active,
    problemStatement:
      'Industrial exhaust ducts between 90°C and 220°C lose low-grade heat because rigid thermoelectric arrays crack under thermal cycling and require custom piping.',
    coreMechanism:
      'Spring-loaded compliant copper-graphite interfaces paired with hot-swappable hexagonal cartridge modules allow expansion without solder fatigue.',
    leadEngineer: 'Dr. Elena Vance',
    createdAt: '2026-09-14',
    updatedAt: '2026-11-28',
    milestones: [
      { id: 'm-1', label: 'Define waste-heat temperature envelope (90–220°C)', stage: InventionStage.Ideation, completed: true },
      { id: 'm-2', label: 'Review planar TEG thermal stress prior art', stage: InventionStage.Research, completed: true },
      { id: 'm-3', label: 'Draft hexagonal cartridge & busbar CAD assembly', stage: InventionStage.Design, completed: true },
      { id: 'm-4', label: 'Configure finite-element thermal expansion boundary parameters', stage: InventionStage.Simulation, completed: true },
      { id: 'm-5', label: 'Machine 3x3 aluminum heat-spreader test fixture', stage: InventionStage.Prototype, completed: false },
      { id: 'm-6', label: 'Document Rev B compliant spring gasket tolerance', stage: InventionStage.Evolution, completed: false },
    ],
    designDescription:
      'Hexagonal modular waste-heat harvesting tile architecture pairing compliant copper-graphite thermal pads with tool-free perimeter magnetic bus interconnects.',
    subsystems: [
      {
        id: 'sub-1',
        name: 'Compliant Thermal Coupler',
        role: 'Absorbs differential expansion between duct wall and ceramic substrate',
        materialOrStack: 'Pyrolytic graphite sheet + beryllium-copper wave spring',
        notes: 'Requires flatness tolerance within 0.05 mm across 40 mm span.',
        estimatedCostUsd: 18,
        technicalRequirements: 'Operating range 90–220°C; thermal interface contact pressure 35–60 kPa (sample target).',
        connectedToIds: ['sub-2'],
      },
      {
        id: 'sub-2',
        name: 'Segmented TEG Cartridge',
        role: 'Converts thermal gradient across cartridge plates into DC output',
        materialOrStack: 'Bi2Te3 leg array in alumina frame',
        notes: 'Sealed against ambient moisture using high-temp silicone perimeter.',
        estimatedCostUsd: 42,
        technicalRequirements: 'Differential thermal delta target > 45°C; electrical isolation > 50 MΩ.',
        connectedToIds: ['sub-3'],
      },
      {
        id: 'sub-3',
        name: 'Magnetic DC Bus Rail',
        role: 'Connects adjacent tiles in series-parallel without harness soldering',
        materialOrStack: 'Nickel-plated neodymium + gold-clad spring pins',
        notes: 'Rated for continuous ambient housing temperatures up to 110°C.',
        estimatedCostUsd: 14,
        technicalRequirements: 'Low contact resistance target < 15 mΩ per tile interconnect.',
        connectedToIds: [],
      },
    ],
    architectureBlocks: [
      {
        id: 'blk-1',
        label: 'Exhaust Heat Flux Input',
        kind: 'Input',
        description: 'Conductive waste heat from 90–220°C industrial duct surface.',
      },
      {
        id: 'blk-2',
        label: 'Compliant Thermal Coupler',
        kind: 'Processing',
        description: 'Equalizes thermal contact while absorbing expansion shear.',
      },
      {
        id: 'blk-3',
        label: 'Segmented Bi2Te3 Array',
        kind: 'Processing',
        description: 'Seebeck thermoelectric energy conversion stage.',
      },
      {
        id: 'blk-4',
        label: 'Magnetic DC Bus Output',
        kind: 'Output',
        description: 'Tool-free modular DC power aggregation rail.',
      },
    ],
    architectureConnections: [
      { id: 'conn-1', fromId: 'blk-1', toId: 'blk-2', signalType: 'Thermal Flux' },
      { id: 'conn-2', fromId: 'blk-2', toId: 'blk-3', signalType: 'Coupled Heat' },
      { id: 'conn-3', fromId: 'blk-3', toId: 'blk-4', signalType: 'DC Current' },
    ],
    designAssumptions: [
      'Estimated component costs reflect small-batch prototype sample pricing, not production tooling.',
      'Duct surface permits magnetic/spring clamping without structural perforation.',
    ],
    simulationParams: [
      {
        id: 'sim-1',
        name: 'Hot-side contact temperature sweep',
        targetRange: '90 – 220',
        unit: '°C',
        status: 'Configured',
        notes: 'Awaiting external FEA solver export; boundary constraints logged.',
      },
      {
        id: 'sim-2',
        name: 'Cyclic expansion shear stress',
        targetRange: '0 – 14',
        unit: 'MPa',
        status: 'Pending Execution',
        notes: 'Model requires measured spring stiffness curve before execution.',
      },
    ],
    evolutionLog: [
      {
        id: 'ev-1',
        revision: 'Rev 1.0',
        date: '2026-09-20',
        summary: 'Initial rigid bolted tile array concept',
        rationale: 'Baseline reference geometry for planar surface mounting.',
        stageAtRevision: InventionStage.Ideation,
      },
      {
        id: 'ev-2',
        revision: 'Rev 2.1',
        date: '2026-10-29',
        summary: 'Replaced rigid fasteners with compliant wave-spring cartridges',
        rationale: 'Eliminates brittle ceramic shear during rapid thermal ramp-up.',
        stageAtRevision: InventionStage.Design,
      },
    ],
    noveltyChecklist: [
      {
        id: 'nov-1',
        aspect: 'Tool-free magnetic busbar interconnect',
        priorArtBaseline: 'Conventional arrays rely on wired crimp harnesses or soldered tabs.',
        proposedDifferentiation: 'Self-aligning pogo contacts integrated directly into tile perimeter.',
        reviewed: true,
      },
      {
        id: 'nov-2',
        aspect: 'Hexagonal compliant thermal pad',
        priorArtBaseline: 'Square clamped modules experience corner stress concentration.',
        proposedDifferentiation: 'Iso-radial spring loading distributes clamping pressure evenly.',
        reviewed: false,
      },
    ],
  },
  {
    id: 'inv-02',
    code: 'INV-042',
    title: 'Acoustic Micro-Leak Pipeline Sentinel',
    summary:
      'Low-power clamp-on piezo-acoustic node that isolates pinhole cavitation signatures in pressurized municipal water mains.',
    domain: 'Acoustic Sensing',
    stage: InventionStage.Design,
    status: InventionStatus.Active,
    problemStatement:
      'Subsurface distribution pipes lose potable water through early-stage pinhole leaks whose acoustic emissions are masked by pump vibration and traffic noise.',
    coreMechanism:
      'Dual-axis differential piezo-accelerometer pair cancels common-mode structural rumble before running lightweight spectral envelope correlation on-node.',
    leadEngineer: 'Dr. Elena Vance',
    createdAt: '2026-10-02',
    updatedAt: '2026-11-26',
    milestones: [
      { id: 'm-21', label: 'Map target pipe wall diameters and mounting clearances', stage: InventionStage.Ideation, completed: true },
      { id: 'm-22', label: 'Catalog acoustic cross-correlation patent landscape', stage: InventionStage.Research, completed: true },
      { id: 'm-23', label: 'Design differential transducer housing and clamp strap', stage: InventionStage.Design, completed: true },
      { id: 'm-24', label: 'Select analog front-end bandpass filter topology', stage: InventionStage.Design, completed: false },
      { id: 'm-25', label: 'Configure pump-noise rejection test bench parameters', stage: InventionStage.Simulation, completed: false },
    ],
    designDescription:
      'External clamp-on acoustic node pairing matched differential piezo-accelerometers with a sub-50 µA analog bandpass wake filter.',
    subsystems: [
      {
        id: 'sub-21',
        name: 'Differential Piezo Pair',
        role: 'Captures pipe-wall acoustic wave while rejecting external air-borne vibration',
        materialOrStack: 'Matched PZT-5A disks on stainless acoustic waveguide',
        notes: 'Acoustic gel couplant pocket recessed inside curved saddle.',
        estimatedCostUsd: 26,
        technicalRequirements: 'Matched sensitivity within ±5% across 1–10 kHz band (target).',
        connectedToIds: ['sub-22'],
      },
      {
        id: 'sub-22',
        name: 'Ultra-Low-Power Filter Stage',
        role: 'Isolates 1.2 kHz – 8.5 kHz cavitation band prior to ADC wake-up',
        materialOrStack: '4th-order Sallen-Key CMOS op-amp chain',
        notes: 'Targets quiescent draw under 45 µA in listen mode.',
        estimatedCostUsd: 19,
        technicalRequirements: '3.3V supply rail; quiescent current budget < 45 µA.',
        connectedToIds: [],
      },
    ],
    architectureBlocks: [
      {
        id: 'blk-21',
        label: 'Pipe-Wall Acoustic Signal',
        kind: 'Input',
        description: 'Pressurized water main acoustic emissions + ambient noise.',
      },
      {
        id: 'blk-22',
        label: 'Differential Piezo Stage',
        kind: 'Processing',
        description: 'Cancels common-mode traffic and pump vibration.',
      },
      {
        id: 'blk-23',
        label: 'Cavitation Alert Output',
        kind: 'Output',
        description: 'Low-duty telemetry trigger when cavitation signature persists.',
      },
    ],
    architectureConnections: [
      { id: 'conn-21', fromId: 'blk-21', toId: 'blk-22', signalType: 'Acoustic Wave' },
      { id: 'conn-22', fromId: 'blk-22', toId: 'blk-23', signalType: 'Filtered Envelope' },
    ],
    designAssumptions: [
      'Component prices are conceptual prototyping estimates only.',
      'Vault housing requires IP68 sealing for intermittent water ingress.',
    ],
    simulationParams: [
      {
        id: 'sim-21',
        name: 'Passband frequency window',
        targetRange: '1.2 – 8.5',
        unit: 'kHz',
        status: 'Configured',
        notes: 'Filter corner frequencies defined; bench sweep not yet run.',
      },
    ],
    evolutionLog: [
      {
        id: 'ev-21',
        revision: 'Rev 1.0',
        date: '2026-10-05',
        summary: 'Single hydrophone insertable probe',
        rationale: 'Pivoted away from invasive tap-in due to utility permitting friction.',
        stageAtRevision: InventionStage.Ideation,
      },
      {
        id: 'ev-22',
        revision: 'Rev 1.4',
        date: '2026-11-12',
        summary: 'Non-invasive external differential clamp architecture',
        rationale: 'Enables 5-minute installation inside standard meter vaults.',
        stageAtRevision: InventionStage.Design,
      },
    ],
    noveltyChecklist: [
      {
        id: 'nov-21',
        aspect: 'Differential waveguide common-mode cancellation',
        priorArtBaseline: 'Single-element loggers require heavy cloud FFT post-processing.',
        proposedDifferentiation: 'Hardware differential subtraction reduces false wake triggers.',
        reviewed: true,
      },
    ],
  },
  {
    id: 'inv-03',
    code: 'INV-043',
    title: 'Self-Calibrating Cold-Chain Phase Vial',
    summary:
      'Passive optical phase-change indicator integrated into medical transport sleeves to verify cumulative thermal excursions without batteries.',
    domain: 'MedTech Hardware',
    stage: InventionStage.Simulation,
    status: InventionStatus.InReview,
    problemStatement:
      'Electronic cold-chain loggers add disposal waste and battery air-freight restrictions, while simple wax strips miss short high-temperature spikes.',
    coreMechanism:
      'Dual-chamber eutectic wax capillary geometry creates an irreversible refractive index shift proportional to both peak temperature and dwell duration.',
    leadEngineer: 'Dr. Elena Vance',
    createdAt: '2026-10-18',
    updatedAt: '2026-11-24',
    milestones: [
      { id: 'm-31', label: 'Specify WHO PQS cold-chain excursion thresholds (8°C / 25°C)', stage: InventionStage.Ideation, completed: true },
      { id: 'm-32', label: 'Review capillary time-temperature indicator patents', stage: InventionStage.Research, completed: true },
      { id: 'm-33', label: 'Model dual-channel micro-capillary cross-section', stage: InventionStage.Design, completed: true },
      { id: 'm-34', label: 'Define microfluidic viscosity vs. temperature input table', stage: InventionStage.Simulation, completed: false },
    ],
    subsystems: [
      {
        id: 'sub-31',
        name: 'Eutectic Wax Reservoir',
        role: 'Sharp melting threshold triggers capillary flow above 8.0°C',
        materialOrStack: 'Bio-derived fatty acid ester blend',
        notes: 'Formulation safety sheet reviewed; melt sharpness requires DSC verification.',
        estimatedCostUsd: 4,
        technicalRequirements: 'Transition melt point target 8.0°C ± 0.5°C.',
        connectedToIds: ['sub-32'],
      },
      {
        id: 'sub-32',
        name: 'Optical Grating Window',
        role: 'Turns clear reading window opaque when wax wets micro-prism grooves',
        materialOrStack: 'Injection-molded polycarbonate micro-prism array',
        notes: 'Readable via standard smartphone camera or visual inspection.',
        estimatedCostUsd: 6,
        technicalRequirements: 'Refractive index match within 0.04 to melted eutectic fluid.',
        connectedToIds: [],
      },
    ],
    simulationParams: [
      {
        id: 'sim-31',
        name: 'Threshold melt hysteresis',
        targetRange: '7.5 – 8.5',
        unit: '°C',
        status: 'Pending Execution',
        notes: 'Waiting for differential scanning calorimetry baseline sample.',
      },
    ],
    evolutionLog: [
      {
        id: 'ev-31',
        revision: 'Rev 1.0',
        date: '2026-10-20',
        summary: 'Single-threshold capillary strip',
        rationale: 'Expanded to dual-chamber design to distinguish brief handling from prolonged excursion.',
        stageAtRevision: InventionStage.Research,
      },
    ],
    noveltyChecklist: [
      {
        id: 'nov-31',
        aspect: 'Micro-prism optical refractive wet-out readout',
        priorArtBaseline: 'Dyed paper wicks suffer from ambient humidity bleed.',
        proposedDifferentiation: 'Hermetic polycarbonate prism grating avoids dye migration.',
        reviewed: false,
      },
    ],
  },
  {
    id: 'inv-04',
    code: 'INV-044',
    title: 'Zero-Copy Deterministic Mesh Scheduler',
    summary:
      'Bounded-latency task distribution protocol for heterogeneous edge robotics clusters operating over unreliable wireless links.',
    domain: 'Distributed Systems',
    stage: InventionStage.Research,
    status: InventionStatus.Active,
    problemStatement:
      'Warehouse and field robots fail coordinated handoffs when central orchestrators stall during transient Wi-Fi packet loss.',
    coreMechanism:
      'Time-slotted capability leases encoded in compact CRDT state frames allow adjacent nodes to assume orphaned tasks deterministically within two beacon intervals.',
    leadEngineer: 'Dr. Elena Vance',
    createdAt: '2026-11-05',
    updatedAt: '2026-11-29',
    milestones: [
      { id: 'm-41', label: 'Formalize lease handoff safety invariants', stage: InventionStage.Ideation, completed: true },
      { id: 'm-42', label: 'Compare Raft/Paxos edge variants against lease CRDTs', stage: InventionStage.Research, completed: false },
      { id: 'm-43', label: 'Specify compact binary frame wire layout', stage: InventionStage.Design, completed: false },
    ],
    subsystems: [
      {
        id: 'sub-41',
        name: 'Capability Lease Table',
        role: 'Tracks bounded-duration ownership of physical workspace zones',
        materialOrStack: 'Rust no_std state machine',
        notes: 'Fixed 256-byte frame ceiling for single-packet UDP broadcast.',
        estimatedCostUsd: 0,
        technicalRequirements: 'Static memory footprint < 16 KB RAM; bounded tick loop.',
        connectedToIds: [],
      },
    ],
    simulationParams: [
      {
        id: 'sim-41',
        name: 'Simulated packet drop rate sweep',
        targetRange: '0 – 35',
        unit: '% loss',
        status: 'Configured',
        notes: 'Network emulator topology defined in specification; run queued.',
      },
    ],
    evolutionLog: [
      {
        id: 'ev-41',
        revision: 'Rev 0.9',
        date: '2026-11-08',
        summary: 'Initial gossip lease draft',
        rationale: 'Narrowed scope to deterministic 2-hop neighborhood handoffs.',
        stageAtRevision: InventionStage.Ideation,
      },
    ],
    noveltyChecklist: [
      {
        id: 'nov-41',
        aspect: 'Fixed-epoch deterministic conflict tie-breaker',
        priorArtBaseline: 'Leader-based consensus stalls when partition isolates coordinator.',
        proposedDifferentiation: 'Monotonic physical-proximity priority prevents split-brain actuation.',
        reviewed: false,
      },
    ],
  },
];

export const SAMPLE_IDEAS: IdeaRecord[] = [
  {
    id: 'idea-01',
    title: 'Biodegradable Mycelium Acoustic Baffle Tiles',
    domain: 'Materials Engineering',
    problem: 'Commercial open-plan offices rely on polyurethane acoustic foam that cannot be recycled at end of lease.',
    hypothesis: 'Grown hemp-hurd mycelium pressed with variable surface micro-cavities can absorb mid-range speech frequencies (500–2000 Hz) while remaining compostable.',
    constraints: 'Must meet ASTM E84 Class A flame-spread rating using mineral silicate surface wash.',
    createdAt: '2026-11-21',
  },
  {
    id: 'idea-02',
    title: 'Passive Solar Desalination Capillary Wick Stack',
    domain: 'Clean Energy',
    problem: 'Coastal off-grid desalination stills suffer from salt crust fouling on flat evaporation trays.',
    hypothesis: 'Vertical carbonized cellulose wicks with automated night-time brine gravity back-flush prevent salt crystallization on the heated face.',
    constraints: 'Zero moving pumps; total unit cost target under $85 at small-batch scale.',
    createdAt: '2026-11-25',
  },
  {
    id: 'idea-03',
    title: 'Haptic Torque-Limiting Surgical Driver Sleeve',
    domain: 'MedTech Hardware',
    problem: 'Micro-screw fixation in orthopedic procedures risks bone thread stripping when tactile feedback is muted by double gloves.',
    hypothesis: 'A sterilizable snap-over magnetic clutch sleeve produces an unmistakable crisp axial click at calibrated 0.45 N·m threshold.',
    constraints: 'Must survive 200 autoclave sterilization cycles at 134°C without demagnetization.',
    createdAt: '2026-11-27',
  },
];

export const SAMPLE_RESEARCH: ResearchEntry[] = [
  {
    id: 'res-01',
    title: 'Thermomechanical Fatigue in Bismuth Telluride Modules Under Cyclic Gradients',
    sourceType: 'Peer-Reviewed Paper',
    domain: 'Clean Energy',
    referenceNote: 'Sample workspace reference · Thermal Materials Quarterly (2024)',
    dateAdded: '2026-11-27',
    keyTakeaway: 'Solder joint delamination initiates at outer perimeter legs beyond 1,200 thermal cycles when rigid ceramic plates are bolted directly.',
    linkedInventionId: 'inv-01',
    isSampleRecord: true,
  },
  {
    id: 'res-02',
    title: 'Acoustic Leak Localization in Cast-Iron Mains Using Cross-Spectral Density',
    sourceType: 'Engineering Standard',
    domain: 'Acoustic Sensing',
    referenceNote: 'Sample workspace reference · Municipal Water Loss Working Group',
    dateAdded: '2026-11-24',
    keyTakeaway: 'Pinhole leaks in ductile iron radiate strongest between 1.5 kHz and 7.8 kHz; pump harmonics dominate below 400 Hz.',
    linkedInventionId: 'inv-02',
    isSampleRecord: true,
  },
  {
    id: 'res-03',
    title: 'WHO Performance, Quality and Safety (PQS) Standards for Vaccine Freeze/Heat Indicators',
    sourceType: 'Engineering Standard',
    domain: 'MedTech Hardware',
    referenceNote: 'Sample workspace reference · Cold-Chain Compliance Specification',
    dateAdded: '2026-11-20',
    keyTakeaway: 'Visual irreversible threshold indicators must resist false triggers during 15-minute ambient sorting windows.',
    linkedInventionId: 'inv-03',
    isSampleRecord: true,
  },
  {
    id: 'res-04',
    title: 'Bounded-Lease Consensus Patterns for Partitioned Autonomous Fleets',
    sourceType: 'Patent Filing',
    domain: 'Distributed Systems',
    referenceNote: 'Sample workspace reference · Prior-Art Search Log #PA-882',
    dateAdded: '2026-11-18',
    keyTakeaway: 'Existing filings focus on central broker failover rather than deterministic peer proximity tie-breaking.',
    linkedInventionId: 'inv-04',
    isSampleRecord: true,
  },
];

export const INITIAL_WORKSPACE_STATE: WorkspaceState = {
  inventions: SAMPLE_INVENTIONS,
  ideas: SAMPLE_IDEAS,
  research: SAMPLE_RESEARCH,
};

export interface GenesisPreset {
  id: string;
  label: string;
  domain: string;
  problem: string;
}

export const GENESIS_PROBLEM_PRESETS: GenesisPreset[] = [
  {
    id: 'gp-water',
    label: 'Atmospheric Drinking Water for Arid Clinics',
    domain: 'Clean Water & Materials',
    problem:
      'Rural desert health clinics lack reliable grid power and groundwater access, needing passive daytime-to-nighttime atmospheric moisture capture without toxic refrigerants.',
  },
  {
    id: 'gp-microplastic',
    label: 'Stormwater Microplastic & Fiber Interceptor',
    domain: 'Environmental Engineering',
    problem:
      'Municipal storm drains flush synthetic tire particles and textile microfibers directly into coastal watersheds during heavy rain surges when fine filters clog.',
  },
  {
    id: 'gp-coldchain',
    label: 'Zero-Battery Rural Vaccine Thermal Sleeve',
    domain: 'MedTech Hardware',
    problem:
      'Last-mile medical couriers in off-grid regions lose heat-sensitive biologics during 12-hour transport delays when ice packs melt unevenly or freeze vials.',
  },
  {
    id: 'gp-grid',
    label: 'Low-Grade Industrial Exhaust Energy Recapture',
    domain: 'Clean Energy',
    problem:
      'Small bakeries, kilns, and light manufacturing vents waste 80–200°C exhaust heat because conventional steam turbines are far too expensive and bulky at small scale.',
  },
];

export const DEFAULT_USER_PROFILE = {
  displayName: 'Dr. Elena Vance',
  roleTitle: 'Principal Systems Inventor',
  organization: 'Frontier Applied Labs',
  preferredDomain: 'Clean Energy',
  onboardingCompleted: false,
};

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Project Genesis Ready',
    detail: 'Generate structured 12-part invention concepts from major human problems.',
    timestamp: 'Just now',
    moduleId: 'project-genesis',
    read: false,
  },
  {
    id: 'notif-2',
    title: 'INV-041 Prototype Milestone Open',
    detail: '3x3 aluminum heat-spreader test fixture is awaiting bench verification.',
    timestamp: 'Today',
    moduleId: 'prototype-builder',
    read: false,
  },
  {
    id: 'notif-3',
    title: 'Global Knowledge Map Synced',
    detail: 'Explore 3D links connecting problems, research references, and subsystems.',
    timestamp: 'Today',
    moduleId: 'knowledge-map',
    read: true,
  },
];

export function buildDefaultPrototypePlan(inv: Invention) {
  const fromSubsystems = inv.subsystems.map((s, idx) => ({
    id: `mat-${inv.id}-${idx}`,
    name: `${s.name} Material Kit`,
    specification: s.materialOrStack,
    quantity: '1 unit (benchtop sample)',
    estimatedCostUsd: typeof s.estimatedCostUsd === 'number' ? s.estimatedCostUsd : 25,
    sourced: false,
  }));

  return {
    currentStage: 'Bill of Materials' as const,
    assemblyNotes: `Benchtop planning blueprint for ${inv.title}. No physical hardware has been fabricated or verified until empirical tests are logged.`,
    materials:
      fromSubsystems.length > 0
        ? fromSubsystems
        : [
            {
              id: `mat-${inv.id}-0`,
              name: 'Core Enclosure & Mounting Fixture',
              specification: '6061 Aluminum or anodized test frame (conceptual)',
              quantity: '1 set',
              estimatedCostUsd: 45,
              sourced: false,
            },
          ],
    checklist: [
      {
        id: `chk-${inv.id}-1`,
        step: 'Verify dimensional clearances and mounting interfaces in CAD',
        category: 'Assembly' as const,
        completed: true,
      },
      {
        id: `chk-${inv.id}-2`,
        step: 'Dry-fit subsystems and inspect mechanical tolerances',
        category: 'Assembly' as const,
        completed: false,
      },
      {
        id: `chk-${inv.id}-3`,
        step: 'Run controlled baseline bench measurement against target parameters',
        category: 'Testing' as const,
        completed: false,
      },
      {
        id: 'chk-safety-1',
        step: 'Complete thermal, electrical isolation, and pinch-point safety check',
        category: 'Safety' as const,
        completed: false,
      },
    ],
    risks: [
      {
        id: `risk-${inv.id}-1`,
        hazard: 'Unverified interface tolerance or thermal/mechanical stress during first bench test',
        mitigation: 'Start at 25% nominal load with calibrated sensor logging and PPE.',
        severity: 'Moderate' as const,
      },
    ],
  };
}

export function buildSampleEvolutionVersions(inv: Invention) {
  return [
    {
      versionTag: 'V1' as const,
      title: 'Manual Benchtop Proof-of-Concept',
      summary: `Baseline conceptual architecture for ${inv.title} focusing on core mechanism validation.`,
      keyUpgrade: 'Demonstrates core physical or algorithmic principle using off-the-shelf components.',
      alternativeTechnology: 'Standard discrete fasteners & wired instrumentation',
      hypotheticalCostIndex: 40,
      hypotheticalEfficiencyIndex: 45,
      isHypothetical: true as const,
    },
    {
      versionTag: 'V2' as const,
      title: 'Modular Integrated Assembly',
      summary: 'Refines subsystem coupling, reduces assembly friction, and introduces compliant interfaces.',
      keyUpgrade: 'Tool-free modular interconnects and improved environmental sealing.',
      alternativeTechnology: 'Custom molded composite housings + spring-pin buses',
      hypotheticalCostIndex: 55,
      hypotheticalEfficiencyIndex: 62,
      isHypothetical: true as const,
    },
    {
      versionTag: 'V3' as const,
      title: 'Telemetry & Adaptive Control Layer',
      summary: 'Adds low-power edge diagnostics and drift compensation across varying operating loads.',
      keyUpgrade: 'Closed-loop feedback tuning and predictive maintenance alerts.',
      alternativeTechnology: 'Ultra-low-power RISC-V/ARM microcontroller + MEMS sensors',
      hypotheticalCostIndex: 68,
      hypotheticalEfficiencyIndex: 76,
      isHypothetical: true as const,
    },
    {
      versionTag: 'V4' as const,
      title: 'High-Durability Field-Ready System',
      summary: 'Replaces prototype alloys/polymers with fatigue-resistant production-grade materials.',
      keyUpgrade: 'Extended service lifetime under cyclic thermal, acoustic, or mechanical loads.',
      alternativeTechnology: 'Bio-derived composites or sintered ceramic-metal matrices',
      hypotheticalCostIndex: 60,
      hypotheticalEfficiencyIndex: 86,
      isHypothetical: true as const,
    },
    {
      versionTag: 'V5' as const,
      title: 'Autonomous Scalable Swarm / Fleet Edition',
      summary: 'Speculative long-horizon architecture enabling zero-calibration networked deployment.',
      keyUpgrade: 'Self-tuning multi-unit coordination and circular end-of-life disassembly.',
      alternativeTechnology: 'Next-gen solid-state interfaces & decentralized mesh coordination',
      hypotheticalCostIndex: 52,
      hypotheticalEfficiencyIndex: 94,
      isHypothetical: true as const,
    },
  ];
}

