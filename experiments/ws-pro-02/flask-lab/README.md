# WS-LANG-02B · Museum tickets

A local comparison of the same ticket rule in Web Studio Pro MicroPython, a Pyodide worker using Flask's test client, and native CPython serving Flask over loopback HTTP. This folder is separate from the Vite workbench. It does not install a runtime into a student's Studio.

# WS-LANG-02C · Flask Lab in Web Studio Pro

This development option adds **Flask Lab · Museum tickets** to Welcome. Opening the dialog loads the lesson and two read-only Python files. **Start Flask Lab** requests the local Pyodide and Flask assets, about 13 MB on a cold visit. The worker runs the fixed museum app through Flask’s test client. Closing the dialog or using Stop and reset discards the session. The underlying editor project stays open.

## Build the integrated lab

Run these commands from experiments/ws-pro-02 with Python 3.12, npm and a POSIX shell. Keep the temporary directory outside the repository. Use a clean build output for each configuration.

```sh
npm ci
tmp=$(mktemp -d)
python -m pip install --target "$tmp/native" -r flask-lab/requirements.txt
(cd "$tmp" && npm pack --ignore-scripts pyodide@0.29.3 && tar -xzf pyodide-0.29.3.tgz)
VITE_FLASK_LAB=1 npm run build
python flask-lab/stage.py "$tmp/native" "$tmp/package" dist/flask-lab
npm run preview
```

Open http://127.0.0.1:4173/workbench.html and choose Flask Lab on Welcome. If Welcome was turned off, reopen it from the workbench. With Playwright Chromium installed, run `node flask-lab/integration.mjs` in a second terminal. Set CHROMIUM_PATH for a local browser executable.

To enable both Python options, use `VITE_FLASK_LAB=1 npm run build -- --mode python` instead of the build command above. Stage both runtimes after building, following [the Python practice instructions](../PYTHON-PROTOTYPE.md) for MicroPython. A standard build with the Flask flag unset omits the launcher. Do not deploy this local experiment.

## Teaching sequence

1. Open tickets.py before starting. Predict the price for seven visitors.
2. Start the lab. Find GET /tickets and inspect the HTML returned with 200 OK.
3. Submit 7 with POST. Compare the form data and $28 result to the price calculation.
4. Compare 30 and 31, then zero and a blank. Identify the branch that returns None and explain the 400 response.
5. Stop and reset, then return to Welcome. The project behind the dialog is unaffected.

The inspector shows the submitted form data and Flask’s method, route, status, content type and rendered response. These are in-process requests. This lab supports no arbitrary code, shared orders or public server.

## WS-LANG-02B · Standalone comparison

## Try the browser lab

From this folder, use Python 3.12 and npm in a POSIX shell. Keep the temporary directory outside the repository. Use the fixed examples only. This worker shares the lab origin and is unsuitable for arbitrary student source.

```sh
tmp=$(mktemp -d)
python -m pip install --target "$tmp/native" -r requirements.txt
(cd "$tmp" && npm pack --ignore-scripts pyodide@0.29.3 && tar -xzf pyodide-0.29.3.tgz)
python stage.py "$tmp/native" "$tmp/package" "$tmp/site"
python -m http.server 8402 --bind 127.0.0.1 --directory "$tmp/site"
```

Open http://127.0.0.1:8402/index.html. Start the lab, compare GET and POST, inspect the returned HTML and reset. Only the static assets are served. The visible input is a local control. Flask renders the form and response HTML in the worker, and the lab displays the response message as text.

Before starting, predict which of 7, 0, blank, -1, seven, 2.5, 30 and 31 will succeed. The rule accepts one or two ASCII digits after trimming spaces, in the range 0–30. Blank input is deliberately invalid here. In the earlier console example a blank supplied a default of three.

## Verify

Install Python Playwright and its Chromium browser in a separate test environment. Alternatively set CHROMIUM_PATH to an installed Chromium executable. Run from the same shell with the temporary directory retained.

```sh
PYTHONPATH="$tmp/native" python check.py "$tmp/site"
SLOW_LAB=1 PYTHONPATH="$tmp/native" python check.py "$tmp/site"
```

For a manual native comparison run `PYTHONPATH="$tmp/native" python -m flask --app app run --host 127.0.0.1 --port 8403` and visit http://127.0.0.1:8403/tickets. Keep the development server local.

For MicroPython, launch the existing optional build using [the parent instructions](../PYTHON-PROTOTYPE.md). Run `python micro.py http://127.0.0.1:4173/workbench.html`. The test expects the arithmetic to pass and the Flask import to fail.

## Scope

The staging script copies the Pyodide core and packages pure Python sources and distribution metadata from a dedicated dependency directory. It leaves out native extensions and uses MarkupSafe's Python fallback. No third-party runtimes are committed. Keep this local pending dependency, integrity, redistribution and isolation review. The test client does not create a public URL. Separate counters demonstrate independent worker state only. Shared data, accounts, databases and multi-user hosting remain untested.
