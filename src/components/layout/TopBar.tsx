import { useState } from 'react';
import { Bell, Bot, HelpCircle, Menu, Plus, Search, Settings } from 'lucide-react';
import { ModuleId, WorkspaceNotification } from '../../types/invention';
import { SIDEBAR_MODULES } from './Sidebar';

interface TopBarProps {
  activeModule: ModuleId;
  onOpenMobileMenu: () => void;
  onOpenCreateModal: () => void;
  onOpenSearch: () => void;
  onOpenAssistant: () => void;
  onOpenSettings: () => void;
  onOpenOnboarding: () => void;
  notifications: WorkspaceNotification[];
  onMarkAllNotificationsRead: () => void;
  onSelectModule: (moduleId: ModuleId) => void;
}

export function TopBar({
  activeModule,
  onOpenMobileMenu,
  onOpenCreateModal,
  onOpenSearch,
  onOpenAssistant,
  onOpenSettings,
  onOpenOnboarding,
  notifications,
  onMarkAllNotificationsRead,
  onSelectModule,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);

  const activeItem = SIDEBAR_MODULES.find((m) => m.id === activeModule);
  const moduleLabel = activeItem ? activeItem.label : 'Dashboard';
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="no-print sticky top-0 z-10 h-16 px-4 sm:px-6 lg:px-8 bg-[#050914]/92 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between gap-3">
      {/* Left: Mobile Menu Trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
            Workspace
          </span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-slate-100 truncate">
            {moduleLabel}
          </span>
        </nav>
      </div>

      {/* Right: Global Controls & Primary CTA */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Global Search (Ctrl+K)"
          title="Global Search (Ctrl+K)"
          className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0A1122] hover:border-cyan-500/40 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
          <span>Search</span>
          <span className="font-mono text-[10px] text-slate-500">Ctrl+K</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Open global search"
          className="sm:hidden p-2 rounded-lg border border-slate-800 bg-[#0A1122] text-slate-300 hover:text-cyan-300 cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Workspace notifications"
            title="Notifications"
            className="relative p-2 rounded-lg border border-slate-800 bg-[#0A1122] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cyan-500 text-[#050914] font-mono text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setNotifOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#0A1122] border border-slate-800 shadow-2xl z-30 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">
                    Lab Activity &amp; Alerts
                  </span>
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-slate-800/70 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (n.moduleId) onSelectModule(n.moduleId);
                        setNotifOpen(false);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-[#0F1E3D]/60 transition-colors cursor-pointer space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-medium ${
                            n.read ? 'text-slate-300' : 'text-cyan-300'
                          }`}
                        >
                          {n.title}
                        </span>
                        <span className="text-[10px] text-slate-500">{n.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{n.detail}</p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenOnboarding}
          aria-label="Workspace quick-start guide"
          title="Quick-Start Tour"
          className="hidden md:inline-flex p-2 rounded-lg border border-slate-800 bg-[#0A1122] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Profile and workspace backup settings"
          title="Profile & Settings"
          className="hidden md:inline-flex p-2 rounded-lg border border-slate-800 bg-[#0A1122] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenAssistant}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-violet-500/40 bg-[#131736] hover:bg-violet-600 text-violet-200 hover:text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">AI Copilot</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">Create New Invention</span>
          <span className="md:hidden">New</span>
        </button>
      </div>
    </header>
  );
}
