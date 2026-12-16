# Intro to Flask · Museum tickets

Open **Welcome → Learn → Intro to Flask** or choose **Learn → Open Flask Lab** in the sidebar. The five-minute guided lesson starts with the definition of a route. Select Start Flask Lab for the first GET, predict the POST result for seven tickets at $4 each, then observe the same request with a six-person limit. Each prediction is checked against the actual Flask test client response.

Choose **Explore freely** to change the price, capacity, fifth-ticket discount and error text. Apply the settings, then send POST. The highlighted values in tickets.py reflect the current settings. Restore original keeps the interpreter alive. Stop and reset ends the session. Closing the dialog leaves the underlying project and preview in place. The lesson is temporary and records no student names, submissions or grades.

## Deployment and checks

Run these commands from experiments/ws-pro-02 using Node 22 and Python 3 with access to npm and Python package archives.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
node prepare-hosting.mjs
npm run preview
```

From another terminal run `node flask-lab/integration.mjs http://127.0.0.1:4173/` with Playwright Chromium installed or CHROMIUM_PATH set. The hosting step stages the fixed app and dependencies. Preview the hosted root after that step. Opening the lesson does not start Pyodide. The first Start downloads about 13 MB before transfer compression.

## Boundaries

The dedicated worker uses fixed Python files and a Flask test client. Form values travel to the worker as data and the shared ticket rule validates them. There is no arbitrary Python editor, real purchase, shared database or public application server. The POST requests are internal to this demo. Browser storage and actual device performance vary.

The packaging step verifies eight SHA-256 digests before extraction. The Pyodide core is copied unchanged. Only Python sources and distribution metadata from the seven wheels are packed, including MarkupSafe’s pure Python fallback. The generated notices file is linked from the lesson. Regenerate the reviewed hashes and rerun the tests before changing any dependency.
