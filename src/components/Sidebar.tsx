import React from 'react';
import {
  LayoutDashboard,
  Ticket as TicketIcon,
  FolderKanban,
  Plus,
  X,
  Headphones,
  RotateCcw,
  Users,
  KeyRound,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { AppView } from '../types/ticket';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenCreate: () => void;
  onOpenEmployeePortal: () => void;
  openCount: number;
  totalCount: number;
  activeEmployeesCount: number;
  activeAgentsCount: number;
  userEmail: string;
  activeAgentLabel?: string;
  onSignOut: () => void;
  onLoadSamples: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const IT_NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tickets', label: 'All Tickets', icon: TicketIcon },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'agents', label: 'IT Agents', icon: KeyRound },
];

/**
 * Pure IT Support Backend Sidebar (/it).
 * Never rendered for employees.
 */
export function Sidebar({
  activeView,
  onSelectView,
  onOpenCreate,
  onOpenEmployeePortal,
  openCount,
  totalCount,
  activeEmployeesCount,
  activeAgentsCount,
  userEmail,
  activeAgentLabel,
  onSignOut,
  onLoadSamples,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleITNavClick = (view: AppView) => {
    onSelectView(view);
    onCloseMobile();
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-slate-100 transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="IT Console navigation"
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <button
            type="button"
            onClick={() => handleITNavClick('dashboard')}
            className="flex items-center gap-2.5 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500 text-white shadow-xs">
              <Headphones className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
                HelpDesk Lite
              </span>
              <span className="text-[11px] font-medium tracking-wide text-slate-400 whitespace-nowrap">
                IT Support Console
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Primary CTA */}
        <div className="px-4 pt-4 pb-1">
          <button
            type="button"
            onClick={() => {
              onOpenCreate();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            New Ticket
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 px-3 py-3" aria-label="IT views">
          {IT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const count =
              item.id === 'tickets'
                ? totalCount
                : item.id === 'employees'
                  ? activeEmployeesCount
                  : item.id === 'agents'
                    ? activeAgentsCount
                    : item.id === 'dashboard' && openCount > 0
                      ? openCount
                      : undefined;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleITNavClick(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium tracking-wide transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-indigo-400' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                {count !== undefined && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive
                        ? 'font-semibold text-indigo-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom verified IT admin utility */}
        <div className="border-t border-slate-800/80 p-4">
          <p className="truncate rounded-md bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-200">
            {activeAgentLabel || userEmail}
          </p>
          <p className="mt-1.5 truncate text-[11px] text-slate-400">
            {userEmail}
          </p>

          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={() => {
                onOpenEmployeePortal();
                onCloseMobile();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Employee Portal
            </button>
            <button
              type="button"
              onClick={() => {
                onLoadSamples();
                onCloseMobile();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Load Sample Data
            </button>
            <button
              type="button"
              onClick={() => {
                onSignOut();
                onCloseMobile();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
