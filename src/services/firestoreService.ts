import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  EmployeeRecord,
  ITAgentRecord,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../types/ticket';
import { SAMPLE_EMPLOYEES } from '../data/sampleEmployees';
import { SAMPLE_IT_AGENTS } from '../data/sampleITAgents';
import { SAMPLE_TICKETS } from '../data/sampleTickets';
import { getTodayISO } from '../utils/storage';

const EMPLOYEES_COL = 'employeeDirectory';
const IT_AGENTS_COL = 'itAgents';
const ADMINS_COL = 'admins';
const TICKETS_COL = 'tickets';

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function timestampToISO(value: unknown, fallbackDate?: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallbackDate ? `${fallbackDate}T09:00:00.000Z` : new Date().toISOString();
}

function mapEmployeeDoc(data: Record<string, unknown>, id: string): EmployeeRecord {
  return {
    id: typeof data.id === 'string' ? data.id : id,
    name: typeof data.name === 'string' ? data.name : 'Unknown',
    email: typeof data.email === 'string' ? data.email : '',
    department: typeof data.department === 'string' ? data.department : 'General',
    active: typeof data.active === 'boolean' ? data.active : true,
    addedAt: typeof data.addedAt === 'string' ? data.addedAt : getTodayISO(),
  };
}

function mapITAgentDoc(data: Record<string, unknown>, id: string): ITAgentRecord {
  return {
    id: typeof data.id === 'string' ? data.id : id,
    name: typeof data.name === 'string' ? data.name : 'IT Agent',
    email: typeof data.email === 'string' ? data.email : '',
    role: typeof data.role === 'string' ? data.role : 'Support Specialist',
    active: typeof data.active === 'boolean' ? data.active : true,
    addedAt: typeof data.addedAt === 'string' ? data.addedAt : getTodayISO(),
  };
}

function mapTicketDoc(data: Record<string, unknown>, id: string): Ticket {
  const dateCreated =
    typeof data.dateCreated === 'string' ? data.dateCreated : getTodayISO();
  return {
    id: typeof data.id === 'string' ? data.id : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled request',
    description: typeof data.description === 'string' ? data.description : '',
    category: (data.category as TicketCategory) ?? 'Software',
    priority: (data.priority as TicketPriority) ?? 'Medium',
    status: (data.status as TicketStatus) ?? 'To Do',
    requester: typeof data.requester === 'string' ? data.requester : 'Employee',
    requesterEmail:
      typeof data.requesterEmail === 'string' ? data.requesterEmail : undefined,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
    employeeId:
      typeof data.employeeId === 'string' ? data.employeeId : undefined,
    dateCreated,
    createdAt: timestampToISO(data.createdAt, dateCreated),
  };
}

export interface ResolvedAccess {
  isAdmin: boolean;
  isBootstrapAdmin: boolean;
  activeAgent: ITAgentRecord | null;
  employeeRecord: EmployeeRecord | null;
  status: 'ready' | 'disabled' | 'unregistered';
}

/**
 * Resolves a verified Firebase Auth user's role strictly from Firestore.
 * Automatically activates /admins/{uid} for the bootstrap owner or an active invited IT agent.
 */
export async function resolveUserAccess(user: User): Promise<ResolvedAccess> {
  const emailLower = (user.email ?? '').trim().toLowerCase();
  const isBootstrapAdmin =
    user.emailVerified && emailLower === BOOTSTRAP_ADMIN_EMAIL;

  let activeAgent: ITAgentRecord | null = null;
  let disabledAgent = false;

  if (isBootstrapAdmin) {
    // Ensure owner has an /admins/{uid} membership record
    const adminRef = doc(db, ADMINS_COL, user.uid);
    try {
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: user.uid,
          email: emailLower,
          name: clamp(user.displayName || 'Workspace Admin', 120),
          agentId: 'IT-101',
          role: 'IT Administrator',
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      // Also ensure IT-101 exists in /itAgents so it shows in the directory
      const ownerAgentRef = doc(db, IT_AGENTS_COL, 'IT-101');
      const ownerAgentSnap = await getDoc(ownerAgentRef);
      if (ownerAgentSnap.exists()) {
        activeAgent = mapITAgentDoc(ownerAgentSnap.data(), ownerAgentSnap.id);
      } else {
        const ownerPayload = {
          id: 'IT-101',
          name: clamp(user.displayName || 'Workspace Admin', 120),
          email: emailLower,
          role: 'IT Administrator',
          active: true,
          addedAt: getTodayISO(),
          createdByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ownerAgentRef, ownerPayload);
        activeAgent = {
          id: 'IT-101',
          name: ownerPayload.name,
          email: emailLower,
          role: ownerPayload.role,
          active: true,
          addedAt: ownerPayload.addedAt,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${ADMINS_COL}/${user.uid}`);
    }
  } else {
    // Check if the verified email matches an invited IT agent
    try {
      const agentQ = query(
        collection(db, IT_AGENTS_COL),
        where('email', '==', emailLower),
        limit(1)
      );
      const agentSnaps = await getDocs(agentQ);
      if (!agentSnaps.empty) {
        const docSnap = agentSnaps.docs[0];
        const candidate = mapITAgentDoc(docSnap.data(), docSnap.id);
        if (candidate.active) {
          activeAgent = candidate;
          const adminRef = doc(db, ADMINS_COL, user.uid);
          const adminSnap = await getDoc(adminRef);
          if (!adminSnap.exists()) {
            await setDoc(adminRef, {
              uid: user.uid,
              email: emailLower,
              name: candidate.name,
              agentId: candidate.id,
              role: candidate.role,
              active: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          disabledAgent = true;
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, IT_AGENTS_COL);
    }
  }

  // Check if the verified email matches a registered Employee Directory record
  let employeeRecord: EmployeeRecord | null = null;
  let disabledEmployee = false;
  try {
    const empQ = query(
      collection(db, EMPLOYEES_COL),
      where('email', '==', emailLower),
      limit(1)
    );
    const empSnaps = await getDocs(empQ);
    if (!empSnaps.empty) {
      const docSnap = empSnaps.docs[0];
      const candidate = mapEmployeeDoc(docSnap.data(), docSnap.id);
      if (candidate.active) {
        employeeRecord = candidate;
      } else {
        disabledEmployee = true;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, EMPLOYEES_COL);
  }

  const isAdmin = isBootstrapAdmin || activeAgent !== null;
  if (isAdmin || employeeRecord) {
    return {
      isAdmin,
      isBootstrapAdmin,
      activeAgent,
      employeeRecord,
      status: 'ready',
    };
  }

  if (disabledAgent || disabledEmployee) {
    return {
      isAdmin: false,
      isBootstrapAdmin: false,
      activeAgent: null,
      employeeRecord: null,
      status: 'disabled',
    };
  }

  return {
    isAdmin: false,
    isBootstrapAdmin: false,
    activeAgent: null,
    employeeRecord: null,
    status: 'unregistered',
  };
}

export function subscribeAllTickets(
  onData: (tickets: Ticket[]) => void
): Unsubscribe {
  const q = query(collection(db, TICKETS_COL), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapTicketDoc(d.data(), d.id));
      items.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, TICKETS_COL);
    }
  );
}

export function subscribeMyTickets(
  emailLower: string,
  onData: (tickets: Ticket[]) => void
): Unsubscribe {
  const q = query(
    collection(db, TICKETS_COL),
    where('requesterEmail', '==', emailLower),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapTicketDoc(d.data(), d.id));
      items.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, TICKETS_COL);
    }
  );
}

export function subscribeEmployees(
  onData: (employees: EmployeeRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, EMPLOYEES_COL), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapEmployeeDoc(d.data(), d.id));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, EMPLOYEES_COL);
    }
  );
}

export function subscribeITAgents(
  onData: (agents: ITAgentRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, IT_AGENTS_COL), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapITAgentDoc(d.data(), d.id));
      items.sort((a, b) => a.id.localeCompare(b.id));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, IT_AGENTS_COL);
    }
  );
}

export async function createTicketDoc(input: {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requester: string;
  requesterEmail: string;
  ownerUid: string;
  employeeId: string;
  dateCreated: string;
}): Promise<void> {
  const path = `${TICKETS_COL}/${input.id}`;
  try {
    await setDoc(doc(db, TICKETS_COL, input.id), {
      id: input.id,
      title: clamp(input.title, 160),
      description: clamp(input.description, 4000),
      category: input.category,
      priority: input.priority,
      status: input.status,
      requester: clamp(input.requester, 120),
      requesterEmail: clamp(input.requesterEmail.toLowerCase(), 160),
      ownerUid: input.ownerUid,
      employeeId: clamp(input.employeeId, 32),
      dateCreated: input.dateCreated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTicketDoc(
  ticketId: string,
  updates: Partial<{
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    status: TicketStatus;
    requester: string;
  }>
): Promise<void> {
  const path = `${TICKETS_COL}/${ticketId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = clamp(updates.title, 160);
  if (updates.description !== undefined) {
    payload.description = clamp(updates.description, 4000);
  }
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.priority !== undefined) payload.priority = updates.priority;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.requester !== undefined) {
    payload.requester = clamp(updates.requester, 120);
  }
  try {
    await updateDoc(doc(db, TICKETS_COL, ticketId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTicketDoc(ticketId: string): Promise<void> {
  const path = `${TICKETS_COL}/${ticketId}`;
  try {
    await deleteDoc(doc(db, TICKETS_COL, ticketId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createEmployeeDoc(
  adminUid: string,
  record: EmployeeRecord
): Promise<void> {
  const path = `${EMPLOYEES_COL}/${record.id}`;
  try {
    await setDoc(doc(db, EMPLOYEES_COL, record.id), {
      id: record.id,
      name: clamp(record.name, 120),
      email: clamp(record.email.toLowerCase(), 160),
      department: clamp(record.department || 'General', 80),
      active: record.active,
      addedAt: record.addedAt,
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function bulkCreateEmployeeDocs(
  adminUid: string,
  records: EmployeeRecord[]
): Promise<void> {
  if (records.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const record of records.slice(0, 200)) {
      batch.set(doc(db, EMPLOYEES_COL, record.id), {
        id: record.id,
        name: clamp(record.name, 120),
        email: clamp(record.email.toLowerCase(), 160),
        department: clamp(record.department || 'General', 80),
        active: record.active,
        addedAt: record.addedAt,
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, EMPLOYEES_COL);
  }
}

export async function updateEmployeeDoc(
  employeeId: string,
  updates: Partial<{ name: string; email: string; department: string; active: boolean }>
): Promise<void> {
  const path = `${EMPLOYEES_COL}/${employeeId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = clamp(updates.name, 120);
  if (updates.email !== undefined) {
    payload.email = clamp(updates.email.toLowerCase(), 160);
  }
  if (updates.department !== undefined) {
    payload.department = clamp(updates.department || 'General', 80);
  }
  if (updates.active !== undefined) payload.active = updates.active;
  try {
    await updateDoc(doc(db, EMPLOYEES_COL, employeeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEmployeeDoc(employeeId: string): Promise<void> {
  const path = `${EMPLOYEES_COL}/${employeeId}`;
  try {
    await deleteDoc(doc(db, EMPLOYEES_COL, employeeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createITAgentDoc(
  adminUid: string,
  record: ITAgentRecord
): Promise<void> {
  const path = `${IT_AGENTS_COL}/${record.id}`;
  try {
    await setDoc(doc(db, IT_AGENTS_COL, record.id), {
      id: record.id,
      name: clamp(record.name, 120),
      email: clamp(record.email.toLowerCase(), 160),
      role: clamp(record.role || 'Support Specialist', 80),
      active: record.active,
      addedAt: record.addedAt,
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateITAgentDoc(
  agentId: string,
  updates: Partial<{ name: string; email: string; role: string; active: boolean }>
): Promise<void> {
  const path = `${IT_AGENTS_COL}/${agentId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = clamp(updates.name, 120);
  if (updates.email !== undefined) {
    payload.email = clamp(updates.email.toLowerCase(), 160);
  }
  if (updates.role !== undefined) {
    payload.role = clamp(updates.role || 'Support Specialist', 80);
  }
  if (updates.active !== undefined) payload.active = updates.active;
  try {
    await updateDoc(doc(db, IT_AGENTS_COL, agentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteITAgentDoc(agentId: string): Promise<void> {
  const path = `${IT_AGENTS_COL}/${agentId}`;
  try {
    await deleteDoc(doc(db, IT_AGENTS_COL, agentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicitly seeds sample data into Firestore (triggered only by an IT admin button click).
 */
export async function seedSampleWorkspace(
  adminUid: string,
  adminEmail: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const today = getTodayISO();

    for (const emp of SAMPLE_EMPLOYEES) {
      batch.set(doc(db, EMPLOYEES_COL, emp.id), {
        id: emp.id,
        name: emp.name,
        email: emp.email.toLowerCase(),
        department: emp.department,
        active: emp.active,
        addedAt: emp.addedAt || today,
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const agent of SAMPLE_IT_AGENTS) {
      if (agent.id === 'IT-101') continue; // Preserve workspace owner record
      batch.set(doc(db, IT_AGENTS_COL, agent.id), {
        id: agent.id,
        name: agent.name,
        email: agent.email.toLowerCase(),
        role: agent.role,
        active: agent.active,
        addedAt: agent.addedAt || today,
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ticket of SAMPLE_TICKETS) {
      const empMatch = SAMPLE_EMPLOYEES.find(
        (e) => e.name.toLowerCase() === ticket.requester.toLowerCase()
      );
      batch.set(doc(db, TICKETS_COL, ticket.id), {
        id: ticket.id,
        title: ticket.title,
        description: ticket.description,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        requester: ticket.requester,
        requesterEmail: (empMatch?.email ?? adminEmail).toLowerCase(),
        ownerUid: adminUid,
        employeeId: empMatch?.id ?? 'IT-CREATED',
        dateCreated: ticket.dateCreated || today,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'sample-seed');
  }
}
