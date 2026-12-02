import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  Check,
  Copy,
  Cpu,
  Download,
  Edit3,
  FileText,
  GitBranch,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  ArchitectureBlock,
  ArchitectureBlockKind,
  ArchitectureConnection,
  DesignArchitectureSuggestion,
  DesignAssistantSuggestion,
  DesignComponentSuggestion,
  Invention,
  SubsystemSpec,
} from '../../types/invention';
import { formatShortDate } from '../../utils/inventionHelpers';
import { DesignLab3D } from '../three/DesignLab3D';
import { EmptyState } from '../ui/EmptyState';

interface DesignStudioViewProps {
  inventions: Invention[];
  selectedInventionId: string;
  onSelectInvention: (id: string) => void;
  onUpdateDesignDescription: (inventionId: string, description: string) => void;
  onAddSubsystem: (inventionId: string, subsystem: Omit<SubsystemSpec, 'id'>) => void;
  onUpdateSubsystem: (inventionId: string, subsystem: SubsystemSpec) => void;
  onDeleteSubsystem: (inventionId: string, subsystemId: string) => void;
  onUpdateArchitecture: (
    inventionId: string,
    blocks: ArchitectureBlock[],
    connections: ArchitectureConnection[]
  ) => void;
  onSaveDesignAssistant: (
    inventionId: string,
    suggestion: DesignAssistantSuggestion,
    assumptions: string[]
  ) => void;
  onUpdateDesignAssumptions: (inventionId: string, assumptions: string[]) => void;
  onMarkDesignReportSaved: (inventionId: string) => void;
}

type StudioTab = 'all' | 'components' | 'architecture' | 'assistant' | 'report';

const BLOCK_KINDS: ArchitectureBlockKind[] = [
  'Input',
  'Processing',
  'Control',
  'Storage',
  'Output',
];

export function DesignStudioView({
  inventions,
  selectedInventionId,
  onSelectInvention,
  onUpdateDesignDescription,
  onAddSubsystem,
  onUpdateSubsystem,
  onDeleteSubsystem,
  onUpdateArchitecture,
  onSaveDesignAssistant,
  onUpdateDesignAssumptions,
  onMarkDesignReportSaved,
}: DesignStudioViewProps) {
  const active =
    inventions.find((i) => i.id === selectedInventionId) || inventions[0];

  const [activeTab, setActiveTab] = useState<StudioTab>('all');
  const [selectedSubsystemId, setSelectedSubsystemId] = useState<string | null>(null);

  // 1. Editable Design Description
  const [designDescDraft, setDesignDescDraft] = useState('');
  const [descSavedNotice, setDescSavedNotice] = useState(false);

  // 2. Component Designer Add / Edit Form
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [subName, setSubName] = useState('');
  const [subRole, setSubRole] = useState('');
  const [subMaterial, setSubMaterial] = useState('');
  const [subCost, setSubCost] = useState('');
  const [subReqs, setSubReqs] = useState('');
  const [subNotes, setSubNotes] = useState('');
  const [subConnectedIds, setSubConnectedIds] = useState<string[]>([]);

  // 3. Architecture Builder State
  const [blockLabel, setBlockLabel] = useState('');
  const [blockKind, setBlockKind] = useState<ArchitectureBlockKind>('Processing');
  const [blockDesc, setBlockDesc] = useState('');
  const [connFromId, setConnFromId] = useState('');
  const [connToId, setConnToId] = useState('');
  const [connSignal, setConnSignal] = useState('');

  // 4. Design Assistant AI State
  const [isAssisting, setIsAssisting] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);

  // 5. Design Assumptions + Report Export State
  const [newAssumption, setNewAssumption] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);
  const [savedReportNotice, setSavedReportNotice] = useState(false);

  useEffect(() => {
    if (!active) return;
    setDesignDescDraft(active.designDescription || active.coreMechanism);
    setSelectedSubsystemId(null);
    setEditingSubId(null);
    setSubName('');
    setSubRole('');
    setSubMaterial('');
    setSubCost('');
    setSubReqs('');
    setSubNotes('');
    setSubConnectedIds([]);
    setAssistError(null);
    setSavedReportNotice(false);
    const blks = active.architectureBlocks || [];
    setConnFromId(blks[0]?.id || '');
    setConnToId(blks[1]?.id || blks[0]?.id || '');
  }, [active?.id]);

  const blocks = active?.architectureBlocks || [];
  const connections = active?.architectureConnections || [];
  const assumptions = active?.designAssumptions || [];
  const assistant = active?.savedDesignAssistant || null;

  const estimatedCostTotal = useMemo(() => {
    if (!active) return 0;
    return active.subsystems.reduce(
      (sum, s) => sum + (typeof s.estimatedCostUsd === 'number' ? s.estimatedCostUsd : 0),
      0
    );
  }, [active]);

  const selectedSubsystem = useMemo(() => {
    if (!active || !selectedSubsystemId) return null;
    return active.subsystems.find((s) => s.id === selectedSubsystemId) || null;
  }, [active, selectedSubsystemId]);

  const designReportMarkdown = useMemo(() => {
    if (!active) return '';
    const desc = active.designDescription || active.coreMechanism;
    const lines = [
      `# Invention Design Report — ${active.code}: ${active.title}`,
      `Domain: ${active.domain} | Stage: ${active.stage} | Lead: ${active.leadEngineer}`,
      `Notice: Conceptual engineering specification & rough cost estimates only — not verified lab test data or manufactured specifications.`,
      ``,
      `## Problem Statement`,
      active.problemStatement,
      ``,
      `## Proposed Solution & Design Description`,
      desc,
      ``,
      `## Component Breakdown (${active.subsystems.length} Components)`,
      `Rough Estimated Component Subtotal: ~$${estimatedCostTotal.toFixed(0)} USD (conceptual estimate only)`,
      ...(active.subsystems.length > 0
        ? active.subsystems.map((s) => {
            const connNames = (s.connectedToIds || [])
              .map((cid) => active.subsystems.find((x) => x.id === cid)?.name)
              .filter(Boolean)
              .join(', ');
            return [
              `- **${s.name}**`,
              `  - Purpose: ${s.role}`,
              `  - Material / Stack Suggestion: ${s.materialOrStack}`,
              `  - Estimated Cost: ${typeof s.estimatedCostUsd === 'number' ? `~$${s.estimatedCostUsd} USD (estimate)` : 'Not estimated'}`,
              `  - Technical Requirements: ${s.technicalRequirements || s.notes || 'Pending'}`,
              `  - Connected To: ${connNames || 'None specified'}`,
            ].join('\n');
          })
        : ['- No components registered yet.']),
      ``,
      `## System Architecture (${blocks.length} Blocks, ${connections.length} Connections)`,
      ...(blocks.length > 0
        ? blocks.map((b) => `- [${b.kind}] **${b.label}**: ${b.description}`)
        : ['- No architecture blocks defined.']),
      ...(connections.length > 0
        ? [
            ``,
            `### Block Connections`,
            ...connections.map((c) => {
              const from = blocks.find((b) => b.id === c.fromId)?.label || c.fromId;
              const to = blocks.find((b) => b.id === c.toId)?.label || c.toId;
              return `- ${from} -> ${to} (${c.signalType})`;
            }),
          ]
        : []),
      ``,
      `## Design Assumptions`,
      ...(assumptions.length > 0
        ? assumptions.map((a) => `- ${a}`)
        : ['- No design assumptions logged.']),
      ...(assistant
        ? [
            ``,
            `## AI Design Assistant Notes (Unverified Suggestions — ${assistant.modelUsed})`,
            `- Summary: ${assistant.summary}`,
            `### Limitations`,
            ...assistant.limitations.map((l) => `- ${l}`),
            `### Technical Challenges`,
            ...assistant.technicalChallenges.map((c) => `- ${c}`),
          ]
        : []),
    ];
    return lines.join('\n');
  }, [active, estimatedCostTotal, blocks, connections, assumptions, assistant]);

  if (!active) {
    return (
      <EmptyState
        icon={Layers}
        title="No inventions available"
        description="Create an invention first to open the 3D Design Studio."
      />
    );
  }

  const handleSaveDescription = () => {
    if (!designDescDraft.trim()) return;
    onUpdateDesignDescription(active.id, designDescDraft.trim());
    setDescSavedNotice(true);
    setTimeout(() => setDescSavedNotice(false), 2000);
  };

  const startEditComponent = (sub: SubsystemSpec) => {
    setEditingSubId(sub.id);
    setSubName(sub.name);
    setSubRole(sub.role);
    setSubMaterial(sub.materialOrStack);
    setSubCost(
      typeof sub.estimatedCostUsd === 'number' ? String(sub.estimatedCostUsd) : ''
    );
    setSubReqs(sub.technicalRequirements || '');
    setSubNotes(sub.notes);
    setSubConnectedIds(sub.connectedToIds || []);
  };

  const resetComponentForm = () => {
    setEditingSubId(null);
    setSubName('');
    setSubRole('');
    setSubMaterial('');
    setSubCost('');
    setSubReqs('');
    setSubNotes('');
    setSubConnectedIds([]);
  };

  const handleComponentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subRole.trim()) return;

    const parsedCost = subCost.trim() ? Number.parseFloat(subCost) : undefined;
    const cleanCost =
      typeof parsedCost === 'number' && !Number.isNaN(parsedCost) && parsedCost >= 0
        ? Math.round(parsedCost * 100) / 100
        : undefined;

    if (editingSubId) {
      onUpdateSubsystem(active.id, {
        id: editingSubId,
        name: subName.trim(),
        role: subRole.trim(),
        materialOrStack: subMaterial.trim() || 'Specification pending',
        notes: subNotes.trim() || 'Updated in Design Studio.',
        estimatedCostUsd: cleanCost,
        technicalRequirements: subReqs.trim() || undefined,
        connectedToIds: subConnectedIds.filter((id) => id !== editingSubId),
      });
    } else {
      onAddSubsystem(active.id, {
        name: subName.trim(),
        role: subRole.trim(),
        materialOrStack: subMaterial.trim() || 'Specification pending',
        notes: subNotes.trim() || 'Added in Design Studio.',
        estimatedCostUsd: cleanCost,
        technicalRequirements: subReqs.trim() || undefined,
        connectedToIds: subConnectedIds,
      });
    }
    resetComponentForm();
  };

  const toggleSubConnection = (targetId: string) => {
    setSubConnectedIds((prev) =>
      prev.includes(targetId)
        ? prev.filter((id) => id !== targetId)
        : [...prev, targetId]
    );
  };

  const handleSeedArchitectureFromComponents = () => {
    if (active.subsystems.length === 0) return;
    const newBlocks: ArchitectureBlock[] = [
      {
        id: `blk-${Date.now()}-in`,
        label: `${active.domain} Input`,
        kind: 'Input',
        description: 'Primary environmental, energy, or data input entering the system.',
      },
      ...active.subsystems.map((sub, idx) => ({
        id: `blk-${Date.now()}-${idx}`,
        label: sub.name,
        kind: (idx === active.subsystems.length - 1
          ? 'Output'
          : 'Processing') as ArchitectureBlockKind,
        description: sub.role,
      })),
    ];
    const newConns: ArchitectureConnection[] = [];
    for (let i = 0; i < newBlocks.length - 1; i++) {
      newConns.push({
        id: `conn-${Date.now()}-${i}`,
        fromId: newBlocks[i].id,
        toId: newBlocks[i + 1].id,
        signalType: i === 0 ? 'Primary Input' : 'Processed Stage',
      });
    }
    onUpdateArchitecture(active.id, newBlocks, newConns);
    setConnFromId(newBlocks[0]?.id || '');
    setConnToId(newBlocks[1]?.id || newBlocks[0]?.id || '');
  };

  const handleAddBlock = (e: FormEvent) => {
    e.preventDefault();
    if (!blockLabel.trim()) return;
    const newBlock: ArchitectureBlock = {
      id: `blk-${Date.now()}`,
      label: blockLabel.trim(),
      kind: blockKind,
      description: blockDesc.trim() || 'Conceptual architecture block.',
    };
    const nextBlocks = [...blocks, newBlock];
    onUpdateArchitecture(active.id, nextBlocks, connections);
    if (!connFromId) setConnFromId(newBlock.id);
    if (!connToId || connToId === connFromId) setConnToId(newBlock.id);
    setBlockLabel('');
    setBlockDesc('');
  };

  const handleDeleteBlock = (blockId: string) => {
    const nextBlocks = blocks.filter((b) => b.id !== blockId);
    const nextConns = connections.filter(
      (c) => c.fromId !== blockId && c.toId !== blockId
    );
    onUpdateArchitecture(active.id, nextBlocks, nextConns);
  };

  const handleAddConnection = (e: FormEvent) => {
    e.preventDefault();
    if (!connFromId || !connToId || connFromId === connToId) return;
    const nextConn: ArchitectureConnection = {
      id: `conn-${Date.now()}`,
      fromId: connFromId,
      toId: connToId,
      signalType: connSignal.trim() || 'Data / Energy Flow',
    };
    onUpdateArchitecture(active.id, blocks, [...connections, nextConn]);
    setConnSignal('');
  };

  const handleDeleteConnection = (connId: string) => {
    onUpdateArchitecture(
      active.id,
      blocks,
      connections.filter((c) => c.id !== connId)
    );
  };

  const handleRunDesignAssistant = async () => {
    setAssistError(null);
    setIsAssisting(true);
    try {
      const response = await fetch('/api/design/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventionId: active.id,
          title: active.title,
          domain: active.domain,
          problemStatement: active.problemStatement,
          designDescription: designDescDraft || active.coreMechanism,
          components: active.subsystems.map((s) => ({
            name: s.name,
            purpose: s.role,
            material: s.materialOrStack,
            estimatedCostUsd: s.estimatedCostUsd,
            requirements: s.technicalRequirements || s.notes,
          })),
          architectureBlocks: blocks.map((b) => ({
            label: b.label,
            kind: b.kind,
            description: b.description,
          })),
        }),
      });

      const data = (await response.json()) as {
        suggestion?: DesignAssistantSuggestion;
        error?: string;
      };

      if (!response.ok || !data.suggestion) {
        setAssistError(
          data.error || 'Unable to generate design suggestions right now.'
        );
        return;
      }

      const mergedAssumptions =
        assumptions.length > 0
          ? assumptions
          : data.suggestion.designAssumptions;

      onSaveDesignAssistant(active.id, data.suggestion, mergedAssumptions);
    } catch {
      setAssistError(
        'Network error reaching the Design Assistant service. Please verify the server is running.'
      );
    } finally {
      setIsAssisting(false);
    }
  };

  const handleAddAssumption = (e: FormEvent) => {
    e.preventDefault();
    if (!newAssumption.trim()) return;
    onUpdateDesignAssumptions(active.id, [...assumptions, newAssumption.trim()]);
    setNewAssumption('');
  };

  const handleRemoveAssumption = (index: number) => {
    onUpdateDesignAssumptions(
      active.id,
      assumptions.filter((_, idx) => idx !== index)
    );
  };

  const handleSaveReport = () => {
    onMarkDesignReportSaved(active.id);
    setSavedReportNotice(true);
    setTimeout(() => setSavedReportNotice(false), 2200);
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(designReportMarkdown);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // Clipboard blocked in sandbox; file download remains available
    }
  };

  const handleDownloadReport = (format: 'md' | 'json') => {
    const content =
      format === 'md'
        ? designReportMarkdown
        : JSON.stringify(
            {
              generatedAt: new Date().toISOString(),
              notice:
                'Conceptual engineering report. Estimates and AI suggestions are unverified.',
              inventionCode: active.code,
              inventionTitle: active.title,
              designDescription: active.designDescription || active.coreMechanism,
              estimatedComponentSubtotalUsd: estimatedCostTotal,
              components: active.subsystems,
              architecture: { blocks, connections },
              designAssumptions: assumptions,
              aiAssistantNotes: assistant,
            },
            null,
            2
          );
    const blob = new Blob([content], {
      type: format === 'md' ? 'text/markdown;charset=utf-8' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${active.code.toLowerCase()}-design-report.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const isDescDirty =
    designDescDraft.trim() !==
    (active.designDescription || active.coreMechanism).trim();

  const showComponents = activeTab === 'all' || activeTab === 'components';
  const showArchitecture = activeTab === 'all' || activeTab === 'architecture';
  const showAssistant = activeTab === 'all' || activeTab === 'assistant';
  const showReport = activeTab === 'all' || activeTab === 'report';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header & Invention Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Invention Design Studio
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Conceptual 3D CAD explorer, component specification builder, architecture diagramming, AI design critique, and structured engineering reports.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="design-inv-select" className="sr-only">
            Select invention project
          </label>
          <select
            id="design-inv-select"
            value={active.id}
            onChange={(e) => onSelectInvention(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg bg-[#0A1122] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
          >
            {inventions.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.code} — {inv.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Workbench Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#070D1C] border border-slate-800/80 w-fit">
        {(
          [
            { id: 'all', label: 'Full Studio' },
            { id: 'components', label: '3D & Components' },
            { id: 'architecture', label: 'Architecture Builder' },
            { id: 'assistant', label: 'AI Design Assistant' },
            { id: 'report', label: 'Design Report' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Section 1: Invention Workspace */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-400">
              <span>{active.code}</span>
              <span className="text-slate-600">·</span>
              <span className="font-sans text-slate-300">{active.domain}</span>
              <span className="text-slate-600">·</span>
              <span className="font-sans text-slate-400">Stage: {active.stage}</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-slate-50 mt-1">
              {active.title}
            </h2>
          </div>

          <div className="text-right text-xs">
            <div className="text-slate-400">Est. Component Cost (Rough)</div>
            <div className="font-display text-lg font-bold text-cyan-300 tabular-nums">
              ~${estimatedCostTotal.toFixed(0)} USD
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-800/80">
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-slate-400 mb-1">Problem Statement</div>
            <p className="text-slate-200 leading-relaxed">{active.problemStatement}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-cyan-400 mb-1">Proposed Core Solution</div>
            <p className="text-slate-200 leading-relaxed">{active.coreMechanism}</p>
          </div>
        </div>

        {/* Editable Design Description */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="design-description-input"
              className="text-xs font-medium text-slate-300"
            >
              Editable Design Description & Engineering Rationale
            </label>
            {descSavedNotice && (
              <span className="text-xs text-cyan-400">Design description saved</span>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <textarea
              id="design-description-input"
              rows={2}
              value={designDescDraft}
              onChange={(e) => setDesignDescDraft(e.target.value)}
              placeholder="Refine architectural layout, packaging constraints, tolerances, or operational modes..."
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="button"
              onClick={handleSaveDescription}
              disabled={!isDescDirty || !designDescDraft.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Description</span>
            </button>
          </div>
        </div>
      </section>

      {/* Section 2 & 3: 3D Design Viewer + Component Designer */}
      {showComponents && (
        <div className="space-y-6">
          {/* 3D Design Viewer */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  3D Conceptual Design Viewer
                </h2>
                <p className="text-xs text-slate-400">
                  Rotate, zoom, pan, explode layers, and click components to inspect specifications. Sample models depict conceptual geometry, not manufactured prototypes.
                </p>
              </div>
              {selectedSubsystem && (
                <button
                  type="button"
                  onClick={() => setSelectedSubsystemId(null)}
                  className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear 3D Selection ({selectedSubsystem.name})</span>
                </button>
              )}
            </div>

            <DesignLab3D
              invention={active}
              selectedSubsystemId={selectedSubsystemId}
              onSelectSubsystem={setSelectedSubsystemId}
            />
          </section>

          {/* Component Designer */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                  <Wrench className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
                  <span>Component Designer</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Add, edit, connect, and inspect physical or software components. Cost figures are rough conceptual estimates only.
                </p>
              </div>
              <div className="text-xs font-mono text-slate-300 tabular-nums">
                {active.subsystems.length} components · Subtotal ~${estimatedCostTotal.toFixed(0)} USD (est.)
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Component Cards List */}
              <div className="lg:col-span-7 space-y-3">
                {active.subsystems.length === 0 ? (
                  <EmptyState
                    icon={Cpu}
                    title="No components registered"
                    description="Add your first structural, electronic, or software component using the designer form."
                  />
                ) : (
                  active.subsystems.map((sub) => {
                    const isSelected = selectedSubsystemId === sub.id;
                    const connectedNames = (sub.connectedToIds || [])
                      .map((id) => active.subsystems.find((s) => s.id === id)?.name)
                      .filter(Boolean) as string[];

                    return (
                      <article
                        key={sub.id}
                        className={`p-5 rounded-xl bg-[#0A1122] border transition-colors space-y-3 ${
                          isSelected
                            ? 'border-cyan-400'
                            : 'border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSubsystemId(isSelected ? null : sub.id)
                            }
                            className="text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-base font-semibold text-slate-100">
                                {sub.name}
                              </h3>
                              {typeof sub.estimatedCostUsd === 'number' && (
                                <span className="font-mono text-xs text-cyan-300 tabular-nums">
                                  · ~${sub.estimatedCostUsd} USD (est.)
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-slate-300 mt-1">{sub.role}</p>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditComponent(sub)}
                              aria-label={`Edit component ${sub.name}`}
                              className="p-1.5 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingSubId === sub.id) resetComponentForm();
                                onDeleteSubsystem(active.id, sub.id);
                              }}
                              aria-label={`Remove component ${sub.name}`}
                              className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-slate-800/60 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/70 text-xs">
                          <div>
                            <div className="font-medium text-cyan-400 mb-0.5">
                              Material / Stack Suggestion
                            </div>
                            <p className="text-slate-200">{sub.materialOrStack}</p>
                          </div>
                          <div>
                            <div className="font-medium text-slate-400 mb-0.5">
                              Technical Requirements
                            </div>
                            <p className="text-slate-300">
                              {sub.technicalRequirements || sub.notes}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-xs">
                          <div className="text-slate-400">
                            <span className="font-medium text-slate-300">Connects to: </span>
                            {connectedNames.length > 0
                              ? connectedNames.join(' · ')
                              : 'Standalone / not linked yet'}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSubsystemId(isSelected ? null : sub.id)
                            }
                            className="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                          >
                            {isSelected ? 'Highlighted in 3D' : 'Inspect in 3D'}
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Add / Edit Component Form */}
              <form
                onSubmit={handleComponentSubmit}
                className="lg:col-span-5 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    {editingSubId ? 'Edit Component' : 'Add Component'}
                  </h3>
                  {editingSubId && (
                    <button
                      type="button"
                      onClick={resetComponentForm}
                      className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="comp-name"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Component Name
                  </label>
                  <input
                    id="comp-name"
                    type="text"
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="e.g., Thermal Guard Ring"
                    className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="comp-role"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Functional Purpose
                  </label>
                  <input
                    id="comp-role"
                    type="text"
                    value={subRole}
                    onChange={(e) => setSubRole(e.target.value)}
                    placeholder="What role does this component serve?"
                    className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="comp-material"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Material Suggestion
                    </label>
                    <input
                      id="comp-material"
                      type="text"
                      value={subMaterial}
                      onChange={(e) => setSubMaterial(e.target.value)}
                      placeholder="e.g., 6061-T6 Aluminum"
                      className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="comp-cost"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Est. Cost ($ USD)
                    </label>
                    <input
                      id="comp-cost"
                      type="number"
                      min="0"
                      step="0.01"
                      value={subCost}
                      onChange={(e) => setSubCost(e.target.value)}
                      placeholder="25"
                      className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="comp-reqs"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Technical Requirements
                  </label>
                  <textarea
                    id="comp-reqs"
                    rows={2}
                    value={subReqs}
                    onChange={(e) => setSubReqs(e.target.value)}
                    placeholder="Tolerances, voltage/current limits, thermal bounds..."
                    className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {active.subsystems.filter((s) => s.id !== editingSubId).length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-300">
                      Connected Components
                    </div>
                    <div className="max-h-28 overflow-y-auto space-y-1 p-2.5 rounded-lg bg-[#050914] border border-slate-800">
                      {active.subsystems
                        .filter((s) => s.id !== editingSubId)
                        .map((other) => (
                          <label
                            key={other.id}
                            className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={subConnectedIds.includes(other.id)}
                              onChange={() => toggleSubConnection(other.id)}
                              className="accent-cyan-400"
                            />
                            <span className="truncate">{other.name}</span>
                          </label>
                        ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {editingSubId ? (
                    <>
                      <Save className="w-4 h-4" aria-hidden="true" />
                      <span>Update Component</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Add Component</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </section>
        </div>
      )}

      {/* Section 4: Architecture Builder */}
      {showArchitecture && (
        <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                <GitBranch className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
                <span>System Architecture Builder</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Build an interactive Input, Processing, Control, Storage, and Output block diagram with directional flow connections.
              </p>
            </div>

            {active.subsystems.length > 0 && (
              <button
                type="button"
                onClick={handleSeedArchitectureFromComponents}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sync Starter Blocks from Components</span>
              </button>
            )}
          </div>

          {/* Visual Block Diagram Canvas */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#050914] border border-slate-800/80 space-y-5">
            {blocks.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm text-slate-300 font-medium">
                  No architecture blocks added yet
                </p>
                <p className="text-xs text-slate-400">
                  Add Input, Processing, or Output blocks below, or generate starter blocks from your registered components.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(
                    [
                      {
                        title: 'Input Stage',
                        kinds: ['Input'],
                        accent: 'text-amber-300 border-amber-500/35',
                      },
                      {
                        title: 'Processing, Control & Storage',
                        kinds: ['Processing', 'Control', 'Storage'],
                        accent: 'text-cyan-300 border-cyan-500/35',
                      },
                      {
                        title: 'Output Stage',
                        kinds: ['Output'],
                        accent: 'text-emerald-300 border-emerald-500/35',
                      },
                    ] as const
                  ).map((col) => {
                    const colBlocks = blocks.filter((b) =>
                      (col.kinds as readonly string[]).includes(b.kind)
                    );
                    return (
                      <div key={col.title} className="space-y-2.5">
                        <div className="text-xs font-semibold text-slate-400">
                          {col.title} ({colBlocks.length})
                        </div>
                        {colBlocks.length === 0 ? (
                          <div className="p-4 rounded-lg border border-dashed border-slate-800 text-xs text-slate-500 text-center">
                            No {col.title.toLowerCase()} blocks
                          </div>
                        ) : (
                          colBlocks.map((blk) => (
                            <div
                              key={blk.id}
                              className={`p-3.5 rounded-lg bg-[#0A1328] border ${col.accent} space-y-1.5`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-mono text-[11px] opacity-80">
                                    {blk.kind}
                                  </div>
                                  <div className="text-sm font-semibold text-slate-100">
                                    {blk.label}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBlock(blk.id)}
                                  aria-label={`Remove block ${blk.label}`}
                                  className="p-1 rounded text-slate-500 hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                {blk.description}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Flow Connections Map */}
                <div className="pt-4 border-t border-slate-800/80 space-y-2">
                  <div className="text-xs font-semibold text-slate-300">
                    Signal, Energy & Material Connections ({connections.length})
                  </div>
                  {connections.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No block connections defined yet. Use the Connect Blocks panel below to link stages.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {connections.map((conn) => {
                        const fromBlk = blocks.find((b) => b.id === conn.fromId);
                        const toBlk = blocks.find((b) => b.id === conn.toId);
                        return (
                          <div
                            key={conn.id}
                            className="px-3.5 py-2.5 rounded-lg bg-[#0A1328] border border-slate-800 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-wrap">
                              <span className="font-medium text-slate-100 truncate">
                                {fromBlk?.label || 'Unknown'}
                              </span>
                              <ArrowRight
                                className="w-3.5 h-3.5 text-cyan-400 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="font-medium text-slate-100 truncate">
                                {toBlk?.label || 'Unknown'}
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="font-mono text-cyan-300">
                                {conn.signalType}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteConnection(conn.id)}
                              aria-label="Remove connection"
                              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Add Block & Add Connection Forms */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={handleAddBlock}
              className="p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 space-y-3"
            >
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Add Architecture Block
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="blk-label" className="sr-only">
                    Block label
                  </label>
                  <input
                    id="blk-label"
                    type="text"
                    value={blockLabel}
                    onChange={(e) => setBlockLabel(e.target.value)}
                    placeholder="Block name (e.g., Signal Filter Stage)"
                    className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="blk-kind" className="sr-only">
                    Block kind
                  </label>
                  <select
                    id="blk-kind"
                    value={blockKind}
                    onChange={(e) =>
                      setBlockKind(e.target.value as ArchitectureBlockKind)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    {BLOCK_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {kind}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  aria-label="Block description"
                  value={blockDesc}
                  onChange={(e) => setBlockDesc(e.target.value)}
                  placeholder="Brief function of this block..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Block</span>
                </button>
              </div>
            </form>

            <form
              onSubmit={handleAddConnection}
              className="p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 space-y-3"
            >
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Connect Architecture Blocks
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="conn-from" className="block text-[11px] text-slate-400 mb-1">
                    From Block
                  </label>
                  <select
                    id="conn-from"
                    value={connFromId}
                    onChange={(e) => setConnFromId(e.target.value)}
                    disabled={blocks.length < 2}
                    className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                  >
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label} ({b.kind})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="conn-to" className="block text-[11px] text-slate-400 mb-1">
                    To Block
                  </label>
                  <select
                    id="conn-to"
                    value={connToId}
                    onChange={(e) => setConnToId(e.target.value)}
                    disabled={blocks.length < 2}
                    className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                  >
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label} ({b.kind})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  aria-label="Signal or flow type"
                  value={connSignal}
                  onChange={(e) => setConnSignal(e.target.value)}
                  placeholder="Flow label (e.g., Thermal Flux, 3.3V Rail, Telemetry)"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  disabled={blocks.length < 2 || connFromId === connToId}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Connect</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Section 5: AI Design Assistant */}
      {showAssistant && (
        <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
                <span>AI Design Assistant</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Generate unverified engineering feedback on advantages, limitations, material candidates, and integration challenges.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRunDesignAssistant}
              disabled={isAssisting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800/60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isAssisting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Evaluating Design...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {assistant ? 'Refresh Design Suggestions' : 'Suggest Design Improvements'}
                  </span>
                </>
              )}
            </button>
          </div>

          {assistError && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-rose-950/40 border border-rose-500/40 flex flex-wrap items-start justify-between gap-3 text-xs text-rose-200"
            >
              <div className="flex items-start gap-3 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-rose-100">Design Assistant Error</div>
                  <p className="mt-0.5">{assistError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRunDesignAssistant}
                disabled={isAssisting}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-400/40 bg-rose-900/40 hover:bg-rose-800/50 text-rose-100 text-[11px] font-medium cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {isAssisting && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-lg bg-[#070D1C] border border-slate-800/80 p-4 space-y-2"
                >
                  <div className="h-3 w-1/3 rounded bg-slate-800" />
                  <div className="h-2.5 w-full rounded bg-slate-800/70" />
                  <div className="h-2.5 w-3/4 rounded bg-slate-800/60" />
                </div>
              ))}
            </div>
          )}

          {!assistant && !isAssisting && (
            <div className="p-6 rounded-xl bg-[#070D1C] border border-slate-800/70 text-center space-y-2">
              <p className="text-sm font-medium text-slate-200">
                No AI design review generated for {active.code} yet
              </p>
              <p className="text-xs text-slate-400 max-w-xl mx-auto">
                Click <strong className="text-slate-200">Suggest Design Improvements</strong> to analyze your current design description, components, and architecture blocks. All AI outputs are labeled unverified.
              </p>
            </div>
          )}

          {assistant && !isAssisting && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#070D1C] border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-amber-300 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Unverified AI-Generated Design Suggestions — Requires Physical Prototyping & Testing
                  </span>
                </div>
                <span className="text-slate-400 font-mono">
                  {assistant.modelUsed} · {formatShortDate(assistant.generatedAt.slice(0, 10))}
                </span>
              </div>

              <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 text-xs text-slate-200 leading-relaxed">
                <strong className="text-cyan-300">Engineering Assessment: </strong>
                {assistant.summary}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2">
                  <h3 className="font-display text-sm font-semibold text-emerald-300">
                    Design Advantages (Unverified)
                  </h3>
                  <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                    {assistant.advantages.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2">
                  <h3 className="font-display text-sm font-semibold text-amber-300">
                    Limitations & Constraints
                  </h3>
                  <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                    {assistant.limitations.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-cyan-300">
                    Candidate Material Suggestions (Unverified)
                  </h3>
                  <div className="space-y-2">
                    {assistant.recommendedMaterials.map((mat, idx) => (
                      <div key={idx} className="pb-2 border-b border-slate-800/60 last:border-none last:pb-0">
                        <div className="font-medium text-slate-100">
                          {mat.targetComponent}:{' '}
                          <span className="text-cyan-300">{mat.materialSuggestion}</span>
                        </div>
                        <p className="text-slate-400 mt-0.5">{mat.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2">
                  <h3 className="font-display text-sm font-semibold text-rose-300">
                    Technical Challenges to Validate
                  </h3>
                  <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                    {assistant.technicalChallenges.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {((assistant.suggestedComponents && assistant.suggestedComponents.length > 0) ||
                (assistant.architectureSuggestions &&
                  assistant.architectureSuggestions.length > 0)) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {assistant.suggestedComponents && assistant.suggestedComponents.length > 0 && (
                    <div className="p-4 rounded-lg bg-[#070D1C] border border-cyan-500/30 space-y-2.5">
                      <h3 className="font-display text-sm font-semibold text-cyan-300">
                        Suggested Component Additions (Unverified AI)
                      </h3>
                      <div className="space-y-2.5">
                        {assistant.suggestedComponents.map(
                          (comp: DesignComponentSuggestion, idx: number) => {
                            const alreadyAdded = active.subsystems.some(
                              (s) => s.name.toLowerCase() === comp.name.toLowerCase()
                            );
                            return (
                              <div
                                key={idx}
                                className="p-3 rounded-lg bg-[#050914] border border-slate-800/80 space-y-1.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="font-medium text-slate-100">{comp.name}</div>
                                    <div className="text-[11px] text-cyan-300">
                                      {comp.materialOrStack} · ~${comp.estimatedCostUsd}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={alreadyAdded}
                                    onClick={() =>
                                      onAddSubsystem(active.id, {
                                        name: comp.name,
                                        role: comp.purpose,
                                        materialOrStack: comp.materialOrStack,
                                        estimatedCostUsd: comp.estimatedCostUsd,
                                        technicalRequirements: comp.technicalRequirements,
                                        notes: 'Added from AI Design Assistant suggestion (unverified).',
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 disabled:opacity-50 text-[11px] font-medium text-cyan-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                                  >
                                    {alreadyAdded ? (
                                      <>
                                        <Check className="w-3 h-3" />
                                        <span>Added</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3 h-3" />
                                        <span>Add Component</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <p className="text-slate-400">{comp.purpose}</p>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {assistant.architectureSuggestions &&
                    assistant.architectureSuggestions.length > 0 && (
                      <div className="p-4 rounded-lg bg-[#070D1C] border border-violet-500/30 space-y-2.5">
                        <h3 className="font-display text-sm font-semibold text-violet-300">
                          Suggested Architecture Blocks (Unverified AI)
                        </h3>
                        <div className="space-y-2.5">
                          {assistant.architectureSuggestions.map(
                            (arch: DesignArchitectureSuggestion, idx: number) => {
                              const alreadyAdded = blocks.some(
                                (b) => b.label.toLowerCase() === arch.blockLabel.toLowerCase()
                              );
                              return (
                                <div
                                  key={idx}
                                  className="p-3 rounded-lg bg-[#050914] border border-slate-800/80 space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <div className="font-medium text-slate-100">
                                        {arch.blockLabel}
                                      </div>
                                      <div className="text-[11px] text-violet-300">
                                        Stage Type: {arch.blockKind}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={alreadyAdded}
                                      onClick={() => {
                                        const newBlk: ArchitectureBlock = {
                                          id: `blk-${Date.now()}-${idx}`,
                                          label: arch.blockLabel,
                                          kind: arch.blockKind,
                                          description: arch.rationale,
                                        };
                                        onUpdateArchitecture(
                                          active.id,
                                          [...blocks, newBlk],
                                          connections
                                        );
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-violet-500/40 bg-[#131736] hover:bg-violet-600 disabled:opacity-50 text-[11px] font-medium text-violet-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                                    >
                                      {alreadyAdded ? (
                                        <>
                                          <Check className="w-3 h-3" />
                                          <span>In Diagram</span>
                                        </>
                                      ) : (
                                        <>
                                          <Plus className="w-3 h-3" />
                                          <span>Add Block</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                  <p className="text-slate-400">{arch.rationale}</p>
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Section 6: Design Assumptions & Structured Design Report */}
      {showReport && (
        <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
                <span>Structured Design Report</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Compiles components, architecture flows, design assumptions, rough cost estimates, and limitations for export.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {savedReportNotice
                    ? 'Design Report Saved'
                    : active.savedDesignReportAt
                    ? `Saved (${formatShortDate(active.savedDesignReportAt.slice(0, 10))})`
                    : 'Save Report to Project'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#070D1C] hover:bg-slate-800/80 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                {copiedReport ? (
                  <Check className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                )}
                <span>{copiedReport ? 'Copied' : 'Copy Markdown'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReport('md')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#070D1C] hover:bg-slate-800/80 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>Export .MD</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReport('json')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export .JSON</span>
              </button>
            </div>
          </div>

          {/* Design Assumptions Manager */}
          <div className="p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 space-y-3">
            <div className="text-xs font-semibold text-slate-200">
              Tracked Design Assumptions ({assumptions.length})
            </div>
            {assumptions.length === 0 ? (
              <p className="text-xs text-slate-500">
                No assumptions logged yet. Add boundary conditions or run the AI Design Assistant above.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-slate-300">
                {assumptions.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start justify-between gap-3 py-1 border-b border-slate-800/50 last:border-none"
                  >
                    <span>• {item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAssumption(idx)}
                      aria-label="Remove assumption"
                      className="text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddAssumption} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Add design assumption"
                value={newAssumption}
                onChange={(e) => setNewAssumption(e.target.value)}
                placeholder="Log a conceptual assumption (e.g., Ambient temp stays below 45°C)..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Assumption</span>
              </button>
            </form>
          </div>

          {/* Report Summary Table */}
          <div className="p-4 rounded-xl bg-[#050914] border border-slate-800/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200">
                Report Summary Preview — {active.code}
              </span>
              <span className="text-amber-300">
                Conceptual Estimates & Unverified Notes Only
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Component</th>
                    <th className="py-2 pr-3 font-medium">Material / Stack</th>
                    <th className="py-2 pr-3 font-medium">Requirements</th>
                    <th className="py-2 text-right font-medium">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {active.subsystems.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-3 font-medium text-slate-100">{s.name}</td>
                      <td className="py-2 pr-3 text-slate-300">{s.materialOrStack}</td>
                      <td className="py-2 pr-3 text-slate-400">
                        {s.technicalRequirements || s.notes}
                      </td>
                      <td className="py-2 text-right font-mono text-cyan-300 tabular-nums whitespace-nowrap">
                        {typeof s.estimatedCostUsd === 'number'
                          ? `~$${s.estimatedCostUsd}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-700">
                    <td colSpan={3} className="py-2.5 pr-3 font-semibold text-slate-300">
                      Estimated Component Subtotal (Conceptual Rough Estimate)
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-cyan-300 tabular-nums">
                      ~${estimatedCostTotal.toFixed(0)} USD
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>
      )}
    </motion.div>
  );
}
