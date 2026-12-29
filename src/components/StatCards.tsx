import {
  Ticket as TicketIcon,
  CircleDot,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { Ticket, TicketStatus } from '../types/ticket';

interface StatCardsProps {
  tickets: Ticket[];
  onFilterByStatus: (status: TicketStatus | 'All') => void;
}

export function StatCards({ tickets, onFilterByStatus }: StatCardsProps) {
  const total = tickets.length;
  const openCount = tickets.filter((t) => t.status === 'To Do').length;
  const inProgressCount = tickets.filter(
    (t) => t.status === 'In Progress'
  ).length;
  const resolvedCount = tickets.filter((t) => t.status === 'Resolved').length;

  const cards = [
    {
      label: 'Total Tickets',
      value: total,
      helper: 'All logged requests',
      icon: TicketIcon,
      iconBg: 'bg-slate-100',
      iconColor: 'text-slate-700',
      status: 'All' as const,
    },
    {
      label: 'To Do',
      value: openCount,
      helper: 'Awaiting IT review',
      icon: CircleDot,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      status: 'To Do' as const,
    },
    {
      label: 'In Progress',
      value: inProgressCount,
      helper: 'Currently being worked on',
      icon: Clock,
      iconBg: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      status: 'In Progress' as const,
    },
    {
      label: 'Resolved',
      value: resolvedCount,
      helper:
        total > 0
          ? `${Math.round((resolvedCount / total) * 100)}% completion rate`
          : 'No tickets yet',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      status: 'Resolved' as const,
    },
  ];

  return (
    <section
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Ticket statistics"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.label}
            type="button"
            onClick={() => onFilterByStatus(card.status)}
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-all duration-150 hover:border-indigo-300 hover:shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-medium text-slate-600">
                {card.label}
              </span>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.iconBg} ${card.iconColor} transition-colors group-hover:bg-indigo-50 group-hover:text-indigo-600`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>

            <div className="mt-4">
              <p className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.helper}</p>
            </div>
          </button>
        );
      })}
    </section>
  );
}
