// Original instructional scaffolding, keyed to stable learning activity IDs.
// These are prompts and observable outcomes, not automatic grading or answer keys.
const content={
  "attendance": {
    "review-data": [
      "Load records.",
      "Which exhibit leads?",
      "Use report.sql in Data.",
      "Space has 96 visits.",
      "How would a larger Friday crowd change the result?"
    ]
  },
  "visitplan": {
    "build-visit": [
      "Use two TypeScript files.",
      "How many stops will fit?",
      "In main.ts, change 60 to 90. Choose Build and Run.",
      "Six exhibits fit into 90 minutes.",
      "What changes when you adjust the duration of one stop?"
    ]
  },
  "museum": {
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
  "flaskpoll": {
    "vote": [
      "See how Flask receives a vote and updates the tally.",
      "Which count should change?",
      "Look under *Website Preview* on the right. If the poll is blank, click *Run website* above. Wait for GET above the question.\nOpen the *Choice* dropdown, choose *Space* and click *Vote*. Look for POST above the question and Space · 1 below the form.\nClick *Open app.py* above. In the middle editor change only the question inside the quotes on line 6. Keep both quotes. Editing clears the votes.\nClick *Run website* again. Check the new question on the right and vote again.",
      "GET loads the poll. POST submits your choice. Editing or stopping the poll clears the temporary totals.",
      "In app.py, use Edit → Find in file to find request.form.get. Which value comes from the dropdown?"
    ]
  },
  "club": {
    "explore-files": [
      "Distinguish content, appearance and behavior in a website.",
      "Which file would you edit to change a heading, a color or a button response?",
      "Click *Open index.html* above. In the middle editor find the heading, then the link to style.css and the script for js/club.js.\nUse the other Open buttons above. Look for a color in *style.css* and the welcome message in *js/club.js*.\nClick *Run website* above. Find the heading on the right in *Website Preview*. Click *Join the club* to see the message.",
      "HTML supplies the heading, CSS sets the color and JavaScript changes the message when you join.",
      "Why does index.html need both the stylesheet and script references?"
    ],
    "run-navigate": [
      "Use relative links and the preview's navigation tools.",
      "Where will an About link take you if its href begins with pages/?",
      "Click *Open pages/about.html* above. On the right, click *Preview file* under Website Preview to start on About.\nIn the page, click *Home*, then *About*. Use the left and right arrows above the page to go back and forward.\nClick *Home* inside the preview to return to index.html.",
      "Both pages share the same colors. Preview file starts a new history. Follow a link to enable the back arrow.",
      "How does the About page's ../ link differ from the Home page's pages/ link?"
    ],
    "change-site": [
      "Apply a shared CSS rule to more than one page.",
      "Which pages will change if both use the same header rule?",
      "Click *Open style.css*. In the middle editor find the header rule. Use *Edit → Find in file* at the top to find #244f78.\nReplace only #244f78 with a color such as #653782. Keep the semicolon.\nClick *Run website*. On the right compare the header on Home and *About*.",
      "Both headers use your new color, and navigation still works.",
      "Why did one CSS edit affect two pages?"
    ],
    "extend-interaction": [
      "Connect an event handler to visible feedback.",
      "What text should change when the Join button is clicked?",
      "Click *Open js/club.js*. Find onclick in the middle editor. Change the words inside the quotes around “Welcome, maker!” after textContent.\nClick *Run website*, then *Join the club* on the right.\nClick *Console* below the editor. If hidden, choose *View → Toggle bottom panel* at the top. Look for “Club member joined”.",
      "The page displays your message and Console shows the Club member joined log.",
      "How does the JavaScript locate the message element?"
    ],
    "keep-work": [
      "Preserve an editable project and its learning context.",
      "Which parts of your work need to survive a new browser session?",
      "Scroll down in Learn and click *Mark step checked*. At the top left choose *File → Save As…*. Type a new project name and click *Apply*.\nChoose *File → Open saved project*. Open that name and check your header, message and progress.\nChoose *File → Download project backup* for an editable copy. Scroll to *View completed example* in Learn to compare.",
      "The edited files and saved guide reopen; the original sample remains unchanged.",
      "How is a JSON project backup different from a website ZIP?",
      "Add a club of your own choosing or another local page; keep the shared styles and working navigation."
    ]
  },
  "gallery": {
    "view-gallery": [
      "Recognize raster and vector images and their text alternatives.",
      "Which images might remain sharp when enlarged?",
      "Click *Open index.html*. In the editor, find an img tag. Its src points to a file and alt describes the image.\nClick *Run website*. Look for three pictures on the right. Scroll inside Website Preview to see the last card.\nClick the *Explorer* files icon at the top left. Expand *assets*. Open a PNG, click *Close*, then try an SVG. Click the book icon on the left to return to *Learn*.",
      "Three cards display their artwork; you can identify the image paths and text alternatives.",
      "Why is alt text useful even when an image loads correctly?"
    ],
    "device-sizes": [
      "Use breakpoints to adapt a grid to different widths.",
      "How many columns do you expect at 390, 768 and 1280 CSS pixels?",
      "Click *Open css/gallery.css*. Find grid-template-columns, then the rules for 600px and 900px.\nClick *Run website*. Under Website Preview on the right, open *Viewport* where it says Fit panel.\nChoose *Phone*, *Tablet*, then *Desktop*. Count cards across each row and watch the artwork change.",
      "Phone shows one column, Tablet two and Desktop three. One picture also changes at the wider size.",
      "Why is viewport width more meaningful than the physical screen size here?"
    ],
    "box-model": [
      "Relate CSS declarations to measured padding and borders.",
      "Which property changes the space inside a card?",
      "Click *Run website*. Above the page on the right set *Viewport* to *Phone*. Click *Inspect element* beside Preview file.\nClick the blank space just inside a card’s border. In *Inspector* below the editor, check that you selected article and find padding.\nSwitch to *Tablet*. Select the card again and compare its padding. Click *Exit inspect* above the preview.",
      "The card padding changes from 12px to 20px at the 600px breakpoint; borders remain measurable.",
      "How is padding different from the grid gap?"
    ],
    "import-image": [
      "Use a local image path and accessible description.",
      "Which relative path will index.html need for an image in assets?",
      "Click *Open index.html* so Pro can calculate the image path. Click the *Explorer* files icon at the top left.\nSelect the *assets* folder. Above the folder list click *Import image*. Choose a small PNG or JPEG (up to 1 MB, 3 MB total media).\nIn the image window click *Copy path*, then *Close*. Click the book icon to return to *Learn*.\nIn index.html replace assets/code.svg in the Creative coding card with the copied path. Update the alt text, then click *Run website*.",
      "Your image appears in the chosen card, its alt describes the new content, and the original sample remains reusable.",
      "Why should both src and alt change when you replace an image?"
    ],
    "design-change": [
      "Make a purposeful responsive design adjustment.",
      "What will happen if the grid gap grows while the column count stays the same?",
      "Click *Open css/gallery.css*. In the .gallery rule change gap from 12px to 24px.\nClick *Run website*. On the right use *Viewport* to compare Phone and Desktop.\nAt the top left choose *File → Save As…*, enter a name and click *Apply*. Scroll down in Learn to *View completed example*.",
      "Card spacing changes without breaking the responsive grid.",
      "Which change would affect column count rather than spacing?",
      "Try a different breakpoint, then explain your choice using the actual preview widths."
    ]
  },
  "quiz": {
    "predict-answer": [
      "Observe feedback and score as program state.",
      "What should happen to the score for an incorrect answer and a correct answer?",
      "Click *Open index.html* to find the question. Click *Run website* above.\nInside Website Preview on the right click *Earth*, then *Mercury*. Read the feedback and score after each click.\nTry *Mercury* again, then click *Reset*.",
      "Incorrect leaves score at 0; correct raises it to 1; another click cannot raise it again until Reset.",
      "Why might a quiz need to remember that a question has already been answered?"
    ],
    "event-handler": [
      "Trace a condition and state update.",
      "Which condition decides whether a click earns a point?",
      "Click *Open js/quiz.js*. In the middle editor find score and answered near the top.\nFollow the click handler from data-answer to the Mercury comparison. Which line adds a point? Find where Reset clears it.\nClick *Run website*. Try both answers and *Reset* on the right to check your prediction.",
      "You can explain the two branches, the score update and the reset.",
      "What would happen if the answered guard were removed?"
    ],
    "console": [
      "Connect a log message to the code that produced it.",
      "Will the console show a new score when an answer is ignored?",
      "Click *Run website*. Click *Console* below the editor. If the tabs are hidden, use *View → Toggle bottom panel* at the top.\nIn Console set *Level* to *Logs*. In Website Preview on the right click *Reset*, then *Mercury*.\nFind the Score message below. Click its file location if shown to see the line in js/quiz.js.",
      "The log shows the current score for an accepted click; you can match it to console.log.",
      "How can a log help when the page looks correct but the program state is wrong?"
    ],
    "change-question": [
      "Keep HTML answer values and JavaScript conditions consistent.",
      "What happens if visible answer text changes but the matching data-answer value does not?",
      "Click *Open index.html*. Change the question and both button labels. For each button make data-answer match the label exactly.\nClick *Open js/quiz.js* above. Replace Mercury in the comparison with the correct answer, keeping the quotes.\nClick *Run website*. On the right try the wrong answer, then the right one, then *Reset*.",
      "The right answer earns one point. Reset brings the score back to zero.",
      "Why must the data-answer and JavaScript comparison agree?"
    ],
    "test-error": [
      "Trigger and repair a controlled runtime error.",
      "Will a misspelled variable fail when the page loads or when its handler runs?",
      "Click *Open js/quiz.js*. Only inside console.log, change score to scoree.\nClick *Run website* and choose an answer on the right. Below the editor click *Console*, set *Level* to *All* and check *Learning hints*. Find the ReferenceError.\nFix scoree back to score. Click *Run website* and choose an answer again. Save with *File → Save As…* and compare with *View completed example* below.",
      "The deliberate error appears only when the affected code runs; after the fix the log works without that ReferenceError.",
      "What evidence tells you the fix worked rather than merely hiding the error?",
      "Add another question as an independent challenge, or change the feedback while keeping the score logic correct."
    ]
  },
  "exhibit": {
    "explore-exhibit": [
      "Identify local media references across website pages.",
      "Why might a nested page need ../ to reach an asset?",
      "Click *Open index.html*. In the middle editor find the image path ending in .svg.\nClick *Run website*. In Website Preview on the right look for the illustration. Click *Media*, then *Home*.\nClick *Open pages/media.html* above. Compare the stylesheet and sound paths. What does ../ do?",
      "Both pages load and use the shared styles; you can identify the relative paths.",
      "How is the media page's file location different from index.html?"
    ],
    "sound-formats": [
      "Compare audio encodings without confusing file size and sound.",
      "Will every browser necessarily decode every audio format?",
      "Click *Open pages/media.html*, then *Preview file* under Website Preview on the right. Scroll inside the page to find the audio controls.\nPress Play on WAV, MP3, Ogg Vorbis and Ogg Opus one at a time. Note any format this browser cannot play.\nClick the *Explorer* files icon at the top left. Expand *assets*. Open each sound to compare size and duration. Click *Close* after each, then the book icon to return to *Learn*.",
      "Supported audio plays the original test tone. You can compare sizes and note unsupported codecs honestly.",
      "Why can two files contain similar audio but have different byte sizes?"
    ],
    "try-video": [
      "Distinguish native media controls from a JavaScript playback action.",
      "Does the silent video need an audio track to show motion?",
      "Click *Open pages/media.html*, then *Preview file* on the right. Scroll inside the preview to the video.\nPress Play on the one-second WebM clip. Watch its time advance. Click *Play tone* to hear the WAV sound.\nClick *Open js/media.js* above. Find the click handler and audio path in the editor.",
      "Video playback advances and Play tone triggers the WAV file in a supported browser.",
      "What does the browser's own play control do that the JavaScript button does differently?"
    ],
    "import-replacement": [
      "Connect an imported asset to a nested page with a matching media type.",
      "What relative path will pages/media.html need for an asset under assets?",
      "Click *Open pages/media.html* first. Click the *Explorer* files icon at the top left and select *assets*.\nClick *Import audio* or *Import video* above the folder list. Use up to 1 MB per file and 3 MB total. WAV can be 20 seconds, compressed audio 60 seconds and video 15 seconds up to 1280 × 720.\nClick *Copy path*, then *Close*. Return to *Learn* with the book icon. Paste the path inside the quotes of the matching audio or video source src. Update its label and type if needed.\nClick *Preview file* on the right and play the replacement.",
      "The new local media plays if the browser supports its codec; the source path starts with ../assets/.",
      "Why must the source path and media type describe the same file?"
    ],
    "export-exhibit": [
      "Distinguish an editable learning backup from a deployable website.",
      "Which export should retain your checked lesson activities?",
      "Click *Mark step checked* below. At the top left choose *File → Save As…*, enter a name and click *Apply*. Then choose *File → Download project backup*.\nChoose *File → Export website ZIP*. In the same menu click *Import website ZIP* and select that download.\nClick *Run* above Website Preview, then *Media*. Play a clip. The ZIP opens without the guide. Use *File → Open saved project* to return to your named copy.",
      "The source and local media are preserved in the ZIP. Your named guided original retains its learning progress.",
      "Why is it useful to have both export formats?",
      "Make a small exhibit about a topic of your choice using original or permitted media and descriptive labels."
    ]
  },
  "debug": {
    "predict-errors": [
      "Use static diagnostics before executing a page.",
      "Which mistakes can be detected without running JavaScript?",
      "Click *Open index.html*. This sample has mistakes on purpose. Before running it, click *Problems* below the editor. If hidden, use *View → Toggle bottom panel*.\nClick *Check project*. Scroll through the messages. Click a file location to jump to the code.\nLook for a repeated ID, a missing stylesheet, image capitalization, missing alt text and a link with no destination.",
      "Look for five HTML and file issues under Project check. The editor may also flag scoree in JavaScript. You will fix it in step 3.",
      "Which reported issues involve references between elements or files?"
    ],
    "repair-html": [
      "Repair source references one at a time and verify each repair.",
      "What would happen if an anchor points to an ID that does not exist?",
      "Click *Open index.html*. In the middle editor change the h2 ID to intro and the Jump link to #intro. Leave the section ID alone.\nChange css/missing.css to css/style.css. Match the image path to assets/logo.svg and add alt=\"Workshop landscape\" inside the img tag.\nBelow the editor click *Problems → Check project*. Click *Run website* and test *Jump to the challenge* on the right. Fix the button in the next step.",
      "The five intended HTML/path issues are resolved; the page image, style and anchor work. The JavaScript error remains for the next activity.",
      "Why should a fix be tested separately instead of changing everything at once?"
    ],
    "repair-js": [
      "Use runtime evidence to correct a variable-name mistake.",
      "Which line will execute only after Try the code is clicked?",
      "Click *Run website*, then *Try the code* on the right. Below the editor click *Console*, set *Level* to *All* and enable *Learning hints*.\nFind the ReferenceError. Click *Open js/app.js* above. Compare scoree with the score declared on the first line.\nChange only scoree to score. Click *Run website*, then click *Try the code* twice.",
      "The displayed score reaches 2 and Console has no new ReferenceError.",
      "How do the error message and the declared variable guide the repair?"
    ],
    "inspect-compare": [
      "Verify your own repair using static checks, runtime output and layout inspection.",
      "What evidence would demonstrate that the repairs are complete?",
      "Below the editor click *Problems → Check project*. Click *Run website*. Test *Jump to the challenge* and *Try the code* on the right.\nClick *Inspect element* above the preview. Click just inside the card border. Find padding and border in *Inspector* below. Click *Exit inspect* above the preview.\nUse *File → Save As…* at the top left. Give your repair a name and click *Apply*. Scroll down in Learn to *View completed example* to compare.",
      "The supported static checks are clear, the button and anchor work, and Inspector reports the card's styles.",
      "Which part of your investigation required running the code?",
      "In a disposable copy, introduce one small path or variable error and explain how to isolate and repair it."
    ]
  },
  "portable": {
    "second-page": [
      "Create a new local HTML page and link it from an existing page.",
      "Which path should a link in index.html use to reach pages/contact.html?",
      "At the top left choose *File → New file*. Replace the path with pages/contact.html and click *Apply*.\nIn the new editor type <h1>Contact</h1> and on the next line <a href=\"../index.html\">Home</a>.\nClick *Open index.html* above. Inside nav before </nav> add <a href=\"pages/contact.html\">Contact</a>.\nClick *Run website*. On the right follow *Contact*, then *Home*.",
      "Your new contact page opens inside the preview, and Home returns to index.html.",
      "How do the two relative links differ?"
    ],
    "organize-files": [
      "Rename a file and repair all its references.",
      "Will renaming a stylesheet automatically update HTML links?",
      "Click the Open button above for css/site.css. At the top left choose *File → Rename / move selected*. Enter css/portfolio.css and click *Apply*. Skip this if already renamed.\nClick the magnifying glass on the left. Search for site.css. Click each result and change just site.css to portfolio.css. Keep css/ and any ../ in the paths.\nClick the book icon to return to *Learn*. Below the editor click *Problems → Check project*. Click *Run website* and check Home and Projects.",
      "No missing-stylesheet issue remains. The guide shortcut opens css/portfolio.css and the linked pages retain styles.",
      "What is the difference between a file's stable identity and its path?"
    ],
    "save-reopen": [
      "Resume a named learning project without losing its context.",
      "What should be identical after reopening a saved project?",
      "Scroll down in Learn and click *Mark step checked*. At the top left choose *File → Save As…*. Give your portfolio a unique name and click *Apply*.\nChoose *File → Open saved project* and open that name. Check this step and the checked count in Learn.\nClick *Run website*. Test the Contact link and look for your styling on Home and Projects.",
      "The edited project and learning progress reopen; the original sample is unchanged.",
      "Why is a named save different from a recovery draft?"
    ],
    "recover-copy": [
      "Recover an unsaved edit independently of a named save.",
      "If you edit after saving, which version should recovery contain?",
      "Use your saved practice portfolio. At the top left choose *File → Download project backup* first.\nClick *Open index.html*. Change the heading without saving. Wait for *Recovery draft saved* in the bottom status bar. If it never appears, keep the backup and skip the reload.\nReload the browser tab. On Welcome choose *Recover unfinished work*. If Welcome is off, use *File → Recover drafts*. Find your project and click *Recover as copy*.\nCheck the heading. The last named save stays separate. Use *File → Save As…* with a new name to keep this copy.",
      "The recovered copy contains the unsaved heading and learning state; the last named save remains separate.",
      "Why is recovery a safeguard rather than a substitute for saving?"
    ],
    "export-import": [
      "Choose the right file format for continuing learning or deploying a website.",
      "Which export can reopen your lesson and which is ordinary web source?",
      "Click *Mark step checked* below. Choose *File → Save As…*, enter a new name and click *Apply*.\nFrom File choose *Download project backup*, then *Export website ZIP*. Find both files in Downloads.\nChoose *File → Import project JSON* and select the project backup. Check Learn for your progress.\nChoose *File → Import website ZIP* and select the ZIP. Click *Run* above Website Preview. Return with *File → Open saved project* and your saved name.",
      "The JSON retains learning progress. Both formats preserve supported files/folders/assets, while the ZIP contains ordinary website files only.",
      "Which format would you send to a web host, and which would you keep for your next class?",
      "Create a new portfolio page, verify its links and export the finished website for use outside the Studio."
    ]
  },
  "stringart": {
    "trace-line": [
      "Connect coordinates to a straight line.",
      "Which endpoints does the first segment connect?",
      "Click *Open js/pattern.js*. In the middle editor find addLine. Use *Edit → Find in file* at the top if needed.\nFind the two calls marked “axis” and the loop below them. Trace the first and second endpoints using x1, y1 and x2, y2.\nClick *Run website*. Scroll down inside Website Preview on the right and look near the lower left of the drawing.",
      "One green segment joins two dark reference axes.",
      "How do four coordinates describe a segment?"
    ],
    "build-loop": [
      "Use a loop to repeat a drawing instruction.",
      "How many segments will count = 12 create?",
      "Click *Open js/pattern.js*. In the for line replace only i <= 1 with i <= count. Leave const partner = i; alone.\nCompare the loop with the code example below. Click *Run website* above and scroll inside the preview to count the lines.",
      "Twelve straight, parallel segments appear.",
      "Why do same-number pairs produce parallel lines?"
    ],
    "reverse-pairing": [
      "Use complementary endpoint pairs to create a curved envelope.",
      "What happens when the first point pairs with the last?",
      "Click *Open js/pattern.js*. In the loop replace const partner = i; with const partner = count + 1 - i;\nClick *Run website*. Scroll down on the right. Compare where the first, middle and last lines meet the axes.",
      "Twelve straight segments form the appearance of a curved envelope.",
      "Why does reversing the pairing change the slope?"
    ],
    "slider-event": [
      "Use an input event to recompute the pattern.",
      "What must happen when the slider changes?",
      "Click *Open js/pattern.js*. Scroll to the final draw(); at the bottom of the editor.\nOn its own line immediately above that call, add slider.addEventListener(\"input\", draw);\nClick *Run website*. In the preview on the right drag *Number of segments* to 4, then 32. Watch the count and drawing.",
      "The drawing and segment label update immediately; old lines are replaced.",
      "Why pass draw without parentheses to addEventListener?"
    ],
    "customize-save": [
      "Personalize a design and preserve editable source.",
      "Which file changes color without changing the math?",
      "Click *Open style.css*. In the .thread rule change #286a57 to a color such as #7545a8. Click *Run website* and move the slider on the right.\nClick *Mark step checked* below. At the top left choose *File → Save As…*, enter a name and click *Apply*.\nChoose *File → Download project backup* for an editable copy. Scroll down in Learn to *View completed example*.",
      "The new color appears; the slider works and your editable project retains progress.",
      "Explain the difference between starter, intermediate edits and completed example.",
      "Change thread width or a bounded positive slider range, predict the effect and test it."
    ]
  },
  "repaired": {
    "compare-html": [
      "Identify the specific differences between broken and repaired HTML.",
      "Which repaired references should now resolve?",
      "Click *Open index.html*. Find the section and heading IDs in the middle editor. Compare the link’s #intro with the heading ID.\nCheck the stylesheet path, logo filename and alt text against your own repair. Click *Run website* and test *Jump to the challenge* on the right.\nKeep your own saved project separate. Use *File → Save As…* with a different name for this example.",
      "The repaired sample has distinct IDs, correct paths, meaningful alt and a valid anchor.",
      "Which repair addressed a reference rather than a syntax error?"
    ],
    "compare-js": [
      "Trace the repaired counter and verify its output.",
      "What should the score be after two clicks?",
      "Click *Open js/app.js*. Find score at the top and where the click handler uses it.\nClick *Run website*. In Website Preview on the right click *Try the code* twice.\nClick *Console* below the editor. Select *All* under Level. Compare the last Score message with the page.",
      "The displayed score reaches 2 without a ReferenceError.",
      "Why must the variable declaration and use have identical spelling?"
    ],
    "inspect-explain": [
      "Explain how a successful repair can be verified.",
      "Which checks demonstrate layout, source and runtime correctness?",
      "Click *Problems* below the editor, then *Check project*. If hidden, use *View → Toggle bottom panel*.\nClick *Run website*. Click *Inspect element* above the page on the right. Click just inside the card border.\nIn *Inspector* below the editor find padding and border. Compare with your repair. Click *Exit inspect* above the preview.",
      "Supported static checks are clear, and Inspector reports the card styles.",
      "Which evidence would you show another learner to demonstrate the repair?",
      "Describe an alternative valid ID and anchor repair without changing the saved original."
    ]
  }
};
export function activityInstruction(lesson,solution,key){const row=content[solution&&lesson==='debug'?'repaired':lesson]?.[key];if(!row)throw Error('Missing instructional activity: '+lesson+'/'+key);const [objective,predict,task,expect,reflect,extend]=row;return {objective,predict,task,expect,reflect,...(extend?{extend}:{})};}
