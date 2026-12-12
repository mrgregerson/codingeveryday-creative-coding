# CodingEveryday Web Studio Professional

A browser-based development workbench for HTML, CSS and JavaScript learning, with Monaco editing, project Explorer, preview, diagnostics and seven guided learning modules (six featured on Welcome). Development pilot; use only trusted code and disposable test data.

## Get started

Open the hosted Workbench or serve the tested application package as described in PORTABLE-TEST.md. Use Welcome to start a website or a guided lesson, then edit, Run, inspect the result and save. The Help menu contains Keyboard help and scope plus Saving and backups.

## Storage and sharing

Save is local to the browser profile and origin, not cloud synchronization. JSON project backup preserves the editable current project and learning progress; website ZIP preserves source files and supported media for publishing. Recovery is best effort, with a 12-draft capacity and confirmed individual removal. Verify downloads before deleting work.

## Documentation

- PORTABLE-TEST.md — portable workflow, application package setup, supported formats, exact limits, preview scope and classroom caveats.
- BACKUP-GUIDANCE.md — saving and backup decisions and acceptance history.
- RECOVERY-MANAGEMENT.md — recovery management decisions and acceptance history.
- CLASSROOM-READINESS-AUDIT.md — development readiness audit and managed-device pilot checklist.

## Developer workflow

Node 22, npm ci --ignore-scripts --no-audit --no-fund, npm run build, node prepare-hosting.mjs, npm run preview. The GitHub Actions workflows run the actual strict unit/browser regression and package evidence. Do not infer full device compatibility, privacy/security certification or school approval from a successful build. See PORTABLE-TEST.md for current capability boundaries.

Security and privacy: see PRIVACY-AND-SAFE-USE.md and Help > Privacy and safe use. This is a limited source audit and pilot, not school approval.

Accessibility review: see ACCESSIBILITY-REVIEW.md. Real browser zoom, assistive technology and managed-device review remain required.

Learning expansion: Parabolic String Art, available in the full Learn library. See LEARNING-EXPANSION.md.

Construction lesson authoring: see CONSTRUCTION-LESSON-TEMPLATE.md for optional before/after reference snippets and validation.
