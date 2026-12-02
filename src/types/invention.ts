export enum ModuleId {
  Dashboard = 'dashboard',
  ProjectGenesis = 'project-genesis',
  IdeaIntelligence = 'idea-intelligence',
  ResearchExplorer = 'research-explorer',
  KnowledgeMap = 'knowledge-map',
  NoveltyAnalyzer = 'novelty-analyzer',
  DesignStudio = 'design-studio',
  SimulationLab = 'simulation-lab',
  PrototypeBuilder = 'prototype-builder',
  EvolutionEngine = 'evolution-engine',
  Reports = 'reports',
}

export enum InventionStage {
  Ideation = 'Ideation',
  Research = 'Research',
  Design = 'Design',
  Simulation = 'Simulation',
  Prototype = 'Prototype',
  Evolution = 'Evolution',
}

export const STAGE_ORDER: InventionStage[] = [
  InventionStage.Ideation,
  InventionStage.Research,
  InventionStage.Design,
  InventionStage.Simulation,
  InventionStage.Prototype,
  InventionStage.Evolution,
];

export enum InventionStatus {
  Active = 'Active',
  InReview = 'In Review',
  Paused = 'Paused',
}

export interface InventionMilestone {
  id: string;
  label: string;
  stage: InventionStage;
  completed: boolean;
}

export interface SubsystemSpec {
  id: string;
  name: string;
  role: string;
  materialOrStack: string;
  notes: string;
  estimatedCostUsd?: number;
  technicalRequirements?: string;
  connectedToIds?: string[];
}

export type ArchitectureBlockKind =
  | 'Input'
  | 'Processing'
  | 'Output'
  | 'Storage'
  | 'Control';

export interface ArchitectureBlock {
  id: string;
  label: string;
  kind: ArchitectureBlockKind;
  description: string;
}

export interface ArchitectureConnection {
  id: string;
  fromId: string;
  toId: string;
  signalType: string;
}

export interface DesignMaterialSuggestion {
  targetComponent: string;
  materialSuggestion: string;
  rationale: string;
}

export interface DesignComponentSuggestion {
  name: string;
  purpose: string;
  materialOrStack: string;
  estimatedCostUsd: number;
  technicalRequirements: string;
}

export interface DesignArchitectureSuggestion {
  blockLabel: string;
  blockKind: ArchitectureBlockKind;
  rationale: string;
}

export interface DesignAssistantSuggestion {
  generatedAt: string;
  modelUsed: string;
  isUnverifiedAiSuggestion: true;
  summary: string;
  advantages: string[];
  limitations: string[];
  recommendedMaterials: DesignMaterialSuggestion[];
  suggestedComponents?: DesignComponentSuggestion[];
  architectureSuggestions?: DesignArchitectureSuggestion[];
  technicalChallenges: string[];
  designAssumptions: string[];
}

export interface SimulationParameter {
  id: string;
  name: string;
  targetRange: string;
  unit: string;
  status: 'Configured' | 'Pending Execution' | 'Blocked';
  notes: string;
  min?: number;
  max?: number;
  currentValue?: number;
}

export interface SimulationScenario {
  id: string;
  name: string;
  inputLevel: number;
  loadFactor: number;
  ambientStress: number;
  dampingEfficiency: number;
  projectedOutputIndex: number;
  projectedStabilityIndex: number;
  projectedStressLoad: number;
  notes: string;
  createdAt: string;
}

export interface SimulationParameterGuidance {
  parameter: string;
  observation: string;
  suggestedAdjustment: string;
}

export interface SimulationAiAnalysis {
  generatedAt: string;
  modelUsed: string;
  isUnverifiedAiEstimate: true;
  outcomeExplanation: string;
  designWeaknesses: string[];
  suggestedImprovements: string[];
  parameterGuidance: SimulationParameterGuidance[];
  limitationsNote: string;
}

export interface EvolutionEntry {
  id: string;
  revision: string;
  date: string;
  summary: string;
  rationale: string;
  stageAtRevision: InventionStage;
}

export interface NoveltyCriterion {
  id: string;
  aspect: string;
  priorArtBaseline: string;
  proposedDifferentiation: string;
  reviewed: boolean;
}

export interface IdeaAnalysisRoadmapStep {
  phase: string;
  objective: string;
  deliverable: string;
}

export interface IdeaAnalysisRisk {
  risk: string;
  impact: string;
  mitigation: string;
}

export interface IdeaAnalysisResult {
  suggestedTitle: string;
  suggestedDomain: string;
  problemIdentification: string;
  rootCauseAnalysis: string;
  targetUsers: string[];
  possibleSolutions: string[];
  technicalFeasibility: {
    summary: string;
    keyChallenges: string[];
    assumptionsToVerify: string[];
  };
  resourceRequirements: {
    skillsAndRoles: string[];
    equipmentAndStack: string[];
    estimatedScope: string;
  };
  developmentRoadmap: IdeaAnalysisRoadmapStep[];
  risksAndLimitations: IdeaAnalysisRisk[];
  analyzedAt: string;
  modelUsed: string;
  isUnverifiedAiSuggestion: true;
}

export interface SimilarTechnologyEntry {
  id: string;
  title: string;
  description: string;
  sourceType: 'Verified Web Source' | 'Workspace Sample Data';
  sourceUrl?: string;
  publishedDate?: string;
  approximateSimilarityPercent: number;
  similarities: string[];
  differences: string[];
}

export interface SimilarityDimension {
  dimension: string;
  userApproach: string;
  existingBaseline: string;
  approximateOverlapPercent: number;
}

export interface InnovationGapItem {
  gapTitle: string;
  limitationInExisting: string;
  suggestedInvestigation: string;
}

export interface ImprovementOption {
  approachTitle: string;
  benefits: string[];
  limitations: string[];
  tradeoffs: string;
}

export interface NoveltyAnalysisReport {
  inventionId: string;
  searchQueryUsed: string;
  analyzedAt: string;
  modelUsed: string;
  groundingStatus: 'verified_web_sources' | 'workspace_sample_only' | 'limited_evidence';
  evidenceNote: string;
  approximateOverallOverlapPercent: number;
  similarTechnologies: SimilarTechnologyEntry[];
  commonFeatures: string[];
  distinctiveFeatures: string[];
  dimensionComparison: SimilarityDimension[];
  innovationGaps: InnovationGapItem[];
  improvementOptions: ImprovementOption[];
  legalDisclaimer: string;
}

export interface PrototypeMaterialItem {
  id: string;
  name: string;
  specification: string;
  quantity: string;
  estimatedCostUsd: number;
  sourced: boolean;
}

export interface PrototypeChecklistItem {
  id: string;
  step: string;
  category: 'Assembly' | 'Testing' | 'Safety';
  completed: boolean;
}

export interface PrototypeRiskItem {
  id: string;
  hazard: string;
  mitigation: string;
  severity: 'Low' | 'Moderate' | 'High';
}

export interface PrototypePlan {
  currentStage: 'Concept Blueprint' | 'Bill of Materials' | 'Bench Assembly' | 'Safety & Validation Check';
  assemblyNotes: string;
  materials: PrototypeMaterialItem[];
  checklist: PrototypeChecklistItem[];
  risks: PrototypeRiskItem[];
}

export interface EvolutionHorizonVersion {
  versionTag: 'V1' | 'V2' | 'V3' | 'V4' | 'V5';
  title: string;
  summary: string;
  keyUpgrade: string;
  alternativeTechnology: string;
  hypotheticalCostIndex: number; // 0-100 relative baseline index
  hypotheticalEfficiencyIndex: number; // 0-100 relative baseline index
  isHypothetical: true;
}

export interface EvolutionWhatIfScenario {
  id: string;
  prompt: string;
  outcomeSummary: string;
  benefits: string[];
  tradeoffs: string[];
  costImpactNote: string;
  efficiencyImpactNote: string;
  createdAt: string;
  isHypothetical: true;
}

export interface EvolutionAiRoadmap {
  generatedAt: string;
  modelUsed: string;
  isHypotheticalConcept: true;
  overviewNote: string;
  versions: EvolutionHorizonVersion[];
}

export interface GenesisConcept {
  id: string;
  problemInput: string;
  title: string;
  domain: string;
  architectureKind: 'Thermal-Energy' | 'Bio-Sensor' | 'Autonomous-System' | 'Materials-Grid';
  problemAddressed: string;
  scientificPrinciple: string;
  coreMechanism: string;
  targetUsers: string[];
  systemArchitecture: string;
  keySubsystems: {
    name: string;
    role: string;
    materialOrStack: string;
    estimatedCostUsd: number;
  }[];
  materialsAndStack: string[];
  conceptualWorkflow: string[];
  potentialApplications: string[];
  technicalChallenges: string[];
  ethicalAndSafetyNotes: string[];
  firstPrototypeStep: string;
  noveltyDisclaimer: string;
  generatedAt: string;
  modelUsed: string;
}

export interface GroundedResearchWebSource {
  title: string;
  uri: string;
  snippet?: string;
}

export interface ResearchSearchResponse {
  query: string;
  discipline: string;
  summary: string;
  keyConcepts: string[];
  suggestedFollowUps: string[];
  verifiedWebSources: GroundedResearchWebSource[];
  groundingStatus: 'verified_web_sources' | 'limited_evidence';
  searchedAt: string;
  modelUsed: string;
}

export interface ResearchAiExplanation {
  id: string;
  sourceTitle: string;
  sourceExcerptPreview: string;
  focusQuestion?: string;
  plainLanguageSummary: string;
  keyFindingsAndPrinciples: string[];
  engineeringImplications: string[];
  limitationsAndGaps: string[];
  suggestedNextQuestions: string[];
  evidenceGroundingNote: string;
  explainedAt: string;
  modelUsed: string;
  isUnverifiedAiSynthesis: true;
}

export interface UserProfileSettings {
  displayName: string;
  roleTitle: string;
  organization: string;
  preferredDomain: string;
  onboardingCompleted: boolean;
}

export interface WorkspaceNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  moduleId?: ModuleId;
  read: boolean;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  moduleContext?: ModuleId;
  isError?: boolean;
  retryText?: string;
}

export interface Invention {
  id: string;
  code: string;
  title: string;
  summary: string;
  domain: string;
  stage: InventionStage;
  status: InventionStatus;
  problemStatement: string;
  coreMechanism: string;
  designDescription?: string;
  leadEngineer: string;
  createdAt: string;
  updatedAt: string;
  milestones: InventionMilestone[];
  subsystems: SubsystemSpec[];
  architectureBlocks?: ArchitectureBlock[];
  architectureConnections?: ArchitectureConnection[];
  designAssumptions?: string[];
  simulationParams: SimulationParameter[];
  simulationScenarios?: SimulationScenario[];
  simulationAssumptions?: string[];
  savedSimulationAi?: SimulationAiAnalysis;
  savedSimulationReportAt?: string;
  prototypePlan?: PrototypePlan;
  evolutionLog: EvolutionEntry[];
  evolutionRoadmap?: EvolutionAiRoadmap;
  evolutionWhatIfs?: EvolutionWhatIfScenario[];
  noveltyChecklist: NoveltyCriterion[];
  savedAnalysis?: IdeaAnalysisResult;
  savedNoveltyReport?: NoveltyAnalysisReport;
  savedDesignAssistant?: DesignAssistantSuggestion;
  savedDesignReportAt?: string;
  savedResearchExplanations?: ResearchAiExplanation[];
  originGenesis?: GenesisConcept;
}

export interface IdeaRecord {
  id: string;
  title: string;
  domain: string;
  problem: string;
  hypothesis: string;
  constraints: string;
  createdAt: string;
  promotedInventionId?: string;
  savedAnalysis?: IdeaAnalysisResult;
}

export interface ResearchEntry {
  id: string;
  title: string;
  sourceType: 'Patent Filing' | 'Peer-Reviewed Paper' | 'Engineering Standard' | 'Field Observation';
  domain: string;
  referenceNote: string;
  sourceUrl?: string;
  dateAdded: string;
  keyTakeaway: string;
  linkedInventionId?: string;
  isSampleRecord: boolean;
  aiExplanation?: ResearchAiExplanation;
}

export interface WorkspaceState {
  inventions: Invention[];
  ideas: IdeaRecord[];
  research: ResearchEntry[];
}
