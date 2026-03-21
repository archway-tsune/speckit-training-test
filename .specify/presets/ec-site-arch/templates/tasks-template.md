---

description: "Task list template for feature implementation"
---

# Tasks: [FEATURE NAME]

**Output Language Rule**: Output everything in Japanese. Translate template headings too. Keep format tokens (`[P]`, `[US1]`, `T001`), code references, and file paths in English.
Example: "## Phase 1: Setup (Shared Infrastructure)" -> "## Phase 1: Setup (Shared Infrastructure)"

**Input**: Design documents from `/specs/[###-feature-name]/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- **Web app**: `backend/src/`, `frontend/src/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume single project - adjust based on plan.md structure

<!--
  ============================================================================
  IMPORTANT: The tasks below are SAMPLE TASKS for illustration purposes only.

  The /speckit.tasks command MUST replace these with actual tasks based on:
  - User stories from spec.md (with their priorities P1, P2, P3...)
  - Feature requirements from plan.md
  - Entities from data-model.md
  - Endpoints from contracts/

  Tasks MUST be organized by user story so each story can be:
  - Implemented independently
  - Tested independently
  - Delivered as an MVP increment

  DO NOT keep these sample tasks in the generated tasks.md file.
  ============================================================================
-->

## TDD Workflow

**TDD is MANDATORY**: Each user story phase MUST follow the Red -> Green -> Refactor workflow:

1. **Red**: **Before writing tests, decompose AC Then clauses**: output a table (AC / Then clause / Consequence / Assertion target) for all ACs of the target US. Split compound Then clauses into individual consequences. Table output is mandatory before test creation. **Assertion target quality**: targets MUST be user-observable state changes (display content, URL, data differences), NOT internal mechanisms (callback invocation, function arguments). If a consequence contains user actions ("can browse", "navigates to"), the assertion target must describe the on-screen result, not the implementation mechanism. **Write tests for the current US only.** Run them to confirm FAIL (failure reason must be "not implemented" only). Unit/integration: `tests/unit/domains/<domain>/us<N>/`, `tests/integration/domains/<domain>/us<N>/`. E2E: `tests/e2e/<domain>-us<N>.spec.ts`. Run all tests without `--bail` to confirm every test fails. **E2E patterns**: `page.goto` followed by `await page.waitForLoadState('networkidle')`, immediate DOM assertions use `{ timeout: 0 }`, click/action transitions use `{ timeout: 5000 }`, React intermediate states use `{ timeout: 5000 }` without `waitForLoadState`. Reference: `src/samples/tests/e2e/`. **When using barrel components, Read source to confirm DOM structure and testid before writing tests (no guessing).** **After writing tests, verify consequence coverage**: cross-check each consequence in the AC Then decomposition table against `expect()` assertions in test code. Add missing assertions before running tests.
2. **Green**: Do not weaken tests to match implementation. Fix tests only when expectations contradict the spec/AC. Implementation code to PASS all tests. Run tests to confirm PASS. E2E uses file-specific execution.
3. **Refactor**: Refactor only code changed in current story. Run all tests to confirm PASS. Full test suite runs only in Final Phase.

Each user story phase MUST have sub-sections: `### Red`, `### Green`, `### Refactor` with corresponding tasks.

**Completion gates** (each gate MUST be a task in the generated tasks.md):
- **Phase 2b**: `pnpm scaffold:lint` exit 0 required before Red
- **Red**: `pnpm red:lint <test paths>` exit 0 required before Green
- **Green**: `pnpm green:lint src/domains/ tests/unit/domains/<domain>/us<N>/ tests/integration/domains/<domain>/us<N>/ tests/e2e/<domain>-us<N>.spec.ts` exit 0 required before Refactor

**Red phase common prohibitions** (stated once at `### Red` header, not repeated per task):
`Prohibited: bare toThrow(), conditional assertions (if->expect), it.todo/skip, test name containing "not implemented"`

**AC coverage**: Decompose each Then clause into verification points and specify test responsibility layer. Assign E2E even for "already covered" ACs. **AC -> test creation 1:1**: Assign each AC to a "test creation" task ("execution only" is prohibited). ACs with different responsibility layers go into separate tasks. **After test creation, verify coverage**: Read all test files and list `expect()` assertions before filling the coverage table (no guessing from memory). **Only 3 cell types allowed**: (1) `expect()` summary + file:line, (2) `—(reason)` for **technical limitations of that test level only** ("covered by Unit" or "verified in other level" are NOT valid reasons — if testable at this level, test it), (3) empty = uncovered (FAIL). Any other wording ("indirect verification", "covered by existing", "included in X test") = table invalid. Each consequence must have type (1) in at least one column; all columns type (2)/(3) = FAIL. After completing the table, verify each type (1) cell traces to an actual `expect()` at the stated file and line; untraceable = FAIL. **Semantic relevance**: the `expect()` must directly verify the consequence's state change — mapping an unrelated assertion (e.g., `toHaveURL` for "error is displayed" or "item not created") = FAIL.

## Checklist Format (REQUIRED)

Every task MUST strictly follow this format:

```text
- [ ] [TaskID] [P?] [Story?] Description with file path
```

**Format**: `- [ ]` checkbox + Task ID (T001...) + `[P]` if parallelizable + `[Story]` label ([US1] etc., user story phases only, NOT for Setup/Foundational/Polish) + description with exact file path.

**Example**: `- [ ] T012 [P] [US1] Create User model in src/models/user.py`

## Task Organization

1. **User Stories (PRIMARY)**: Each story (P1, P2, P3...) gets its own phase. Map models/services/endpoints/tests to their story. Most stories should be independent.
2. **Contracts**: Map each endpoint -> serving user story. Contract tests [P] before implementation.
3. **Data Model**: Map entities to stories. Multi-story entities -> earliest story or Setup. Relationships -> service tasks.
4. **Setup/Infrastructure**: Shared -> Phase 1, Blocking -> Phase 2, Story-specific -> within story phase.

## Task Description Brevity

Task descriptions: **AC/FR number references + file path + test execution command** only. Omit detailed test case descriptions and implementation step listings (the implement phase derives these from spec.md/contracts/samples).

**Example (Red test creation)**: `- [ ] T008 [P] [US1] Create unit tests in tests/unit/domains/orders/us1/create-order.test.ts (AC-5, FR-004). Test target: createOrder`

**Example (Red test creation E2E)**: `- [ ] T009 [US1] Create E2E tests in tests/e2e/orders-us1.spec.ts (AC-5)`

**Example (Red test execution)**: `- [ ] T012 [US1] Run pnpm test:unit:only tests/unit/domains/orders/us1/ to confirm FAIL`

**Example (Red E2E execution)**: `- [ ] T013 [US1] Run pnpm test:e2e:red tests/e2e/orders-us1.spec.ts to confirm FAIL`

**Example (Green)**: `- [ ] T018 [US1] src/domains/orders/api/index.ts createOrder implementation. Reference samples. pnpm test:unit ... to confirm PASS`

**E2E task execution method** (MUST be embedded in E2E task descriptions — Red-2 / Green / Final Phase): Use `pnpm test:e2e:red <path>` or `pnpm test:e2e:green <path>` with Bash tool's `run_in_background: true` and wait for completion notification (server startup and process cleanup are automatic). **Prohibited: `| tail`/`| head`/`| grep` pipes, `2>&1`, `nohup`, `&`**. Execute once only, no re-runs.
---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure. MUST include dependency installation task (`pnpm install` etc.) and Playwright browser installation (`pnpm exec playwright install --with-deps chromium`)

- [ ] T001 Install dependencies
- [ ] T002 Install Playwright browsers: `pnpm exec playwright install --with-deps chromium`
- [ ] T003 Create project structure per implementation plan
- [ ] T004 [P] Configure linting and formatting tools

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

Examples of foundational tasks (adjust based on your project):

- [ ] T004 Setup database schema and migrations framework
- [ ] T005 [P] Implement authentication/authorization framework
- [ ] T006 [P] Setup API routing and middleware structure
- [ ] T007 Create base models/entities that all stories depend on
- [ ] T008 Configure error handling and logging infrastructure
- [ ] T009 Setup environment configuration management

**Checkpoint**: Foundation ready - scaffolding can begin

---

## Phase 2b: Scaffolding

**Purpose**: Generate stubs for ALL user stories based on plan.md project structure. This is a prerequisite for Red test creation.

Scaffolding tasks MUST follow this structure:

1. **Preparation** (1 task): Read `src/components/index.ts`, `src/templates/index.ts`, sample API Routes in `src/app/(samples)/sample/api/`. Read hook sources (`hooks/`) to understand APIs. Read sample domain UI for usage examples.
2. **API Route** (1 task per file): Use `createRouteHandler()` following sample patterns (no hand-written try-catch)
3. **Domain stubs** (API + UI as 1 task): `throw new NotImplementedError()` (no JSX return) + `// @see barrel:` comment at top (list all barrel exports as-is from Read results; do not list module names in task description — generate from Read results at execution time)
4. **page.tsx**: Existing pages maintain container wrapper, new pages use container + import pattern
5. **nav.ts entry addition**: When creating new top-level pages (`src/app/(buyer)/<domain>/page.tsx` or `src/app/admin/<domain>/page.tsx`), include a task to add a navigation entry to the corresponding `nav.ts`. `pnpm scaffold:lint` detects missing nav.ts entries.

- [ ] T008 Read barrel exports and sample patterns (preparation)
- [ ] T009 [P] API Route stubs with createRouteHandler()
- [ ] T010 [P] Domain stubs (API + UI) with NotImplementedError
- [ ] T011 [P] page.tsx stubs

- [ ] TXXX Run `pnpm scaffold:lint` and confirm exit 0. Fix any errors before proceeding.

**Checkpoint**: All stubs in place, scaffold:lint PASS — Red tests can now be written

---

## Phase 3: User Story 1 - [Title] (Priority: P1)

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Red

> Prohibited: bare toThrow(), conditional assertions (if->expect), it.todo/skip, test name containing "not implemented"

- [ ] TXXX [US1] Decompose AC Then clauses: output consequence table (AC / Then clause / Consequence / Assertion target) for all ACs of US1. Must complete before writing tests
- [ ] T012 [P] [US1] Create unit tests in tests/unit/domains/<domain>/us1/ (AC-N, FR-NNN)
- [ ] T013 [P] [US1] Create integration tests in tests/integration/domains/<domain>/us1/ (AC-N)
- [ ] T014 [US1] Create E2E tests in tests/e2e/<domain>-us1.spec.ts (AC-N)
- [ ] TXXX [US1] Verify consequence coverage: cross-check AC Then decomposition table against test assertions. Add missing assertions before test execution
- [ ] TXXX [P] [US1] Run pnpm test:unit:only tests/unit/domains/<domain>/us1/ to confirm FAIL
- [ ] TXXX [P] [US1] Run pnpm test:integration:only tests/integration/domains/<domain>/us1/ to confirm FAIL
- [ ] TXXX [US1] Run pnpm test:e2e:red tests/e2e/<domain>-us1.spec.ts to confirm FAIL
- [ ] TXXX [US1] Run `pnpm red:lint tests/unit/domains/<domain>/us1/ tests/integration/domains/<domain>/us1/ tests/e2e/<domain>-us1.spec.ts` and confirm exit 0

### Green

- [ ] T015 [US1] Implement domain logic in src/domains/. pnpm test:unit:only ... to confirm PASS
- [ ] T016 [US1] Implement API/UI. pnpm test:e2e:green tests/e2e/<domain>-us1.spec.ts to confirm PASS
- [ ] TXXX [US1] Run `pnpm green:lint src/domains/ tests/unit/domains/<domain>/us1/ tests/integration/domains/<domain>/us1/ tests/e2e/<domain>-us1.spec.ts` and confirm exit 0

### Refactor

- [ ] T017 [US1] Review and refactor US1 changed files. Run all US1 tests to confirm PASS

**Checkpoint**: User Story 1 fully functional and independently testable

---

## Phase 4: User Story 2 - [Title] (Priority: P2)

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Red

> Prohibited: bare toThrow(), conditional assertions (if->expect), it.todo/skip, test name containing "not implemented"

- [ ] T018 [P] [US2] Unit tests in tests/unit/domains/<domain>/us2/
- [ ] T019 [P] [US2] Integration tests in tests/integration/domains/<domain>/us2/
- [ ] T020 [US2] E2E tests in tests/e2e/<domain>-us2.spec.ts
- [ ] TXXX [US2] Run `pnpm red:lint tests/unit/domains/<domain>/us2/ tests/integration/domains/<domain>/us2/ tests/e2e/<domain>-us2.spec.ts` and confirm exit 0

### Green

- [ ] T021 [US2] Implement domain logic
- [ ] T022 [US2] Implement API/UI
- [ ] TXXX [US2] Run `pnpm green:lint src/domains/ tests/unit/domains/<domain>/us2/ tests/integration/domains/<domain>/us2/ tests/e2e/<domain>-us2.spec.ts` and confirm exit 0

### Refactor

- [ ] T023 [US2] Review and refactor US2 changed files

**Checkpoint**: User Stories 1 AND 2 both work independently

---

[Add more user story phases as needed, following the same Red -> Green -> Refactor pattern]

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories. Full regression check.

- [ ] TXXX Code cleanup and refactoring
- [ ] TXXX Performance optimization across all stories
- [ ] TXXX Full regression check — pnpm typecheck → pnpm lint → pnpm test:unit --coverage (80% gate) → pnpm test:integration → pnpm test:e2e:full. typecheck/lint を先に通してからテスト実行（first full test run; story-level tests only during Red/Green/Refactor). Sample tests (pnpm test:*:samples) are NOT executed.
- [ ] TXXX Run quickstart.md validation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **Scaffolding (Phase 2b)**: Depends on Foundational completion - BLOCKS Red tests
- **User Stories (Phase 3+)**: All depend on Scaffolding phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 -> P2 -> P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Scaffolding (Phase 2b) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Scaffolding (Phase 2b) - May integrate with US1 but should be independently testable
- **User Story 3 (P3)**: Can start after Scaffolding (Phase 2b) - May integrate with US1/US2 but should be independently testable

### Within Each User Story

- Red: Tests MUST be written and FAIL before implementation
- Green: Implementation MUST pass all tests without test modifications
- Refactor: Code improvement MUST maintain all tests passing
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- All Scaffolding tasks marked [P] can run in parallel (within Phase 2b)
- Once Scaffolding phase completes, all user stories can start in parallel (if team capacity allows)
- All Red tests for a user story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all Red tests for User Story 1 together:
Task: "Unit tests in tests/unit/domains/<domain>/us1/"
Task: "Integration tests in tests/integration/domains/<domain>/us1/"

# After Red confirmed, launch Green implementation:
Task: "Implement domain logic in src/domains/"
Task: "Implement API/UI"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 2b: Scaffolding
4. Complete Phase 3: User Story 1 (Red -> Green -> Refactor)
5. **STOP and VALIDATE**: Test User Story 1 independently
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational + Scaffolding -> Foundation ready
2. Add User Story 1 (Red -> Green -> Refactor) -> Test independently -> Deploy/Demo (MVP!)
3. Add User Story 2 (Red -> Green -> Refactor) -> Test independently -> Deploy/Demo
4. Add User Story 3 (Red -> Green -> Refactor) -> Test independently -> Deploy/Demo
5. Full regression (unit + integration + E2E) in Final Phase

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- TDD is mandatory: Red (FAIL) -> Green (PASS) -> Refactor (PASS)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
