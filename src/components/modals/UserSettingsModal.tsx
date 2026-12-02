import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Check, Download, Upload, User, X } from 'lucide-react';
import { UserProfileSettings, WorkspaceState } from '../../types/invention';

interface UserSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfileSettings;
  onSaveProfile: (profile: UserProfileSettings) => void;
  workspace: WorkspaceState;
  onRestoreWorkspace: (nextState: WorkspaceState) => void;
  onReopenOnboarding: () => void;
}

export function UserSettingsModal({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
  workspace,
  onRestoreWorkspace,
  onReopenOnboarding,
}: UserSettingsModalProps) {
  const [draft, setDraft] = useState<UserProfileSettings>(profile);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setDraft(profile);
    setImportMessage(null);
    setSavedFlag(false);
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...draft,
      displayName: draft.displayName.trim() || 'Dr. Elena Vance',
      roleTitle: draft.roleTitle.trim() || 'Principal Systems Inventor',
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1500);
  };

  const handleExportWorkspace = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'PROJECT INVENTION OS',
        workspace,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `project-invention-os-backup.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportWorkspace = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { workspace?: Partial<WorkspaceState> } & Partial<WorkspaceState>;
      const candidate = parsed.workspace || parsed;
      if (
        Array.isArray(candidate.inventions) &&
        Array.isArray(candidate.ideas) &&
        Array.isArray(candidate.research)
      ) {
        onRestoreWorkspace({
          inventions: candidate.inventions,
          ideas: candidate.ideas,
          research: candidate.research,
        });
        setImportMessage('Workspace backup restored cleanly.');
      } else {
        setImportMessage('Invalid backup file: missing inventions, ideas, or research arrays.');
      }
    } catch {
      setImportMessage('Unable to parse JSON backup file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0A1122] border border-slate-800 shadow-2xl overflow-hidden z-10">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-400" />
            <h2 id="settings-modal-title" className="font-display text-base font-semibold text-slate-50">
              Profile, Settings &amp; Workspace Backup
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Lead Inventor Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={draft.displayName}
                  onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="prof-role" className="block text-xs font-medium text-slate-300 mb-1">
                  Role Title
                </label>
                <input
                  id="prof-role"
                  type="text"
                  value={draft.roleTitle}
                  onChange={(e) => setDraft({ ...draft, roleTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-org" className="block text-xs font-medium text-slate-300 mb-1">
                  Lab / Organization
                </label>
                <input
                  id="prof-org"
                  type="text"
                  value={draft.organization}
                  onChange={(e) => setDraft({ ...draft, organization: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="prof-domain" className="block text-xs font-medium text-slate-300 mb-1">
                  Primary Focus Domain
                </label>
                <input
                  id="prof-domain"
                  type="text"
                  value={draft.preferredDomain}
                  onChange={(e) => setDraft({ ...draft, preferredDomain: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReopenOnboarding();
                }}
                className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Replay Quick-Start Lab Tour
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
              >
                {savedFlag && <Check className="w-3.5 h-3.5" />}
                <span>{savedFlag ? 'Profile Saved' : 'Save Profile'}</span>
              </button>
            </div>
          </form>

          <div className="pt-5 border-t border-slate-800/80 space-y-3">
            <div className="text-xs font-semibold text-slate-200">
              Workspace Backup &amp; Restore
            </div>
            <p className="text-xs text-slate-400">
              Export all saved inventions, research notes, prototype plans, and reports as a JSON
              backup or restore from a previous archive.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportWorkspace}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Backup (.JSON)</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Restore Backup (.JSON)</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportWorkspace}
                  className="hidden"
                />
              </label>
            </div>

            {importMessage && (
              <div className="text-xs text-cyan-300 pt-1">{importMessage}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
