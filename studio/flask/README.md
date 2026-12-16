# Guided Flask project for regular Web Studio

From studio/ run npm ci, npm run build, npm test and npm run serve. Use Node 22 and Python 3. Building requires HTTPS access to npm and Python package files. Open the local server, then choose Learn → Greet a visitor → Start project. An HTTP server is required for the worker.

The chooser inspects metadata without switching the project. The starter allows a short message inside escape("…") and removing the "# " prefix from the two marked route decorators. Selecting a lesson never copies a solution into the editor. Use Run in Preview to request /, /about or /hello/Sam. An inactive route returns 404. The first Run downloads about 13 MB before compression.

The editor retains the Python file. greeting.js recognizes supported edits and sends data only. The fixed worker creates the corresponding Flask app and uses its test client to handle local GET paths. No arbitrary editor or imported Python is executed. Responses are displayed as text. The lab has no live backend. The Studio backup (.cedweb.json) retains code, notes, progress and checks. Source ZIP is for a separate Python environment. Online sharing and HTML export are disabled in the lab.

Dependency packaging follows Web Studio Pro 05f7c68d in experiments/ws-pro-02/flask-lab. This branch ships its own pinned manifest and notices so the regular Studio build does not fetch code from the Pro branch. Review both copies when updating versions. The build checks all eight archive digests and generates dist/flask/notices.txt. Never commit generated runtimes.

## Browser tests

Install Python Playwright with Chromium or set CHROMIUM_PATH to its executable. After building run both scripts from studio/.

    python3 qa/test_parabolic_pilot.py
    python3 qa/test_flask_learn.py

Use a fresh browser profile to check first Run timing on actual school hardware. Check keyboard navigation, screen reader announcements and zoom on a managed device before classroom rollout.
