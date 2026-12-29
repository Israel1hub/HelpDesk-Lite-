import React, { useEffect, useMemo, useState } from 'react';
import {
  Send,
  Search,
  Eye,
  X,
  CheckCircle2,
  ArrowRight,
  Lock,
  Circle,
  Clock,
  UserCheck,
} from 'lucide-react';
import {
  EmployeeRecord,
  EmployeeView,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../types/ticket';
import { formatDisplayDateTime } from '../utils/storage';
import { CategoryLabel, PriorityLabel, StatusIndicator } from './TicketBadges';

export interface EmployeeTicketSubmission {
  requester: string;
  requesterEmail: string;
  employeeId: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

interface EmployeePortalProps {
  tickets: Ticket[];
  verifiedEmployee: EmployeeRecord;
  activeEmployeeView: EmployeeView;
  onChangeEmployeeView: (view: EmployeeView) => void;
  onSubmitTicket: (submission: EmployeeTicketSubmission) => Promise<Ticket>;
}

interface FormErrors {
  title?: string;
  category?: string;
  description?: string;
}

const WORKFLOW_STEPS: {
  status: TicketStatus;
  label: string;
  description: string;
  icon: React.ElementType;
}[] = [
  {
    status: 'To Do',
    label: 'To Do',
    description: 'Received in queue',
    icon: Circle,
  },
  {
    status: 'In Progress',
    label: 'In Progress',
    description: 'IT reviewing issue',
    icon: Clock,
  },
  {
    status: 'Resolved',
    label: 'Resolved',
    description: 'Issue completed',
    icon: CheckCircle2,
  },
];

export function EmployeePortal({
  tickets,
  verifiedEmployee,
  activeEmployeeView,
  onChangeEmployeeView,
  onSubmitTicket,
}: EmployeePortalProps) {
  // Submission form state (no Status field — always defaults to "To Do")
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TicketCategory | ''>('');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [lastCreated, setLastCreated] = useState<Ticket | null>(null);

  // Filter state for read-only My Tickets list
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'All'>('All');

  // Read-only detail modal state
  const [viewingTicketId, setViewingTicketId] = useState<string | null>(null);

  // Tickets are already strictly scoped by Firestore rules to this verified email
  const myTickets = tickets;

  const liveViewingTicket = useMemo(() => {
    if (!viewingTicketId) return null;
    return myTickets.find((t) => t.id === viewingTicketId) ?? null;
  }, [myTickets, viewingTicketId]);

  useEffect(() => {
    setViewingTicketId(null);
    setLastCreated(null);
    setSearchQuery('');
    setStatusFilter('All');
    setErrors({});
  }, [verifiedEmployee.id]);

  // Close read-only modal on Escape
  useEffect(() => {
    if (!viewingTicketId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setViewingTicketId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingTicketId]);

  const sortTicketsNewestFirst = (list: Ticket[]) =>
    [...list].sort((a, b) => {
      if (a.createdAt && b.createdAt) {
        return b.createdAt.localeCompare(a.createdAt);
      }
      const dateDiff = b.dateCreated.localeCompare(a.dateCreated);
      if (dateDiff !== 0) return dateDiff;
      return b.id.localeCompare(a.id, undefined, { numeric: true });
    });

  // Filtered list of ONLY this employee's own tickets
  const filteredMyTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matches = myTickets.filter((ticket) => {
      if (statusFilter !== 'All' && ticket.status !== statusFilter) {
        return false;
      }
      if (query) {
        const haystack =
          `${ticket.id} ${ticket.title} ${ticket.description} ${ticket.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
    return sortTicketsNewestFirst(matches);
  }, [myTickets, statusFilter, searchQuery]);

  const recentMySubmissions = useMemo(
    () => sortTicketsNewestFirst(myTickets).slice(0, 5),
    [myTickets]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' || statusFilter !== 'All';

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (title.trim().length < 3) {
      nextErrors.title = 'Please enter a ticket title (at least 3 characters).';
    }
    if (!category) {
      nextErrors.category = 'Please choose an issue category.';
    }
    if (description.trim().length < 10) {
      nextErrors.description =
        'Please describe the problem in at least 10 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate() || !category) return;

    setSubmitting(true);
    try {
      const created = await onSubmitTicket({
        requester: verifiedEmployee.name,
        requesterEmail: verifiedEmployee.email.toLowerCase(),
        employeeId: verifiedEmployee.id,
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
      });

      setLastCreated(created);
      setTitle('');
      setDescription('');
      setCategory('');
      setPriority('Medium');
      setErrors({});
    } finally {
      setSubmitting(false);
    }
  };

  const getStepIndex = (status: TicketStatus) =>
    WORKFLOW_STEPS.findIndex((step) => step.status === status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {activeEmployeeView === 'submit'
              ? 'Submit a Support Ticket'
              : 'My Tickets'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {activeEmployeeView === 'submit'
              ? 'Report a technical issue below. Only you and IT Support can see your submitted requests.'
              : 'Track resolution progress for tickets submitted under your name.'}
          </p>
        </div>

        {/* Mobile-only sub-view switcher (desktop uses the top bar nav) */}
        <div
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-slate-200/70 p-1 sm:hidden"
          role="tablist"
          aria-label="Employee portal sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeEmployeeView === 'submit'}
            onClick={() => onChangeEmployeeView('submit')}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              activeEmployeeView === 'submit'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Submit a Ticket
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeEmployeeView === 'my-tickets'}
            onClick={() => onChangeEmployeeView('my-tickets')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              activeEmployeeView === 'my-tickets'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Tickets
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {myTickets.length}
            </span>
          </button>
        </div>
      </div>

      {/* Verified Employee Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
          <UserCheck
            className="h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>
            Verified:{' '}
            <strong className="font-semibold text-slate-900">
              {verifiedEmployee.name}
            </strong>
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            ({verifiedEmployee.id})
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span>{verifiedEmployee.department}</span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span>Only your own tickets are visible here.</span>
        </div>

        <div className="flex items-center gap-2 text-slate-500">
          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>Private to {verifiedEmployee.email}</span>
        </div>
      </div>

      {activeEmployeeView === 'submit' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Submission Form Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
            <div className="mb-5 border-b border-slate-100 pb-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Report a Technical Problem
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                A unique ticket ID, date &amp; time, and initial status
                (&ldquo;To Do&rdquo;) are assigned automatically.
              </p>
            </div>

            {lastCreated && (
              <div
                className="mb-5 flex flex-col justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center"
                role="status"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-medium text-emerald-900">
                      Ticket{' '}
                      <span className="font-mono font-semibold">
                        {lastCreated.id}
                      </span>{' '}
                      submitted
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-800/80">
                      Logged at{' '}
                      {formatDisplayDateTime(
                        lastCreated.dateCreated,
                        lastCreated.createdAt
                      )}{' '}
                      with status &ldquo;To Do&rdquo;.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('All');
                    setSearchQuery('');
                    onChangeEmployeeView('my-tickets');
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100/50 whitespace-nowrap"
                >
                  Open My Tickets
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="emp-name-locked"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Requester Name
                </label>
                <input
                  id="emp-name-locked"
                  type="text"
                  value={`${verifiedEmployee.name} (${verifiedEmployee.id})`}
                  readOnly
                  className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-title"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Ticket Title <span className="text-red-500">*</span>
                </label>
                <input
                  id="emp-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errors.title)
                      setErrors({ ...errors, title: undefined });
                  }}
                  placeholder="e.g. Laptop cannot connect to office Wi-Fi"
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.title
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                />
                {errors.title && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="emp-category"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="emp-category"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value as TicketCategory | '');
                      if (errors.category)
                        setErrors({ ...errors, category: undefined });
                    }}
                    className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                      category ? 'text-slate-900' : 'text-slate-400'
                    } ${
                      errors.category
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                        : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                  >
                    <option value="">Select a category...</option>
                    {TICKET_CATEGORIES.map((cat) => (
                      <option
                        key={cat}
                        value={cat}
                        className="text-slate-900"
                      >
                        {cat}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="emp-priority"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Priority{' '}
                    <span className="font-normal text-slate-400">
                      (optional)
                    </span>
                  </label>
                  <select
                    id="emp-priority"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as TicketPriority)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {TICKET_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">
                    Indicates urgency. Defaults to Medium; IT may adjust it.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="emp-description"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="emp-description"
                  rows={5}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (errors.description)
                      setErrors({ ...errors, description: undefined });
                  }}
                  placeholder="Describe what happened, any error messages shown, and what you have already tried..."
                  className={`w-full resize-y rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.description
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                />
                {errors.description && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Status is automatically set to &ldquo;To Do&rdquo;
                </span>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </section>

          {/* Read-only Recent Submissions — ONLY this employee's tickets */}
          <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Your Recent Tickets
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Private status updates for {verifiedEmployee.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangeEmployeeView('my-tickets')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
              >
                My Tickets
              </button>
            </div>

            {recentMySubmissions.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">
                  You have no tickets yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tickets you submit will appear here so you can track their
                  status privately.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentMySubmissions.map((ticket) => (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => setViewingTicketId(ticket.id)}
                      className="flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums">
                          {ticket.id}
                        </span>
                        <StatusIndicator status={ticket.status} />
                      </div>
                      <p className="line-clamp-1 text-sm font-medium text-slate-900">
                        {ticket.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span>{ticket.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ticket.priority}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDisplayDateTime(
                            ticket.dateCreated,
                            ticket.createdAt
                          )}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Read-only quick counts — strictly this employee's tickets */}
          <section
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
            aria-label="My tickets summary"
          >
            {[
              { label: 'My Total', value: myTickets.length },
              {
                label: 'To Do',
                value: myTickets.filter((t) => t.status === 'To Do').length,
              },
              {
                label: 'In Progress',
                value: myTickets.filter((t) => t.status === 'In Progress')
                  .length,
              },
              {
                label: 'Resolved',
                value: myTickets.filter((t) => t.status === 'Resolved').length,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs"
              >
                <p className="text-xs font-medium text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </section>

          {/* Read-only My Tickets table — ZERO other employees' tickets */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    My Tickets
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Showing only requests submitted by {verifiedEmployee.name}.
                    Read-only view.
                  </p>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('All');
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="relative sm:col-span-2">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search your tickets by ID, title, or issue..."
                    aria-label="Search my tickets"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as TicketStatus | 'All')
                  }
                  aria-label="Filter by status"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="All">All Statuses</option>
                  {TICKET_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {myTickets.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="font-display text-base font-semibold text-slate-900">
                  No tickets submitted under {verifiedEmployee.name}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Submit a support request and track its status here privately.
                </p>
                <button
                  type="button"
                  onClick={() => onChangeEmployeeView('submit')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Submit a Ticket
                </button>
              </div>
            ) : filteredMyTickets.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="font-display text-base font-semibold text-slate-900">
                  No matching tickets found
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing your search or status filter.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <th className="py-3 pr-3 pl-5">Ticket ID</th>
                      <th className="px-3 py-3">Title</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Priority</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Created</th>
                      <th className="py-3 pr-5 pl-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredMyTickets.map((ticket) => (
                      <tr
                        key={ticket.id}
                        className="group transition-colors hover:bg-slate-50/80"
                      >
                        <td className="py-3.5 pr-3 pl-5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewingTicketId(ticket.id)}
                            className="font-mono text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline tabular-nums"
                          >
                            {ticket.id}
                          </button>
                        </td>
                        <td className="max-w-[280px] px-3 py-3.5">
                          <button
                            type="button"
                            onClick={() => setViewingTicketId(ticket.id)}
                            className="block max-w-full truncate text-left font-medium text-slate-900 group-hover:text-indigo-700"
                            title={ticket.title}
                          >
                            {ticket.title}
                          </button>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <CategoryLabel category={ticket.category} />
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <PriorityLabel priority={ticket.priority} />
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <StatusIndicator status={ticket.status} />
                        </td>
                        <td className="px-3 py-3.5 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                          {formatDisplayDateTime(
                            ticket.dateCreated,
                            ticket.createdAt
                          )}
                        </td>
                        <td className="py-3.5 pr-5 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewingTicketId(ticket.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-indigo-700"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Showing {filteredMyTickets.length} of {myTickets.length} of your{' '}
                {myTickets.length === 1 ? 'ticket' : 'tickets'}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Private · Read-only
              </span>
            </div>
          </section>
        </div>
      )}

      {/* Read-only Ticket Details Modal with live 3-step workflow tracker */}
      {liveViewingTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="readonly-ticket-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingTicketId(null);
          }}
        >
          <div className="animate-modal-in flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums">
                    {liveViewingTicket.id}
                  </span>
                  <StatusIndicator status={liveViewingTicket.status} />
                </div>
                <h2
                  id="readonly-ticket-title"
                  className="mt-1.5 font-display text-lg font-semibold text-slate-900"
                >
                  {liveViewingTicket.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingTicketId(null)}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto px-6 py-5 text-sm">
              {/* Workflow progress indicator */}
              <div>
                <p className="mb-2.5 text-xs font-medium text-slate-500">
                  Resolution progress
                </p>
                <ol className="grid grid-cols-3 gap-2">
                  {WORKFLOW_STEPS.map((step, index) => {
                    const currentIdx = getStepIndex(liveViewingTicket.status);
                    const isCompleted = index <= currentIdx;
                    const isCurrent = index === currentIdx;
                    const Icon = step.icon;

                    return (
                      <li
                        key={step.status}
                        className={`rounded-lg border px-2.5 py-2 text-center transition-colors ${
                          isCurrent
                            ? 'border-indigo-300 bg-indigo-50/70 text-indigo-800'
                            : isCompleted
                              ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                              : 'border-slate-200 bg-slate-50/60 text-slate-400'
                        }`}
                      >
                        <Icon
                          className="mx-auto h-4 w-4"
                          aria-hidden="true"
                        />
                        <p className="mt-1 text-xs font-semibold">
                          {step.label}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {step.description}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Requester</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {liveViewingTicket.requester}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Created</p>
                  <p className="mt-0.5 font-mono text-xs font-medium text-slate-900 tabular-nums">
                    {formatDisplayDateTime(
                      liveViewingTicket.dateCreated,
                      liveViewingTicket.createdAt
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Category</p>
                  <div className="mt-0.5">
                    <CategoryLabel category={liveViewingTicket.category} />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Priority (urgency)
                  </p>
                  <div className="mt-0.5">
                    <PriorityLabel priority={liveViewingTicket.priority} />
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500">
                  Problem Description
                </p>
                <p className="whitespace-pre-line leading-relaxed text-slate-700">
                  {liveViewingTicket.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Only IT Support can update status or delete tickets.
              </span>
              <button
                type="button"
                onClick={() => setViewingTicketId(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
