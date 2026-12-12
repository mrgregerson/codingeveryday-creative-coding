// Optional, read-only construction checkpoints for original guided lessons.
// A before/after pair is an example for manual editing, never an automatic patch.
// Existing lesson IDs, activity keys, file identities and progress format stay unchanged.
const catalog = {
  "stringart": {
    "trace-line": {
      "kind": "observe",
      "file": "js/pattern.js",
      "before": "for (let i = 1; i <= 1; i += 1) {",
      "note": "The loop runs once. Trace the endpoints before editing."
    },
    "build-loop": {
      "kind": "replace",
      "file": "js/pattern.js",
      "before": "for (let i = 1; i <= 1; i += 1) {",
      "after": "for (let i = 1; i <= count; i += 1) {",
      "note": "Change only the upper bound. Keep the partner formula the same."
    },
    "reverse-pairing": {
      "kind": "replace",
      "file": "js/pattern.js",
      "before": "const partner = i;",
      "after": "const partner = count + 1 - i;",
      "note": "Keep the loop and drawing call. Compare slopes after Run."
    },
    "slider-event": {
      "kind": "replace",
      "file": "js/pattern.js",
      "before": "draw();",
      "after": "slider.addEventListener(\"input\", draw);\ndraw();",
      "note": "Insert the event listener immediately before the final draw() call; do not call draw inside the event registration."
    },
    "customize-save": {
      "kind": "choice",
      "file": "style.css",
      "before": "stroke: #286a57;",
      "after": "stroke: #7545a8;",
      "note": "Example color only. Choose your own valid stroke value; keep the other declarations."
    }
  }
};
export function constructionCheckpoint(lesson, solution, key) {
  if (solution || !Object.hasOwn(catalog, lesson)) return null;
  const map = catalog[lesson];
  if (!Object.hasOwn(map, key)) return null;
  return {...map[key]};
}
