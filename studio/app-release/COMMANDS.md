# App Lab command compatibility

Open **Project → Click Counter example** on the editor page and select **Run**. Click **Count +1** to update the score. **Show Text** opens the same program in Ace. **Show Blocks** uses Droplet to parse the edited JavaScript. **Stop** terminates the worker and restores the design preview.

## Source components

- The editor uses the pinned Droplet bundle and CSS from Code.org’s `apps/lib/droplet/`. The supplied Droplet source and embedding guide describe how its block tree, drag-and-drop interactions, and Ace integration share JavaScript source.
- The worker uses the supplied Code.org fork of JS-Interpreter 1.3.13 and its matching Acorn 0.4.1. Both copies of Acorn use a keyword lookup in place of their original startup-time dynamic compilation so they can load with the app’s content security policy.
- Toolbox definitions follow `apps/src/applab/dropletConfig.js`, `apps/src/dropletUtils.js`, and the related timeout and audio definitions. The adapters follow App Lab’s `api.js`, `commands.js`, and `applab.js`. The standalone worker and console take the place of the Code.org application shell, interpreter wrapper and debugger UI.

## Commands

Each listed name inherits the status in its row. “Implemented and tested” means an automated test exercised the behavior of the listed commands. Browser interaction results are recorded separately. “Partially implemented” indicates a local subset or a compatibility difference.

| Category | Status | Commands and scope |
| --- | --- | --- |
| UI controls | Implemented and tested | `setText`, `getText`, `button`, `textLabel`, `setPosition`, `setProperty`, `getProperty`, `getXPosition`, `deleteElement`. Property support covers the local component model. |
| UI controls | Implemented but untested | `textInput`, `textArea`, `dropdown`, `checkbox`, `radioButton`, `getNumber`, `setNumber`, `getChecked`, `setChecked`, `showElement`, `hideElement`, `setSize`, `getYPosition`, `setScreen`, `rgb`. |
| UI controls | Partially implemented | `onEvent` supports clicks and the configured keyboard, mouse and input events. The click path is tested. Callback objects expose target IDs, event type, key and coordinates. `image`, `getImageURL`, and `setImageURL` support embedded image data in blocks and JavaScript. |
| UI controls | Local support | `write` displays text in the preview. `open` adds a clickable link. `playSound` and `stopSound` use studio-hosted or embedded audio, subject to browser playback permissions. `playSpeech` uses browser speech synthesis and the requested language. |
| Canvas | Implemented and tested | `createCanvas`, `line`, `rect`, `setStrokeWidth`, `setStrokeColor`, `clearCanvas`. The worker test checks drawing instructions and clearing. |
| Canvas | Implemented but untested | `setActiveCanvas`, `circle`, `setFillColor`. |
| Canvas | Local support | `drawImageURL` uses studio-hosted or embedded images. `getImageData`, `putImageData`, `getRed`, `getGreen`, `getBlue`, `getAlpha`, `setRed`, `setGreen`, `setBlue`, `setAlpha`, and `setRGB` use the browser’s canvas pixel operations. |
| Data | Partially implemented | `getColumn` reads the named column from a project’s local Data browser and returns an array of cell strings. The local path is tested. |
| Data | Local support | Key/value and record commands use the project data during the current run. `getUserId` uses a local project identifier. The chart commands draw basic charts in the preview. `startWebRequest` can read resources hosted by the studio. |
| Data | Requires a service | The `getPrediction` block requires a connected model service. |
| Turtle | Implemented | Turtle blocks move and turn the turtle, draw paths and dots, change the pen, and report the turtle’s position and direction. The worker test checks forward movement, turning, and hiding. |
| Control | Implemented and tested | `for`, `while`, `if`, `if/else`, `getTime`, `setTimeout`. The worker test covers an infinite `while` loop hitting the execution limit. |
| Control | Implemented but untested | `clearTimeout`, `setInterval`, `clearInterval`, `timedLoop`, `stopTimedLoop`. |
| Math | Implemented and tested | `+`, `*`, `>`, `<`, `++`, `Math.round`. |
| Math | Implemented but untested | `-`, `/`, `%`, `==`, `!=`, `>=`, `<=`, `&&`, `\|\|`, `!`, `--`, `randomNumber`, `Math.abs`, `Math.max`, `Math.min`, `Math.random`, `Math.pow`, `Math.sqrt`. |
| Variables | Implemented and tested | Variable declaration, assignment, object literals, `console.log`, `str.includes`, `list.join`, `insertItem`, `appendItem`, `removeItem`, `getValue`, `addPair`. |
| Variables | Implemented but untested | `console.clear`, `str.substring`, `str.indexOf`, `str.length`, `str.toUpperCase`, `str.toLowerCase`, array literals, array indexing and `list.length`. |
| Variables | Local support | `prompt` and `promptNum` pause the program for input. The worker test checks that numeric input resumes the program. |
| Functions | Implemented and tested | Function declarations, parameters, calls, callback functions and `return`. |
| Functions | Implemented but untested | Line comment block. |
| Advanced | Not implemented | `imageUploadButton`, `container`, `innerHTML`, `setParent`, `setStyle`, `getAttribute`, `setAttribute`, `setSelectionRange`. |
| Goals | Not implemented | Code.org’s 20 level-specific comment placeholders (`comment_Goals_1` through `comment_Goals_20`). |

## Verification

From `app/`, run `npm run build` then `npm test`. The worker tests run with native dynamic code generation disabled and cover repeated click callbacks, ES5 control flow, local Data reads and edits, prompts, turtle movement, list and object operations, timers, preview updates, Canvas command batches, invalid syntax, and execution limits. The parser test checks the block counts against New Captures and parses the shipped toolbox’s JavaScript templates.

In desktop Chrome, a button block was dragged from the toolbox and its text argument was edited in the workspace. The edit survived switching to JavaScript and back, and the program created the button in the preview. The Click Counter reached 2 after two clicks and returned to 0 on Stop. After editing the JavaScript to increment by 3 and log the result of a nested `getText` call, switching back to blocks and running again displayed and logged 3. A failed conversion of `var score = ; // keep this draft` kept the exact text and reported its syntax error.

The browser check covered a real toolbox drag, a nested text-to-block conversion, and selection of a new target ID from the `onEvent` dropdown. Dropping a value into an existing argument socket remains unverified. Canvas tests exercise the worker’s drawing messages. Browser pixel output remains unverified.

Craft Anything’s `rebuild_check` opens the Studio editor at the build’s home address. Its visual reference is the supplied desktop screenshot of an open App Lab project, scaled to the checker’s 1440 px width.
