# Web Studio Professional — security and student privacy audit (WS-PRO-05B4)

Baseline: b2efa75dda48a12ca322bea7b76e70df75f22447, WS-PRO-05B3, automated acceptance passed. Development pilot only; no school authorization, legal compliance determination, security certification or assurance that arbitrary untrusted code is safe. This is a source review and controlled browser-test plan, not an independent penetration test.

## Data flow inventory

| Data | Reviewed destination | Retention and controls |
| --- | --- | --- |
| Source, project name, assets, learning state and workspace | Active browser memory; named project IndexedDB database ced-wspro-projects | Explicit Save/Save As; local history is bounded; named deletion is individual and confirmed |
| Recovery snapshots | Separate IndexedDB database ced-wspro-recovery | Best effort, up to 12 records, explicit removal or cleanup after active named save; no automatic eviction of older records |
| Layout, theme, recovery and startup preferences | localStorage ced.wspro.layout.v1 | Browser-profile and origin scoped; site data clearing may remove |
| Imported JSON, ZIP and media | Local file selection, validation and current workspace | No project upload API found in reviewed ordinary workbench path; imported source does not run until requested |
| JSON backup, website ZIP, source JSON | Browser-triggered Blob download | Local destination selected by browser/user; independent of app records; user is responsible for storage/deletion |
| Preview output and diagnostic messages | Disposable sandboxed iframe and in-memory parent console | Snapshot on Run; Stop removes frame; capped, validated message handling; no remote project sync in reviewed code |
| Ordinary website requests | Hosting/CDN and network | Bundled application dependencies served with app. Provider/network access processing, logs, retention, third-party processing and school contract terms are NOT verified by this audit |

Profile/origin isolation is not per-student account isolation. Other people sharing one profile can access locally saved projects. Site data is not an encrypted vault; backup files remain after removing local records. No bulk purge or automatic deletion of learner work is introduced. Use a nonidentifying disposable name and synthetic media for testing.

## Existing controls verified by source review

- Opaque iframe sandbox allow-scripts, no allow-same-origin; no-referrer; frame permissions restrict camera, microphone, geolocation and payment.
- Preview CSP defaults to none; ordinary connect-src none, form-action none, frame-src none, object-src none, worker-src none; inline code/style intentionally allowed for learning; data/blob media permitted. Parent accepts messages only from the current frame, opaque origin and session token; validates kind, length/location/inspection data, caps counts. Token is not a secret isolation boundary against code inside its own frame.
- Existing tests exercise parent DOM/storage denial, blocked ordinary fetch/external link, text-only console output, safe imports, media validation, bounds and stop. These are representative controls, not exhaustive attack resistance.
- Hosted build generates noindex/nofollow/noarchive, nosniff, no-referrer and Permissions-Policy restrictions; robots disallow is not access control. Vite local preview does not prove the CDN applies response headers.
- Dependency versions locked (Monaco 0.52.2, Ace 1.45.2, Vite 7.3.7, Playwright 1.56.1). No dependency change in this pass; current advisories, transitive inventory and provider terms require separate review before school approval.

## Residual risks and release gates

| Risk / uncertainty | Disposition |
| --- | --- |
| Direct preview self-navigation may initiate a request before the post-load stop; runaway scripts may block UI | Trusted-code pilot only. Do not claim all network access blocked or a guaranteed hard stop. Further architecture review needed before arbitrary code execution. |
| Exported website runs under its own host/browser rules | Explain that Studio restrictions do not transfer with ZIP. Review source before publishing. |
| Shared profiles, private mode, storage policies, clearing data, downloaded files | Use separate approved profiles, backup verification and school-managed retention. Explicit user cleanup only; avoid real student data. |
| Actual Cloudflare response headers, access logs, retention, service configuration and contracts | Verify production delivery and settings with authorized owner/IT. No compliance assertion. |
| Device/browser differences and codec support | Managed Chromebook and school-supported browsers/network pilot required. |
| Import and preview validation | Use trusted sources; no claim validation is comprehensive malware detection. |
| Package security | Review current dependency advisories and upstream notices separately; no CVE or vulnerability-free claim. |

## Pilot acceptance

Independent test verifies delivered privacy document and generated header configuration, privacy-help wording and keyboard/geometry, synthetic project save/reopen and backup without unexpected outbound requests or project marker in HTTP requests, isolated profile recent-project state, preview sandbox attributes and policy metadata with trusted sample. Existing strict full regression remains required. Test route interception is a test safeguard, not an application security control. The normal-path request check does not establish absence of every possible data flow. Actual provider policies, real device and school approval are open requirements.

Teacher/IT handoff: confirm approved domain and profile policy, actual HTTP headers and network requests, approved backup location, policy for temporary/deleted local work and downloads, support owner, school privacy review, managed device testing. Use only synthetic projects until authorization. Record evidence and unresolved risks; stop deployment expansion if policy, persistence, accessibility or safety requirements are not met.

## Museum tickets lesson

The optional Flask lesson runs a fixed demonstration in a browser worker. Flask assets come from the Studio host only after Start. Use invented ticket counts and messages. The activity accepts bounded settings, shows text responses, and clears the session on close. The Flask test client does not contact a ticket server or save orders. The example does not authorize running arbitrary Python or processing personal information. See flask-lab/notices.txt for runtime notices.
