# WS-PRO-06B — Reusable construction lesson authoring framework

Accepted development baseline: 572d05ff665ee812102765b5b4ab9042d7f5aef4. WS-PRO-06A full and focused tests passed (48984511922). The new framework is demonstrated on Parabolic String Art without changing its starter, completed source, existing instructions, activity IDs, or project format.

## Authoring contract

1. Define the project purpose, learner prerequisites, one visible finished outcome, intended age/experience range and an independent starter. A small working behavior is better than a blank screen for early steps.
2. For every activity use a permanent key, title and target file, objective, prediction prompt, locate-and-do instruction, expected visible result and reflection. Add a final extension that allows creative choices. Existing learning-progress IDs must not be renamed casually.
3. Optional construction checkpoint: kind (observe, replace, choice), file (must match the target file), before (literal code anchor), after (required for replace/choice), note (why or where to edit). Observe has no after. Choice is clearly an example, not a prescribed answer. Before and after are plain-text snippets; never automatically patch learner work or grade correctness based on exact source.
4. Author exact code snippets against formatted source, not just the raw generator. Show only the changed lines and enough context to locate them. Each before anchor should match once in the expected sequential reference state. Build the completed reference independently; replay the example sequence in a test and compare all source files. For creative variations, test the example only, not the student's chosen values.
5. Include a functional run/test after each edit, with a measurable observable outcome. Preserve previous behavior unless that activity intentionally changes it. Mark checks as self-reported, not grades.
6. Include Save As, verified JSON backup, separate read-only completed reference, and a meaningful independent extension. Teach website ZIP as publishing source rather than a replacement for learning backup.
7. Test actual editing via the Workbench, visible outcome, stable learning metadata, no automatic execution/import, and prior regressions. Keep real learner understanding and educator review separate from automated evidence.

## Copyable planning record

Lesson ID / title:
Purpose / prerequisites / audience:
Starter files and observed behavior:
Completed reference and observable outcome:
Activity key / title:
Target file:
Learning objective:
Predict:
Locate and do:
Checkpoint kind / before / after / note (optional):
Run and expected result:
Reflect:
Extension (final activity):
Save / backup / compare:
Teacher observations and barriers:
Actual task test and evidence:

## Reference example: Parabolic String Art

| Activity | Type | Before | After or action |
| --- | --- | --- | --- |
| trace-line | observe | loop runs once | Trace endpoints and run |
| build-loop | replace | i <= 1 | i <= count |
| reverse-pairing | replace | const partner = i; | const partner = count + 1 - i; |
| slider-event | replace | final draw(); | register input handler, then draw(); |
| customize-save | choice | stroke: #286a57; | example stroke: #7545a8; or learner's own color |

The guide displays short labelled code references as text, not editable controls. The full Learn library remains seven modules; six Welcome tiles stay featured. Future 06C modules can reuse this pattern. 05C managed-device feedback remains open; curriculum development is not school authorization.

Acceptance: sequential exact replay matches completed example and preserves starter; browser checks all five snippets, no automatic changes or execution, keyboard navigation and narrow wrapping in both themes, learning backup metadata, older module compatibility. Existing String Art editing journey and prior full regression remain required.
