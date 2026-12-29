import {
  EmployeeRecord,
  ITAgentRecord,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  UserRole,
} from '../types/ticket';
import { SAMPLE_TICKETS } from '../data/sampleTickets';
import { SAMPLE_EMPLOYEES } from '../data/sampleEmployees';
import { SAMPLE_IT_AGENTS } from '../data/sampleITAgents';

export const STORAGE_KEY = 'helpdesk_lite_tickets_v1';
export const EMPLOYEES_STORAGE_KEY = 'helpdesk_lite_employees_v1';
export const IT_AGENTS_STORAGE_KEY = 'helpdesk_lite_it_agents_v1';
export const ROLE_STORAGE_KEY = 'helpdesk_lite_demo_role_v1';
export const EMPLOYEE_NAME_KEY = 'helpdesk_lite_employee_name_v1';
export const EMPLOYEE_ID_KEY = 'helpdesk_lite_employee_id_v1';
export const IT_ACCESS_SESSION_KEY = 'helpdesk_lite_it_unlocked_v1';
export const IT_ACTIVE_AGENT_KEY = 'helpdesk_lite_it_agent_id_v1';
export const SETUP_COMPLETED_KEY = 'helpdesk_lite_setup_done_v1';

// Fallback demo access code referenced in documentation.
export const DEMO_IT_ACCESS_CODE = 'IT-2026';

const VALID_CATEGORIES = new Set<string>(TICKET_CATEGORIES);
const VALID_PRIORITIES = new Set<string>(TICKET_PRIORITIES);
const VALID_STATUSES = new Set<string>(TICKET_STATUSES);

/**
 * Normalizes a parsed ticket record so legacy or partial localStorage entries never crash the UI.
 */
function normalizeTicket(item: unknown, fallbackIndex: number): Ticket | null {
  if (!item || typeof item !== 'object') return null;
  const raw = item as Record<string, unknown>;
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `HD-${1000 + fallbackIndex}`;
  const title =
    typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim()
      : 'Untitled support request';
  const description =
    typeof raw.description === 'string' ? raw.description : '';
  const requester =
    typeof raw.requester === 'string' && raw.requester.trim()
      ? raw.requester.trim()
      : 'Unknown requester';
  const category: TicketCategory =
    typeof raw.category === 'string' && VALID_CATEGORIES.has(raw.category)
      ? (raw.category as TicketCategory)
      : 'Software';
  const priority: TicketPriority =
    typeof raw.priority === 'string' && VALID_PRIORITIES.has(raw.priority)
      ? (raw.priority as TicketPriority)
      : 'Medium';
  const status: TicketStatus =
    typeof raw.status === 'string' && VALID_STATUSES.has(raw.status)
      ? (raw.status as TicketStatus)
      : 'To Do';
  const dateCreated =
    typeof raw.dateCreated === 'string' && raw.dateCreated.trim()
      ? raw.dateCreated.trim()
      : getTodayISO();
  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt.trim()
      ? raw.createdAt.trim()
      : undefined;

  return {
    id,
    title,
    description,
    requester,
    category,
    priority,
    status,
    dateCreated,
    createdAt,
  };
}

/**
 * Loads the active demo role from localStorage (defaults to 'employee').
 */
export function loadDemoRole(): UserRole {
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return raw === 'employee' || raw === 'it' ? raw : 'employee';
  } catch {
    return 'employee';
  }
}

/**
 * Saves the active demo role to localStorage.
 */
export function saveDemoRole(role: UserRole): void {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // Ignore storage errors for demo preference
  }
}

/**
 * Loads the currently identified employee name from localStorage.
 */
export function loadEmployeeName(): string {
  try {
    return window.localStorage.getItem(EMPLOYEE_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * Saves or clears the currently identified employee name in localStorage.
 */
export function saveEmployeeName(name: string): void {
  try {
    const trimmed = name.trim();
    if (trimmed) {
      window.localStorage.setItem(EMPLOYEE_NAME_KEY, trimmed);
    } else {
      window.localStorage.removeItem(EMPLOYEE_NAME_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Loads the currently verified Employee ID from localStorage.
 */
export function loadEmployeeId(): string {
  try {
    return window.localStorage.getItem(EMPLOYEE_ID_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * Saves or clears the currently verified Employee ID in localStorage.
 */
export function saveEmployeeId(employeeId: string): void {
  try {
    const trimmed = employeeId.trim().toUpperCase();
    if (trimmed) {
      window.localStorage.setItem(EMPLOYEE_ID_KEY, trimmed);
    } else {
      window.localStorage.removeItem(EMPLOYEE_ID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Checks whether the demo IT Access Card is unlocked for the current browser session.
 */
export function loadITUnlocked(): boolean {
  try {
    return window.sessionStorage.getItem(IT_ACCESS_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Persists IT demo access-card unlock status for the current browser session.
 */
export function saveITUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      window.sessionStorage.setItem(IT_ACCESS_SESSION_KEY, 'true');
    } else {
      window.sessionStorage.removeItem(IT_ACCESS_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Normalizes a parsed employee record from localStorage safely.
 */
function normalizeEmployee(
  item: unknown,
  fallbackIndex: number
): EmployeeRecord | null {
  if (!item || typeof item !== 'object') return null;
  const raw = item as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return null;
  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `EMP-${101 + fallbackIndex}`,
    name,
    email: typeof raw.email === 'string' ? raw.email.trim() : '',
    department:
      typeof raw.department === 'string' && raw.department.trim()
        ? raw.department.trim()
        : 'General',
    active: typeof raw.active === 'boolean' ? raw.active : true,
    addedAt:
      typeof raw.addedAt === 'string' && raw.addedAt.trim()
        ? raw.addedAt.trim()
        : getTodayISO(),
  };
}

/**
 * Loads the registered employee directory database from localStorage.
 * Seeds sample employees on first visit so sample ticket requesters can sign in.
 */
export function loadEmployees(): EmployeeRecord[] {
  try {
    const raw = window.localStorage.getItem(EMPLOYEES_STORAGE_KEY);
    if (raw === null) {
      saveEmployees(SAMPLE_EMPLOYEES);
      return SAMPLE_EMPLOYEES;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return SAMPLE_EMPLOYEES;
    }
    return parsed
      .map((item, idx) => normalizeEmployee(item, idx))
      .filter((emp): emp is EmployeeRecord => emp !== null);
  } catch {
    return SAMPLE_EMPLOYEES;
  }
}

/**
 * Saves the employee directory database to localStorage.
 */
export function saveEmployees(employees: EmployeeRecord[]): boolean {
  try {
    window.localStorage.setItem(
      EMPLOYEES_STORAGE_KEY,
      JSON.stringify(employees)
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates the next unique sequential employee ID (e.g. EMP-109).
 */
export function generateNextEmployeeId(employees: EmployeeRecord[]): string {
  const existingIds = new Set(employees.map((e) => e.id.toUpperCase()));
  let maxNumber = 100;
  for (const emp of employees) {
    const match = emp.id.match(/\d+/);
    if (match) {
      const num = Number.parseInt(match[0], 10);
      if (!Number.isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  let candidate = `EMP-${maxNumber + 1}`;
  while (existingIds.has(candidate.toUpperCase())) {
    maxNumber += 1;
    candidate = `EMP-${maxNumber + 1}`;
  }
  return candidate;
}

export type EmployeeVerificationResult =
  | { allowed: true; employee: EmployeeRecord }
  | { allowed: false; reason: 'not-found' | 'disabled' };

/**
 * Strictly verifies an employee name against the Employee Directory database.
 * Grants permission ONLY when the name matches an Active employee record.
 */
export function verifyEmployeeByName(
  employees: EmployeeRecord[],
  nameInput: string
): EmployeeVerificationResult {
  const normalized = nameInput.trim().toLowerCase();
  const match = employees.find(
    (emp) => emp.name.trim().toLowerCase() === normalized
  );
  if (!match) {
    return { allowed: false, reason: 'not-found' };
  }
  if (!match.active) {
    return { allowed: false, reason: 'disabled' };
  }
  return { allowed: true, employee: match };
}

/**
 * Strictly verifies an employee ID (e.g. EMP-101) against the Employee Directory database.
 * Grants permission ONLY when the ID matches an Active employee record.
 */
export function verifyEmployeeById(
  employees: EmployeeRecord[],
  idInput: string
): EmployeeVerificationResult {
  const normalized = idInput.trim().toUpperCase();
  const match = employees.find(
    (emp) => emp.id.trim().toUpperCase() === normalized
  );
  if (!match) {
    return { allowed: false, reason: 'not-found' };
  }
  if (!match.active) {
    return { allowed: false, reason: 'disabled' };
  }
  return { allowed: true, employee: match };
}

/**
 * Normalizes a parsed IT agent record from localStorage safely.
 */
function normalizeITAgent(
  item: unknown,
  fallbackIndex: number
): ITAgentRecord | null {
  if (!item || typeof item !== 'object') return null;
  const raw = item as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const accessCode =
    typeof raw.accessCode === 'string' ? raw.accessCode.trim().toUpperCase() : '';
  if (!name || !accessCode) return null;
  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `IT-${101 + fallbackIndex}`,
    name,
    email: typeof raw.email === 'string' ? raw.email.trim() : '',
    role:
      typeof raw.role === 'string' && raw.role.trim()
        ? raw.role.trim()
        : 'Support Specialist',
    accessCode,
    active: typeof raw.active === 'boolean' ? raw.active : true,
    addedAt:
      typeof raw.addedAt === 'string' && raw.addedAt.trim()
        ? raw.addedAt.trim()
        : getTodayISO(),
  };
}

/**
 * Loads the IT Agents directory from localStorage.
 */
export function loadITAgents(): ITAgentRecord[] {
  try {
    const raw = window.localStorage.getItem(IT_AGENTS_STORAGE_KEY);
    if (raw === null) {
      saveITAgents(SAMPLE_IT_AGENTS);
      return SAMPLE_IT_AGENTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return SAMPLE_IT_AGENTS;
    }
    return parsed
      .map((item, idx) => normalizeITAgent(item, idx))
      .filter((agent): agent is ITAgentRecord => agent !== null);
  } catch {
    return SAMPLE_IT_AGENTS;
  }
}

/**
 * Saves the IT Agents directory to localStorage.
 */
export function saveITAgents(agents: ITAgentRecord[]): boolean {
  try {
    window.localStorage.setItem(IT_AGENTS_STORAGE_KEY, JSON.stringify(agents));
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates the next unique sequential IT Agent ID (e.g. IT-103).
 */
export function generateNextITAgentId(agents: ITAgentRecord[]): string {
  const existingIds = new Set(agents.map((a) => a.id.toUpperCase()));
  let maxNumber = 100;
  for (const agent of agents) {
    const match = agent.id.match(/\d+/);
    if (match) {
      const num = Number.parseInt(match[0], 10);
      if (!Number.isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  let candidate = `IT-${maxNumber + 1}`;
  while (existingIds.has(candidate.toUpperCase())) {
    maxNumber += 1;
    candidate = `IT-${maxNumber + 1}`;
  }
  return candidate;
}

/**
 * Generates a readable random personal access card code (e.g. IT-7392).
 */
export function generateAccessCode(existingAgents: ITAgentRecord[]): string {
  const used = new Set(
    existingAgents.map((a) => (a.accessCode ?? '').trim().toUpperCase())
  );
  for (let i = 0; i < 50; i += 1) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    const code = `IT-${digits}`;
    if (!used.has(code)) return code;
  }
  return `IT-${Date.now().toString().slice(-4)}`;
}

/**
 * Loads/saves the currently signed-in IT Agent ID in sessionStorage.
 */
export function loadActiveITAgentId(): string {
  try {
    return window.sessionStorage.getItem(IT_ACTIVE_AGENT_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveActiveITAgentId(agentId: string): void {
  try {
    if (agentId) {
      window.sessionStorage.setItem(IT_ACTIVE_AGENT_KEY, agentId);
    } else {
      window.sessionStorage.removeItem(IT_ACTIVE_AGENT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export type ITVerificationResult =
  | { allowed: true; agent: ITAgentRecord }
  | { allowed: false; reason: 'not-found' | 'invalid-code' | 'disabled' };

/**
 * Verifies an IT Agent's identifier (ID, email, or name) and personal access card code
 * against the IT Agents database.
 */
export function verifyITAgent(
  agents: ITAgentRecord[],
  identifierInput: string,
  codeInput: string
): ITVerificationResult {
  const normalizedIdentifier = identifierInput.trim().toLowerCase();
  const normalizedCode = codeInput.trim().toUpperCase();

  // If an ID, email, or name was entered, match that exact agent first
  if (normalizedIdentifier) {
    const byIdentifier = agents.find(
      (agent) =>
        agent.id.trim().toLowerCase() === normalizedIdentifier ||
        (agent.email &&
          agent.email.trim().toLowerCase() === normalizedIdentifier) ||
        agent.name.trim().toLowerCase() === normalizedIdentifier
    );
    if (!byIdentifier) {
      return { allowed: false, reason: 'not-found' };
    }
    if (!byIdentifier.active) {
      return { allowed: false, reason: 'disabled' };
    }
    if ((byIdentifier.accessCode ?? '').trim().toUpperCase() !== normalizedCode) {
      return { allowed: false, reason: 'invalid-code' };
    }
    return { allowed: true, agent: byIdentifier };
  }

  // Otherwise verify by unique personal access code
  const byCode = agents.find(
    (agent) => (agent.accessCode ?? '').trim().toUpperCase() === normalizedCode
  );
  if (!byCode) {
    return { allowed: false, reason: 'invalid-code' };
  }
  if (!byCode.active) {
    return { allowed: false, reason: 'disabled' };
  }
  return { allowed: true, agent: byCode };
}

/**
 * Loads/saves whether the user completed the workspace setup wizard.
 */
export function loadSetupCompleted(): boolean {
  try {
    return window.localStorage.getItem(SETUP_COMPLETED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSetupCompleted(done: boolean): void {
  try {
    if (done) {
      window.localStorage.setItem(SETUP_COMPLETED_KEY, 'true');
    } else {
      window.localStorage.removeItem(SETUP_COMPLETED_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export interface ParsedBulkEmployee {
  name: string;
  department: string;
  email: string;
  status: 'new' | 'duplicate' | 'invalid';
  reason?: string;
}

/**
 * Parses pasted lines or CSV text of employees (`Full Name, Department, Work Email`
 * or `Full Name, Work Email`).
 * Automatically skips header rows, duplicates (by email), and entries missing a valid work email.
 */
export function parseBulkEmployees(
  rawText: string,
  existingEmployees: EmployeeRecord[]
): ParsedBulkEmployee[] {
  const existingEmails = new Set(
    existingEmployees
      .map((e) => e.email.trim().toLowerCase())
      .filter((e) => e.length > 0)
  );
  const seenEmailsInBatch = new Set<string>();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const lines = rawText.split(/\r?\n/);
  const results: ParsedBulkEmployee[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    // Split on comma or tab, removing surrounding quotes
    const parts = line
      .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)|\t/)
      .map((part) => part.trim().replace(/^"(.*)"$/, '$1').trim());

    const rawName = parts[0] ?? '';
    const lowerName = rawName.toLowerCase();

    // Skip typical CSV header row on the first non-empty line
    if (
      i === 0 &&
      (lowerName === 'name' ||
        lowerName === 'full name' ||
        lowerName === 'employee name' ||
        lowerName === 'employee')
    ) {
      continue;
    }

    const rawDept = parts[1] ?? '';
    const rawEmail = parts[2] ?? '';

    // Support `Name, email@company.com` two-column format cleanly
    const isSecondColEmail = rawDept.includes('@') && !rawEmail;
    const email = (isSecondColEmail ? rawDept : rawEmail).trim().toLowerCase();
    const department = isSecondColEmail ? 'General' : rawDept || 'General';

    if (rawName.length < 2) {
      results.push({
        name: rawName || '(empty)',
        department,
        email,
        status: 'invalid',
        reason: 'Name must be at least 2 characters',
      });
      continue;
    }

    if (!email || !emailPattern.test(email)) {
      results.push({
        name: rawName,
        department,
        email,
        status: 'invalid',
        reason: email ? 'Invalid email format' : 'Work email required',
      });
      continue;
    }

    if (existingEmails.has(email)) {
      results.push({
        name: rawName,
        department,
        email,
        status: 'duplicate',
        reason: 'Email already in directory',
      });
      continue;
    }

    if (seenEmailsInBatch.has(email)) {
      results.push({
        name: rawName,
        department,
        email,
        status: 'duplicate',
        reason: 'Email repeated in list',
      });
      continue;
    }

    seenEmailsInBatch.add(email);
    results.push({ name: rawName, department, email, status: 'new' });
  }

  return results;
}

/**
 * Loads tickets from browser localStorage.
 * If no key exists yet (first visit), seeds and persists realistic sample tickets.
 */
export function loadTickets(): Ticket[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      saveTickets(SAMPLE_TICKETS);
      return SAMPLE_TICKETS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return SAMPLE_TICKETS;
    }
    return parsed
      .map((item, idx) => normalizeTicket(item, idx))
      .filter((t): t is Ticket => t !== null);
  } catch {
    return SAMPLE_TICKETS;
  }
}

/**
 * Saves the current ticket list to browser localStorage.
 */
export function saveTickets(tickets: Ticket[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates a unique sequential ticket ID (e.g. HD-1009) for IT admins and prevents duplicates.
 */
export function generateNextTicketId(tickets: Ticket[]): string {
  const existingIds = new Set(tickets.map((t) => t.id.toUpperCase()));
  let maxNumber = 1000;
  for (const ticket of tickets) {
    const match = ticket.id.match(/^HD-(\d+)$/i);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  let candidate = `HD-${maxNumber + 1}`;
  while (existingIds.has(candidate.toUpperCase())) {
    maxNumber += 1;
    candidate = `HD-${maxNumber + 1}`;
  }
  return candidate;
}

/**
 * Generates a collision-free unique ticket ID (e.g. HD-K7P4M2) for employees.
 * Never collides with sequential IDs or other employees' tickets without needing read access to the full queue.
 */
export function generateUniqueTicketId(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = letters[bytes[0] % letters.length];
  for (let i = 1; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `HD-${suffix}`;
}

/**
 * Returns today's date formatted as YYYY-MM-DD in local time.
 */
export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD date string into a readable short date (e.g. 28 Dec 2026).
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats a ticket's creation date and time (e.g. 28 Dec 2026, 09:15).
 * Falls back cleanly to date-only formatting for older records without createdAt.
 */
export function formatDisplayDateTime(
  dateStr: string,
  createdAt?: string
): string {
  if (createdAt) {
    const dt = new Date(createdAt);
    if (!Number.isNaN(dt.getTime())) {
      const datePart = dt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      const timePart = dt.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      });
      return `${datePart}, ${timePart}`;
    }
  }
  return formatDisplayDate(dateStr);
}

/**
 * Exports an array of tickets to a downloadable CSV file.
 */
export function exportTicketsToCSV(tickets: Ticket[]): void {
  const headers = [
    'Ticket ID',
    'Title',
    'Requester',
    'Category',
    'Priority',
    'Status',
    'Date Created',
    'Description',
  ];

  const escapeCell = (value: string) =>
    `"${String(value).replaceAll('"', '""')}"`;

  const rows = tickets.map((ticket) => [
    escapeCell(ticket.id),
    escapeCell(ticket.title),
    escapeCell(ticket.requester),
    escapeCell(ticket.category),
    escapeCell(ticket.priority),
    escapeCell(ticket.status),
    escapeCell(formatDisplayDateTime(ticket.dateCreated, ticket.createdAt)),
    escapeCell(ticket.description),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join(
    '\n'
  );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `helpdesk-lite-tickets-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
