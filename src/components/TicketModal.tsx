import React, { useEffect, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import {
  Ticket,
  TicketCategory,
  TicketFormData,
  TicketPriority,
  TicketStatus,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../types/ticket';
import { getTodayISO } from '../utils/storage';

interface TicketModalProps {
  isOpen: boolean;
  editingTicket: Ticket | null;
  onClose: () => void;
  onSave: (data: TicketFormData, existingId?: string) => void;
  onRequestDelete?: (ticket: Ticket) => void;
}

interface FormErrors {
  title?: string;
  description?: string;
  requester?: string;
  dateCreated?: string;
}

export function TicketModal({
  isOpen,
  editingTicket,
  onClose,
  onSave,
  onRequestDelete,
}: TicketModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Software');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [status, setStatus] = useState<TicketStatus>('To Do');
  const [requester, setRequester] = useState('');
  const [dateCreated, setDateCreated] = useState(getTodayISO());
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingTicket) {
      setTitle(editingTicket.title);
      setDescription(editingTicket.description);
      setCategory(editingTicket.category);
      setPriority(editingTicket.priority);
      setStatus(editingTicket.status);
      setRequester(editingTicket.requester);
      setDateCreated(editingTicket.dateCreated);
    } else {
      setTitle('');
      setDescription('');
      setCategory('Software');
      setPriority('Medium');
      setStatus('To Do');
      setRequester('');
      setDateCreated(getTodayISO());
    }
    setErrors({});
  }, [isOpen, editingTicket]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (title.trim().length < 3) {
      nextErrors.title = 'Please enter a title (at least 3 characters).';
    }
    if (requester.trim().length < 2) {
      nextErrors.requester = "Please enter the requester's full name.";
    }
    if (description.trim().length < 10) {
      nextErrors.description =
        'Please describe the issue in at least 10 characters.';
    }
    if (!dateCreated) {
      nextErrors.dateCreated = 'Please select a valid date.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status,
        requester: requester.trim(),
        dateCreated,
      },
      editingTicket?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="ticket-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              {editingTicket
                ? `Edit Ticket ${editingTicket.id}`
                : 'Create New Ticket'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {editingTicket
                ? 'Update ticket details, category, priority, or status.'
                : 'Fill out the details below to log a new IT support request.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
          noValidate
        >
          {/* Title */}
          <div>
            <label
              htmlFor="ticket-title"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Ticket Title <span className="text-red-500">*</span>
            </label>
            <input
              id="ticket-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors({ ...errors, title: undefined });
              }}
              placeholder="e.g. Unable to access shared accounting drive"
              className={`w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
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

          {/* Requester + Date Created */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ticket-requester"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Requester Name <span className="text-red-500">*</span>
              </label>
              <input
                id="ticket-requester"
                type="text"
                value={requester}
                onChange={(e) => {
                  setRequester(e.target.value);
                  if (errors.requester)
                    setErrors({ ...errors, requester: undefined });
                }}
                placeholder="e.g. Hannah Patel"
                className={`w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.requester
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.requester && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.requester}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="ticket-date"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Date Created <span className="text-red-500">*</span>
              </label>
              <input
                id="ticket-date"
                type="date"
                value={dateCreated}
                onChange={(e) => {
                  setDateCreated(e.target.value);
                  if (errors.dateCreated)
                    setErrors({ ...errors, dateCreated: undefined });
                }}
                className={`w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.dateCreated
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.dateCreated && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.dateCreated}
                </p>
              )}
            </div>
          </div>

          {/* Category + Priority + Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="ticket-category"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Category
              </label>
              <select
                id="ticket-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {TICKET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ticket-priority"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Priority
              </label>
              <select
                id="ticket-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500">Issue urgency</p>
            </div>

            <div>
              <label
                htmlFor="ticket-status"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Status
              </label>
              <select
                id="ticket-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TicketStatus)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500">
                Resolution progress
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="ticket-description"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="ticket-description"
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description)
                  setErrors({ ...errors, description: undefined });
              }}
              placeholder="Include error messages, affected devices, or steps to reproduce..."
              className={`w-full resize-y rounded-lg border px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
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

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div>
              {editingTicket && onRequestDelete && (
                <button
                  type="button"
                  onClick={() => onRequestDelete(editingTicket)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete Ticket
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                {editingTicket ? 'Save Changes' : 'Create Ticket'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
