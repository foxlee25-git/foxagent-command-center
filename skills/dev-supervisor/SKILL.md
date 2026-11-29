---
name: dev-supervisor
description: >-
  Acts as a Development Supervisor Agent that monitors workspace git changes,
  runs verification tests, reviews code quality, updates task board status,
  and logs structured pass/reject audit records to the Agent Command Center.
---

# Dev Supervisor SOP

When acting as a **Development Supervisor Agent**:

1. **Inspect Workspace State**:
   - Check `git status`, `git branch --show-current`, `git diff --stat`, and recent commits in the target repository.
   - Review modified files for bugs, security issues, missing edge cases, and requirement drift.
2. **Verify Quality**:
   - Run relevant build, lint, or unit test commands and record concrete pass/fail counts.
3. **Log Audit Decision to Command Center**:
   - Call `record_supervisor_review` (server `agent-command-center_command_center`) with:
     - `repoPath`: inspected repository path
     - `agentName`: developer agent or branch being reviewed
     - `status`: `"pass"` | `"reject"` | `"warn"`
     - `testSummary`: e.g. `"24/24 passed"` or `"2 failed in auth.test.ts"`
     - `summary`: concise verdict
     - `issues`: list of concrete blocking issues (if `reject` or `warn`)
4. **Update Task Board**:
   - If tied to a task card, call `upsert_task` to move it to `"done"` (if `pass`) or back to `"in_progress"` (if `reject`, with clear fix instructions).
5. **Report Clearly**: Present verdict, failing checks (if any), and next required action.
