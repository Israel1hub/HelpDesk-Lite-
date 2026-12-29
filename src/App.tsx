import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { RotateCcw } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  bulkCreateEmployeeDocs,
  createEmployeeDoc,
  createITAgentDoc,
  createTicketDoc,
  deleteEmployeeDoc,
  deleteITAgentDoc,
  deleteTicketDoc,
  ResolvedAccess,
  resolveUserAccess,
  seedSampleWorkspace,
  subscribeAllTickets,
  subscribeEmployees,
  subscribeITAgents,
  subscribeMyTickets,
  updateEmployeeDoc,
  updateITAgentDoc,
  updateTicketDoc,
} from './services/firestoreService';
import {
  AppView,
  EmployeeRecord,
  EmployeeView,
  ITAgentRecord,
  Ticket,
  TicketCategory,
  TicketFormData,
  TicketPriority,
  TicketStatus,
  ToastMessage,
  ToastType,
} from './types/ticket';
import {
  exportTicketsToCSV,
  generateNextEmployeeId,
  generateNextITAgentId,
  generateNextTicketId,
  generateUniqueTicketId,
  getTodayISO,
} from './utils/storage';
import { EmailAuthScreen, PortalSurface } from './components/EmailAuthScreen';
import { EmployeeShell } from './components/EmployeeShell';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { StatCards } from './components/StatCards';
import { CategoryBreakdown } from './components/CategoryBreakdown';
import { TicketTable, TicketFilters } from './components/TicketTable';
import { CategoriesView } from './components/CategoriesView';
import { EmployeesView } from './components/EmployeesView';
import { ITAgentsView } from './components/ITAgentsView';
import {
  EmployeePortal,
  EmployeeTicketSubmission,
} from './components/EmployeePortal';
import { TicketModal } from './components/TicketModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { ToastContainer } from './components/Toast';

const EMPTY_FILTERS: TicketFilters = {
  search: '',
  category: 'All',
  priority: 'All',
  status: 'All',
};

function readPortalFromLocation(): PortalSurface {
  if (typeof window === 'undefined') return 'employee';
  const path = window.location.pathname.toLowerCase();
  return path === '/it' || path.startsWith('/it/') ? 'it' : 'employee';
}

export default function App() {
  const [portal, setPortal] = useState<PortalSurface>(readPortalFromLocation);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [access, setAccess] = useState<ResolvedAccess | null>(null);
  const [accessLoading, setAccessLoading] = useState(false);

  // Navigation state scoped to each separate portal
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [activeEmployeeView, setActiveEmployeeView] =
    useState<EmployeeView>('submit');
  const [tableFilters, setTableFilters] =
    useState<TicketFilters>(EMPTY_FILTERS);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Live Firestore collections (admin collections only ever populated on /it for verified admins)
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [itAgents, setITAgents] = useState<ITAgentRecord[]>([]);

  // IT Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<Ticket | null>(null);
  const [isSampleDialogOpen, setIsSampleDialogOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const navigatePortal = useCallback((target: PortalSurface) => {
    const nextPath = target === 'it' ? '/it' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPortal(target);
    setIsMobileMenuOpen(false);
    setIsModalOpen(false);
    setEditingTicket(null);
    setTicketToDelete(null);
    if (target === 'employee') {
      setActiveEmployeeView('submit');
    } else {
      setActiveView('dashboard');
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPortal(readPortalFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  // Resolve verified user's server-side role from Firestore
  const loadAccessForUser = useCallback(async (user: User | null) => {
    if (!user) {
      setAccess(null);
      setTickets([]);
      setEmployees([]);
      setITAgents([]);
      return;
    }
    if (!user.emailVerified) {
      setAccess(null);
      return;
    }
    setAccessLoading(true);
    try {
      const resolved = await resolveUserAccess(user);
      setAccess(resolved);
    } finally {
      setAccessLoading(false);
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      void loadAccessForUser(user);
    });
    return unsubscribe;
  }, [loadAccessForUser]);

  const isReadyVerified =
    authReady &&
    authUser !== null &&
    authUser.emailVerified &&
    access !== null &&
    access.status === 'ready';
  const isAdmin = Boolean(isReadyVerified && access?.isAdmin);
  const verifiedEmailLower = (authUser?.email ?? '').trim().toLowerCase();

  // Separate Firestore subscriptions by portal AND role:
  // - /it + verified admin -> full queue, employee directory, IT agents
  // - / (Employee Portal) -> ONLY that user's own submitted tickets
  // - /it + non-admin employee -> ZERO subscriptions (blocked screen)
  useEffect(() => {
    if (!isReadyVerified || !verifiedEmailLower) {
      setTickets([]);
      setEmployees([]);
      setITAgents([]);
      return;
    }

    if (portal === 'it') {
      if (!isAdmin) {
        setTickets([]);
        setEmployees([]);
        setITAgents([]);
        return;
      }
      const unsubTickets = subscribeAllTickets(setTickets);
      const unsubEmployees = subscribeEmployees(setEmployees);
      const unsubAgents = subscribeITAgents(setITAgents);
      return () => {
        unsubTickets();
        unsubEmployees();
        unsubAgents();
      };
    }

    // Employee Portal (/): strictly own tickets only, never backend collections
    setEmployees([]);
    setITAgents([]);
    const unsubMyTickets = subscribeMyTickets(verifiedEmailLower, setTickets);
    return () => {
      unsubMyTickets();
    };
  }, [isReadyVerified, isAdmin, portal, verifiedEmailLower]);

  // Auth actions
  const handleEmailSignIn = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified) {
      showToast(
        'info',
        'Verification required',
        'Please click the verification link sent to your email inbox.'
      );
    }
  };

  const handleEmailSignUp = async (
    name: string,
    email: string,
    password: string
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    await sendEmailVerification(cred.user);
    showToast(
      'success',
      'Verification email sent',
      `Check ${email} and click the verification link.`
    );
  };

  const handleGoogleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handlePasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const handleCheckVerification = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setAuthUser(refreshed);
    if (refreshed.emailVerified) {
      await loadAccessForUser(refreshed);
    } else {
      showToast(
        'info',
        'Not verified yet',
        'Click the link in your email inbox, then try again.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveView('dashboard');
    setActiveEmployeeView('submit');
    setIsModalOpen(false);
    setEditingTicket(null);
    setTicketToDelete(null);
  };

  // Loading gate
  if (!authReady || accessLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-600">
            Verifying access...
          </p>
        </div>
      </div>
    );
  }

  // Unauthenticated gate (separate branding for Employee Portal vs IT Console)
  if (!authUser) {
    return (
      <>
        <EmailAuthScreen
          portal={portal}
          state={{ kind: 'auth' }}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onGoogleSignIn={handleGoogleSignIn}
          onPasswordReset={handlePasswordReset}
          onResendVerification={handleResendVerification}
          onCheckVerification={handleCheckVerification}
          onSwitchPortal={navigatePortal}
          onSignOut={handleSignOut}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Email inbox verification gate
  if (!authUser.emailVerified) {
    return (
      <>
        <EmailAuthScreen
          portal={portal}
          state={{ kind: 'verify-email', user: authUser }}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onGoogleSignIn={handleGoogleSignIn}
          onPasswordReset={handlePasswordReset}
          onResendVerification={handleResendVerification}
          onCheckVerification={handleCheckVerification}
          onSwitchPortal={navigatePortal}
          onSignOut={handleSignOut}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Directory authorization gate
  if (!access || access.status !== 'ready') {
    return (
      <>
        <EmailAuthScreen
          portal={portal}
          state={{
            kind: access?.status === 'disabled' ? 'disabled' : 'unregistered',
            user: authUser,
          }}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onGoogleSignIn={handleGoogleSignIn}
          onPasswordReset={handlePasswordReset}
          onResendVerification={handleResendVerification}
          onCheckVerification={handleCheckVerification}
          onSwitchPortal={navigatePortal}
          onSignOut={handleSignOut}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Strict barrier: employees CANNOT enter the IT Support backend (/it)
  if (portal === 'it' && !access.isAdmin) {
    return (
      <>
        <EmailAuthScreen
          portal="it"
          state={{ kind: 'it-restricted', user: authUser }}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onGoogleSignIn={handleGoogleSignIn}
          onPasswordReset={handlePasswordReset}
          onResendVerification={handleResendVerification}
          onCheckVerification={handleCheckVerification}
          onSwitchPortal={navigatePortal}
          onSignOut={handleSignOut}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Effective employee record for the standalone Employee Portal
  const effectiveEmployeeRecord: EmployeeRecord =
    access.employeeRecord ?? {
      id: access.activeAgent?.id ?? 'IT-101',
      name: access.activeAgent?.name ?? (authUser.displayName || 'IT Admin'),
      email: verifiedEmailLower,
      department: 'IT Support',
      active: true,
      addedAt: getTodayISO(),
    };

  // Employee ticket submission uses collision-free random IDs so employees never collide or peek at other IDs
  const handleEmployeeSubmit = async (
    submission: EmployeeTicketSubmission
  ): Promise<Ticket> => {
    const id = generateUniqueTicketId();
    const today = getTodayISO();
    await createTicketDoc({
      id,
      title: submission.title,
      description: submission.description,
      category: submission.category,
      priority: submission.priority,
      status: 'To Do',
      requester: submission.requester,
      requesterEmail: submission.requesterEmail,
      ownerUid: authUser.uid,
      employeeId: submission.employeeId,
      dateCreated: today,
    });
    const created: Ticket = {
      id,
      title: submission.title,
      description: submission.description,
      category: submission.category,
      priority: submission.priority,
      status: 'To Do',
      requester: submission.requester,
      requesterEmail: submission.requesterEmail,
      ownerUid: authUser.uid,
      employeeId: submission.employeeId,
      dateCreated: today,
      createdAt: new Date().toISOString(),
    };
    showToast(
      'success',
      'Ticket submitted',
      `${id} was sent to IT Support with status "To Do".`
    );
    return created;
  };

  // =========================================================================
  // SURFACE 1: STANDALONE EMPLOYEE PORTAL (/) — Zero IT backend UI or sidebar
  // =========================================================================
  if (portal === 'employee') {
    return (
      <>
        <EmployeeShell
          activeEmployeeView={activeEmployeeView}
          onSelectEmployeeView={setActiveEmployeeView}
          myTicketsCount={tickets.length}
          userName={effectiveEmployeeRecord.name}
          userEmail={verifiedEmailLower}
          isAdmin={access.isAdmin}
          onOpenITConsole={
            access.isAdmin ? () => navigatePortal('it') : undefined
          }
          onSignOut={handleSignOut}
        >
          <EmployeePortal
            tickets={tickets}
            verifiedEmployee={effectiveEmployeeRecord}
            activeEmployeeView={activeEmployeeView}
            onChangeEmployeeView={setActiveEmployeeView}
            onSubmitTicket={handleEmployeeSubmit}
          />
        </EmployeeShell>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // =========================================================================
  // SURFACE 2: IT SUPPORT BACKEND CONSOLE (/it) — Verified IT admins only
  // =========================================================================
  const openCount = tickets.filter((t) => t.status === 'To Do').length;
  const activeEmployeesCount = employees.filter((e) => e.active).length;
  const activeAgentsCount = itAgents.filter((a) => a.active).length;

  const handleCopyValue = (value: string, label: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        void navigator.clipboard.writeText(value).catch(() => {});
      }
      showToast('info', 'Copied', `${label} (${value}) copied.`);
    } catch {
      showToast('info', label, value);
    }
  };

  const handleSaveTicket = (data: TicketFormData, existingId?: string) => {
    if (!access.isAdmin) return;
    if (existingId) {
      void updateTicketDoc(existingId, {
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        status: data.status,
        requester: data.requester,
      }).then(() => {
        showToast('success', 'Ticket updated', `${existingId} saved.`);
      });
    } else {
      const newId = generateNextTicketId(tickets);
      const matchedEmp = employees.find(
        (e) => e.name.toLowerCase() === data.requester.trim().toLowerCase()
      );
      void createTicketDoc({
        id: newId,
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        status: data.status,
        requester: data.requester,
        requesterEmail: matchedEmp?.email ?? verifiedEmailLower,
        ownerUid: authUser.uid,
        employeeId: matchedEmp?.id ?? 'IT-CREATED',
        dateCreated: data.dateCreated || getTodayISO(),
      }).then(() => {
        showToast('success', 'Ticket created', `${newId} added to queue.`);
      });
    }
    setIsModalOpen(false);
    setEditingTicket(null);
  };

  const handleStatusChange = (ticketId: string, nextStatus: TicketStatus) => {
    if (!access.isAdmin) return;
    void updateTicketDoc(ticketId, { status: nextStatus }).then(() => {
      showToast('info', 'Status updated', `${ticketId} moved to ${nextStatus}.`);
    });
  };

  const handlePriorityChange = (
    ticketId: string,
    nextPriority: TicketPriority
  ) => {
    if (!access.isAdmin) return;
    void updateTicketDoc(ticketId, { priority: nextPriority }).then(() => {
      showToast(
        'info',
        'Priority updated',
        `${ticketId} priority set to ${nextPriority}.`
      );
    });
  };

  const handleConfirmDelete = (ticket: Ticket) => {
    if (!access.isAdmin) return;
    void deleteTicketDoc(ticket.id).then(() => {
      setTicketToDelete(null);
      if (editingTicket?.id === ticket.id) {
        setIsModalOpen(false);
        setEditingTicket(null);
      }
      showToast('success', 'Ticket deleted', `${ticket.id} removed.`);
    });
  };

  const handleAddEmployee = (data: {
    name: string;
    email: string;
    department: string;
  }): { ok: true } | { ok: false; error: string } => {
    if (!access.isAdmin) {
      return { ok: false, error: 'IT Admin access required.' };
    }
    const emailLower = data.email.trim().toLowerCase();
    if (!emailLower || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) {
      return { ok: false, error: 'A valid work email address is required.' };
    }
    if (employees.some((e) => e.email.trim().toLowerCase() === emailLower)) {
      return {
        ok: false,
        error: 'An employee with this email is already registered.',
      };
    }

    const record: EmployeeRecord = {
      id: generateNextEmployeeId(employees),
      name: data.name.trim(),
      email: emailLower,
      department: data.department.trim() || 'General',
      active: true,
      addedAt: getTodayISO(),
    };
    void createEmployeeDoc(authUser.uid, record).then(() => {
      showToast(
        'success',
        'Employee authorized',
        `${record.name} (${record.email}) can now verify their email and enter.`
      );
    });
    return { ok: true };
  };

  const handleBulkAddEmployees = (
    entries: { name: string; department: string; email: string }[]
  ) => {
    if (!access.isAdmin || entries.length === 0) return;
    const seenEmails = new Set(
      employees.map((e) => e.email.trim().toLowerCase())
    );
    const combined = [...employees];
    const toCreate: EmployeeRecord[] = [];
    const today = getTodayISO();

    for (const entry of entries) {
      const emailLower = entry.email.trim().toLowerCase();
      if (
        !emailLower ||
        !emailLower.includes('@') ||
        seenEmails.has(emailLower)
      ) {
        continue;
      }
      seenEmails.add(emailLower);
      const rec: EmployeeRecord = {
        id: generateNextEmployeeId(combined),
        name: entry.name.trim(),
        department: entry.department.trim() || 'General',
        email: emailLower,
        active: true,
        addedAt: today,
      };
      combined.push(rec);
      toCreate.push(rec);
    }

    if (toCreate.length === 0) {
      showToast(
        'info',
        'No employees imported',
        'Each row requires a unique valid work email address.'
      );
      return;
    }

    void bulkCreateEmployeeDocs(authUser.uid, toCreate).then(() => {
      showToast(
        'success',
        `Imported ${toCreate.length} ${toCreate.length === 1 ? 'employee' : 'employees'}`,
        'They can now sign in and verify via their work email.'
      );
    });
  };

  const handleToggleEmployeeActive = (employeeId: string) => {
    if (!access.isAdmin) return;
    const target = employees.find((e) => e.id === employeeId);
    if (!target) return;
    const nextActive = !target.active;
    void updateEmployeeDoc(employeeId, { active: nextActive }).then(() => {
      showToast(
        'info',
        nextActive ? 'Employee enabled' : 'Employee disabled',
        `${target.email} is now ${nextActive ? 'active' : 'blocked'}.`
      );
    });
  };

  const handleDeleteEmployee = (employeeId: string) => {
    if (!access.isAdmin) return;
    const target = employees.find((e) => e.id === employeeId);
    void deleteEmployeeDoc(employeeId).then(() => {
      if (target) {
        showToast('success', 'Employee removed', `${target.name} removed.`);
      }
    });
  };

  const handleAddITAgent = async (data: {
    name: string;
    email: string;
    role: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!access.isAdmin) {
      return { ok: false, error: 'IT Admin access required.' };
    }
    const emailLower = data.email.trim().toLowerCase();
    if (itAgents.some((a) => a.email.trim().toLowerCase() === emailLower)) {
      return {
        ok: false,
        error: 'An IT agent with that email is already authorized.',
      };
    }

    const record: ITAgentRecord = {
      id: generateNextITAgentId(itAgents),
      name: data.name.trim(),
      email: emailLower,
      role: data.role.trim() || 'Support Specialist',
      active: true,
      addedAt: getTodayISO(),
    };
    await createITAgentDoc(authUser.uid, record);
    showToast(
      'success',
      'IT agent authorized',
      `${record.id} assigned to ${record.email}.`
    );
    return { ok: true };
  };

  const handleToggleITAgentActive = (agentId: string) => {
    if (!access.isAdmin) return;
    const target = itAgents.find((a) => a.id === agentId);
    if (!target) return;
    if (target.active && activeAgentsCount <= 1) {
      showToast(
        'error',
        'Cannot disable last active agent',
        'At least one active IT agent must remain.'
      );
      return;
    }
    const nextActive = !target.active;
    void updateITAgentDoc(agentId, { active: nextActive }).then(() => {
      showToast(
        'info',
        nextActive ? 'IT agent enabled' : 'IT agent disabled',
        `${target.email} access updated.`
      );
    });
  };

  const handleDeleteITAgent = (agentId: string) => {
    if (!access.isAdmin) return;
    const target = itAgents.find((a) => a.id === agentId);
    if (!target) return;
    if (target.active && activeAgentsCount <= 1) {
      showToast(
        'error',
        'Cannot remove last active agent',
        'At least one active IT agent must remain.'
      );
      return;
    }
    void deleteITAgentDoc(agentId).then(() => {
      showToast('success', 'IT agent removed', `${target.name} removed.`);
    });
  };

  const handleLoadSamples = async () => {
    if (!access.isAdmin) return;
    setSeeding(true);
    try {
      await seedSampleWorkspace(authUser.uid, verifiedEmailLower);
      setIsSampleDialogOpen(false);
      showToast(
        'success',
        'Sample data loaded',
        'Sample tickets, employees, and IT agents were added to Firestore.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const navigateToFilteredTickets = (partial: Partial<TicketFilters>) => {
    setTableFilters({ ...EMPTY_FILTERS, ...partial });
    setActiveView('tickets');
  };

  const handleExportCSV = () => {
    if (!access.isAdmin || tickets.length === 0) return;
    exportTicketsToCSV(tickets);
    showToast(
      'success',
      'CSV exported',
      `Downloaded ${tickets.length} support tickets.`
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenCreate={() => {
          setEditingTicket(null);
          setIsModalOpen(true);
        }}
        onOpenEmployeePortal={() => navigatePortal('employee')}
        openCount={openCount}
        totalCount={tickets.length}
        activeEmployeesCount={activeEmployeesCount}
        activeAgentsCount={activeAgentsCount}
        userEmail={verifiedEmailLower}
        activeAgentLabel={
          access.activeAgent
            ? `${access.activeAgent.name} (${access.activeAgent.id})`
            : undefined
        }
        onSignOut={handleSignOut}
        onLoadSamples={() => setIsSampleDialogOpen(true)}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeView={activeView}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenCreate={() => {
            setEditingTicket(null);
            setIsModalOpen(true);
          }}
          onOpenEmployeePortal={() => navigatePortal('employee')}
          onExportCSV={handleExportCSV}
          onSignOut={handleSignOut}
          canExport={tickets.length > 0}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeView === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  Support Overview
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Manage all verified employee IT requests, adjust priorities,
                  update statuses, and track resolution progress.
                </p>
              </div>

              <StatCards
                tickets={tickets}
                onFilterByStatus={(status) =>
                  navigateToFilteredTickets({ status })
                }
              />

              <CategoryBreakdown
                tickets={tickets}
                onSelectCategory={(category: TicketCategory) =>
                  navigateToFilteredTickets({ category })
                }
                onSelectPriority={(priority: TicketPriority) =>
                  navigateToFilteredTickets({ priority })
                }
              />

              <TicketTable
                tickets={tickets}
                title="Recent Tickets"
                subtitle="Latest support requests synced live from Firestore"
                showFilters={false}
                maxRows={5}
                onViewAll={() => navigateToFilteredTickets({})}
                onEditTicket={(ticket) => {
                  setEditingTicket(ticket);
                  setIsModalOpen(true);
                }}
                onDeleteTicket={setTicketToDelete}
                onStatusChange={handleStatusChange}
                onPriorityChange={handlePriorityChange}
                onCreateTicket={() => {
                  setEditingTicket(null);
                  setIsModalOpen(true);
                }}
                onResetSamples={() => setIsSampleDialogOpen(true)}
              />
            </div>
          )}

          {activeView === 'tickets' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  All Support Tickets
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Search, filter, change priority or status inline, view
                  descriptions, edit, or delete tickets.
                </p>
              </div>

              <TicketTable
                tickets={tickets}
                title="Ticket Queue"
                subtitle="Click any ticket ID or title to read full description and edit"
                showFilters
                filters={tableFilters}
                onFiltersChange={setTableFilters}
                onEditTicket={(ticket) => {
                  setEditingTicket(ticket);
                  setIsModalOpen(true);
                }}
                onDeleteTicket={setTicketToDelete}
                onStatusChange={handleStatusChange}
                onPriorityChange={handlePriorityChange}
                onCreateTicket={() => {
                  setEditingTicket(null);
                  setIsModalOpen(true);
                }}
                onResetSamples={() => setIsSampleDialogOpen(true)}
              />
            </div>
          )}

          {activeView === 'categories' && (
            <CategoriesView
              tickets={tickets}
              onSelectCategory={(category) =>
                navigateToFilteredTickets({ category })
              }
            />
          )}

          {activeView === 'employees' && (
            <EmployeesView
              employees={employees}
              tickets={tickets}
              onAddEmployee={handleAddEmployee}
              onBulkAddEmployees={handleBulkAddEmployees}
              onToggleEmployeeActive={handleToggleEmployeeActive}
              onDeleteEmployee={handleDeleteEmployee}
              onCopyEmployeeId={(id, name) =>
                handleCopyValue(id, `${name}'s Employee ID`)
              }
            />
          )}

          {activeView === 'agents' && (
            <ITAgentsView
              agents={itAgents}
              activeAgentId={access.activeAgent?.id ?? 'IT-101'}
              onAddAgent={handleAddITAgent}
              onToggleAgentActive={handleToggleITAgentActive}
              onDeleteAgent={handleDeleteITAgent}
              onCopyValue={handleCopyValue}
            />
          )}
        </main>
      </div>

      <TicketModal
        isOpen={isModalOpen}
        editingTicket={editingTicket}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTicket(null);
        }}
        onSave={handleSaveTicket}
        onRequestDelete={setTicketToDelete}
      />

      <DeleteConfirmModal
        ticket={ticketToDelete}
        onCancel={() => setTicketToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      {isSampleDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSampleDialogOpen(false);
          }}
        >
          <div className="animate-modal-in w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Load sample dataset into Firestore?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Adds sample employees, an IT agent entry, and 8 example
                  tickets into your database for quick exploration.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsSampleDialogOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={handleLoadSamples}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {seeding ? 'Loading...' : 'Load Samples'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
