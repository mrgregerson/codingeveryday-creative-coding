# App Studio release snapshot

The editor is independently developed in https://github.com/mrgregerson/codingeveryday-app-studio. This snapshot is pinned to `47f606da83758866c6b76750e791b613ce19d286` and contains only the 32 files necessary for the editor, its runtime, exports and existing notices. The unrelated reference landing/account/curriculum pages, their JPEG images, and the duplicate editor route are not included. The build verifies each file's Git blob hash and byte length and copies the release into `dist/app/`. The App Studio worker CSP is scoped in the deployment-root headers by the build; Web Studio headers are preserved.

The standalone Pages URL remains available for development. To update the integrated release, build and test the independent App Studio repository, copy the allowlisted output files, update the manifest with the new exact source commit and hashes, and verify the combined build and browser tests before deploying. Local saved projects remain scoped to the browser origin; use .cedapp.json download/import to move projects from the standalone site. Full licensing and execution-security review remains outstanding.

S01-B: unsaved project protection for replacement and browser unload. Simulated project-handler regression passed; live browser and deployment verification remain pending.
