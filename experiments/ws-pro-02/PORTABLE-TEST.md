# Web Studio Professional — portable projects and development testing (WS-PRO-05B3)

Development pilot only. Not approved for general classroom use. Use trusted code and disposable projects; do not use actual student personal data during testing. Real school-managed devices, network policies, accessibility and educator approval remain outstanding.

## On-demand help

Open Help > How do I…? to search nine local task guides: starting a website, linking files/images, troubleshooting, saving/recovery, moving regular Web Studio projects, Canvas and Phaser transfer, exporting/publishing, and supported limits. These are optional instructions, not lessons or automatic edits. Help opens over the current workspace without modifying or running projects, and requires no external service. Existing keyboard, privacy, saving and guided learning resources remain available.

## Choose the right file

- **Application test package:** the complete tested Workbench build (including its bundled editor assets and notices). Extract it to a new folder and serve it over HTTP; this is not a learner's exported website.
- **Save / Save As:** named checkpoint in the current browser profile and site origin. Reopen with File > Open saved project. Save As creates an independent named copy; no cloud sync.
- **Recover drafts:** best-effort browser-local recovery of unfinished work; up to 12 records, no automatic eviction of older drafts. Wait for Recovery draft saved. Recover as an unsaved copy, download a draft backup directly, or confirm individual removal. The list stays open after removal; use Close or Escape when finished. Recovery cannot guarantee every recent edit survives.
- **Download project backup (.cedwebpro.json):** editable current project, supported media, file identities, workspace and guided learning progress. File > Import project JSON opens an unsaved copy without executing code. This does not include separate local revision history or other drafts. JSON versions 1–4 are accepted subject to validation; guided backups require version 4.
- **Export website ZIP (.zip):** standard website files, folders (including empty folders) and supported media for another editor or static hosting. File > Import website ZIP creates an unsaved copy with new entry identities; no editor state, guided learning progress, local history or recovery database. No automatic execution. An exported website is not the Workbench application and must be served separately as appropriate.
- **Download source JSON:** text-only source map, not a full project backup. Use project JSON or website ZIP for media.

## Import standalone HTML

File > Import standalone HTML opens a trusted local .html or .htm file as an unsaved project with the exact UTF-8 source in index.html. No code runs on import. Existing 250,000-character text limit and 1 MB input byte ceiling apply. A single file does not bring along separate CSS, JavaScript, media or remote dependencies. Use a website ZIP for multi-file projects. For a compiled Canvas runner, keep the original regular Studio .cedweb.json with TypeScript and learning progress; the imported HTML is a runnable artifact, not that original guided project. Preview remains subject to the existing sandbox and runtime restrictions.

## Managed Phaser dependency

File > Import Phaser game HTML converts the supported asset-free regular Web Studio Phaser 3.90.0 standalone HTML export (up to 2 MB) to editable index.html, style.css and game.js plus a managed vendor/phaser.min.js reference and original MIT notice. The original compiled JS and CSS are retained; explicit HTML file links are added. Keep the original .cedweb.json and standalone HTML; TypeScript and guided progress are not migrated. The engine reference is read-only in the editor; Run and website ZIP use the exact locally hosted engine after SHA-256 verification. A project JSON backup stores the small reference, not the engine; reconnect to Pro to resolve it. Website ZIP includes the exact engine bytes and license and can run offline separately. Reimport recognizes only the exact engine at the managed path; corrupt or unknown engines fail before replacing the project. Image-bearing Phaser exports and arbitrary libraries are not supported by this importer. Ordinary HTML, text, media and archive limits remain unchanged except the exact pinned runtime ZIP entry. The existing preview restrictions and trusted-code caveats remain.

## Transfer from regular Web Studio

Use Local files > Download backup in regular Web Studio, then File > Import project JSON in Pro. Version-2 free-creation website backups can preserve HTML, CSS, JavaScript and supported library PNG images (up to the original 60 images, 2 MB encoded and 512 px per side, subject to Pro limits). Imports are unsaved independent copies; nothing runs until Run is selected. Image data becomes native project files at the original paths; a separate credit note identifies the built-in Kenney CC0 library. Keep the original backup and verify the provenance of other artwork. Link CSS and JavaScript explicitly in HTML; replace regular Studio assetURL(path) calls with ordinary relative image paths when needed. Source is not rewritten. Guided Canvas/Phaser backups retain learning state and TypeScript in regular Studio; they are not native Pro projects. Keep their original backups and distinguish an independent runnable HTML export from editable source.

## Keep work before switching devices

Save if browser storage is available. Download project backup, check Downloads for the expected file, and move it to an approved storage location. Verify by importing a copy in another browser profile if possible. Do not delete the original until the backup is verified. Private browsing, clearing site data, shared profiles, storage quotas and school policy can affect local work. If saving fails, keep the editor open and download a project backup. Other users of a shared browser profile may see local projects.

## Run a downloaded application test package

Extract the complete application ZIP into a new folder. Stop the previous local server with Ctrl+C. Open PowerShell in the extracted folder containing workbench.html and run:

    py -m http.server 8765 --bind 127.0.0.1

On systems using python3, substitute python3 for py. Open http://127.0.0.1:8765/workbench.html. Keep the same browser profile and exact origin (scheme, host and port) for access to that profile's local saved projects. Stop the server with Ctrl+C when finished. Use a different directory and port for a separate exported website; avoid exposing the development server to the network. Opening the extracted files directly with file:// is not the supported test procedure.

## Supported media and project limits

All byte limits below are decimal (1 MB = 1,000,000 bytes). Restrictions apply together; meeting one limit does not guarantee successful validation or browser decoding.

| Item | Current limit or supported profile |
| --- | --- |
| Files and folders | 200 entries; relative portable paths up to 240 characters; at most 12 path segments, 80 characters/segment |
| Text | 250,000 characters/file; 1,500,000 total characters |
| JSON backup import | 8,000,000 bytes |
| ZIP archive | 8,000,000 bytes; import expanded total 6,000,000 bytes |
| Media | 1,000,000 bytes/file; 3,000,000 bytes aggregate across images, audio and video |
| Raster images | PNG, JPEG (.jpg/.jpeg), GIF, WebP; decoded dimensions at most 4096 px per side and 12,000,000 pixels |
| SVG | Restricted image-only SVG, 250,000 bytes; explicit dimensions, basic shapes/paths/gradients; no scripts, event attributes, external references or embedded HTML |
| WAV | 16-bit PCM mono/stereo, 8–48 kHz, up to 20 seconds |
| Compressed audio | MP3 Layer III, single-stream Ogg Opus/Vorbis (.ogg/.oga/.opus), up to 60 seconds; native decoder required |
| Video | Local MP4/WebM, up to 15 seconds, 1280 × 720 maximum; native decoder required |
| Recovery | 12 drafts; best effort; count is not byte quota |
| Local history | Up to 8 prior snapshots, subject to 3,000,000 serialized characters budget |

ZIP supports single-disk stored/deflated UTF-8 web/text source (.html/.htm, .css, .js/.mjs, .ts, .json, .txt, .md, .svg, .xml, .csv, .webmanifest) and supported media. Import rejects unsafe or duplicate paths, encryption, unsupported compression, symlinks, malformed archives, invalid text, checksum errors and unsupported assets. No ZIP64 or automatic wrapper-directory stripping. Text line endings may normalize. Keep index.html at the project root for default Run; Preview file can open another HTML page.

## Preview scope

Run creates a new snapshot; Stop removes the preview. Multi-page local navigation, relative project paths and ID fragments are supported. Device widths are CSS pixel viewport simulations, not actual device emulators. Local image src, ordinary CSS url(), srcset/picture and supported JavaScript image attribute assignment work within the restricted preview. Audio/video playback is manual, with local media references and browser decoding. No recording, transcoding or remote streaming. External links, modules, query strings, CSS @import, escaped or encoded paths, dynamic CSS/raw markup and full runtime isolation are not supported. The sandbox is not a guarantee of hard stop or complete network/navigation isolation; use trusted code only.

## Testing and release

For source development: from this directory use Node 22, npm ci --ignore-scripts --no-audit --no-fund, npm run build, then node prepare-hosting.mjs to reproduce the hosted layout in dist. Serve with npm run preview. See the scoped GitHub Actions acceptance workflows for actual regression commands, evidence and package checks. A passing Chromium workflow is not classroom certification. The development publishing branch remains a pilot.

For student privacy, data flows and residual execution risks, see Help > Privacy and safe use and the hosted PRIVACY-AND-SAFE-USE.md. Do not assume school approval or complete security isolation.
