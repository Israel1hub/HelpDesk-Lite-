import React from 'react';
import {
  Headphones,
  Send,
  ClipboardList,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { EmployeeView } from '../types/ticket';

interface EmployeeShellProps {
  activeEmployeeView: EmployeeView;
  onSelectEmployeeView: (view: EmployeeView) => void;
  myTicketsCount: number;
  userName: string;
  userEmail: string;
  isAdmin: boolean;
  onOpenITConsole?: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

/**
 * Standalone, lightweight layout for the Employee Ticket Portal (/).
 * Intentionally separated from the dark IT Support backend sidebar so employees
 * only see ticket submission and their own private ticket status tracking.
 */
export function EmployeeShell({
  activeEmployeeView,
  onSelectEmployeeView,
  myTicketsCount,
  userName,
  userEmail,
  isAdmin,
  onOpenITConsole,
  onSignOut,
  children,
}: EmployeeShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectEmployeeView('submit')}
            className="flex shrink-0 items-center gap-2.5 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Headphones className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
                HelpDesk Lite
              </span>
              <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                Employee Support
              </span>
            </span>
          </button>

          {/* Simple 2-tab navigation */}
          <nav
            className="hidden items-center gap-1 rounded-lg bg-slate-100 p-1 sm:flex"
            aria-label="Employee portal navigation"
          >
            <button
              type="button"
              onClick={() => onSelectEmployeeView('submit')}
              aria-current={activeEmployeeView === 'submit' ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                activeEmployeeView === 'submit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              New Ticket
            </button>
            <button
              type="button"
              onClick={() => onSelectEmployeeView('my-tickets')}
              aria-current={
                activeEmployeeView === 'my-tickets' ? 'page' : undefined
              }
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                activeEmployeeView === 'my-tickets'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              My Tickets
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {myTicketsCount}
              </span>
            </button>
          </nav>

          {/* Account actions */}
          <div className="flex shrink-0 items-center gap-2.5">
            {isAdmin && onOpenITConsole && (
              <button
                type="button"
                onClick={onOpenITConsole}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">IT Console</span>
              </button>
            )}
            <div className="hidden text-right leading-tight md:block">
              <p className="text-xs font-semibold text-slate-900">{userName}</p>
              <p className="max-w-[160px] truncate text-[11px] text-slate-500">
                {userEmail}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
