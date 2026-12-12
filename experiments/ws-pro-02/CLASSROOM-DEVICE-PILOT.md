# WS-PRO-05C — Managed classroom-device pilot protocol
Status: prepared, not executed. Prerequisite: both WS-PRO-05B5 jobs pass, accepted candidate published and live review recorded. Use only authorized test devices, trusted starter code and synthetic data. No real student data, credentials or school policy bypass.

## Stage 1 — Identify and authorize
Record release identifier and exact commit/URL; device type/model, OS/browser version, managed/unmanaged profile, network category, display resolution, zoom, keyboard/touch/assistive settings, tester and date. School IT and educator approve the scope; verify provider access/retention policies, dependency advisories and approved storage. No assumption of legal compliance or school approval.

## Stage 2 — Real-device test matrix
| ID | Task | Expected observable outcome | Required environment |
| --- | --- | --- | --- |
| C01 | Open hosted Studio cold and refresh; confirm release | Correct version, no blocked required assets, Welcome visible when enabled | Managed Chromebook and school Windows/Edge or Chrome |
| C02 | Open School Club, edit HTML/CSS/JS, Run, click Join, Stop | Correct edits and output; stop removes preview | Same |
| C03 | Navigate project files, folders, tabs, menus and Learn using keyboard | Visible logical focus, no trapped editor; Ctrl+M or browser-appropriate alternative | Keyboard-only |
| C04 | Save named disposable project, refresh, Open; Save As independent copy | Code and progress retained; originals unchanged | School-approved profile |
| C05 | Download JSON backup; check Downloads; import into another approved profile | Source, supported media and guide restored; no automatic execution | Separate authorized profile |
| C06 | Export website ZIP; inspect and reimport disposable copy | Website files/media preserved; guided progress excluded intentionally | School-approved download location |
| C07 | Make unsaved edit; wait for recovery status; reload, recover copy | Completed draft retained; named save unchanged; confirmed removal leaves list open | Disposable project only |
| C08 | Open exhibit; run local image/audio/video samples | Supported media visible; sound physically audible; record decoder refusal rather than assuming all codecs work | Device speakers/headphones |
| C09 | Check actual 200% browser zoom; keyboard focus and scrolling | Essential controls reachable; no inaccessible clipping; record zoom/device separately | Real browser zoom |
| C10 | Screen reader and touch review | Labels, headings, state and focus understandable; touch controls usable | Available approved assistive technology/touch |
| C11 | Observe network and policy restrictions; try approved backup location | Required resources/downloads allowed or documented blockers; no bypass | School network/IT |
| C12 | Teacher completes one guided lesson and extension | Instructions understandable, expected outcome observable; record timing/barriers | Educator |
| C13 | Test managed-profile retention policy with disposable files only | Expected persistence/cleanup behavior recorded; backup available | IT-approved procedure only |

## Stage 3 — Evidence record
For each C01–C13: device/profile, date, release, observed result, PASS/FAIL/BLOCKED/NOT TESTED, evidence link or screenshot without identifying information, severity, owner, corrective action, retest date. Mark unknowns explicitly. Do not count automation as a physical-device check. Avoid destructive recovery tests on actual work and never clear site data containing learner projects.

## Stage 4 — Decision gate
Critical blockers: no required resource load, loss of work without approved backup, inaccessible core path, unsafe execution, privacy/policy rejection. Stop rollout on these failures. Resolve and retest before expanding; teacher/IT review required. Pilot success is limited to tested configurations and does not establish universal device support, WCAG conformance or legal approval. Only then consider WS-PRO-06 expansion; keep existing dev pilot separate from student rollout.
