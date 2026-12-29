# HelpDesk Lite — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Email Gate**: No authenticated user can read or write any document unless `request.auth.token.email_verified == true`.
2. **Employee Directory Isolation**: Only active IT admins can list/manage all employees. An employee can only read the single employee directory record whose lowercase `email` matches their own verified `request.auth.token.email`.
3. **IT Agent Invite Gate**: Only the bootstrapped workspace owner (`israeloladapo3@gmail.com`) or an existing active IT admin can invite/edit/disable/delete IT agents. Uninvited users cannot self-assign admin roles in `/admins/{uid}`.
4. **Instant Revocation**: Disabling an IT agent in `/itAgents/{agentId}` (`active: false`) immediately revokes `isAdmin()` privileges even if their `/admins/{uid}` document still exists.
5. **Ticket Ownership & Read Isolation**: Employees can only `get` or `list` tickets where `ownerUid == request.auth.uid` or `requesterEmail == request.auth.token.email.lower()`. Employees can never update status/priority or delete tickets.
6. **Ticket Creation Lock**: Non-admin employees can only create a ticket with `status == 'To Do'`, matching their own verified `uid`, `email`, and an active `/employeeDirectory/{employeeId}` record belonging to their email.
7. **Temporal & Schema Integrity**: Every string field enforces `.size()` bounds; every document enforces `hasAll()` + `hasOnly()`; `createdAt` equals `request.time` on create and is immutable on update; `updatedAt` equals `request.time` on create and update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified email read**: Signed-in user with `email_verified: false` tries `GET /tickets/HD-1001` -> `PERMISSION_DENIED`.
2. **Cross-employee ticket scrape**: Employee A (`alice@co.com`) tries `LIST /tickets` without owner/email filter -> `PERMISSION_DENIED`.
3. **Cross-employee ticket get**: Employee A tries `GET /tickets/HD-1002` owned by Bob -> `PERMISSION_DENIED`.
4. **Employee status escalation**: Employee A tries `UPDATE /tickets/HD-1001` with `{ status: 'Resolved' }` -> `PERMISSION_DENIED`.
5. **Employee ticket deletion**: Employee A tries `DELETE /tickets/HD-1001` -> `PERMISSION_DENIED`.
6. **Ticket created with pre-resolved status**: Employee A tries `CREATE /tickets/HD-1099` with `status: 'Resolved'` -> `PERMISSION_DENIED`.
7. **Identity spoofing on ticket create**: Employee A tries `CREATE /tickets/HD-1099` with `ownerUid: 'bob-uid'` -> `PERMISSION_DENIED`.
8. **Shadow field injection**: IT admin tries `CREATE /tickets/HD-1099` including extra ghost field `{ isApproved: true }` -> `PERMISSION_DENIED`.
9. **Self-promoted admin**: Uninvited verified user tries `CREATE /admins/attacker-uid` with `active: true` -> `PERMISSION_DENIED`.
10. **Spoofed bootstrap email**: User with `email: 'israeloladapo3@gmail.com'` and `email_verified: false` tries `LIST /employeeDirectory` -> `PERMISSION_DENIED`.
11. **Path ID poisoning**: User tries `CREATE /tickets/${'A'.repeat(200)}` -> `PERMISSION_DENIED`.
12. **Client timestamp forgery**: User tries `CREATE /tickets/HD-1099` with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
