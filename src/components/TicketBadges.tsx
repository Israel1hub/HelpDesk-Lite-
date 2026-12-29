import React from 'react';
import {
  KeyRound,
  Laptop,
  Wifi,
  AppWindow,
  ShieldAlert,
  Circle,
  Clock,
  CheckCircle2,
  ArrowDown,
  Minus,
  ArrowUp,
  AlertTriangle,
} from 'lucide-react';
import {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../types/ticket';

export const CATEGORY_ICONS: Record<TicketCategory, React.ElementType> = {
  Password: KeyRound,
  Hardware: Laptop,
  Network: Wifi,
  Software: AppWindow,
  Security: ShieldAlert,
};

const CATEGORY_TEXT_COLORS: Record<TicketCategory, string> = {
  Password: 'text-indigo-700',
  Hardware: 'text-slate-700',
  Network: 'text-sky-700',
  Software: 'text-violet-700',
  Security: 'text-rose-700',
};

const PRIORITY_STYLES: Record<
  TicketPriority,
  { text: string; icon: React.ElementType }
> = {
  Low: { text: 'text-slate-600', icon: ArrowDown },
  Medium: { text: 'text-amber-700', icon: Minus },
  High: { text: 'text-orange-700', icon: ArrowUp },
  Critical: { text: 'text-red-700', icon: AlertTriangle },
};

const STATUS_STYLES: Record<
  TicketStatus,
  { bg: string; text: string; border: string; icon: React.ElementType }
> = {
  'To Do': {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    icon: Circle,
  },
  'In Progress': {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    icon: Clock,
  },
  Resolved: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    icon: CheckCircle2,
  },
};

export function CategoryLabel({ category }: { category: TicketCategory }) {
  const Icon = CATEGORY_ICONS[category] ?? AppWindow;
  const color = CATEGORY_TEXT_COLORS[category] ?? 'text-slate-700';
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${color}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
      {category}
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: TicketPriority }) {
  const config = PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.Medium;
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap ${config.text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {priority}
    </span>
  );
}

export function StatusIndicator({ status }: { status: TicketStatus }) {
  const config = STATUS_STYLES[status] ?? STATUS_STYLES['To Do'];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${config.bg} ${config.text} ${config.border}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {status}
    </span>
  );
}
