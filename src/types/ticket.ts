export type TicketCategory =
  | 'Password'
  | 'Hardware'
  | 'Network'
  | 'Software'
  | 'Security';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TicketStatus = 'To Do' | 'In Progress' | 'Resolved';

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requester: string;
  requesterEmail?: string;
  ownerUid?: string;
  employeeId?: string;
  dateCreated: string; // YYYY-MM-DD
  createdAt?: string; // ISO date-time string
}

export type TicketFormData = Omit<Ticket, 'id'>;

export type UserRole = 'employee' | 'it';

export type AppView =
  | 'dashboard'
  | 'tickets'
  | 'categories'
  | 'employees'
  | 'agents';

export type EmployeeView = 'submit' | 'my-tickets';

export interface EmployeeRecord {
  id: string;
  name: string;
  email: string;
  department: string;
  active: boolean;
  addedAt: string; // YYYY-MM-DD
}

export interface ITAgentRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  accessCode?: string;
  active: boolean;
  addedAt: string; // YYYY-MM-DD
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export const TICKET_CATEGORIES: TicketCategory[] = [
  'Password',
  'Hardware',
  'Network',
  'Software',
  'Security',
];

export const TICKET_PRIORITIES: TicketPriority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const TICKET_STATUSES: TicketStatus[] = [
  'To Do',
  'In Progress',
  'Resolved',
];

export const CATEGORY_DESCRIPTIONS: Record<TicketCategory, string> = {
  Password: 'Account lockouts, MFA resets, SSO access, and credential issues.',
  Hardware: 'Laptops, monitors, docking stations, keyboards, and printers.',
  Network: 'Office Wi-Fi, VPN tunnels, Ethernet ports, and DNS connectivity.',
  Software: 'Application installs, license renewals, bugs, and OS updates.',
  Security: 'Phishing reports, endpoint alerts, permissions, and policy reviews.',
};
