import { useState } from 'react';
import { motion } from 'motion/react';
import { Building2, Network } from 'lucide-react';
import { IdeaRecord, Invention, ResearchEntry } from '../../types/invention';
import { FutureCity3D } from '../three/FutureCity3D';
import {
  GlobalKnowledgeMap3D,
  KnowledgeGraphNode,
  KnowledgeNodeCategory,
} from '../three/GlobalKnowledgeMap3D';

interface GlobalKnowledgeMapViewProps {
  inventions: Invention[];
  ideas: IdeaRecord[];
  research: ResearchEntry[];
}

const ALL_CATEGORIES: KnowledgeNodeCategory[] = [
  'Problem',
  'Scientific Concept',
  'Research Source',
  'Technology',
  'Invention Idea',
  'Component',
  'Application',
];

export function GlobalKnowledgeMapView({
  inventions,
  ideas,
  research,
}: GlobalKnowledgeMapViewProps) {
  const [activeCategories, setActiveCategories] = useState<Set<KnowledgeNodeCategory>>(
    () => new Set(ALL_CATEGORIES)
  );
  const [selectedNode, setSelectedNode] = useState<KnowledgeGraphNode | null>(null);
  const [activeTab, setActiveTab] = useState<'network' | 'city'>('network');

  const toggleCategory = (cat: KnowledgeNodeCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        if (next.size > 1) next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Global Knowledge Map &amp; Future City
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore 3D connections across problems, scientific principles, research sources,
            components, and hypothetical real-world deployment environments.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Knowledge spatial view mode"
          className="inline-flex items-center p-1 rounded-lg bg-[#0A1122] border border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'network'}
            onClick={() => setActiveTab('network')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'network'
                ? 'bg-[#0F1E3D] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="w-3.5 h-3.5" aria-hidden="true" />
            <span>3D Knowledge Graph</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'city'}
            onClick={() => setActiveTab('city')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'city'
                ? 'bg-[#0F1E3D] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>3D Future City Applications</span>
          </button>
        </div>
      </div>

      {activeTab === 'network' ? (
        <div className="space-y-5">
          {/* Layer Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {ALL_CATEGORIES.map((cat) => {
              const active = activeCategories.has(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F1E3D] border-cyan-500/40 text-cyan-200'
                      : 'bg-[#0A1122] border-slate-800 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <GlobalKnowledgeMap3D
                inventions={inventions}
                ideas={ideas}
                research={research}
                activeCategories={activeCategories}
                selectedNodeId={selectedNode?.id || null}
                onSelectNode={setSelectedNode}
              />
            </div>

            <aside className="lg:col-span-4 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Node Inspector
              </h2>
              {selectedNode ? (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-violet-300">
                    {selectedNode.category} · {selectedNode.domain}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-50 leading-snug">
                    {selectedNode.label}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {selectedNode.detail}
                  </p>
                  <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                    Context links: {selectedNode.relatedLabels.join(' · ')}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs text-slate-400 leading-relaxed">
                  <p>
                    Click any 3D sphere, cube, or octahedron in the Global Knowledge Map to
                    inspect how workspace Problems, Scientific Principles, Research Sources,
                    Subsystems, and Applications connect.
                  </p>
                  <div className="p-3 rounded-lg bg-[#050914] border border-slate-800/80 space-y-1.5">
                    <div className="font-semibold text-slate-200">Active Workspace Graph</div>
                    <div className="font-mono tabular-nums text-cyan-300">
                      {inventions.length} technologies · {ideas.length} ideas · {research.length}{' '}
                      research records
                    </div>
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-[#0A1122] border border-slate-800/80 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              3D Future City — Hypothetical Deployment Showcase
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select illuminated districts to inspect hypothetical real-world civic and industrial
              applications of workspace invention domains.
            </p>
          </div>
          <FutureCity3D inventions={inventions} heightClassName="h-[400px] sm:h-[460px]" />
        </div>
      )}
    </motion.div>
  );
}
