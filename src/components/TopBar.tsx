import { Menu, Plus, Download, LogOut, ExternalLink } from 'lucide-react';
import { AppView } from '../types/ticket';

interface TopBarProps {
  activeView: AppView;
  onOpenMobileMenu: () => void;
  onOpenCreate: () => void;
  onOpenEmployeePortal: () => void;
  onExportCSV: () => void;
  onSignOut: () => void;
  canExport: boolean;
}

const IT_VIEW_META: Record<AppView, { title: string; breadcrumb: string }> = {
  dashboard: {
    title: 'Dashboard',
    breadcrumb: 'IT Support',
  },
  tickets: {
    title: 'All Tickets',
    breadcrumb: 'IT Support Queue',
  },
  categories: {
    title: 'Categories',
    breadcrumb: 'Issue Directory',
  },
  employees: {
    title: 'Employees',
    breadcrumb: 'Verified Directory',
  },
  agents: {
    title: 'IT Agents',
    breadcrumb: 'Authorized Emails',
  },
};

/**
 * Pure IT Support Backend TopBar (/it).
 * Never rendered for employees.
 */
export function TopBar({
  activeView,
  onOpenMobileMenu,
  onOpenCreate,
  onOpenEmployeePortal,
  onExportCSV,
  onSignOut,
  canExport,
}: TopBarProps) {
  const meta = IT_VIEW_META[activeView];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
            {meta.breadcrumb}
          </span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-display text-base font-semibold text-slate-900 whitespace-nowrap">
            {meta.title}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenEmployeePortal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 sm:text-sm whitespace-nowrap"
        >
          <ExternalLink
            className="h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Employee Portal</span>
          <span className="sm:hidden">Employee</span>
        </button>

        <button
          type="button"
          onClick={onExportCSV}
          disabled={!canExport}
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex whitespace-nowrap"
        >
          <Download
            className="h-4 w-4 shrink-0 text-slate-500"
            aria-hidden="true"
          />
          Export CSV
        </button>

        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Create Ticket</span>
          <span className="sm:hidden">New</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap sm:text-sm"
        >
          <LogOut
            className="h-3.5 w-3.5 shrink-0 text-slate-500"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
