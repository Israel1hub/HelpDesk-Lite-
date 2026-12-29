import { ITAgentRecord } from '../types/ticket';

export const SAMPLE_IT_AGENTS: ITAgentRecord[] = [
  {
    id: 'IT-101',
    name: 'Alex Morgan',
    email: 'alex.morgan@company.local',
    role: 'IT Administrator',
    accessCode: 'IT-2026',
    active: true,
    addedAt: '2026-01-05',
  },
  {
    id: 'IT-102',
    name: 'Maya Lin',
    email: 'maya.lin@company.local',
    role: 'Support Specialist',
    accessCode: 'IT-4482',
    active: true,
    addedAt: '2026-02-14',
  },
];
