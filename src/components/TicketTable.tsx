import { useMemo, useState } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  ArrowUpDown,
  X,
  ArrowRight,
} from 'lucide-react';
import {
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../types/ticket';
import { formatDisplayDateTime } from '../utils/storage';
import { CategoryLabel } from './TicketBadges';
import { EmptyState } from './EmptyState';

export interface TicketFilters {
  search: string;
  category: TicketCategory | 'All';
  priority: TicketPriority | 'All';
  status: TicketStatus | 'All';
}

interface TicketTableProps {
  tickets: Ticket[];
  title?: string;
  subtitle?: string;
  showFilters?: boolean;
  filters?: TicketFilters;
  onFiltersChange?: (next: TicketFilters) => void;
  maxRows?: number;
  onViewAll?: () => void;
  onEditTicket: (ticket: Ticket) => void;
  onDeleteTicket: (ticket: Ticket) => void;
  onStatusChange: (ticketId: string, status: TicketStatus) => void;
  onPriorityChange: (ticketId: string, priority: TicketPriority) => void;
  onCreateTicket: () => void;
  onResetSamples?: () => void;
}

type SortField = 'dateCreated' | 'id' | 'priority';
type SortDirection = 'asc' | 'desc';

const PRIORITY_RANK: Record<TicketPriority, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
};

const DEFAULT_FILTERS: TicketFilters = {
  search: '',
  category: 'All',
  priority: 'All',
  status: 'All',
};

export function TicketTable({
  tickets,
  title = 'Tickets',
  subtitle,
  showFilters = true,
  filters,
  onFiltersChange,
  maxRows,
  onViewAll,
  onEditTicket,
  onDeleteTicket,
  onStatusChange,
  onPriorityChange,
  onCreateTicket,
  onResetSamples,
}: TicketTableProps) {
  const [localFilters, setLocalFilters] =
    useState<TicketFilters>(DEFAULT_FILTERS);
  const [sortField, setSortField] = useState<SortField>('dateCreated');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const activeFilters = filters ?? localFilters;
  const setFilters = (next: TicketFilters) => {
    if (onFiltersChange) {
      onFiltersChange(next);
    } else {
      setLocalFilters(next);
    }
  };

  const hasActiveFilters =
    activeFilters.search.trim() !== '' ||
    activeFilters.category !== 'All' ||
    activeFilters.priority !== 'All' ||
    activeFilters.status !== 'All';

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const query = activeFilters.search.trim().toLowerCase();

    const filtered = tickets.filter((ticket) => {
      if (
        activeFilters.category !== 'All' &&
        ticket.category !== activeFilters.category
      ) {
        return false;
      }
      if (
        activeFilters.priority !== 'All' &&
        ticket.priority !== activeFilters.priority
      ) {
        return false;
      }
      if (
        activeFilters.status !== 'All' &&
        ticket.status !== activeFilters.status
      ) {
        return false;
      }
      if (query) {
        const haystack =
          `${ticket.id} ${ticket.title} ${ticket.description} ${ticket.requester} ${ticket.category}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'dateCreated') {
        if (a.createdAt && b.createdAt) {
          comparison = a.createdAt.localeCompare(b.createdAt);
        } else {
          comparison = a.dateCreated.localeCompare(b.dateCreated);
        }
        if (comparison === 0) {
          comparison = a.id.localeCompare(b.id, undefined, { numeric: true });
        }
      } else if (sortField === 'id') {
        comparison = a.id.localeCompare(b.id, undefined, { numeric: true });
      } else if (sortField === 'priority') {
        comparison = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return maxRows ? sorted.slice(0, maxRows) : sorted;
  }, [tickets, activeFilters, sortField, sortDirection, maxRows]);

  const statusSelectStyle: Record<TicketStatus, string> = {
    'To Do': 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200/70',
    'In Progress':
      'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100/70',
    Resolved:
      'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/70',
  };

  const prioritySelectStyle: Record<TicketPriority, string> = {
    Low: 'text-slate-600 border-slate-200 hover:bg-slate-50',
    Medium: 'text-amber-700 border-amber-200/80 bg-amber-50/40 hover:bg-amber-50',
    High: 'text-orange-700 border-orange-200/80 bg-orange-50/40 hover:bg-orange-50',
    Critical: 'text-red-700 border-red-200/80 bg-red-50/50 hover:bg-red-50',
  };

  if (tickets.length === 0) {
    return (
      <EmptyState
        mode="no-tickets"
        onCreateTicket={onCreateTicket}
        onResetSamples={onResetSamples}
      />
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      {/* Table header & optional controls */}
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>

          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-800 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md px-1"
            >
              View all tickets
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {showFilters && (
          <div className="flex flex-col gap-3">
            {/* Segmented status tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
                role="tablist"
                aria-label="Filter by status"
              >
                {(['All', ...TICKET_STATUSES] as const).map((status) => {
                  const isActive = activeFilters.status === status;
                  const count =
                    status === 'All'
                      ? tickets.length
                      : tickets.filter((t) => t.status === status).length;

                  return (
                    <button
                      key={status}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setFilters({ ...activeFilters, status })}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {status}
                      <span
                        className={`font-mono tabular-nums ${
                          isActive ? 'text-indigo-600' : 'text-slate-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </div>

            {/* Search + Category + Priority dropdowns */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative lg:col-span-2">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={activeFilters.search}
                  onChange={(e) =>
                    setFilters({ ...activeFilters, search: e.target.value })
                  }
                  placeholder="Search by ID, title, or requester..."
                  aria-label="Search tickets"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <select
                value={activeFilters.category}
                onChange={(e) =>
                  setFilters({
                    ...activeFilters,
                    category: e.target.value as TicketCategory | 'All',
                  })
                }
                aria-label="Filter by category"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="All">All Categories</option>
                {TICKET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={activeFilters.priority}
                onChange={(e) =>
                  setFilters({
                    ...activeFilters,
                    priority: e.target.value as TicketPriority | 'All',
                  })
                }
                aria-label="Filter by priority"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="All">All Priorities</option>
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Table body or filtered empty state */}
      {filteredAndSorted.length === 0 ? (
        <div className="p-5">
          <EmptyState
            mode="no-results"
            onClearFilters={() => setFilters(DEFAULT_FILTERS)}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-3 pl-5">
                  <button
                    type="button"
                    onClick={() => handleSort('id')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 whitespace-nowrap"
                  >
                    Ticket ID
                    <ArrowUpDown className="h-3 w-3 opacity-70" />
                  </button>
                </th>
                <th className="px-3 py-3">Title</th>
                <th className="px-3 py-3">Requester</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('priority')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 whitespace-nowrap"
                  >
                    Priority
                    <ArrowUpDown className="h-3 w-3 opacity-70" />
                  </button>
                </th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('dateCreated')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 whitespace-nowrap"
                  >
                    Date Created
                    <ArrowUpDown className="h-3 w-3 opacity-70" />
                  </button>
                </th>
                <th className="py-3 pr-5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredAndSorted.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="group transition-colors hover:bg-slate-50/80"
                >
                  <td className="py-3.5 pr-3 pl-5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditTicket(ticket)}
                      className="font-mono text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                    >
                      {ticket.id}
                    </button>
                  </td>
                  <td className="max-w-[260px] px-3 py-3.5">
                    <button
                      type="button"
                      onClick={() => onEditTicket(ticket)}
                      className="block max-w-full truncate text-left font-medium text-slate-900 transition-colors group-hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                      title={ticket.title}
                    >
                      {ticket.title}
                    </button>
                  </td>
                  <td className="px-3 py-3.5 text-slate-600 whitespace-nowrap">
                    {ticket.requester}
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <CategoryLabel category={ticket.category} />
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <select
                      value={ticket.priority}
                      onChange={(e) =>
                        onPriorityChange(
                          ticket.id,
                          e.target.value as TicketPriority
                        )
                      }
                      aria-label={`Change priority for ${ticket.id}`}
                      className={`cursor-pointer rounded-md border bg-white px-2 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${prioritySelectStyle[ticket.priority]}`}
                    >
                      {TICKET_PRIORITIES.map((priority) => (
                        <option
                          key={priority}
                          value={priority}
                          className="bg-white text-slate-900"
                        >
                          {priority}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <select
                      value={ticket.status}
                      onChange={(e) =>
                        onStatusChange(
                          ticket.id,
                          e.target.value as TicketStatus
                        )
                      }
                      aria-label={`Change status for ${ticket.id}`}
                      className={`cursor-pointer rounded-md border px-2 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${statusSelectStyle[ticket.status]}`}
                    >
                      {TICKET_STATUSES.map((status) => (
                        <option
                          key={status}
                          value={status}
                          className="bg-white text-slate-900"
                        >
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3.5 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {formatDisplayDateTime(
                      ticket.dateCreated,
                      ticket.createdAt
                    )}
                  </td>
                  <td className="py-3.5 pr-5 pl-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEditTicket(ticket)}
                        className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        aria-label={`View or edit ticket ${ticket.id}`}
                        title="View / Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTicket(ticket)}
                        className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                        aria-label={`Delete ticket ${ticket.id}`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Subtle footer count */}
      {filteredAndSorted.length > 0 && (
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span className="tabular-nums">
            Showing {filteredAndSorted.length} of {tickets.length}{' '}
            {tickets.length === 1 ? 'ticket' : 'tickets'}
          </span>
          {maxRows && tickets.length > maxRows && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="font-medium text-indigo-600 hover:text-indigo-800"
            >
              See remaining {tickets.length - maxRows}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
