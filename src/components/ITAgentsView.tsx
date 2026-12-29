import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Trash2,
  ShieldCheck,
  ShieldBan,
  AlertTriangle,
  X,
  Mail,
  Copy,
} from 'lucide-react';
import { ITAgentRecord } from '../types/ticket';
import { formatDisplayDate } from '../utils/storage';

interface ITAgentsViewProps {
  agents: ITAgentRecord[];
  activeAgentId: string;
  onAddAgent: (data: {
    name: string;
    email: string;
    role: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  onToggleAgentActive: (agentId: string) => void;
  onDeleteAgent: (agentId: string) => void;
  onCopyValue: (value: string, label: string) => void;
}

export function ITAgentsView({
  agents,
  activeAgentId,
  onAddAgent,
  onToggleAgentActive,
  onDeleteAgent,
  onCopyValue,
}: ITAgentsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add agent form state
  const [name, setName] = useState('');
  const [role, setRole] = useState('Support Specialist');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete confirmation modal
  const [agentToDelete, setAgentToDelete] = useState<ITAgentRecord | null>(
    null
  );

  const activeCount = agents.filter((a) => a.active).length;

  const filteredAgents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...agents]
      .filter((agent) => {
        if (!query) return true;
        return `${agent.id} ${agent.name} ${agent.role} ${agent.email}`
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [agents, searchQuery]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (name.trim().length < 2) {
      setFormError('Please enter the IT agent full name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid work email address.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const result = await onAddAgent({
        name: name.trim(),
        email: trimmedEmail,
        role: role.trim() || 'Support Specialist',
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setName('');
      setEmail('');
      setRole('Support Specialist');
      setShowAddForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            IT Agents
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Authorize IT support personnel by work email. Agents sign in using
            email verification—no access codes are shown on screen.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowAddForm((prev) => !prev);
          }}
          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:self-auto whitespace-nowrap"
        >
          {showAddForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close Form
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Authorize IT Agent
            </>
          )}
        </button>
      </div>

      {/* Summary metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-600">Total IT Agents</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {agents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Authorized IT email accounts
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-600">Active Access</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-emerald-700 tabular-nums">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Verified emails permitted in IT Dashboard
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-600">Disabled</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-700 tabular-nums">
            {agents.length - activeCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Blocked immediately from IT Dashboard
          </p>
        </div>
      </section>

      {/* Add IT Agent Form */}
      {showAddForm && (
        <section className="animate-modal-in rounded-xl border border-indigo-200 bg-white p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Authorize New IT Agent by Email
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              An IT Agent ID is generated automatically. Once the agent verifies
              this email via their inbox (or Google Sign-In), they gain access
              to the IT Support Dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="agent-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="agent-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g. Jordan Ellis"
                  autoFocus
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="agent-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Work Email <span className="text-red-500">*</span>
                </label>
                <input
                  id="agent-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="jordan.ellis@company.com"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="agent-role"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Role / Title
                </label>
                <input
                  id="agent-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Support Specialist"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-600" role="alert">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Saving...' : 'Authorize Email'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* IT Agents Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Authorized IT Agents
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Disabling an agent immediately revokes their IT Support Dashboard
              access on the server.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, name, or email..."
              aria-label="Search IT agents"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {filteredAgents.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No IT agents found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-3 pl-5">Agent ID</th>
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3">Verified Email</th>
                  <th className="px-3 py-3">Role</th>
                  <th className="px-3 py-3">Added</th>
                  <th className="px-3 py-3">Access</th>
                  <th className="py-3 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAgents.map((agent) => {
                  const isLastActive = agent.active && activeCount <= 1;
                  const isCurrent = agent.id === activeAgentId;

                  return (
                    <tr
                      key={agent.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pr-3 pl-5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums">
                            {agent.id}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onCopyValue(agent.id, `${agent.name}'s ID`)
                            }
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                            aria-label={`Copy Agent ID for ${agent.name}`}
                            title="Copy Agent ID"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {agent.name}
                        {isCurrent && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            (you)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                          {agent.email}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-slate-600 whitespace-nowrap">
                        {agent.role}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(agent.addedAt)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isLastActive}
                          onClick={() => onToggleAgentActive(agent.id)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60 ${
                            agent.active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
                              : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                          }`}
                        >
                          {agent.active ? (
                            <>
                              <ShieldCheck
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Active
                            </>
                          ) : (
                            <>
                              <ShieldBan
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Disabled
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 pr-5 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isLastActive}
                          onClick={() => setAgentToDelete(agent)}
                          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Remove ${agent.name}`}
                          title="Remove IT agent"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete confirmation modal */}
      {agentToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAgentToDelete(null);
          }}
        >
          <div className="animate-modal-in w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Remove {agentToDelete.name}?
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  {agentToDelete.email} ({agentToDelete.id}) will immediately
                  lose access to the IT Support Dashboard.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAgentToDelete(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAgent(agentToDelete.id);
                  setAgentToDelete(null);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Remove Agent
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
