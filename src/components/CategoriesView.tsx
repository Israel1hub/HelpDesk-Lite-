import { ArrowRight } from 'lucide-react';
import {
  Ticket,
  TicketCategory,
  TICKET_CATEGORIES,
  CATEGORY_DESCRIPTIONS,
} from '../types/ticket';
import { CATEGORY_ICONS } from './TicketBadges';

interface CategoriesViewProps {
  tickets: Ticket[];
  onSelectCategory: (category: TicketCategory) => void;
}

export function CategoriesView({
  tickets,
  onSelectCategory,
}: CategoriesViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Support Categories
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse IT requests organised by issue type. Select any category to
          filter the ticket queue.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {TICKET_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category];
          const categoryTickets = tickets.filter(
            (t) => t.category === category
          );
          const toDoCount = categoryTickets.filter(
            (t) => t.status === 'To Do'
          ).length;
          const inProgressCount = categoryTickets.filter(
            (t) => t.status === 'In Progress'
          ).length;
          const resolvedCount = categoryTickets.filter(
            (t) => t.status === 'Resolved'
          ).length;

          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-all duration-150 hover:border-indigo-300 hover:shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {categoryTickets.length}
                  </span>
                </div>

                <h2 className="mt-4 font-display text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                  {category}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  {CATEGORY_DESCRIPTIONS[category]}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                <div className="flex items-center gap-2 text-slate-500 tabular-nums">
                  <span>{toDoCount} to do</span>
                  <span aria-hidden="true">·</span>
                  <span>{inProgressCount} in progress</span>
                  <span aria-hidden="true">·</span>
                  <span>{resolvedCount} resolved</span>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600"
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
