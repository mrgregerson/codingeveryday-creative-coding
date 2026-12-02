# CodingEveryday — More Creative Coding web deployment package

December 1, 2026 | 19 core web projects plus one optional companion; 42 variants (20 finished, 20 starter, 2 extra Trail Runner stages). Original preparation and testing notes below describe the initial 40-variant snapshot.

## Deploy
Extract the ZIP. Upload the CONTENTS of the codingeveryday_web_deployment folder to a new static web project/repository. Root index.html is a testing directory, not a replacement for the PD hub. Each variant has index.html, style.css, script.js and is self-contained. No build command, runtime dependency, database, API key or npm install is required. In StackBlitz choose a static HTML/JS/CSS project or import a compatible GitHub repository; use GitHub to maintain the files and configure Cloudflare Pages to publish the static root (no framework preset; output root). Confirm actual service setup options in its dashboard. Alternatively use direct upload for a quick hosted trial, but choose Git integration first if you want ongoing repository-linked deployments. Do not expose private guides or student data.

## Test and link
Open the hosted root directory and verify the paths in manifest.json. Link complete variants from individual CodingEveryday project pages and use a normal hyperlink fallback for every iframe. Starters are deliberately incomplete: learners should edit a copy of their three source files in a browser editor, not expect the hosted starter player to be editable. Source sharing and editable remix URLs still need to be established. Example iframe, replacing HOST with your actual verified hostname:

<iframe title="Digital String Art" src="https://HOST/digital-string-art/complete/" width="760" height="700" style="max-width:100%;border:0;" loading="lazy" allowfullscreen></iframe>

Check school filters, signed-out access, focus inside iframes, phone layout, downloads, live keyboard/touch behavior and accessibility.

## Changes from earlier sources
Original archived files preserved. Deployment copies split inline CSS/JS from the standalone HTML into three local files; HTML document titles standardized. Sort & Send uses the new visible title. Finished Trail Runner defaults to game-over on collision; its optional Practice checkbox remains available. Intermediate stages retain original defaults. Code Garden now has a new starter: change index += 0 to index += 1 (intentional TODO); other starters retain their intentional omissions. Seven typing-related web builds already submit through HTML forms: Code Garden, Keyboard Climb, Balloon Drift, Meteor Shield, Character Check, Mini Typing Lesson and Reusable Learning Application; both click and Enter are supported.

## Test evidence and limitations
40/40 variants passed Node syntax and reconstructed HTML Chromium smoke tests at 320 and 1024 px (horizontal overflow, title, initial errors). All 19 completed variants also passed targeted interaction checks listed in test-results.json. Trail Runner collision was exercised in actual animation time. Earlier detailed functional tests are in the individual guides; this pass is not exhaustive for all timing modes, export behavior, accessibility or translations. Local HTTP navigation was blocked by the environment; test harness reconstructed exact three-file contents inline rather than testing hosted asset requests. No actual public deployment, StackBlitz import or Cloudflare/GitHub setup performed.

## Project paths
- 06 Code Garden: `code-garden/complete/` and `code-garden/starter/`
- 07 Keyboard Climb: `keyboard-climb/complete/` and `keyboard-climb/starter/`
- 08 Balloon Drift: `balloon-drift/complete/` and `balloon-drift/starter/`
- 09 Meteor Shield: `meteor-shield/complete/` and `meteor-shield/starter/`
- 10 Sort & Send: `sort-and-send/complete/` and `sort-and-send/starter/`
- 11 Memory Match: `memory-match/complete/` and `memory-match/starter/`
- 12 Character Check: `character-check/complete/` and `character-check/starter/`
- 13 Mini Typing Lesson: `mini-typing-lesson/complete/` and `mini-typing-lesson/starter/`
- 14 Reusable Learning Application: `reusable-learning-application/complete/` and `reusable-learning-application/starter/`
- 15 Trail Runner: `trail-runner/complete/` and `trail-runner/starter/`
- 16 Interactive Artifact Explorer: `interactive-artifact-explorer/complete/` and `interactive-artifact-explorer/starter/`
- 17 Branching Story: `branching-story/complete/` and `branching-story/starter/`
- 18 Reusable Multilingual Virtual Exhibit: `multilingual-virtual-exhibit/complete/` and `multilingual-virtual-exhibit/starter/`
- 19 Waste Tally: `waste-tally/complete/` and `waste-tally/starter/`
- 20 Investigation Calculator: `investigation-calculator/complete/` and `investigation-calculator/starter/`
- 21 Interactive Waste Dashboard: `interactive-waste-dashboard/complete/` and `interactive-waste-dashboard/starter/`
- 22 Digital String Art: `digital-string-art/complete/` and `digital-string-art/starter/`
- 23 Probability Lab: `probability-lab/complete/` and `probability-lab/starter/`
- 24 Garden Water Budget Simulator: `garden-water-budget/complete/` and `garden-water-budget/starter/`

Trail Runner additional paths: `trail-runner/jump-and-gravity/` and `trail-runner/collision-and-score/`.

## Parabolic String Art companion release
- 25 Parabolic String Art: `parabolic-string-art/complete/` and `parabolic-string-art/starter/`.
- Six learning activities, adjustable axis counts/angles, reverse pairing, connection guide, SVG and ruler template printing, optional quadratic curve overlay. See `parabolic-string-art/README.md` and `parabolic-string-art/test-results.json` for the scoped local test evidence.
- GitHub-connected Pages host: https://apps.codingeveryday.com/. Public deployment, printer output and school access still need verification for this release.
