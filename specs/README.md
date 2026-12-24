# specs/ — Spec-Driven Development for Volt UI

This folder records the road from **0.4.0 to 1.0.0** and proposals for subsequent work.

- **Post-v1 review and proposed direction:** [`v2/README.md`](v2/README.md) — an
  evidence-based audit, SDD, and six bounded implementation plans focused on reliable
  installation, copyable examples, component contracts, safe diffs, and useful recipes.
  Written on 2026-09-07; implementation has not started. The “v2” horizon does not
  require a major release for compatible improvements.

The following documents describe the historical v1 release ladder:

- **Quality contract:** [`TESTING.md`](TESTING.md) (what "verified" means, the layers),
  [`state-ownership.md`](state-ownership.md) (who owns each value) and the generated
  [`behavioral-contracts.md`](behavioral-contracts.md); the plan behind them is
  [`archive/reliability-dogfood-agent-dx.md`](archive/reliability-dogfood-agent-dx.md).
- [`dogfood-inventory.md`](dogfood-inventory.md) — where voltui.dev itself uses each atom (generated).

- [`SPEC.md`](SPEC.md) — the vision, the v1.0 definition of done, the release ladder,
  and the execution protocol. **Read this first.**
- [`GUARDRAILS.md`](GUARDRAILS.md) — hard rules, required ripple effects when touching
  component files, and a troubleshooting table. **Mandatory before writing code.**
- [`archive/`](archive/) — finished plans, kept as a record: v0.7 to v1.8 here, and plans 01 to 28 of
  the v2 horizon in [`archive/v2/`](archive/v2/). A new plan for `/run-plan` goes in `specs/plans/`.
- [`patterns/`](patterns/) — canonical code shapes extracted from real source. Copy
  these instead of inventing:
  - [`component.md`](patterns/component.md) — CVA component + CVA form control anatomy
  - [`form-control-tests.md`](patterns/form-control-tests.md) — the 6-point forms
    contract as a copy-paste spec skeleton
  - [`overlay-tests.md`](patterns/overlay-tests.md) — overlay contract, unit + Playwright
  - [`docs-page.md`](patterns/docs-page.md) — demo page + snippet registration steps

## How to run a session against a plan

Prompt template for the executing agent/model:

> Read `specs/GUARDRAILS.md`, then `specs/SPEC.md` section 5 (execution protocol), then
> execute `specs/plans/vX.Y.md` starting at the first unchecked phase. Verify entry
> state first. Copy code shapes from `specs/patterns/`. Update checkboxes and the
> Status header as you go. Do not expand scope. If blocked or unsure, write the
> question under "Open questions" in the plan file and continue with the next task.

Design intent:

- Each plan's **Context primer** carries enough repo knowledge that the session does not
  need to re-analyze the codebase — cheaper models can execute reliably.
- Phases are sized so a session can complete at least one phase and stop cleanly.
- Audit phases write their findings **into the plan file itself**, so the next session
  resumes with full context.
- Every plan ends with the same release gate (`pnpm release:check`, version bumps,
  CHANGELOG, COMPONENT_STATUS.md).
