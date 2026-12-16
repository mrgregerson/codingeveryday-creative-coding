# WS-LANG-02 · Local Python practice

This opt-in development build runs one trusted script at a time using the base WebAssembly build of MicroPython. The default Vite build leaves the option hidden. No runtime binaries are checked in. Keep this prototype local pending dependency, redistribution, isolation and managed-device review.

## Build locally

From experiments/ws-pro-02, use the existing lockfile and an empty temporary folder for the separate runtime. These commands use a POSIX shell.

```sh
npm ci
runtime=$(mktemp -d)
(cd "$runtime" && npm pack --ignore-scripts @micropython/micropython-webassembly-pyscript@1.29.0-6 && tar -xzf ./*.tgz)
npm run build -- --mode python
node stage-python.mjs "$runtime/package"
npm run preview
```

Open http://127.0.0.1:4173/workbench.html and select **Python practice · single file**. Enter 7, run and expect a total of 28. Use a blank input to try the default of 3. Change the price, run again and download a project backup. The input and output are temporary. A ZIP contains editable source and requires a compatible Python environment to run.

With Playwright Chromium installed, run these commands in another terminal. CHROMIUM_PATH can point at an existing executable.

```sh
node python-smoke.mjs
node welcome-loading.mjs
node classroom-readiness.mjs
```

The latter two also support TEST_MANAGED_PHASER=1 with the existing pinned Phaser file staged separately. A new build clears staged files.

## Execution contract

- First Run fetches only the pinned loader and Wasm binary from the local build. The staging script and browser both check the hashes in python-assets.js. The syntax highlighter loads independently.
- The verified loader is adapted to a classic blob worker in memory for an opaque-origin frame. Each run receives only the active source and a single input string. A Python helper implements one call to input(). The results are buffered until completion. Five seconds of execution and 16 KiB of printed output are the normal limits.
- Stop, source edits and project replacement invalidate the current result. Worker termination is asynchronous. A fresh run reuses verified bytes with a fresh interpreter. Run only trusted examples. Browser isolation, time limits and output limits do not establish a hardened service for arbitrary code.
- This is a MicroPython subset. No package installer, sibling module loading, terminal session, Flask server or hosting is provided. Keep website preview and Python execution separate.
- Before distributing any build, review the pinned package, upstream notices and use of the JavaScript bridge. Neither a production build change nor approval to redistribute the engine is implied.
