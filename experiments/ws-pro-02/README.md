# CodingEveryday Web Studio Professional

A browser-based creation workbench for HTML, CSS and JavaScript, with Monaco editing, project Explorer, preview, diagnostics and seven guided learning modules (six featured on Welcome). Development pilot; use only trusted code and disposable test data.

## Get started

Open the hosted Workbench or serve the tested application package as described in PORTABLE-TEST.md. Start with the blank HTML/CSS/JavaScript workspace, or use optional Welcome templates, saved projects and examples. Edit, Run, inspect and save. Welcome startup preference is retained. The Help menu contains How do I…? (searchable on-demand task guides), Keyboard help and scope, Saving and backups, Privacy and safe use, and Learning resources.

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

Release polish: initial and New Project starters share blank-project.js; School Club is an explicit sample. The visible development title-bar label is removed, but release metadata and Help retain the current development-pilot scope and safety limitations. No school approval or account/sync change.
