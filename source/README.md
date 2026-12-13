# CodingEveryday source viewer v1

Internal release branch: source-viewer-v1. No change to existing applications or public WordPress pages.

After merge and Cloudflare deployment, use /source/?project=code-garden&version=starter&file=script.js (relative to the apps domain). The viewer supports 20 projects, each with starter and complete; Trail Runner adds jump-and-gravity and collision-and-score. It reads sibling project folders at runtime. The three original files remain authoritative; no GitHub account required by learners.

Example iframe (after deployment):
<iframe title="Code Garden source code" src="https://apps.codingeveryday.com/source/?project=code-garden&version=starter" width="100%" height="1000" style="border:0" loading="lazy" allow="clipboard-write"></iframe>
Prefer a direct link or full-page viewer on mobile if the iframe scrolls awkwardly. Adjust height after testing. CodePen opens a new tab; iframe sandbox restrictions can affect forms/downloads.

Pilot release gate:
- Confirm Code Garden, Memory Match and Digital String Art in both versions, all file selections, clipboard and keyboard fallback, individual downloads and ZIP extraction. Verify ZIP files match originals including Unicode.
- Test source links from WordPress and directly on the apps domain, desktop/mobile and signed-out. Check failed requests and rapid switching.
- New Web Lab (13+): create three matching files; paste originals; complete the TODO; check preview and SVG download.
- CodePen: trial uses current documented POST endpoint https://codepen.io/cpe/pen/define/ with HTML body, head, CSS and JS. Verify preview and saving; external editor access, privacy, account requirements and school policy. Do not paste student data. No verified one-click Web Lab import.
- Digital String Art: confirm SVG download; test print where applicable (including companion).
- Audit remaining routes and external/relative assets before release; viewer assumes three files. Do not claim all builds tested until then.
- After approval, merge, confirm Cloudflare build, update actual links in Documents 21 and 24 and deployment register, then add individual project links/embeds. Leave Scratch pathways unchanged.

Teachable Moment: serve the same source files to both a runtime preview and a read-only code viewer. No duplicate code means fixes in one place flow through to both. CodePen is an optional adapter, never the canonical source.
