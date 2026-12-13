// Cumulative examples for the regular Web Studio learner workspace.
(() => {
  const {starter, complete} = window.STUDIO_PARABOLIC_SOURCE;
  const heading = '<h1>Parabolic String Art — Starter</h1>';
  const newHeading = '<h1>My String Gallery</h1>';
  const named = {...starter, 'index.html': starter['index.html'].replace(heading, newHeading)};
  const spaced = {...named, 'style.css': named['style.css'].replace('padding:18px', 'padding:24px').replace('main{padding:10px}', 'main{padding:16px}')};
  const oldEndpoint = 'const j=1+Math.round(k*(b-1)/(m-1))';
  const newEndpoint = 'const j=1+Math.round((m-1-k)*(b-1)/(m-1))';
  const reversed = {...spaced, 'script.js': spaced['script.js'].replace(oldEndpoint, newEndpoint)};
  const lessons = [
    {
      title: 'Name your drawing', goal: 'Predict which words will change when you edit a heading.',
      tasks: ['Run the starter. Find the large heading above the controls.', 'In index.html, change the text inside h1 to your own title. Run again.'],
      hint: 'The browser title and the visible h1 are separate.',
      test: 'Read the new heading. Did the strings move? Record your prediction and observation in Reflection.',
      starter, complete: named, start: heading, finish: newHeading
    },
    {
      title: 'Frame and trace', goal: 'Predict which space will grow and where four same-order strings will end.',
      tasks: ['In style.css, find main and change padding:18px to padding:24px. In the narrow-screen rule change main{padding:10px} to main{padding:16px}. Run at the same preview width.', 'Select One corner. With counts locked, set +X to 4. Trace the first and last strings from +Y to +X.'],
      hint: 'Padding is inside the main element. Find the numbered pair list beneath the drawing.',
      test: 'Check the extra space and your title. The list should run from 1→1 to 4→4. Explain why changing CSS kept these endpoints.',
      starter: named, complete: spaced, start: 'padding:18px\nmain{padding:10px}', finish: 'padding:24px\nmain{padding:16px}'
    },
    {
      title: 'Reverse one endpoint', goal: 'Predict the two outside pairs when only the second leg is read backwards.',
      tasks: ['In script.js find function pairs(a,b). Inside the j assignment replace k*(b-1) with (m-1-k)*(b-1). Keep i as written.', 'Run. Restore four locked marks and compare the lines and the pair list.'],
      hint: 'Edit the executable assignment in pairs(). The displayed codeRule text and starter labels are separate.',
      test: 'Check 1→4, 2→3, 3→2, 4→1. Explain how straight segments outline a curve. Compare the read-only reference.',
      starter: spaced, complete: reversed, start: oldEndpoint, finish: newEndpoint
    },
    {
      title: 'Test unequal counts and save', goal: 'Predict which leg will reuse a mark.',
      tasks: ['Choose One corner, unlock counts, set +Y to 3 and +X to 5. Predict the first, middle and last pairs.', 'Compare your results with the completed project code in the reference panel. Give your project a name, save locally and download an editable project backup from Local files.'],
      hint: 'The loop uses the larger count. Rounding can map two turns to the same mark.',
      test: 'Look for 1→5, 2→4, 2→3, 3→2, 3→1. Explain one repeated mark in Reflection. Save again and reopen your project to check your edits and reflection.',
      starter: reversed, complete, start: '', finish: ''
    }
  ];
  window.STUDIO_PARABOLIC_PROJECT = {
    id: 'parabolic-string-art', title: 'Parabolic String Art', runtime: 'web-javascript',
    html: 'index.html', css: 'style.css', entry: 'script.js', files: Object.keys(starter), lessons
  };
})();
