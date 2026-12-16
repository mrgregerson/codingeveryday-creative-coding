// Original instructional scaffolding, keyed to stable learning activity IDs.
// These are prompts and observable outcomes, not automatic grading or answer keys.
const content={
 attendance:{'review-data':['Load records.','Which exhibit leads?','Use report.sql in Data.','Space has 96 visits.','How would a larger Friday crowd change the result?']},
 visitplan:{'build-visit':['Use two TypeScript files.','How many stops will fit?',"In main.ts, change 60 to 90. Choose Build and Run.","Six exhibits fit into 90 minutes.",'What changes when you adjust the duration of one stop?']},
 museum:{
  "read-results": [
    "Read a SQLite report in the preview.",
    "Which exhibit has no votes?",
    "The preview starts with three exhibits. Look at report.sql and find LEFT JOIN. Press Run to refresh the report.",
    "Fossils has two votes, Space has one and Robotics has zero.",
    "Why would staff still want to see Robotics?"
  ],
  "compare-joins": [
    "Compare two ways of matching the exhibits and votes tables.",
    "What happens to an exhibit without a matching vote?",
    "Replace LEFT JOIN with INNER JOIN in report.sql and press Run. Then undo the change and run again.",
    "Robotics disappears with INNER JOIN. LEFT JOIN brings it back with zero votes.",
    "Why did the number of exhibits change while the vote total stayed the same?"
  ],
  "sort-tally": [
    "Use ORDER BY to sort the results.",
    "Which exhibit will move to the top?",
    "With LEFT JOIN restored, change DESC to ASC on the last line and press Run.",
    "Robotics appears first, followed by Space and Fossils.",
    "Which order helps staff see the least popular exhibit?",
    "Save a Pro project to keep your edits. A standalone website ZIP uses the original sample tally."
  ]
},

 flaskpoll:{vote:[
  'Choose Space in Preview and press Vote.',
  'Which count should change?',
  'Watch GET become POST. In app.py, change the question on line 6 or the choices on line 7 and press Run.',
  'Flask reads the submitted choice and adds one vote. Editing or stopping clears the totals.',
  'Find request.form.get in poll(). How does it read the selection?'
 ]},
  "club": {
    "explore-files": [
      "Distinguish content, appearance and behavior in a website.",
      "Which file would you edit to change a heading, a color or a button response?",
      "In Explorer, open index.html, style.css and js/club.js. Find the heading and the link and script elements in index.html. Match them to the CSS and JavaScript files. Identify one example of content, styling and interaction before running.",
      "You can point to the three files and explain their different jobs.",
      "Why does index.html need both the stylesheet and script references?"
    ],
    "run-navigate": [
      "Use relative links and the preview's navigation tools.",
      "Where will an About link take you if its href begins with pages/?",
      "Open index.html in Explorer, then click Preview file. Click About, then Home in the preview. Open pages/about.html in Explorer and click Preview file. Use the preview Back and Forward buttons to revisit pages after navigating through links.",
      "Both pages share the stylesheet; navigation stays inside the preview. Preview file starts a new preview history, so visit Home and About again if Back is disabled.",
      "How does the About page's ../ link differ from the Home page's pages/ link?"
    ],
    "change-site": [
      "Apply a shared CSS rule to more than one page.",
      "Which pages will change if both use the same header rule?",
      "Open style.css. Find the header rule and change only its background value to a color you choose. Keep the property name and punctuation. Click Run, then visit both Home and About in the preview.",
      "Both headers use your new color, and navigation still works.",
      "Why did one CSS edit affect two pages?"
    ],
    "extend-interaction": [
      "Connect an event handler to visible feedback.",
      "What text should change when the Join button is clicked?",
      "Open js/club.js. Find the onclick handler and the assignment to textContent. Change the quoted welcome message, leaving the ID and event handler intact. Open index.html in Explorer and click Preview file so Home is running. Click Join the club, then open Console.",
      "The page displays your message and Console shows the Club member joined log.",
      "How does the JavaScript locate the message element?"
    ],
    "keep-work": [
      "Preserve an editable project and its learning context.",
      "Which parts of your work need to survive a new browser session?",
      "Mark this activity checked after confirming your changes. Choose File > Save As, enter a unique name, and click Apply. Choose File > Open saved project and reopen that name. Confirm the guide, checked activities and edits. Use File > Download project backup. At the end, compare with View completed example.",
      "The edited files and saved guide reopen; the original sample remains unchanged.",
      "How is a JSON project backup different from a website ZIP?",
      "Add a club of your own choosing or another local page; keep the shared styles and working navigation."
    ]
  },
  "gallery": {
    "view-gallery": [
      "Recognize raster and vector images and their text alternatives.",
      "Which images might remain sharp when enlarged?",
      "Open index.html and find each img element, its src and alt. Click Run. In Explorer expand assets and inspect a PNG and an SVG; return to the preview.",
      "Three cards display their artwork; you can identify the image paths and text alternatives.",
      "Why is alt text useful even when an image loads correctly?"
    ],
    "device-sizes": [
      "Use breakpoints to adapt a grid to different widths.",
      "How many columns do you expect at 390, 768 and 1280 CSS pixels?",
      "Open css/gallery.css. Find the grid-template-columns declarations and the 600px and 900px media queries. Run, then choose Phone, Tablet and Desktop in the Viewport menu. Compare the grid and the picture source.",
      "The grid displays one, two and three columns respectively; the wide picture source changes at its breakpoint.",
      "Why is viewport width more meaningful than the physical screen size here?"
    ],
    "box-model": [
      "Relate CSS declarations to measured padding and borders.",
      "Which property changes the space inside a card?",
      "With the gallery running, choose Inspect element in the preview toolbar and click a card. Examine the box model in Inspector. Compare the card at Phone and Tablet widths, reselecting the card if needed. Turn off Inspect element when finished.",
      "The card padding changes from 12px to 20px at the 600px breakpoint; borders remain measurable.",
      "How is padding different from the grid gap?"
    ],
    "import-image": [
      "Use a local image path and accessible description.",
      "Which relative path will index.html need for an image in assets?",
      "First open index.html so the asset inspector uses that HTML file's location. In Explorer, select assets and click Import image. Choose a supported local PNG, JPEG, GIF, WebP or restricted SVG within the 1 MB file and shared 3 MB project media limits. Click Copy path, then Close. Replace one img src (for example the Creative coding card) and write matching alt text. Click Run.",
      "Your image appears in the chosen card, its alt describes the new content, and the original sample remains reusable.",
      "Why should both src and alt change when you replace an image?"
    ],
    "design-change": [
      "Make a purposeful responsive design adjustment.",
      "What will happen if the grid gap grows while the column count stays the same?",
      "Open css/gallery.css. Find the .gallery gap declaration and change its value from 12px to a value you choose. Run at Phone and Desktop widths and compare the spacing. Use Inspector if needed. Save As to keep your design; compare with View completed example.",
      "Card spacing changes without breaking the responsive grid.",
      "Which change would affect column count rather than spacing?",
      "Try a different breakpoint, then explain your choice using the actual preview widths."
    ]
  },
  "quiz": {
    "predict-answer": [
      "Observe feedback and score as program state.",
      "What should happen to the score for an incorrect answer and a correct answer?",
      "Open index.html and Run. Click Earth, then Mercury. Try clicking the correct answer again, then click Reset. Observe the feedback and score after each action.",
      "Incorrect leaves score at 0; correct raises it to 1; another click cannot raise it again until Reset.",
      "Why might a quiz need to remember that a question has already been answered?"
    ],
    "event-handler": [
      "Trace a condition and state update.",
      "Which condition decides whether a click earns a point?",
      "Open js/quiz.js. Find score, answered, the data-answer click handler and the Mercury comparison. Trace the incorrect and correct branches, then find the Reset handler. Run if you need to check your prediction.",
      "You can explain the two branches, the score update and the reset.",
      "What would happen if the answered guard were removed?"
    ],
    "console": [
      "Connect a log message to the code that produced it.",
      "Will the console show a new score when an answer is ignored?",
      "Open Console in the bottom panel and choose Logs in the Level menu. Run the quiz or click Reset in the preview, then choose an answer. Look for the Score log. If a source location is available, click it to inspect the line.",
      "The log shows the current score for an accepted click; you can match it to console.log.",
      "How can a log help when the page looks correct but the program state is wrong?"
    ],
    "change-question": [
      "Keep HTML answer values and JavaScript conditions consistent.",
      "What happens if visible answer text changes but the matching data-answer value does not?",
      "Open index.html. Write your own question and two possible answers. Change each button's visible label and data-answer value. Open js/quiz.js and update the comparison string to match the correct data-answer exactly. Run, test an incorrect choice, test the correct choice, and Reset.",
      "Your question works: feedback matches the chosen answer, score reaches 1 for the correct answer, and Reset returns to 0.",
      "Why must the data-answer and JavaScript comparison agree?"
    ],
    "test-error": [
      "Trigger and repair a controlled runtime error.",
      "Will a misspelled variable fail when the page loads or when its handler runs?",
      "Open js/quiz.js. In the console.log call only, temporarily misspell score as scoree. Click Run and choose an answer to execute that line. Open Console, enable Learning hints, and inspect the ReferenceError. Restore score, Run again and click an answer. Save the repaired project and compare with View completed example.",
      "The deliberate error appears only when the affected code runs; after the fix the log works without that ReferenceError.",
      "What evidence tells you the fix worked rather than merely hiding the error?",
      "Add another question as an independent challenge, or change the feedback while keeping the score logic correct."
    ]
  },
  "exhibit": {
    "explore-exhibit": [
      "Identify local media references across website pages.",
      "Why might a nested page need ../ to reach an asset?",
      "Open index.html and find the SVG img src. Run and inspect the illustration in the preview. Click Media, then Home. Open pages/media.html in Explorer and find the stylesheet and media paths.",
      "Both pages load and use the shared styles; you can identify the relative paths.",
      "How is the media page's file location different from index.html?"
    ],
    "sound-formats": [
      "Compare audio encodings without confusing file size and sound.",
      "Will every browser necessarily decode every audio format?",
      "Open pages/media.html and click Preview file. Try each short WAV, MP3, Ogg Vorbis and Ogg Opus audio control. In Explorer expand assets and inspect each file's size and duration. Record which play in this browser; if a codec is unavailable, record that result and continue with supported formats.",
      "Supported audio plays the original test tone. You can compare sizes and note unsupported codecs honestly.",
      "Why can two files contain similar audio but have different byte sizes?"
    ],
    "try-video": [
      "Distinguish native media controls from a JavaScript playback action.",
      "Does the silent video need an audio track to show motion?",
      "On the Media preview, play the one-second WebM clip and watch its time advance. Click Play tone to exercise the JavaScript audio action. Open js/media.js in Explorer and find the click handler and audio path.",
      "Video playback advances and Play tone triggers the WAV file in a supported browser.",
      "What does the browser's own play control do that the JavaScript button does differently?"
    ],
    "import-replacement": [
      "Connect an imported asset to a nested page with a matching media type.",
      "What relative path will pages/media.html need for an asset under assets?",
      "Open pages/media.html first. In Explorer select assets and use Import audio or Import video. Choose a supported local file (1 MB per file and 3 MB total media; WAV up to 20 seconds, compressed audio up to 60 seconds, video up to 15 seconds and 1280 × 720). Click Copy path in the asset inspector and Close. Replace an appropriate audio src or video source src and update the type/label if the format changed. Click Preview file with pages/media.html selected.",
      "The new local media plays if the browser supports its codec; the source path starts with ../assets/.",
      "Why must the source path and media type describe the same file?"
    ],
    "export-exhibit": [
      "Distinguish an editable learning backup from a deployable website.",
      "Which export should retain your checked lesson activities?",
      "Finish and mark this activity checked, then choose File > Save As and Download project backup. Export website ZIP. Import website ZIP and Run the imported copy; click Media and test a supported file. The ZIP copy has no learning guide. To return, choose File > Open saved project and reopen the named guided original.",
      "The source and local media are preserved in the ZIP. Your named guided original retains its learning progress.",
      "Why is it useful to have both export formats?",
      "Make a small exhibit about a topic of your choice using original or permitted media and descriptive labels."
    ]
  },
  "debug": {
    "predict-errors": [
      "Use static diagnostics before executing a page.",
      "Which mistakes can be detected without running JavaScript?",
      "Open index.html. Open Problems in the bottom panel and click Check project. Find the duplicate ID, broken stylesheet, image capitalization, missing alt and unresolved anchor. Use a reported source location when available.",
      "Static checks reveal intentional issues before you run the page.",
      "Which reported issues involve references between elements or files?"
    ],
    "repair-html": [
      "Repair source references one at a time and verify each repair.",
      "What would happen if an anchor points to an ID that does not exist?",
      "In index.html give the duplicate heading ID a unique value, correct the stylesheet href to the real file, match the image src capitalization to Explorer, add meaningful alt text and make the anchor match a real ID. After each repair click Check project in Problems. Run and test the image, styles and anchor.",
      "The five intended HTML/path issues are resolved; the page image, style and anchor work. The JavaScript error remains for the next activity.",
      "Why should a fix be tested separately instead of changing everything at once?"
    ],
    "repair-js": [
      "Use runtime evidence to correct a variable-name mistake.",
      "Which line will execute only after Try the code is clicked?",
      "Run and click Try the code. Open Console with Learning hints enabled. Locate the undefined scoree variable in js/app.js and compare it with the declared score. Change only the misspelled use. Run again and click Try the code twice.",
      "The displayed score reaches 2 and Console has no new ReferenceError.",
      "How do the error message and the declared variable guide the repair?"
    ],
    "inspect-compare": [
      "Verify your own repair using static checks, runtime output and layout inspection.",
      "What evidence would demonstrate that the repairs are complete?",
      "Open Problems and click Check project. Run, test Try the code and the anchor, and turn on Inspect element to examine the card padding and border. Turn off inspection. Save As to retain your repaired copy; use View completed example to compare it in a separate tab.",
      "The supported static checks are clear, the button and anchor work, and Inspector reports the card's styles.",
      "Which part of your investigation required running the code?",
      "In a disposable copy, introduce one small path or variable error and explain how to isolate and repair it."
    ]
  },
  "portable": {
    "second-page": [
      "Create a new local HTML page and link it from an existing page.",
      "Which path should a link in index.html use to reach pages/contact.html?",
      "In Explorer, click New file and enter pages/contact.html. Click Apply. Add an HTML heading and a Home link that points to ../index.html. Open index.html and add a Contact link in nav pointing to pages/contact.html. With index.html selected click Preview file, then follow Contact and Home.",
      "Your new contact page opens inside the preview, and Home returns to index.html.",
      "How do the two relative links differ?"
    ],
    "organize-files": [
      "Rename a file and repair all its references.",
      "Will renaming a stylesheet automatically update HTML links?",
      "In Explorer, select css/site.css, click Rename / move, enter css/portfolio.css and click Apply. If you already renamed it, use the updated shortcut. Use Search to find site.css and update every matching href in index.html and pages/projects.html (and any contact page stylesheet reference). In Problems click Check project, then Run and navigate.",
      "No missing-stylesheet issue remains. The guide shortcut opens css/portfolio.css and the linked pages retain styles.",
      "What is the difference between a file's stable identity and its path?"
    ],
    "save-reopen": [
      "Resume a named learning project without losing its context.",
      "What should be identical after reopening a saved project?",
      "Mark this activity checked after completing the earlier work. Choose File > Save As, give the project a unique name and click Apply. Choose File > Open saved project and reopen it. Verify the renamed CSS file, contact page, folders, current activity and checked count.",
      "The edited project and learning progress reopen; the original sample is unchanged.",
      "Why is a named save different from a recovery draft?"
    ],
    "recover-copy": [
      "Recover an unsaved edit independently of a named save.",
      "If you edit after saving, which version should recovery contain?",
      "Use File > Download project backup first. With the named project saved, change its heading in index.html without saving. Wait for Recovery draft saved; if recovery is off or full, stop and keep the backup. Reload, then choose File > Recover drafts and Recover as copy for the matching project. Compare the edit and guide with the named save.",
      "The recovered copy contains the unsaved heading and learning state; the last named save remains separate.",
      "Why is recovery a safeguard rather than a substitute for saving?"
    ],
    "export-import": [
      "Choose the right file format for continuing learning or deploying a website.",
      "Which export can reopen your lesson and which is ordinary web source?",
      "Save a named guided copy and mark this activity checked. Choose File > Download project backup and Export website ZIP. Use Import project JSON to open a copy and verify the guide. Then Import website ZIP and Run the source-only copy. Reopen the named guided original using File > Open saved project.",
      "The JSON retains learning progress. Both formats preserve supported files/folders/assets, while the ZIP contains ordinary website files only.",
      "Which format would you send to a web host, and which would you keep for your next class?",
      "Create a new portfolio page, verify its links and export the finished website for use outside the Studio."
    ]
  },
  "stringart": {
  "trace-line": [
    "Connect coordinates to a straight line.",
    "Which endpoints does the first segment connect?",
    "Open js/pattern.js. Find addLine, the two axis calls and the loop that runs once. Click Run. Trace x1, y1, x2 and y2 in the line call.",
    "One green segment joins two dark reference axes.",
    "How do four coordinates describe a segment?"
  ],
  "build-loop": [
    "Use a loop to repeat a drawing instruction.",
    "How many segments will count = 12 create?",
    "In the for loop change i <= 1 to i <= count. Leave const partner = i; unchanged. Click Run and compare the lines.",
    "Twelve straight, parallel segments appear.",
    "Why do same-number pairs produce parallel lines?"
  ],
  "reverse-pairing": [
    "Use complementary endpoint pairs to create a curved envelope.",
    "What happens when the first point pairs with the last?",
    "Replace const partner = i; with const partner = count + 1 - i; exactly. Click Run. Compare the first, middle and last segments.",
    "Twelve straight segments form the appearance of a curved envelope.",
    "Why does reversing the pairing change the slope?"
  ],
  "slider-event": [
    "Use an input event to recompute the pattern.",
    "What must happen when the slider changes?",
    "Insert slider.addEventListener(\"input\", draw); on its own line immediately before the final draw(); call. Click Run and move Number of segments to 4 and 32.",
    "The drawing and segment label update immediately; old lines are replaced.",
    "Why pass draw without parentheses to addEventListener?"
  ],
  "customize-save": [
    "Personalize a design and preserve editable source.",
    "Which file changes color without changing the math?",
    "Find the .thread rule in style.css. Change its stroke from #286a57 to a color you choose. Run and check the slider. Mark checked, Save As and download a JSON backup. Use View completed example to compare.",
    "The new color appears; the slider works and your editable project retains progress.",
    "Explain the difference between starter, intermediate edits and completed example.",
    "Change thread width or a bounded positive slider range, predict the effect and test it."
  ]
},
  "repaired": {
    "compare-html": [
      "Identify the specific differences between broken and repaired HTML.",
      "Which repaired references should now resolve?",
      "Open index.html in this repaired copy and compare the IDs, stylesheet href, image src, alt and anchor with your saved repair or the original workshop. Do not replace your own saved work.",
      "The repaired sample has distinct IDs, correct paths, meaningful alt and a valid anchor.",
      "Which repair addressed a reference rather than a syntax error?"
    ],
    "compare-js": [
      "Trace the repaired counter and verify its output.",
      "What should the score be after two clicks?",
      "Open js/app.js, find score and the click handler. Run and click Try the code twice. Open Console and compare the displayed and logged scores.",
      "The displayed score reaches 2 without a ReferenceError.",
      "Why must the variable declaration and use have identical spelling?"
    ],
    "inspect-explain": [
      "Explain how a successful repair can be verified.",
      "Which checks demonstrate layout, source and runtime correctness?",
      "Open Problems and click Check project. Run, turn on Inspect element and select the card. Explain its padding and borders; turn off inspection. Compare this repaired example with your own approach.",
      "Supported static checks are clear, and Inspector reports the card styles.",
      "Which evidence would you show another learner to demonstrate the repair?",
      "Describe an alternative valid ID and anchor repair without changing the saved original."
    ]
  }
};
export function activityInstruction(lesson,solution,key){const row=content[solution&&lesson==='debug'?'repaired':lesson]?.[key];if(!row)throw Error('Missing instructional activity: '+lesson+'/'+key);const [objective,predict,task,expect,reflect,extend]=row;return {objective,predict,task,expect,reflect,...(extend?{extend}:{})};}
