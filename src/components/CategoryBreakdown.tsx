import {
  Ticket,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TicketCategory,
  TicketPriority,
} from '../types/ticket';
import { CATEGORY_ICONS } from './TicketBadges';

interface CategoryBreakdownProps {
  tickets: Ticket[];
  onSelectCategory: (category: TicketCategory) => void;
  onSelectPriority: (priority: TicketPriority) => void;
}

const PRIORITY_BAR_COLOR: Record<TicketPriority, string> = {
  Critical: 'bg-red-500',
  High: 'bg-orange-500',
  Medium: 'bg-amber-500',
  Low: 'bg-slate-400',
};

export function CategoryBreakdown({
  tickets,
  onSelectCategory,
  onSelectPriority,
}: CategoryBreakdownProps) {
  const total = tickets.length || 1;

  return (
    <section
      className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      aria-label="Category and priority breakdown"
    >
      {/* Category distribution */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Tickets by Category
          </h2>
          <span className="text-xs text-slate-500">
            Click a category to filter
          </span>
        </div>

        <div className="space-y-3">
          {TICKET_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category];
            const count = tickets.filter((t) => t.category === category).length;
            const activeCount = tickets.filter(
              (t) => t.category === category && t.status !== 'Resolved'
            ).length;
            const pct = tickets.length > 0 ? Math.round((count / total) * 100) : 0;

            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className="group block w-full rounded-lg p-1.5 -mx-1.5 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-700 group-hover:text-indigo-700">
                    <Icon
                      className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-600"
                      aria-hidden="true"
                    />
                    {category}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span className="hidden sm:inline">
                      {activeCount} active
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {count}
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Priority distribution */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            By Priority
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Distribution across urgency levels
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {[...TICKET_PRIORITIES].reverse().map((priority) => {
            const count = tickets.filter((t) => t.priority === priority).length;
            const pct = tickets.length > 0 ? Math.round((count / total) * 100) : 0;

            return (
              <button
                key={priority}
                type="button"
                onClick={() => onSelectPriority(priority)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-slate-50 px-2 -mx-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${PRIORITY_BAR_COLOR[priority]}`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    {priority}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 tabular-nums">
                  <span className="text-xs text-slate-500">{pct}%</span>
                  <span className="w-6 text-right font-mono text-sm font-semibold text-slate-900">
                    {count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
