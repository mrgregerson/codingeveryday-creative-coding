# WS-LANG-02B · Museum tickets

A local comparison of the same ticket rule in Web Studio Pro MicroPython, a Pyodide worker using Flask's test client, and native CPython serving Flask over loopback HTTP. This folder is separate from the Vite workbench. It does not install a runtime into a student's Studio.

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
