# gateway_hr Plan

Status: **In progress** (2026-11-10). Groups 1.1 to 6, the HR events to identity and the worker jobs are built (PR #7 to #119, see section 3). Group 8 (leave) is built: 8.1 and 8.2 (PR #123, #124 and #125) and 8.3 and 8.4 (PR #127 to #130, 2026-11-20). Group 9 (separation) and group 10 (attendance) are specified and planned (2026-11-23). Replaces `2026-11-07-workforce-core-implementation.md`.

**Goal:** a new NestJS application `gateway_hr`, built like `gateway_back_office`, that serves the HR endpoints of `../hr-endpoints.md` on top of the approved collections (`../human-resource-collections.md`, `../account-and-workforce-collections.md`).

**How we work:** we walk through the endpoint groups in the order of section 3, one at a time. For each group: discuss and agree the endpoints, then build them, test them, and open one PR. Nothing in a group is built before it is agreed.

## 1. Code structure

```
apps/back-end/
├── apps/
│   ├── gateway_hr/                  new Nest application (mirrors gateway_back_office)
│   │   ├── tsconfig.app.json
│   │   └── src/
│   │       ├── main.ts              Fastify bootstrap, same settings, own port
│   │       ├── gateway.hr.module.ts root: config, logger, Mongo, guards, filters, access log
│   │       ├── gateway.hr.controller.ts   health check
│   │       ├── http/                HTTP-only helpers (for example CSV request bodies)
│   │       └── <area>/              one folder per HR area: module, controllers, DTOs, gateway test
│   ├── workforce/                   new domain context, no HTTP code (alias @workforce)
│   │   ├── workforce.module.ts, workforce.error.ts, workforce.filter.ts, observe.ts
│   │   ├── structure/ employee/ contract/ assignment/ concept/ parameter/
│   │   ├── license/ credentialing/ rostering/ import/ eligibility/
│   │   └── testing/in-memory.ts     in-memory repositories for tests
│   ├── repository/                  token.ts, interface/, mongo/ schemas, implementations, modules
│   │                                (models already exist in model/)
│   ├── utility/                     crypto/ (field encryption), validation/local-date.ts,
│   │                                testing/in-memory-repository.ts (moved from identity)
│   ├── configuration/encryption.ts  new config context
│   └── identity/permission.ts       HR permissions added to the existing catalog
└── environment/development/encryption.env
```

Each HR area has a domain folder in `workforce/` (services and rules) and an HTTP folder in `gateway_hr/src/` (controllers and DTOs). Repositories for an area are built together with the area that first needs them.

## 2. Steps

| # | Step | Content | Status |
|---|---|---|---|
| 0 | Commit the models | Two PRs, documentation and code, never mixed (#5 models, #6 documents). | Done |
| 1 | Shared foundations | Built inside the first code PR (group 1.1) and then group by group, never in advance: `@workforce` alias, workforce errors, filter and logging helper, shared in-memory test repository and commit scopes arrive with 1.1; field encryption arrives with 2.2 (private profile); local-date validation with the first group that stores dates. | Partly done in PR #7 (alias, errors, filter, logging helper, shared test repository, commit scopes) |
| 2 | Application skeleton | `gateway_hr` project in `nest-cli.json`, `tsconfig`, `main.ts` (`NODE_PORT=3001`), root module, health endpoint, `package.json` scripts (build, dev, type-check). Built in the group 1.1 PR. | Done (PR #7) |
| 3 | Endpoint groups | One group at a time, in the order of section 3: repositories it needs, services, controllers, DTOs, permissions, tests. One branch and PR per group. | Done: 1.1 to 6, the HR events to identity, and leave 8.1 to 8.4 |
| 4 | Docs and checks | `workforce.md` rule file, `authentication.md` update, lint, type-check, full test suite on Node 22, each time a group is finished. | `workforce.md` written (docs PR after 1.1); repeated per group |

## 3. Walkthrough order

Groups follow their dependencies: units need facilities and codes, employees need units and codes, licences need employees, credentialing needs licences, rostering needs licences and SPKs.

| Order | Group (`hr-endpoints.md`) | Endpoints | Discussion | Build |
|---|---|---|---|---|
| 1 | 1.1 Organizations | 4 | Done (`gateway-hr-1-1-organizations.md`) | Built, PR #7 |
| 2 | 1.2 Facilities | 4 | Done (`gateway-hr-1-2-facilities.md`) | Built, PR #10 |
| 3 | 1.3 Code concepts | 4 | Done (`gateway-hr-1-3-code-concepts.md`) | Built, PR #14 |
| 4 | 1.4 Organization units | 7 | Done (`gateway-hr-1-4-organization-units.md`) | Built, PR #17 |
| 5 | 1.5 Positions | 5 | Done (`gateway-hr-1-5-positions.md`) | Built, PR #19 |
| 6 | 1.6 HR parameters | 4 | Done (`gateway-hr-1-6-hr-parameters.md`) | Built, PR #21 |
| 7 | 2.1 Employee records | 6 | Done (`gateway-hr-2-1-employee-records.md`) | Built, PR #23 |
| 8 | 2.2 Private profile | 6 | Done (`gateway-hr-2-2-private-profile.md`) | Built, PR #25 |
| 9 | 2.3 Employment contracts | 7 | Done (`gateway-hr-2-3-employment-contracts.md`) | Built, PR #27 |
| 9a | HR events to identity (not an endpoint group) | 0 | Done (`gateway-hr-events-to-identity.md`) | Built, PR #29 and #30 |
| 10 | 2.4 Position assignments | 4 | Done (`gateway-hr-2-4-position-assignments.md`, PR #33) | Built, PR #31 |
| 11 | 2.5 Committee memberships | 3 | Done (`gateway-hr-2-5-committee-memberships.md`, PR #34) | Built, PR #35 |
| 12 | 3.1 Licences | 7 | Done (`gateway-hr-3-1-licences.md`, PR #37) | Built in two PRs, #38 and #39 |
| 13 | 3.2 Professional credits | 6 | Done (`gateway-hr-3-2-professional-credits.md`, PR #41) | Built in two PRs, #42 and #43 |
| 14 | 4.1 Privilege catalog | 5 | Done (`gateway-hr-4-1-privilege-catalog.md`, PR #45) | Built, PR #47 |
| 15 | 4.2 Credential applications | 13 | Done (`gateway-hr-4-2-credential-applications.md`, PR #49) | Built in three PRs, #51, #53 and #54 |
| 16 | 4.3 SPK and granted privileges | 11 | Done (`gateway-hr-4-3-spk-and-granted-privileges.md`, PR #59) | Built in three PRs, #60, #62 and #64 |
| 16a | 4.4 Renewals (follow-up of 4.2 and 4.3, no new routes) | 0 | Done (`gateway-hr-4-4-renewals.md`, PR #67) | Built in two PRs, #68 and #70 |
| 17 | 5.1 Shift definitions | 4 | Done (`gateway-hr-5-1-shift-definitions.md`, PR #73) | Built, PR #74 |
| 18 | 5.2 Holiday calendars | 5 | Done (`gateway-hr-5-2-holiday-calendars.md`, PR #77) | Built in two PRs, #78 and #80 |
| 19 | 5.3 Coverage requirements | 4 | Done (`gateway-hr-5-3-coverage-requirements.md`, PR #82) | Built, PR #83 |
| 20 | 5.4 Rosters | 8 | Done (`gateway-hr-5-4-rosters.md`, PR #86) | Built, PR #87 |
| 21 | 5.5 Roster assignments | 8 (RA1 to RA4: `GET /rosters/:id/assignments` added; `resolve-flag` and the roster import moved out) | Done (`gateway-hr-5-5-roster-assignments.md`, PR #90) | Built in three PRs, #91, #93 and #94 |
| 22 | 5.6 Imports | 3 (IM1: no generic apply; the roster import checks and applies on one route) | Done (`gateway-hr-5-6-imports.md`, PR #96) | Built in two PRs, #97 (check, view, cancel) and #99 (apply) |
| 23 | 5.7 Shift swaps | 7 (SW1: `GET /employees/me/shift-swaps` added) | Done (`gateway-hr-5-7-shift-swaps.md`, PR #101 and #102) | Built in two PRs, #103 (repository, create, accept, cancel, lists) and #104 (approve, reject) |
| 24 | 5.8 Practice schedules | 6 (PS1: the six listed; the read with `date` answers sessions) | Done (`gateway-hr-5-8-practice-schedules.md`, PR #106 and #107) | Built in two PRs, #108 (schedules, sessions by date) and #109 (exceptions, undo) |
| 25 | 6 Clinical eligibility | 1 (CE1: the one read, with the full check list) | Done (`gateway-hr-6-clinical-eligibility.md`, PR #111 and #112) | Built in one PR, #113 (no new repository) |
| 26 | 7 Worker expiry and eligibility jobs | 0 (scheduled jobs in the worker) | Done (`gateway-hr-7-worker-expiry-jobs.md`, PR #115 and #116) | Built in three PRs, #117 (runner, lease, licences), #118 (SPKs) and #119 (eligibility sweep) |
| 27 | 8.1 Leave types and policies | 4 | Done (`gateway-hr-8-1-leave-policies.md`, PR #121) | Built, PR #123 |
| 28 | 8.2 Leave balances (and the three leave jobs) | 4 | Done (`gateway-hr-8-2-leave-balances.md`, PR #121) | Built in two PRs, #124 (ledger, balances, endpoints) and #125 (the three worker jobs) |
| 29 | 8.3 Leave requests and approval | 13 | Done (`gateway-hr-8-3-leave-requests.md`, PR #121; LR2 corrected in the docs PR of 8.1 and 8.2) | Built in two PRs, #127 (requests, details, proof, pending days) and #128 (decisions, cancel, change type) |
| 30 | 8.4 Leave, roster and practice-schedule link | 3 (and `on_leave` on existing routes) | Done (`gateway-hr-8-4-leave-roster-link.md`, PR #121) | Built in two PRs, #129 (effects on the roster, `on_leave`) and #130 (cover, end early) |
| 31 | 9 Separation | 9 (and `employee_leaving` on the planning routes) | Done (`gateway-hr-9-separation.md`, docs PR of 2026-11-23) | Built in two PRs, #133 (recording, impact, checklist, guard) and #134 (completion, the job, the complete route) |
| 32 | 10.1 Attendance devices, enrolments and clock events | 10 | Done (`gateway-hr-10-attendance.md`, same docs PR) | Planned |
| 33 | 10.2 Attendance records and overtime | 4 | Done (`gateway-hr-10-attendance.md`) | Planned |
| 34 | 10.3 Attendance corrections and roster close | 4 (and `attendance_not_reconciled` on close) | Done (`gateway-hr-10-attendance.md`) | Planned |

Groups 1.1 and 1.2 are small and can be built in one PR if you agree both.

## 4. Open decisions

Each is settled when we reach the group that first needs it. The proposed default applies only if you agree.

| # | Decision | Proposed default | Settle at |
|---|---|---|---|
| D1 | Sign-in for `gateway_hr` (decided, built in 1.1) | Reuse identity's guards and the shared JWT secret (same database, same deployment); login stays on `gateway_back_office`. Switching to asymmetric keys (`authentication.md` 3) is a separate task. | Step 2 |
| D2 | "Own record" and "units I head" access | "Own" through the account's `employee_id` now; Head of Unit access stays tenant-wide until scoped permissions exist. | 2.1 Employee records |
| D3 | File uploads (licence scans, SPK letters) | Accept file references only; no file service yet. Built that way in 3.1 (the file is not checked). | 3.1 Licences |
| D4 | CSV imports | `text/csv` request body with a size limit; parse with the `csv-parse` package. | 5.2 Holiday calendars |
| D5 | Scheduled jobs and alerts | The worker exists (change relay, event relay). Expiry jobs, eligibility re-checks, the daily expiry of licences, the SIP-renewal shortfall alert (`HR-LIC-010`), the daily activation of planned assignments and notifications are still out of scope and go to the worker in a later task. | 3.1 Licences |
| D6 | Pull request size and kind | One branch and PR per group (or per two small groups), merged before the next starts. Documentation and code are always separate PRs; documentation about built behaviour is written after the code merged. | Step 0 |

## 5. Not in this plan

- The outline HR sub-processes (recruitment, attendance, training, performance, payroll, occupational health, discipline, separation details): their specification must be detailed first.
- Account requests and role derivation (the HR events to identity are built, see `gateway-hr-events-to-identity.md`).
- Front-end screens.
