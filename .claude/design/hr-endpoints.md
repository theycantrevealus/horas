# HR Endpoints (gateway_hr)

Status: **Draft for discussion** (2026-11-10). Collections: `human-resource-collections.md`, `account-and-workforce-collections.md`. All routes are under `/v1`, need a signed-in user, and act only inside the user's tenant. `me` routes are self-service: they act on the employee linked to the signed-in account.

We walk through the groups in order; each group is agreed before it is built.

Built so far: **1.1 Organizations** (PR #7), **1.2 Facilities** (PR #10), **1.3 Code concepts** (PR #14), **1.4 Organization units** (PR #17), **1.5 Positions** (PR #19), **1.6 HR parameters** (PR #21) **2.1 Employee records** (PR #23) **2.2 Private profile** (PR #25) and **2.3 Employment contracts** (PR #27). The HR events to identity are built too (PR #29 and #30, `plans/gateway-hr-events-to-identity.md`), **2.4 Position assignments** (PR #31) and **2.5 Committee memberships** (PR #35) and **3.1 Licences** (PR #38 and #39) and **3.2 Professional credits** (PR #42 and #43) and **4.1 Privilege catalog** (PR #47) and **4.2 Credential applications** (PR #51, #53 and #54) and **4.3 SPK and granted privileges** (PR #60, #62 and #64) and **4.4 Renewals**, a follow-up of 4.2 and 4.3 (PR #68 and #70) and **5.1 Shift definitions** (PR #74) and **5.2 Holiday calendars** (PR #78 and #80) and **5.3 Coverage requirements** (PR #83) and **5.4 Rosters** (PR #87) and **5.5 Roster assignments** (PR #91, #93 and #94) and **5.6 Imports** (PR #97 and #99) and **5.7 Shift swaps** (PR #103 and #104) and **5.8 Practice schedules** (PR #108 and #109), which completes the rostering block, and **6 Clinical eligibility** (PR #113), which completes the endpoint groups of this plan. Group 8 (leave) was added on 2026-11-18 and is built: **8.1 Leave types and policies** (PR #123), **8.2 Balances** (PR #124 and #125, with the worker jobs), **8.3 Requests and approval** (PR #127 and #128) and **8.4 Roster and practice-schedule link** (PR #129 and #130). The build order and status of every group is in `plans/2026-11-10-gateway-hr-plan.md` section 3; the rules each endpoint follows are in `../rules/back-end/workforce.md`.

## 1. Organization structure and reference data

### 1.1 Organizations (legal employers)
| Endpoint | Purpose |
|---|---|
| `GET /organizations` | List the employers of the tenant. |
| `POST /organizations` | Register an employer (legal name, country, currency). |
| `GET /organizations/:id` | View one employer. |
| `PATCH /organizations/:id` | Edit an employer or mark it inactive. |

### 1.2 Facilities (hospital and clinic sites)
| Endpoint | Purpose |
|---|---|
| `GET /facilities` | List hospital and clinic sites. |
| `POST /facilities` | Add a site with its time zone and holiday calendars. |
| `GET /facilities/:id` | View one site. |
| `PATCH /facilities/:id` | Edit a site or mark it inactive. |

### 1.3 Code concepts (codes the rules depend on)
| Endpoint | Purpose |
|---|---|
| `GET /code-concepts` | List the codes of one code system (for example workforce categories, licence types). |
| `POST /code-concepts` | Add a hospital-specific code. |
| `PATCH /code-concepts/:id` | Edit a code's names and properties, or retire it. |
| `POST /code-concepts/import` | Load a ready-made set of codes, such as the Indonesian defaults. |

### 1.4 Organization units (org chart)
| Endpoint | Purpose |
|---|---|
| `GET /units` | List units of a facility, optionally under one parent. |
| `GET /units/tree` | Show a facility's organization chart as a tree. |
| `POST /units` | Create a unit (directorate, ward, polyclinic, ...). |
| `GET /units/:id` | View one unit with its current head. |
| `PATCH /units/:id` | Edit a unit's name, type or clinical flag. |
| `POST /units/:id/move` | Move a unit under another parent. |
| `POST /units/:id/close` | Close a unit that no longer has staff or sub-units. |

### 1.5 Positions
| Endpoint | Purpose |
|---|---|
| `GET /positions` | List positions of a unit. |
| `POST /positions` | Create a position, including the unit's head position. |
| `GET /positions/:id` | View one position with who holds it. |
| `PATCH /positions/:id` | Edit title, grade, allowed professions or headcount. |
| `POST /positions/:id/close` | Close a position that nobody holds. |

### 1.6 HR parameters
| Endpoint | Purpose |
|---|---|
| `GET /parameters` | List parameter values set for the tenant, facilities and units. |
| `GET /parameters/effective` | Show the value in force for one parameter, place and date. |
| `POST /parameters` | Set a parameter value from a date (for example `MAX_WEEKLY_HOURS` for one facility). |
| `GET /parameters/catalog` | List the parameter keys with their type, default and allowed scopes. |

## 2. Employees

### 2.1 Employee records
| Endpoint | Purpose |
|---|---|
| `GET /employees` | Search employees by name, number, status, category or unit. |
| `POST /employees` | Register a new employee (starts in `onboarding`). |
| `GET /employees/:id` | View an employee's public and internal data. |
| `PATCH /employees/:id` | Edit an employee's name, profession, specialties or contacts. |
| `POST /employees/:id/status` | Change employment status: probation, active, suspended or separated (with reason and date). |
| `GET /employees/me` | Self-service: view my own record. |

### 2.2 Private profile (confidential)
| Endpoint | Purpose |
|---|---|
| `GET /employees/:id/private-profile` | View birth date, addresses, family and masked identifiers (HR and payroll only). |
| `PUT /employees/:id/private-profile` | Create or update the confidential profile. |
| `PUT /employees/:id/private-profile/identifiers` | Replace national id, passport, tax and insurance numbers. |
| `PUT /employees/:id/private-profile/bank-accounts` | Replace salary bank accounts. |
| `GET /employees/:id/private-profile/identifiers/:system` | Reveal one identifier in full (recorded as an access). |
| `GET /employees/me/private-profile` | Self-service: view my own confidential profile. |

### 2.3 Employment contracts
| Endpoint | Purpose |
|---|---|
| `GET /employees/:id/contracts` | List an employee's contracts, past and current. |
| `POST /contracts` | Create a contract draft (employer, type, dates, probation). |
| `PATCH /contracts/:id` | Correct a draft contract before it is activated. |
| `GET /contracts/:id` | View one contract. |
| `POST /contracts/:id/activate` | Make a draft contract the active one. |
| `POST /contracts/:id/end` | End a contract on its end date. |
| `POST /contracts/:id/terminate` | End a contract early, with a reason. |

### 2.4 Position assignments
| Endpoint | Purpose |
|---|---|
| `GET /employees/:id/assignments` | List an employee's positions, past and current. |
| `GET /units/:id/assignments` | List who works in a unit. |
| `POST /assignments` | Assign an employee to a position (hire, transfer, promotion, acting). |
| `POST /assignments/:id/end` | End an assignment on a date. |

### 2.5 Committee memberships
| Endpoint | Purpose |
|---|---|
| `GET /committee-memberships` | List members of a facility's committees. |
| `POST /committee-memberships` | Appoint someone to a committee (chair, secretary, member, mitra bestari). |
| `POST /committee-memberships/:id/end` | End a membership. |

## 3. Professional licences

### 3.1 Licences (STR, SIP and others)
| Endpoint | Purpose |
|---|---|
| `GET /licenses` | List licences by status or expiring within a number of days (expiry report). |
| `GET /employees/:id/licenses` | List one employee's licences. |
| `POST /licenses` | HR registers a licence (starts `pending_verification`). |
| `POST /employees/me/licenses` | Self-service: submit my own licence. |
| `GET /licenses/:id` | View one licence with its verification. |
| `POST /licenses/:id/verify` | Record verification: match makes it valid (and supersedes the old SIP), mismatch rejects it. |
| `POST /licenses/:id/revoke` | Record a revocation by the issuing authority. |

### 3.2 Professional credits (SKP / CME)
| Endpoint | Purpose |
|---|---|
| `GET /employees/:id/cpd-records` | List an employee's credit records. |
| `POST /cpd-records` | HR records earned credits. |
| `POST /employees/me/cpd-records` | Self-service: submit my own credits. |
| `POST /cpd-records/:id/review` | Accept or reject submitted credits. |
| `GET /employees/:id/cpd-summaries` | Show credit totals per credit system. |
| `PUT /employees/:id/cpd-summaries/:system` | Record the total read from a national platform. |

## 4. Credentialing and clinical privileges

### 4.1 Privilege catalog
| Endpoint | Purpose |
|---|---|
| `GET /privileges` | List privileges that can be requested, by committee or profession. |
| `POST /privileges` | Add a privilege to the catalog. |
| `GET /privileges/:id` | View one privilege. |
| `PATCH /privileges/:id` | Edit a privilege's names, professions or required evidence. |
| `POST /privileges/:id/retire` | Stop new requests for a privilege. |

### 4.2 Credential applications
| Endpoint | Purpose |
|---|---|
| `GET /credential-applications` | Committee work queue: applications by status and age. |
| `POST /credential-applications` | Start an application (initial or temporary; re-credentialing and extension wait for 4.3). |
| `GET /credential-applications/:id` | View an application. |
| `PATCH /credential-applications/:id` | Edit a draft: privileges, units, documents. |
| `POST /credential-applications/:id/submit` | Send the application to the committee. |
| `POST /credential-applications/:id/withdraw` | Applicant withdraws before assessment. |
| `POST /credential-applications/:id/start-review` | Committee starts checking completeness. |
| `POST /credential-applications/:id/return` | Committee sends it back for missing documents. |
| `POST /credential-applications/:id/assessors` | Committee appoints assessors (mitra bestari). |
| `POST /credential-applications/:id/conflict-declaration` | Assessor declares a conflict of interest, or none. |
| `POST /credential-applications/:id/assessments` | Assessor records their assessment of each privilege. |
| `GET /credential-applications/:id/assessments` | Committee reads the assessments (each one read is recorded as an access). |
| `POST /credential-applications/:id/recommendation` | Committee signs its recommendation to the Director. |

### 4.3 SPK and granted privileges

Plan: `plans/gateway-hr-4-3-spk-and-granted-privileges.md` (built; decision SP10 added a `lift-suspension` route for grants, so 4.3 has 11 endpoints).
| Endpoint | Purpose |
|---|---|
| `POST /credential-applications/:id/decision` | Director approves (creates the SPK) or rejects. Moved here from 4.2 (`plans/gateway-hr-4-2-credential-applications.md` AP2). |
| `GET /clinical-appointments` | List SPKs by status or expiring soon. |
| `GET /employees/:id/clinical-appointments` | List one practitioner's SPKs. |
| `GET /clinical-appointments/:id` | View an SPK with its granted privileges (RKK). |
| `POST /clinical-appointments/:id/suspend` | Suspend a whole SPK by Director decision. |
| `POST /clinical-appointments/:id/lift-suspension` | Lift a suspension by a new decision. |
| `POST /clinical-appointments/:id/revoke` | Revoke an SPK permanently. |
| `GET /privilege-grants` | Privilege directory: who holds a privilege, with which condition. |
| `POST /privilege-grants/:id/suspend` | Suspend one granted privilege. |
| `POST /privilege-grants/:id/revoke` | Revoke one granted privilege. |

### 4.4 Renewals
No new routes. Plan: `plans/gateway-hr-4-4-renewals.md` (built). It changes two routes of 4.2 and 4.3:

| Endpoint | Change |
|---|---|
| `POST /credential-applications` | Also accepts type `recredentialing` and `privilege_extension`, with `previousAppointmentId` (the applicant's current SPK being renewed). |
| `POST /credential-applications/:id/decision` | Approving a renewal issues the new SPK, supersedes the old SPK and its grants, and carries privileges over. |

## 5. Rostering

### 5.1 Shift definitions

Plan: `plans/gateway-hr-5-1-shift-definitions.md` (built, PR #74).
| Endpoint | Purpose |
|---|---|
| `GET /shift-definitions` | List a facility's shifts (P, S, M, L, ...). |
| `POST /shift-definitions` | Define a shift with times, paid minutes and night flag. |
| `PATCH /shift-definitions/:id` | Edit a shift (past assignments keep their copy). |
| `POST /shift-definitions/:id/retire` | Stop a shift from being assigned. |

### 5.2 Holiday calendars

Plan: `plans/gateway-hr-5-2-holiday-calendars.md` (built, PR #78 and #80).
| Endpoint | Purpose |
|---|---|
| `GET /holiday-calendars` | View a calendar's holidays for a year. |
| `POST /holiday-calendars` | Create a calendar for a year. |
| `POST /holiday-calendars/:id/holidays` | HR adds a holiday by hand. |
| `POST /holiday-calendars/:id/holidays/remove` | HR removes a holiday (imported or manual). |
| `POST /holiday-calendars/:id/imports` | Upload a holiday CSV to check before applying. |

### 5.3 Coverage requirements

Plan: `plans/gateway-hr-5-3-coverage-requirements.md` (built, PR #83).
| Endpoint | Purpose |
|---|---|
| `GET /coverage-requirements` | List minimum staffing rules of a unit. |
| `POST /coverage-requirements` | Add a minimum staffing rule for a shift. |
| `PATCH /coverage-requirements/:id` | Edit a rule. |
| `POST /coverage-requirements/:id/retire` | Stop checking a rule. |

### 5.4 Rosters

Plan: `plans/gateway-hr-5-4-rosters.md` (built, PR #87). `validate` and `coverage-overrides` move to 5.5 with the assignments they check (RS1).
| Endpoint | Purpose |
|---|---|
| `GET /rosters` | List rosters by unit and period. |
| `POST /rosters` | Create a draft roster, optionally pre-filled from the previous period. |
| `GET /rosters/:id` | View a roster with its assignments. |
| `POST /rosters/:id/submit` | Send for approval. |
| `POST /rosters/:id/approve` | Approve a submitted roster. |
| `POST /rosters/:id/return` | Return it to draft with a reason. |
| `POST /rosters/:id/publish` | Publish to staff and other modules. |
| `POST /rosters/:id/close` | Close the period after attendance is reconciled. |

### 5.5 Roster assignments

Plan: `plans/gateway-hr-5-5-roster-assignments.md` (built, PR #91, #93 and #94). `POST /rosters/:id/imports` moves to 5.6 and `POST /roster-assignments/:id/resolve-flag` to the group that builds the checks that raise the flags (a worker job); the assignment list is new (RA1 to RA3).

| Endpoint | Purpose |
|---|---|
| `GET /rosters/:id/assignments` | List a roster's assignments. |
| `POST /rosters/:id/assignments` | Add one person to one shift on one date. |
| `PATCH /roster-assignments/:id` | Change an assignment (reason required after publication). |
| `POST /roster-assignments/:id/cancel` | Cancel an assignment. |
| `POST /rosters/:id/validate` | Check all rules and coverage, and list violations. |
| `POST /rosters/:id/coverage-overrides` | Accept a coverage gap with a reason. |
| `GET /units/:id/on-duty` | Who is on duty in a unit at a moment (for clinical modules). |
| `GET /employees/me/roster` | Self-service: my shifts for a date range. |

### 5.6 Imports (shared by rosters and holidays)

Plan: `plans/gateway-hr-5-6-imports.md` (built, PR #97 and #99). The generic `POST /hr-imports/:id/apply` is not built: the roster import checks and applies on one route, like the holiday import (IM1).

| Endpoint | Purpose |
|---|---|
| `POST /rosters/:id/imports` | Upload a roster CSV to check; with `apply=true&checkId=` and the same file again, apply it (moved from 5.5, RA2). |
| `GET /hr-imports/:id` | View an import's status, counts and row errors (roster or holiday). |
| `POST /hr-imports/:id/cancel` | Discard a checked import. |

### 5.7 Shift swaps

Plan: `plans/gateway-hr-5-7-shift-swaps.md` (built, PR #103 and #104). It adds `GET /employees/me/shift-swaps` (SW1).

| Endpoint | Purpose |
|---|---|
| `GET /shift-swaps` | List swap requests (mine, or my unit's for a Head of Unit). |
| `POST /shift-swaps` | Ask to swap or give away a shift. |
| `POST /shift-swaps/:id/accept` | Counterpart accepts. |
| `POST /shift-swaps/:id/approve` | Head of Unit approves; the assignments change. |
| `POST /shift-swaps/:id/reject` | Head of Unit rejects with a reason. |
| `POST /shift-swaps/:id/cancel` | Requester cancels. |

### 5.8 Practice schedules (outpatient)

Plan: `plans/gateway-hr-5-8-practice-schedules.md` (built, PR #108 and #109). The six endpoints stay; `GET /practice-schedules` with `date` answers the sessions of that date (PS2).

| Endpoint | Purpose |
|---|---|
| `GET /practice-schedules` | Which doctors practise in a polyclinic on a date, with quotas (for registration). |
| `POST /practice-schedules` | Add a doctor's weekly session. |
| `PATCH /practice-schedules/:id` | Change a session's time, quota or validity. |
| `POST /practice-schedules/:id/end` | End a session from a date. |
| `POST /practice-schedules/:id/exceptions` | Cancel or move one session on a date. |
| `POST /practice-schedule-exceptions/:id/cancel` | Undo an exception. |

## 6. Clinical eligibility

Plan: `plans/gateway-hr-6-clinical-eligibility.md` (built, PR #113). The one endpoint stays; it takes `unitId` (required), `date` and `privilegeId` as query and answers every condition checked.

| Endpoint | Purpose |
|---|---|
| `GET /employees/:id/eligibility` | Is this practitioner clinically eligible in a unit on a date, optionally for one privilege? Names the failing condition. |

## 8. Leave

Business source: HR spec 9.4 (agreed 2026-11-18). Collections: `human-resource-collections.md` section 9 (all built). Four sub-groups, built in this order; the plans are in `plans/`. 8.3 and 8.4 are released together: an approval without its roster effects would leave people on leave planned to work.

### 8.1 Leave types and policies

Plan: `plans/gateway-hr-8-1-leave-policies.md` (built, PR #123). The four endpoints are built as listed. Leave types are code concepts (`id.leave-type`), managed through `/code-concepts` (1.3).

| Endpoint | Purpose |
|---|---|
| `GET /leave-policies` | List the policies of the tenant, by leave type, or the versions in force on a date. |
| `POST /leave-policies` | Add a policy version for a leave type, from a date. |
| `PATCH /leave-policies/:id` | Edit a version no request has used yet. |
| `POST /leave-policies/import` | Load a country bundle, such as the Indonesian starter policies (HR spec 9.4.8). |

### 8.2 Balances

Plan: `plans/gateway-hr-8-2-leave-balances.md` (built, PR #124 for the ledger, balances and endpoints and PR #125 for the worker jobs: grants, carry-over and expiry, collective leave; `human-resource-collections.md` 9.7). The four endpoints are built as listed.

| Endpoint | Purpose |
|---|---|
| `GET /employees/:id/leave-balances` | An employee's balance per leave type: granted, used, pending, available, carried over, expiring. |
| `GET /employees/:id/leave-ledger` | The entries behind a balance. |
| `POST /employees/:id/leave-adjustments` | HR Manager adds or removes days with a reason. |
| `GET /employees/me/leave-balances` | Self-service: my balances. |

### 8.3 Requests and approval

Plan: `plans/gateway-hr-8-3-leave-requests.md` (built, PR #127 for the requests, details, proof and pending days and PR #128 for the decisions, cancel and change of type; rules as built: `workforce.md` 3t). The thirteen endpoints are built as listed. The routes need a sign-in only and the service decides by role (`authentication.md` 2), except `POST /leave-requests` (`:write`) and `POST /leave-requests/:id/change-type` (`:change-type`); `GET /leave-requests` needs `:read` unless `waitingForMe=true`.

| Endpoint | Purpose |
|---|---|
| `POST /leave-requests/preview` | Propose the day breakdown and check the balance before requesting. |
| `POST /employees/me/leave-requests` | Self-service: request leave. |
| `POST /leave-requests` | HR Admin requests leave on an employee's behalf. |
| `GET /employees/me/leave-requests` | Self-service: my requests. |
| `GET /leave-requests` | Queues and lists: by unit, status, employee, period, or waiting for me. |
| `GET /leave-requests/:id` | View a request with its day breakdown and decisions. |
| `GET /leave-requests/:id/details` | Read the reason and proof (highly confidential, recorded). |
| `PUT /leave-requests/:id/proof` | Attach the proof. |
| `PATCH /leave-requests/:id/days` | The deciding Head adjusts the day breakdown before approving. |
| `POST /leave-requests/:id/approve` | Approve the current step; the first step names the replacement. |
| `POST /leave-requests/:id/reject` | Reject the current step with a reason. |
| `POST /leave-requests/:id/cancel` | Cancel a pending request, or an approved one that has not started. |
| `POST /leave-requests/:id/change-type` | HR Admin changes the type of an approved request (missing proof). |

### 8.4 Roster and practice-schedule link

Plan: `plans/gateway-hr-8-4-leave-roster-link.md` (built, PR #129 for the effects and `on_leave` and PR #130 for the cover and ending early; rules as built: `workforce.md` 3t). The three endpoints are built as listed.

Adds the effects of the final approval and of cancelling (HR spec 9.4.4.3 to 9.4.4.6) to the 8.3 routes, and the leave check `HR-ROS-003` (`on_leave`) to adding, importing and swapping assignments (5.5 to 5.7) and to practice sessions (5.8).

| Endpoint | Purpose |
|---|---|
| `GET /leave-requests/:id/cover` | The cover proposal: each cancelled shift and whether the replacement can take it. |
| `POST /leave-requests/:id/cover` | The Head confirms the shifts given to the replacement. |
| `POST /leave-requests/:id/end-early` | HR Admin moves the last date when the employee returns early. |

## 9. Separation

Business source: HR spec 9.10 (agreed 2026-11-23). Collections: `human-resource-collections.md` section 10. Plan: `plans/gateway-hr-9-separation.md`. Status: **built** (PR #133 recording, impact, checklist and the planning guard; PR #134 completion, the worker job and the complete route). Rules as built: `workforce.md` 3u. Permissions: `workforce.separation:read`, `:read-details`, `:write`, `:complete`.

| Endpoint | Purpose |
|---|---|
| `POST /employees/:id/separations` | HR Admin records a separation: type, last working day, notice date, reason; immediate for a dismissal or death. |
| `GET /separations` | List by status, type, unit, facility and last working day. |
| `GET /separations/:id` | One separation with its checklist and settlement (no reason). |
| `GET /separations/:id/details` | The reason (highly confidential, recorded). |
| `GET /separations/:id/impact` | What completion will close: shifts, sessions, leave, SPKs and grants, committee seats, assignments, the contract (counts and identifiers). |
| `PATCH /separations/:id` | Change the last working day, the type, the notice date or the reason while planned. |
| `POST /separations/:id/cancel` | Cancel a planned separation with a reason. |
| `POST /separations/:id/complete` | HR Manager completes an immediate separation now, or retries one whose completion failed after it was recorded. |
| `PUT /separations/:id/checklist/:item` | Mark an exit checklist item done or not done. |

## 10. Attendance

Business source: HR spec 9.3 (agreed 2026-11-23). Collections: `human-resource-collections.md` section 11 (draft). Plan: `plans/gateway-hr-10-attendance.md` (planned). Three sub-groups, built in this order.

### 10.1 Devices, enrolments and clock events

| Endpoint | Purpose |
|---|---|
| `GET /attendance-devices`, `POST /attendance-devices`, `PATCH /attendance-devices/:id`, `POST /attendance-devices/:id/retire` | Manage the clocks of a facility. |
| `GET /attendance-enrolments`, `POST /attendance-enrolments`, `POST /attendance-enrolments/:id/end` | Link employees to the user numbers of a facility. |
| `POST /attendance/events` | The device gateway sends clock events in batches (up to 500), idempotent per device event. |
| `POST /attendance/imports` | CSV of clock events: check, then apply (as 5.6). |
| `GET /attendance/unmatched-events`, `POST /attendance/unmatched-events/:id/resolve` | HR Admin assigns an unmatched event to an employee. |

### 10.2 Records

| Endpoint | Purpose |
|---|---|
| `GET /attendance-records` | By unit, date range, employee, status and flag. |
| `GET /attendance-records/:id` | One record with its events. |
| `GET /employees/me/attendance` | Self-service: my records and events in a range. |
| `POST /attendance-records/:id/overtime` | The Head approves overtime minutes. |

### 10.3 Corrections and roster close

| Endpoint | Purpose |
|---|---|
| `POST /employees/me/attendance-corrections` | Self-service: ask to fix one of my records. |
| `POST /attendance-corrections` | The Head corrects on an employee's behalf (decided at once). |
| `GET /attendance-corrections` | Queue by unit and status; `waitingForMe`. |
| `POST /attendance-corrections/:id/approve`, `.../reject`, `.../cancel` | The Head decides; the requester cancels. |

Changed: `POST /rosters/:id/close` answers 422 `attendance_not_reconciled` while a record of the period is `open` or a correction or overtime decision is pending (HR-ATT-013).

