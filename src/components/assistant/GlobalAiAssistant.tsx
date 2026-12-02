import { FormEvent, useState } from 'react';
import { Bot, Loader2, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { AssistantMessage, Invention, ModuleId } from '../../types/invention';

interface GlobalAiAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  activeModule: ModuleId;
  selectedInvention: Invention | null;
}

export function GlobalAiAssistant({
  isOpen,
  onClose,
  activeModule,
  selectedInvention,
}: GlobalAiAssistantProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'assist-welcome',
      role: 'assistant',
      text: 'Hello! I am your PROJECT INVENTION OS R&D Copilot. Ask me to critique a subsystem, brainstorm failure modes, suggest materials, or outline a first bench test.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const sendMessage = async (textToSend?: string) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || loading) return;

    const userMsg: AssistantMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toISOString(),
      moduleContext: activeModule,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: nextHistory.slice(-6),
          activeModule,
          selectedInvention: selectedInvention
            ? {
                code: selectedInvention.code,
                title: selectedInvention.title,
                domain: selectedInvention.domain,
                stage: selectedInvention.stage,
                problemStatement: selectedInvention.problemStatement,
                coreMechanism: selectedInvention.coreMechanism,
              }
            : null,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      const failed = !resp.ok || !data?.reply;
      setMessages((prev) => [
        ...prev,
        {
          id: `ast-${Date.now()}`,
          role: 'assistant',
          text:
            !failed
              ? data.reply
              : data?.error || 'Unable to generate a response right now.',
          timestamp: new Date().toISOString(),
          moduleContext: activeModule,
          isError: failed,
          retryText: failed ? clean : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ast-err-${Date.now()}`,
          role: 'assistant',
          text: 'Network error while reaching the AI Assistant endpoint.',
          timestamp: new Date().toISOString(),
          isError: true,
          retryText: clean,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const quickPrompts = [
    'What is the highest technical risk in the active project?',
    'Suggest a low-cost first benchtop validation experiment.',
    'How could we improve durability or reduce BOM cost?',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global AI Invention Assistant"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative w-full max-w-md bg-[#0A1122] border-l border-slate-800 h-full flex flex-col z-10 shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#0F1E3D] border border-cyan-500/35 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-semibold text-slate-100">
                Global AI Copilot
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {selectedInvention ? `${selectedInvention.code} · ` : ''}
                {activeModule}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI assistant"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2 border-b border-slate-800/70 bg-[#050914] text-[11px] text-amber-300">
          AI suggestions are unverified technical guidance; validate experimentally.
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`p-3.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'ml-8 bg-blue-600/25 border border-blue-500/35 text-slate-100'
                  : m.isError
                  ? 'mr-6 bg-red-950/40 border border-red-500/40 text-red-200'
                  : 'mr-6 bg-[#050914] border border-slate-800 text-slate-200'
              }`}
            >
              <div>{m.text}</div>
              {m.isError && m.retryText && (
                <button
                  type="button"
                  onClick={() => sendMessage(m.retryText)}
                  disabled={loading}
                  className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-400/40 bg-red-900/40 hover:bg-red-800/50 text-[11px] font-medium text-red-100 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          ))}

          {loading && (
            <div className="mr-6 p-3.5 rounded-xl bg-[#050914] border border-slate-800 flex items-center gap-2 text-xs text-cyan-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing workspace context...</span>
            </div>
          )}
        </div>

        {/* Quick prompts */}
        <div className="px-4 py-2 border-t border-slate-800/70 flex flex-wrap gap-1.5">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => sendMessage(qp)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#050914] border border-slate-800 hover:border-cyan-500/40 text-[11px] text-slate-300 hover:text-cyan-300 text-left cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-violet-400 shrink-0" />
              <span className="truncate max-w-[260px]">{qp}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-800 flex gap-2 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask R&D Copilot anything..."
            className="flex-1 px-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
