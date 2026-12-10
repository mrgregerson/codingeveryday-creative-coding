# Web Studio Professional — Editor Lab
This is a local-only, disposable editor experiment, not the production Studio or a complete web development environment. It does not execute the sample website. Do not enter student names, credentials or private content. It does not persist edits across reloads or engine changes; download source JSON first. Reset fixture replaces current files. The Monaco classroom profile disables automatic word-occurrence highlighting to avoid an observed cancellation error, while keeping syntax coloring, completion and diagnostics.
## Windows local preview
Extract the entire ZIP to one folder. Open PowerShell in that folder. Run: py -m http.server 8765 --bind 127.0.0.1
Then open http://127.0.0.1:8765/?engine=monaco&profile=classroom in your browser. Stop the server with Ctrl+C in PowerShell. Do not open index.html directly from disk; the editor uses modules and workers served over HTTP. A Python installation is needed for this serving method, but no npm installation is needed for the built ZIP. 
## Manual comparison
1. Edit the h1 text in index.html. Switch to style.css and back; confirm edits persist within this session.
2. In HTML type <di in a blank area; press Ctrl+Space and choose div. In CSS type body { backg and choose background. In script.js type document.querySelec and choose querySelector. Verify code changes and try Escape to dismiss suggestions.
3. Replace script.js with function test(){return 42;} and click Format; verify readable formatting. Try undo, theme switch, resizing and keyboard focus (Ctrl+M in Monaco toggles Tab moves focus).
4. Type const broken = ; in script.js and check for a diagnostic underline. Reset fixture and confirm the sample returns.
5. Download source JSON before switching engines via the header (reload clears edits). Compare Ace and Plain if desired. Report actual browser/device and any lag, errors, accessibility or layout issues; no student data.
## Provenance and scope
The package is created only after CI smoke and targeted acceptance checks pass. Direct dependency license and notice files are included. See accompanying CI evidence and lockfile. This is not a school deployment or comprehensive security/accessibility/license approval. Use only the loopback address; no public hosting or school network changes are needed.
