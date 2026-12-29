import { Inbox, Plus, SearchX, RotateCcw } from 'lucide-react';

interface EmptyStateProps {
  mode: 'no-tickets' | 'no-results';
  onCreateTicket?: () => void;
  onClearFilters?: () => void;
  onResetSamples?: () => void;
}

export function EmptyState({
  mode,
  onCreateTicket,
  onClearFilters,
  onResetSamples,
}: EmptyStateProps) {
  if (mode === 'no-results') {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
          No matching tickets found
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-slate-500">
          Try adjusting your search keywords or clearing the active category,
          priority, and status filters.
        </p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Clear Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
        No support tickets yet
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-slate-500">
        Create your first IT support request to start tracking issues, or load
        the sample tickets to explore the dashboard.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onCreateTicket && (
          <button
            type="button"
            onClick={onCreateTicket}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create First Ticket
          </button>
        )}
        {onResetSamples && (
          <button
            type="button"
            onClick={onResetSamples}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Load Sample Tickets
          </button>
        )}
      </div>
    </div>
  );
}
