import React, { useMemo, useRef, useState } from 'react';
import {
  UserPlus,
  Search,
  Trash2,
  ShieldCheck,
  ShieldBan,
  AlertTriangle,
  X,
  Upload,
  CheckCircle2,
  Copy,
} from 'lucide-react';
import { EmployeeRecord, Ticket } from '../types/ticket';
import { formatDisplayDate, parseBulkEmployees } from '../utils/storage';

interface EmployeesViewProps {
  employees: EmployeeRecord[];
  tickets: Ticket[];
  onAddEmployee: (data: {
    name: string;
    email: string;
    department: string;
  }) => { ok: true } | { ok: false; error: string };
  onBulkAddEmployees: (
    entries: { name: string; department: string; email: string }[]
  ) => void;
  onToggleEmployeeActive: (employeeId: string) => void;
  onDeleteEmployee: (employeeId: string) => void;
  onCopyEmployeeId?: (employeeId: string, name: string) => void;
}

export function EmployeesView({
  employees,
  tickets,
  onAddEmployee,
  onBulkAddEmployees,
  onToggleEmployeeActive,
  onDeleteEmployee,
  onCopyEmployeeId,
}: EmployeesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [panelMode, setPanelMode] = useState<'none' | 'add' | 'import'>('none');

  // Add single employee state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [formError, setFormError] = useState('');

  // Bulk import state
  const [bulkText, setBulkText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete confirmation state
  const [employeeToDelete, setEmployeeToDelete] =
    useState<EmployeeRecord | null>(null);

  const activeCount = employees.filter((e) => e.active).length;
  const disabledCount = employees.length - activeCount;

  const ticketCountByEmployee = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ticket of tickets) {
      const key = ticket.requester.trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [tickets]);

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...employees]
      .filter((emp) => {
        if (!query) return true;
        return `${emp.id} ${emp.name} ${emp.email} ${emp.department}`
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [employees, searchQuery]);

  const parsedBulk = useMemo(
    () => parseBulkEmployees(bulkText, employees),
    [bulkText, employees]
  );
  const newBulkRows = parsedBulk.filter((row) => row.status === 'new');
  const skippedBulkCount = parsedBulk.length - newBulkRows.length;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setFormError(
        'Please enter the employee full name (at least 2 characters).'
      );
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError(
        'Please enter a valid work email address so the employee can verify via inbox.'
      );
      return;
    }

    const result = onAddEmployee({
      name: trimmedName,
      email: email.trim().toLowerCase(),
      department: department.trim() || 'General',
    });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    setName('');
    setEmail('');
    setDepartment('');
    setFormError('');
    setPanelMode('none');
  };

  const handleCSVFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setBulkText(content);
    };
    reader.readAsText(file);
    // Allow re-uploading same file if needed
    event.target.value = '';
  };

  const handleConfirmBulkImport = () => {
    if (newBulkRows.length === 0) return;
    onBulkAddEmployees(
      newBulkRows.map(({ name: n, department: d, email: e }) => ({
        name: n,
        department: d,
        email: e,
      }))
    );
    setBulkText('');
    setPanelMode('none');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Employee Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Authorized employee database stored in Firestore. Only active
            emails listed here can enter the Employee Portal after email
            verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              setPanelMode((prev) => (prev === 'import' ? 'none' : 'import'))
            }
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              panelMode === 'import'
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Bulk Import
          </button>

          <button
            type="button"
            onClick={() => {
              setPanelMode((prev) => (prev === 'add' ? 'none' : 'add'));
              setFormError('');
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 whitespace-nowrap"
          >
            {panelMode === 'add' ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                Close Form
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Add Employee
              </>
            )}
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-600">Total Registered</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {employees.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Stored in Firestore directory
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-600">Active Access</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-emerald-700 tabular-nums">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Permitted to enter Employee Portal
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-600">Disabled</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-700 tabular-nums">
            {disabledCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Blocked from Employee Portal login
          </p>
        </div>
      </section>

      {/* Bulk Import Panel */}
      {panelMode === 'import' && (
        <section className="animate-modal-in rounded-xl border border-indigo-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Bulk Import Employees
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Paste one employee per line (
                <span className="font-mono">Full Name, Department, Work Email</span>{' '}
                or <span className="font-mono">Full Name, Work Email</span>) or
                upload a CSV file. Work Email is required because verification
                links go straight to their inbox. Duplicates are skipped
                automatically.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                onChange={handleCSVFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload CSV File
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={
              'Jane Smith, Engineering, jane@company.com\nMark Davis, Finance, mark@company.com\nPriya Nair, priya@company.com'
            }
            className="w-full resize-y rounded-lg border border-slate-200 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          {parsedBulk.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {newBulkRows.length} ready to import
                </span>
                {skippedBulkCount > 0 && (
                  <span className="text-slate-500">
                    · {skippedBulkCount} duplicate/invalid skipped
                  </span>
                )}
              </div>

              <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 divide-y divide-slate-100 text-xs">
                {parsedBulk.slice(0, 25).map((row, idx) => (
                  <div
                    key={`${row.name}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-medium text-slate-900">
                        {row.name}
                      </span>
                      <span className="text-slate-400">
                        {' '}
                        · {row.department}
                      </span>
                      {row.email && (
                        <span className="text-slate-400"> · {row.email}</span>
                      )}
                    </div>
                    <span
                      className={`shrink-0 font-medium ${
                        row.status === 'new'
                          ? 'text-emerald-700'
                          : row.status === 'duplicate'
                            ? 'text-amber-700'
                            : 'text-red-600'
                      }`}
                    >
                      {row.status === 'new' ? 'Ready' : row.reason}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setBulkText('');
                setPanelMode('none');
              }}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={newBulkRows.length === 0}
              onClick={handleConfirmBulkImport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import {newBulkRows.length}{' '}
              {newBulkRows.length === 1 ? 'Employee' : 'Employees'}
            </button>
          </div>
        </section>
      )}

      {/* Add Employee Form */}
      {panelMode === 'add' && (
        <section className="animate-modal-in rounded-xl border border-indigo-200 bg-white p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Register New Employee
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Once added, the employee can sign up with this work email, click
              the verification link sent to their inbox, and submit IT requests.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="dir-emp-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="dir-emp-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g. Sarah Johnson"
                  autoFocus
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="dir-emp-dept"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Department{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="dir-emp-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Engineering"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="dir-emp-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Work Email <span className="text-red-500">*</span>
                </label>
                <input
                  id="dir-emp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g. sarah@company.com"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-600" role="alert">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPanelMode('none');
                  setFormError('');
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Save Employee
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Employee Database Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Registered Employees
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Disable or remove an employee to immediately revoke Employee
              Portal access.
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
              placeholder="Search name, ID, or dept..."
              aria-label="Search registered employees"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            {employees.length === 0
              ? 'No employees registered yet. Click Add Employee or Bulk Import to get started.'
              : `No employees found matching “${searchQuery}”.`}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-3 pl-5">Employee ID</th>
                  <th className="px-3 py-3">Full Name</th>
                  <th className="px-3 py-3">Department</th>
                  <th className="px-3 py-3">Work Email</th>
                  <th className="px-3 py-3 text-right">Tickets</th>
                  <th className="px-3 py-3">Added</th>
                  <th className="px-3 py-3">Access</th>
                  <th className="py-3 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredEmployees.map((emp) => {
                  const ticketCount =
                    ticketCountByEmployee.get(emp.name.trim().toLowerCase()) ??
                    0;

                  return (
                    <tr
                      key={emp.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pr-3 pl-5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums">
                            {emp.id}
                          </span>
                          {onCopyEmployeeId && (
                            <button
                              type="button"
                              onClick={() => onCopyEmployeeId(emp.id, emp.name)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                              aria-label={`Copy Employee ID for ${emp.name}`}
                              title="Copy Employee ID to share"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {emp.name}
                      </td>
                      <td className="px-3 py-3.5 text-slate-600 whitespace-nowrap">
                        {emp.department}
                      </td>
                      <td className="px-3 py-3.5 text-slate-500 whitespace-nowrap">
                        {emp.email || '—'}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {ticketCount}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(emp.addedAt)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleEmployeeActive(emp.id)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            emp.active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
                              : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                          }`}
                          title={
                            emp.active
                              ? 'Click to disable portal access'
                              : 'Click to restore portal access'
                          }
                        >
                          {emp.active ? (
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
                          onClick={() => setEmployeeToDelete(emp)}
                          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                          aria-label={`Remove ${emp.name}`}
                          title="Remove employee"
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

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 tabular-nums">
          Showing {filteredEmployees.length} of {employees.length} registered{' '}
          {employees.length === 1 ? 'employee' : 'employees'}
        </div>
      </section>

      {/* Confirm Remove Employee Dialog */}
      {employeeToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-emp-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEmployeeToDelete(null);
          }}
        >
          <div className="animate-modal-in w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="delete-emp-title"
                  className="font-display text-base font-semibold text-slate-900"
                >
                  Remove {employeeToDelete.name}?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  They will immediately lose permission to sign into the
                  Employee Portal. Their previously submitted tickets will
                  remain in the IT queue.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEmployeeToDelete(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteEmployee(employeeToDelete.id);
                  setEmployeeToDelete(null);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-red-700"
              >
                Remove Employee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
