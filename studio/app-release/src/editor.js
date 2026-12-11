import { makeToolbox } from './toolbox.js';

export const counterCode = 'var score = 0;\n\nonEvent("countButton", "click", function() {\n  score = score + 1;\n  setText("scoreLabel", score);\n});';

const comparable = value => JSON.stringify(value, (key, data) =>
  ['start', 'end', 'raw', 'loc'].includes(key) ? undefined :
    data instanceof RegExp ? String(data) : data);
const parse = source => window.acorn.parse(source, { ecmaVersion: 5 });

export function createEditor(element, { change, error, ...toolbox }) {
  const { palette, modeOptions } = makeToolbox(toolbox);
  const editor = new window.droplet.Editor(element, {
    mode: 'javascript',
    palette,
    modeOptions,
    showPaletteInTextMode: true,
    allowFloatingBlocks: false,
    enablePaletteAtStart: true,
    textModeAtStart: true,
    preserveEmpty: true
  });
  // Ace inserts its own stylesheet after Droplet's stylesheet.
  // Keep the text editor positioned inside the shared workspace.
  editor.aceElement.style.position = 'absolute';
  editor.paletteWrapper.style.width = 'var(--toolbox-width)';
  const headers = element.querySelectorAll('.droplet-palette-group-header');
  function selectCategory(name) {
    headers.forEach((header, index) => header.setAttribute('aria-pressed', String(palette[index].name === name)));
  }
  headers.forEach((header, index) => {
    header.style.setProperty('--category-color', palette[index].color);
    header.tabIndex = 0;
    header.setAttribute('role', 'button');
    if (!palette[index].blocks.length) {
      header.title = `${palette[index].name} commands are unavailable in this build.`;
    }
    header.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        header.click();
      }
    });
  });
  selectCategory(palette[0].name);
  editor.on('selectpalette', selectCategory);
  editor.hiddenInput.setAttribute('aria-label', 'Block text');
  editor.copyPasteInput.setAttribute('aria-label', 'Block clipboard');
  editor.aceEditor.textInput.getElement().setAttribute('aria-label', 'JavaScript code');
  editor.aceEditor.session.setUseWorker(false);
  editor.aceEditor.setShowPrintMargin(false);
  editor.aceEditor.setOption('showFoldWidgets', false);
  const compactDesktop = window.matchMedia('(1024px <= width < 1600px)');
  const isBlocks = () => editor.session.currentlyUsingBlocks;
  const value = () => editor.getValue();
  let changingMode = false;
  editor.on('change', () => { if (!changingMode) change(value()); });

  function switchMode(blocks) {
    if (blocks === isBlocks()) return true;
    // Commit a focused block argument before asking Droplet to serialize it.
    if (isBlocks() && element.contains(document.activeElement)) document.activeElement.blur();
    const original = value();
    changingMode = true;
    let enteredBlocks = false;
    try {
      if (blocks) {
        const expected = comparable(parse(original));
        const tree = editor.session.mode.parse(original, { wrapAtRoot: true, preserveEmpty: true });
        if (expected !== comparable(parse(tree.stringify({ preserveEmpty: true })))) {
          throw new Error('Some statements would change in block mode.');
        }
        editor.setEditorState(true);
        enteredBlocks = true;
      } else {
        editor.setEditorState(false);
        editor.aceEditor.focus();
      }
      editor.aceEditor.session.clearAnnotations();
      change(value());
      return isBlocks() === blocks;
    } catch (exception) {
      if (isBlocks()) editor.setEditorState(false);
      if (enteredBlocks || value() !== original) editor.setValue(original);
      const loc = exception.loc;
      if (loc) editor.aceEditor.session.setAnnotations([
        { row: loc.line - 1, column: loc.column, text: exception.message, type: 'error' }
      ]);
      error(`Blocks need supported ES5 JavaScript. Your text was kept. ${exception.message}`);
      return false;
    } finally {
      changingMode = false;
    }
  }

  function load(source, blocks = true) {
    changingMode = true;
    editor.setEditorState(false);
    editor.aceEditor.session.clearAnnotations();
    editor.setValue(source);
    changingMode = false;
    if (blocks) switchMode(true);
  }
  function resize() {
    if (isBlocks()) {
      editor.resizeBlockMode();
      editor.redrawMain();
    } else {
      editor.resizeTextMode();
      editor.aceEditor.resize();
    }
  }
  function updateEditorScale() {
    const compact = compactDesktop.matches;
    const { view, paletteView, dragView } = editor.session;
    for (const blockView of [view, paletteView, dragView]) {
      Object.assign(blockView.opts, {
        padding: compact ? 2 : 5,
        tabOffset: compact ? 5 : 10,
        tabWidth: compact ? 8 : 15,
        tabHeight: compact ? 2 : 4,
        emptyLineHeight: compact ? 13 : 25
      });
      blockView.clearCache();
    }
    Object.assign(paletteView.opts, {
      topInset: compact ? 2 : 5,
      blockInset: compact ? 2 : 5,
      blockGap: compact ? 1.5 : 5
    });
    editor.aceEditor.setFontSize(compact ? 8 : 14);
    editor.setFontSize(compact ? 8 : 15);
    resize();
  }
  updateEditorScale();
  compactDesktop.addEventListener('change', updateEditorScale);
  function setPaletteVisible(visible) {
    if (editor.currentlyAnimating) return false;
    editor.enablePalette(visible);
    editor.paletteWrapper.inert = !visible;
    return true;
  }
  new ResizeObserver(resize).observe(element.parentElement);
  function commit() {
    if (element.contains(document.activeElement)) document.activeElement.blur();
    return value();
  }
  return { value, commit, load, resize, switchMode, isBlocks, setPaletteVisible };
}
