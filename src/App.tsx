import { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { GlobalAiAssistant } from './components/assistant/GlobalAiAssistant';
import { DashboardView } from './components/dashboard/DashboardView';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { CreateInventionModal } from './components/modals/CreateInventionModal';
import { GlobalSearchModal } from './components/modals/GlobalSearchModal';
import { InventionDetailDrawer } from './components/modals/InventionDetailDrawer';
import { OnboardingModal } from './components/modals/OnboardingModal';
import { UserSettingsModal } from './components/modals/UserSettingsModal';
import { DesignStudioView } from './components/modules/DesignStudioView';
import { EvolutionEngineView } from './components/modules/EvolutionEngineView';
import { GlobalKnowledgeMapView } from './components/modules/GlobalKnowledgeMapView';
import { IdeaIntelligenceView } from './components/modules/IdeaIntelligenceView';
import { NoveltyAnalyzerView } from './components/modules/NoveltyAnalyzerView';
import { ProjectGenesisView } from './components/modules/ProjectGenesisView';
import { PrototypeBuilderView } from './components/modules/PrototypeBuilderView';
import { ReportsView } from './components/modules/ReportsView';
import { ResearchExplorerView } from './components/modules/ResearchExplorerView';
import { SimulationLabView } from './components/modules/SimulationLabView';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_NOTIFICATIONS,
  INITIAL_WORKSPACE_STATE,
} from './data/sampleData';
import {
  ArchitectureBlock,
  ArchitectureConnection,
  DesignAssistantSuggestion,
  EvolutionAiRoadmap,
  EvolutionEntry,
  EvolutionWhatIfScenario,
  GenesisConcept,
  IdeaAnalysisResult,
  IdeaRecord,
  Invention,
  InventionStage,
  InventionStatus,
  ModuleId,
  NoveltyAnalysisReport,
  NoveltyCriterion,
  PrototypePlan,
  ResearchAiExplanation,
  ResearchEntry,
  SimulationAiAnalysis,
  SimulationParameter,
  SimulationScenario,
  SubsystemSpec,
  UserProfileSettings,
  WorkspaceNotification,
  WorkspaceState,
} from './types/invention';
import { getTodayIsoDate } from './utils/inventionHelpers';

const STORAGE_KEY = 'project-invention-os-workspace-v1';
const PROFILE_STORAGE_KEY = 'project-invention-os-profile-v1';

function loadWorkspace(): WorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_WORKSPACE_STATE;
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (
      Array.isArray(parsed.inventions) &&
      Array.isArray(parsed.ideas) &&
      Array.isArray(parsed.research)
    ) {
      return {
        inventions: parsed.inventions,
        ideas: parsed.ideas,
        research: parsed.research,
      };
    }
    return INITIAL_WORKSPACE_STATE;
  } catch {
    return INITIAL_WORKSPACE_STATE;
  }
}

function loadProfile(): UserProfileSettings {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfileSettings>;
    return {
      ...DEFAULT_USER_PROFILE,
      ...parsed,
    };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(loadWorkspace);
  const [profile, setProfile] = useState<UserProfileSettings>(loadProfile);
  const [activeModule, setActiveModule] = useState<ModuleId>(ModuleId.Dashboard);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(
    () => !loadProfile().onboardingCompleted
  );
  const [notifications, setNotifications] = useState<WorkspaceNotification[]>(
    INITIAL_NOTIFICATIONS as WorkspaceNotification[]
  );
  const [inspectedInventionId, setInspectedInventionId] = useState<string | null>(null);
  const [selectedModuleInventionId, setSelectedModuleInventionId] = useState<string>(
    () => loadWorkspace().inventions[0]?.id || ''
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [workspace]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCreateModalOpen(false);
        setInspectedInventionId(null);
        setMobileMenuOpen(false);
        setSearchOpen(false);
        setSettingsOpen(false);
        setAssistantOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const inspectedInvention = useMemo(
    () => workspace.inventions.find((i) => i.id === inspectedInventionId) || null,
    [workspace.inventions, inspectedInventionId]
  );

  const selectedContextInvention = useMemo(
    () =>
      workspace.inventions.find((i) => i.id === selectedModuleInventionId) ||
      workspace.inventions[0] ||
      null,
    [workspace.inventions, selectedModuleInventionId]
  );

  const nextSequenceNumber = useMemo(() => {
    const maxCode = workspace.inventions.reduce((acc, inv) => {
      const match = inv.code.match(/(\d+)$/);
      const num = match ? Number.parseInt(match[1], 10) : 0;
      return Math.max(acc, num);
    }, 40);
    return maxCode + 1;
  }, [workspace.inventions]);

  const handleCreateInvention = (newInvention: Invention) => {
    setWorkspace((prev) => ({
      ...prev,
      inventions: [newInvention, ...prev.inventions],
    }));
    setSelectedModuleInventionId(newInvention.id);
    setInspectedInventionId(newInvention.id);
  };

  const handleSaveGenesisAsProject = (concept: GenesisConcept) => {
    const today = getTodayIsoDate();
    const paddedCode = `INV-${String(nextSequenceNumber).padStart(3, '0')}`;
    const newInvId = `inv-${Date.now()}`;

    const subsystems: SubsystemSpec[] = concept.keySubsystems.map((sub, idx) => ({
      id: `sub-${Date.now()}-${idx}`,
      name: sub.name,
      role: sub.role,
      materialOrStack: sub.materialOrStack,
      notes: 'Generated via Project Genesis (unverified conceptual spec).',
      estimatedCostUsd: sub.estimatedCostUsd,
      connectedToIds: [],
    }));

    const newInvention: Invention = {
      id: newInvId,
      code: paddedCode,
      title: concept.title,
      summary: concept.systemArchitecture,
      domain: concept.domain,
      stage: InventionStage.Ideation,
      status: InventionStatus.Active,
      problemStatement: concept.problemAddressed,
      coreMechanism: concept.coreMechanism,
      designDescription: concept.systemArchitecture,
      leadEngineer: profile.displayName,
      createdAt: today,
      updatedAt: today,
      milestones: [
        {
          id: `m-${Date.now()}-1`,
          label: concept.firstPrototypeStep || 'Validate first conceptual subsystem assumption',
          stage: InventionStage.Ideation,
          completed: false,
        },
        {
          id: `m-${Date.now()}-2`,
          label: 'Run grounded prior-art review in Novelty Analyzer',
          stage: InventionStage.Research,
          completed: false,
        },
      ],
      subsystems,
      simulationParams: [],
      evolutionLog: [
        {
          id: `ev-${Date.now()}`,
          revision: 'Rev 1.0',
          date: today,
          summary: 'Generated via Project Genesis',
          rationale: concept.scientificPrinciple,
          stageAtRevision: InventionStage.Ideation,
        },
      ],
      noveltyChecklist: [],
      originGenesis: concept,
    };

    setWorkspace((prev) => ({
      ...prev,
      inventions: [newInvention, ...prev.inventions],
    }));
    setSelectedModuleInventionId(newInvId);
    setInspectedInventionId(newInvId);
  };

  const handleRenameInvention = (inventionId: string, newTitle: string) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id === inventionId ? { ...inv, title: newTitle, updatedAt: today } : inv
      ),
    }));
  };

  const handleToggleMilestone = (inventionId: string, milestoneId: string) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              milestones: inv.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
            }
      ),
    }));
  };

  const handleAddMilestone = (
    inventionId: string,
    label: string,
    stage: InventionStage
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              milestones: [
                ...inv.milestones,
                {
                  id: `m-${Date.now()}`,
                  label,
                  stage,
                  completed: false,
                },
              ],
            }
      ),
    }));
  };

  const handleUpdatePrototypePlan = (inventionId: string, plan: PrototypePlan) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id === inventionId
          ? { ...inv, updatedAt: today, prototypePlan: plan }
          : inv
      ),
    }));
  };

  const handleUpdateStage = (inventionId: string, nextStage: InventionStage) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id === inventionId
          ? { ...inv, stage: nextStage, updatedAt: today }
          : inv
      ),
    }));
  };

  const handleUpdateStatus = (inventionId: string, status: InventionStatus) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id === inventionId
          ? { ...inv, status, updatedAt: today }
          : inv
      ),
    }));
  };

  const handleDeleteInvention = (inventionId: string) => {
    setWorkspace((prev) => {
      const remaining = prev.inventions.filter((i) => i.id !== inventionId);
      if (selectedModuleInventionId === inventionId) {
        setSelectedModuleInventionId(remaining[0]?.id || '');
      }
      return {
        ...prev,
        inventions: remaining,
      };
    });
  };

  const handleAddIdea = (ideaInput: Omit<IdeaRecord, 'id' | 'createdAt'>) => {
    const newIdea: IdeaRecord = {
      ...ideaInput,
      id: `idea-${Date.now()}`,
      createdAt: getTodayIsoDate(),
    };
    setWorkspace((prev) => ({
      ...prev,
      ideas: [newIdea, ...prev.ideas],
    }));
  };

  const handlePromoteIdea = (idea: IdeaRecord) => {
    const today = getTodayIsoDate();
    const paddedCode = `INV-${String(nextSequenceNumber).padStart(3, '0')}`;
    const newInvId = `inv-${Date.now()}`;

    const promotedInvention: Invention = {
      id: newInvId,
      code: paddedCode,
      title: idea.title,
      summary: idea.hypothesis,
      domain: idea.domain,
      stage: InventionStage.Ideation,
      status: InventionStatus.Active,
      problemStatement: idea.problem,
      coreMechanism: idea.hypothesis,
      leadEngineer: profile.displayName,
      createdAt: today,
      updatedAt: today,
      milestones: [
        {
          id: `m-${Date.now()}-1`,
          label: `Validate boundary constraints: ${idea.constraints}`,
          stage: InventionStage.Ideation,
          completed: false,
        },
        {
          id: `m-${Date.now()}-2`,
          label: 'Conduct initial prior-art literature review',
          stage: InventionStage.Research,
          completed: false,
        },
      ],
      subsystems: [],
      simulationParams: [],
      evolutionLog: [
        {
          id: `ev-${Date.now()}`,
          revision: 'Rev 1.0',
          date: today,
          summary: 'Promoted from Idea Intelligence concept backlog',
          rationale: idea.problem,
          stageAtRevision: InventionStage.Ideation,
        },
      ],
      noveltyChecklist: [],
    };

    setWorkspace((prev) => ({
      ...prev,
      inventions: [promotedInvention, ...prev.inventions],
      ideas: prev.ideas.map((item) =>
        item.id === idea.id ? { ...item, promotedInventionId: newInvId } : item
      ),
    }));
    setSelectedModuleInventionId(newInvId);
    setInspectedInventionId(newInvId);
  };

  const handleDeleteIdea = (ideaId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      ideas: prev.ideas.filter((i) => i.id !== ideaId),
    }));
  };

  const handleSaveAnalysisAsNewProject = (
    ideaText: string,
    analysis: IdeaAnalysisResult
  ) => {
    const today = getTodayIsoDate();
    const paddedCode = `INV-${String(nextSequenceNumber).padStart(3, '0')}`;
    const newInvId = `inv-${Date.now()}`;

    const roadmapMilestones = analysis.developmentRoadmap.map((step, idx) => ({
      id: `m-${Date.now()}-${idx}`,
      label: `${step.phase}: ${step.deliverable}`,
      stage:
        idx === 0
          ? InventionStage.Ideation
          : idx === 1
          ? InventionStage.Research
          : idx === 2
          ? InventionStage.Design
          : InventionStage.Prototype,
      completed: false,
    }));

    const newInvention: Invention = {
      id: newInvId,
      code: paddedCode,
      title: analysis.suggestedTitle,
      summary: ideaText.slice(0, 160),
      domain: analysis.suggestedDomain || 'Materials Engineering',
      stage: InventionStage.Ideation,
      status: InventionStatus.Active,
      problemStatement: analysis.problemIdentification,
      coreMechanism: analysis.possibleSolutions[0] || ideaText,
      leadEngineer: profile.displayName,
      createdAt: today,
      updatedAt: today,
      milestones:
        roadmapMilestones.length > 0
          ? roadmapMilestones
          : [
              {
                id: `m-${Date.now()}-1`,
                label: 'Verify preliminary AI feasibility assumptions',
                stage: InventionStage.Ideation,
                completed: false,
              },
            ],
      subsystems: [],
      simulationParams: [],
      evolutionLog: [
        {
          id: `ev-${Date.now()}`,
          revision: 'Rev 1.0',
          date: today,
          summary: 'Created from Idea Intelligence Engine analysis',
          rationale: analysis.rootCauseAnalysis,
          stageAtRevision: InventionStage.Ideation,
        },
      ],
      noveltyChecklist: [],
      savedAnalysis: analysis,
    };

    setWorkspace((prev) => ({
      ...prev,
      inventions: [newInvention, ...prev.inventions],
    }));
    setSelectedModuleInventionId(newInvId);
  };

  const handleAttachAnalysisToProject = (
    inventionId: string,
    analysis: IdeaAnalysisResult
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id === inventionId
          ? {
              ...inv,
              updatedAt: today,
              savedAnalysis: analysis,
            }
          : inv
      ),
    }));
  };

  const handleAddResearch = (
    entryInput: Omit<ResearchEntry, 'id' | 'dateAdded' | 'isSampleRecord'>
  ) => {
    const entry: ResearchEntry = {
      ...entryInput,
      id: `res-${Date.now()}`,
      dateAdded: getTodayIsoDate(),
      isSampleRecord: false,
    };
    setWorkspace((prev) => ({
      ...prev,
      research: [entry, ...prev.research],
    }));
  };

  const handleAttachExplanationToEntry = (
    researchId: string,
    explanation: ResearchAiExplanation
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      research: prev.research.map((r) =>
        r.id === researchId ? { ...r, aiExplanation: explanation } : r
      ),
    }));
  };

  const handleSaveResearchExplanationToProject = (
    inventionId: string,
    explanation: ResearchAiExplanation
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) => {
        if (inv.id !== inventionId) return inv;
        const existing = inv.savedResearchExplanations || [];
        const deduped = existing.filter((e) => e.id !== explanation.id);
        return {
          ...inv,
          updatedAt: today,
          savedResearchExplanations: [explanation, ...deduped],
        };
      }),
    }));
  };

  const handleDeleteResearch = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      research: prev.research.filter((r) => r.id !== id),
    }));
  };

  const handleToggleNoveltyItem = (inventionId: string, criterionId: string) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              noveltyChecklist: inv.noveltyChecklist.map((c) =>
                c.id === criterionId ? { ...c, reviewed: !c.reviewed } : c
              ),
            }
      ),
    }));
  };

  const handleAddNoveltyItem = (
    inventionId: string,
    criterion: Omit<NoveltyCriterion, 'id'>
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              noveltyChecklist: [
                ...inv.noveltyChecklist,
                { ...criterion, id: `nov-${Date.now()}` },
              ],
            }
      ),
    }));
  };

  const handleSaveNoveltyReport = (
    inventionId: string,
    report: NoveltyAnalysisReport
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              savedNoveltyReport: report,
            }
      ),
    }));
  };

  const handleUpdateDesignDescription = (
    inventionId: string,
    description: string
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              designDescription: description,
            }
      ),
    }));
  };

  const handleAddSubsystem = (
    inventionId: string,
    subsystem: Omit<SubsystemSpec, 'id'>
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              subsystems: [
                ...inv.subsystems,
                { ...subsystem, id: `sub-${Date.now()}` },
              ],
            }
      ),
    }));
  };

  const handleUpdateSubsystem = (
    inventionId: string,
    subsystem: SubsystemSpec
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              subsystems: inv.subsystems.map((s) =>
                s.id === subsystem.id ? subsystem : s
              ),
            }
      ),
    }));
  };

  const handleDeleteSubsystem = (inventionId: string, subsystemId: string) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              subsystems: inv.subsystems
                .filter((s) => s.id !== subsystemId)
                .map((s) => ({
                  ...s,
                  connectedToIds: s.connectedToIds?.filter(
                    (cid) => cid !== subsystemId
                  ),
                })),
            }
      ),
    }));
  };

  const handleUpdateArchitecture = (
    inventionId: string,
    blocks: ArchitectureBlock[],
    connections: ArchitectureConnection[]
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              architectureBlocks: blocks,
              architectureConnections: connections,
            }
      ),
    }));
  };

  const handleSaveDesignAssistant = (
    inventionId: string,
    suggestion: DesignAssistantSuggestion,
    assumptions: string[]
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              savedDesignAssistant: suggestion,
              designAssumptions: assumptions,
            }
      ),
    }));
  };

  const handleUpdateDesignAssumptions = (
    inventionId: string,
    assumptions: string[]
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              designAssumptions: assumptions,
            }
      ),
    }));
  };

  const handleMarkDesignReportSaved = (inventionId: string) => {
    const today = getTodayIsoDate();
    const nowIso = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              savedDesignReportAt: nowIso,
            }
      ),
    }));
  };

  const handleAddSimParam = (
    inventionId: string,
    param: Omit<SimulationParameter, 'id'>
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              simulationParams: [
                ...inv.simulationParams,
                { ...param, id: `sim-${Date.now()}` },
              ],
            }
      ),
    }));
  };

  const handleUpdateSimStatus = (
    inventionId: string,
    paramId: string,
    status: SimulationParameter['status']
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              simulationParams: inv.simulationParams.map((p) =>
                p.id === paramId ? { ...p, status } : p
              ),
            }
      ),
    }));
  };

  const handleDeleteSimParam = (inventionId: string, paramId: string) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              simulationParams: inv.simulationParams.filter((p) => p.id !== paramId),
            }
      ),
    }));
  };

  const handleUpdateSimScenarios = (
    inventionId: string,
    scenarios: SimulationScenario[]
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              simulationScenarios: scenarios,
            }
      ),
    }));
  };

  const handleSaveSimAi = (
    inventionId: string,
    analysis: SimulationAiAnalysis
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              savedSimulationAi: analysis,
            }
      ),
    }));
  };

  const handleUpdateSimAssumptions = (
    inventionId: string,
    assumptions: string[]
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              simulationAssumptions: assumptions,
            }
      ),
    }));
  };

  const handleMarkSimReportSaved = (inventionId: string) => {
    const today = getTodayIsoDate();
    const nowIso = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              savedSimulationReportAt: nowIso,
            }
      ),
    }));
  };

  const handleAddEvolutionEntry = (
    inventionId: string,
    entry: Omit<EvolutionEntry, 'id' | 'date'>
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id !== inventionId
          ? inv
          : {
              ...inv,
              updatedAt: today,
              stage: entry.stageAtRevision,
              evolutionLog: [
                {
                  ...entry,
                  id: `ev-${Date.now()}`,
                  date: today,
                },
                ...inv.evolutionLog,
              ],
            }
      ),
    }));
  };

  const handleSaveEvolutionRoadmap = (
    inventionId: string,
    roadmap: EvolutionAiRoadmap
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id === inventionId
          ? { ...inv, updatedAt: today, evolutionRoadmap: roadmap }
          : inv
      ),
    }));
  };

  const handleAddEvolutionWhatIf = (
    inventionId: string,
    scenario: EvolutionWhatIfScenario
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      inventions: prev.inventions.map((inv) =>
        inv.id === inventionId
          ? {
              ...inv,
              updatedAt: today,
              evolutionWhatIfs: [scenario, ...(inv.evolutionWhatIfs || [])],
            }
          : inv
      ),
    }));
  };

  const handleJumpToModule = (moduleId: ModuleId, inventionId: string) => {
    setSelectedModuleInventionId(inventionId);
    setInspectedInventionId(null);
    setActiveModule(moduleId);
  };

  const handleResetSampleData = () => {
    setWorkspace(INITIAL_WORKSPACE_STATE);
    setSelectedModuleInventionId(INITIAL_WORKSPACE_STATE.inventions[0]?.id || '');
    setInspectedInventionId(null);
  };

  const handleDismissOnboarding = () => {
    setOnboardingOpen(false);
    setProfile((prev) => ({ ...prev, onboardingCompleted: true }));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#050914] text-slate-100 flex">
        <Sidebar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          totalInventions={workspace.inventions.length}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onResetSampleData={handleResetSampleData}
          profile={profile}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <TopBar
            activeModule={activeModule}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenCreateModal={() => setCreateModalOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenAssistant={() => setAssistantOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenOnboarding={() => setOnboardingOpen(true)}
            notifications={notifications}
            onMarkAllNotificationsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            onSelectModule={setActiveModule}
          />

          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1440px] w-full mx-auto">
            {activeModule === ModuleId.Dashboard && (
              <DashboardView
                inventions={workspace.inventions}
                research={workspace.research}
                ideasCount={workspace.ideas.length}
                profile={profile}
                onOpenCreateModal={() => setCreateModalOpen(true)}
                onInspectInvention={(id) => setInspectedInventionId(id)}
                onUpdateStage={handleUpdateStage}
                onNavigateModule={setActiveModule}
              />
            )}

            {activeModule === ModuleId.ProjectGenesis && (
              <ProjectGenesisView onSaveGenesisAsProject={handleSaveGenesisAsProject} />
            )}

            {activeModule === ModuleId.IdeaIntelligence && (
              <IdeaIntelligenceView
                ideas={workspace.ideas}
                inventions={workspace.inventions}
                onAddIdea={handleAddIdea}
                onPromoteIdea={handlePromoteIdea}
                onDeleteIdea={handleDeleteIdea}
                onSaveAnalysisAsNewProject={handleSaveAnalysisAsNewProject}
                onAttachAnalysisToProject={handleAttachAnalysisToProject}
              />
            )}

            {activeModule === ModuleId.ResearchExplorer && (
              <ResearchExplorerView
                research={workspace.research}
                inventions={workspace.inventions}
                onAddResearch={handleAddResearch}
                onDeleteResearch={handleDeleteResearch}
                onAttachExplanationToEntry={handleAttachExplanationToEntry}
                onSaveResearchExplanationToProject={handleSaveResearchExplanationToProject}
                onInspectInvention={(id) => setInspectedInventionId(id)}
              />
            )}

            {activeModule === ModuleId.KnowledgeMap && (
              <GlobalKnowledgeMapView
                inventions={workspace.inventions}
                ideas={workspace.ideas}
                research={workspace.research}
              />
            )}

            {activeModule === ModuleId.NoveltyAnalyzer && (
              <NoveltyAnalyzerView
                inventions={workspace.inventions}
                research={workspace.research}
                selectedInventionId={selectedModuleInventionId}
                onSelectInvention={setSelectedModuleInventionId}
                onToggleNoveltyItem={handleToggleNoveltyItem}
                onAddNoveltyItem={handleAddNoveltyItem}
                onSaveNoveltyReport={handleSaveNoveltyReport}
              />
            )}

            {activeModule === ModuleId.DesignStudio && (
              <DesignStudioView
                inventions={workspace.inventions}
                selectedInventionId={selectedModuleInventionId}
                onSelectInvention={setSelectedModuleInventionId}
                onUpdateDesignDescription={handleUpdateDesignDescription}
                onAddSubsystem={handleAddSubsystem}
                onUpdateSubsystem={handleUpdateSubsystem}
                onDeleteSubsystem={handleDeleteSubsystem}
                onUpdateArchitecture={handleUpdateArchitecture}
                onSaveDesignAssistant={handleSaveDesignAssistant}
                onUpdateDesignAssumptions={handleUpdateDesignAssumptions}
                onMarkDesignReportSaved={handleMarkDesignReportSaved}
              />
            )}

            {activeModule === ModuleId.SimulationLab && (
              <SimulationLabView
                inventions={workspace.inventions}
                selectedInventionId={selectedModuleInventionId}
                onSelectInvention={setSelectedModuleInventionId}
                onAddSimParam={handleAddSimParam}
                onUpdateSimStatus={handleUpdateSimStatus}
                onDeleteSimParam={handleDeleteSimParam}
                onUpdateSimScenarios={handleUpdateSimScenarios}
                onSaveSimAi={handleSaveSimAi}
                onUpdateSimAssumptions={handleUpdateSimAssumptions}
                onMarkSimReportSaved={handleMarkSimReportSaved}
              />
            )}

            {activeModule === ModuleId.PrototypeBuilder && (
              <PrototypeBuilderView
                inventions={workspace.inventions}
                selectedInventionId={selectedModuleInventionId}
                onSelectInvention={setSelectedModuleInventionId}
                onToggleMilestone={handleToggleMilestone}
                onAddMilestone={handleAddMilestone}
                onUpdatePrototypePlan={handleUpdatePrototypePlan}
              />
            )}

            {activeModule === ModuleId.EvolutionEngine && (
              <EvolutionEngineView
                inventions={workspace.inventions}
                selectedInventionId={selectedModuleInventionId}
                onSelectInvention={setSelectedModuleInventionId}
                onAddEvolutionEntry={handleAddEvolutionEntry}
                onSaveEvolutionRoadmap={handleSaveEvolutionRoadmap}
                onAddEvolutionWhatIf={handleAddEvolutionWhatIf}
              />
            )}

            {activeModule === ModuleId.Reports && (
              <ReportsView
                inventions={workspace.inventions}
                research={workspace.research}
                selectedInventionId={selectedModuleInventionId}
                onSelectInvention={setSelectedModuleInventionId}
              />
            )}
          </main>
        </div>

        <CreateInventionModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onCreate={handleCreateInvention}
          nextSequenceNumber={nextSequenceNumber}
        />

        <InventionDetailDrawer
          invention={inspectedInvention}
          onClose={() => setInspectedInventionId(null)}
          onToggleMilestone={handleToggleMilestone}
          onUpdateStage={handleUpdateStage}
          onUpdateStatus={handleUpdateStatus}
          onRenameInvention={handleRenameInvention}
          onDeleteInvention={handleDeleteInvention}
          onJumpToModule={handleJumpToModule}
        />

        <GlobalSearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          inventions={workspace.inventions}
          ideas={workspace.ideas}
          research={workspace.research}
          onSelectModule={setActiveModule}
          onInspectInvention={(id) => setInspectedInventionId(id)}
        />

        <UserSettingsModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          profile={profile}
          onSaveProfile={setProfile}
          workspace={workspace}
          onRestoreWorkspace={(nextState) => {
            setWorkspace(nextState);
            setSelectedModuleInventionId(nextState.inventions[0]?.id || '');
          }}
          onReopenOnboarding={() => setOnboardingOpen(true)}
        />

        <OnboardingModal
          isOpen={onboardingOpen}
          onDismiss={handleDismissOnboarding}
          onLaunchModule={(mod) => setActiveModule(mod)}
        />

        <GlobalAiAssistant
          isOpen={assistantOpen}
          onClose={() => setAssistantOpen(false)}
          activeModule={activeModule}
          selectedInvention={selectedContextInvention}
        />
      </div>
    </MotionConfig>
  );
}
