import { Ticket } from '../types/ticket';

export const SAMPLE_TICKETS: Ticket[] = [
  {
    id: 'HD-1008',
    title: 'Unable to connect to corporate VPN from home',
    description:
      'VPN client stays stuck on "Connecting" and times out after 30 seconds. Started after macOS security update installed this morning. Home internet is working normally.',
    category: 'Network',
    priority: 'High',
    status: 'To Do',
    requester: 'Hannah Patel',
    dateCreated: '2026-12-28',
    createdAt: '2026-12-28T09:15:00.000Z',
  },
  {
    id: 'HD-1007',
    title: 'Account locked out after MFA device change',
    description:
      'Switched to a new company phone over the weekend and can no longer receive authenticator prompts for Microsoft 365 sign-in. Need MFA reset.',
    category: 'Password',
    priority: 'High',
    status: 'In Progress',
    requester: 'David Okafor',
    dateCreated: '2026-12-27',
    createdAt: '2026-12-27T14:40:00.000Z',
  },
  {
    id: 'HD-1006',
    title: 'Suspicious invoice email received by finance inbox',
    description:
      'Received an external email claiming to be from a vendor with an urgent PDF attachment requesting bank detail changes. Sender domain looks spoofed.',
    category: 'Security',
    priority: 'Critical',
    status: 'In Progress',
    requester: 'Rachel Kim',
    dateCreated: '2026-12-27',
    createdAt: '2026-12-27T11:05:00.000Z',
  },
  {
    id: 'HD-1005',
    title: 'Second monitor flickering via USB-C dock',
    description:
      'External 27-inch display blanks out for 2 seconds every few minutes when connected through the desk docking station. Tested with a second cable with the same result.',
    category: 'Hardware',
    priority: 'Medium',
    status: 'To Do',
    requester: 'Thomas Wright',
    dateCreated: '2026-12-26',
    createdAt: '2026-12-26T16:22:00.000Z',
  },
  {
    id: 'HD-1004',
    title: 'Request license upgrade for Adobe Acrobat Pro',
    description:
      'Need PDF editing and redaction tools enabled for preparing quarterly client contracts. Currently only have Acrobat Reader installed.',
    category: 'Software',
    priority: 'Low',
    status: 'To Do',
    requester: 'Claire Bennett',
    dateCreated: '2026-12-25',
    createdAt: '2026-12-25T10:12:00.000Z',
  },
  {
    id: 'HD-1003',
    title: '3rd floor wireless printer showing offline',
    description:
      'Multiple team members near meeting room B cannot send print jobs to the shared laser printer. Power cycling did not restore network status.',
    category: 'Hardware',
    priority: 'Medium',
    status: 'In Progress',
    requester: 'Samuel Torres',
    dateCreated: '2026-12-24',
    createdAt: '2026-12-24T13:30:00.000Z',
  },
  {
    id: 'HD-1002',
    title: 'Password reset needed for new marketing hire',
    description:
      'Temporary onboarding password expired before first login. Please generate a fresh reset link and send it to the hiring manager.',
    category: 'Password',
    priority: 'Medium',
    status: 'Resolved',
    requester: 'Olivia Brooks',
    dateCreated: '2026-12-22',
    createdAt: '2026-12-22T08:50:00.000Z',
  },
  {
    id: 'HD-1001',
    title: 'Excel crashes when opening large pivot workbook',
    description:
      'Microsoft Excel closes unexpectedly whenever the annual sales workbook is opened. Reinstalling Office updates resolved the add-in conflict.',
    category: 'Software',
    priority: 'Low',
    status: 'Resolved',
    requester: 'Liam Murphy',
    dateCreated: '2026-12-20',
    createdAt: '2026-12-20T15:08:00.000Z',
  },
];
