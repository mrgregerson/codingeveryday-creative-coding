// Shared by the chooser and worker. Only these four switches can affect the Python program.
self.MuseumPoll = (() => {
  const edits = [
    ['@app.get("/")', '@app.route("/", methods=["GET", "POST"])'],
    ['request.form.get("pick", "")', 'request.form.get("exhibit", "")'],
    ['Vote received.', 'You chose {{ choice }}.'],
    ['# votes[choice] += 1', 'votes[choice] += 1']
  ];
  const base = `from flask import Flask, render_template_string, request

app = Flask(__name__)
votes = {"Fossils": 0, "Space": 0}

page = """
<h2>Which exhibit should we visit?</h2>
<form method="post">
    <label>Exhibit
        <select name="exhibit">
            <option>Fossils</option>
            <option>Space</option>
        </select>
    </label>
    <button>Vote</button>
</form>
{% if choice %}
    <p>Vote received.</p>
{% elif request.method == "POST" %}
    <p>Form received. No matching exhibit.</p>
{% endif %}
<ul>
    {% for exhibit, count in votes.items() %}
        <li>{{ exhibit }} · {{ count }}</li>
    {% endfor %}
</ul>
"""

@app.get("/")
def poll():
    choice = request.form.get("pick", "")
    if choice in votes:
        # votes[choice] += 1
        return render_template_string(page, choice=choice, votes=votes)
    return render_template_string(page, choice="", votes=votes)
`;
  function program(mask) {
    if (!Number.isInteger(mask) || mask < 0 || mask > 15) throw Error('Unknown poll settings.');
    return edits.reduce((s,[before,after],i)=>mask & (1<<i) ? s.replace(before,after) : s,base);
  }
  function settings(source,path){
    if(path!=='/') throw Error('This poll uses the home page. Set the local path to / and choose Run.');
    const clean = s=>s.replace(/\r\n/g,'\n').trimEnd().split('\n').map(line=>line.trimEnd()).join('\n');
    const text=clean(source);
    const mask=edits.reduce((bits,[before],i)=>text.includes(before) ? bits : bits|(1<<i),0);
    const expected=clean(program(mask));
    if(text!==expected){
      const lines=text.split('\n'), reference=expected.split('\n');
      let n=0;
      while(lines[n]===reference[n]) n++;
      throw Error('Check line '+(n+1)+'. This guide accepts edits to the route, form key, reply and count. See Show exact changes.');
    }
    return {poll:mask, path};
  }
  const lesson = (i,title,goal,tasks,test,hint)=>{
    const start=program((1<<i)-1), finish=program((2<<i)-1);
    const editLine=start.split('\n').findIndex(line=>line.includes(edits[i][0]));
    return {title,goal,tasks,test,hint,start,finish,editLine,starter:{'app.py':start},complete:{'app.py':finish}};
  };
  const profile={
    id:'flask-museum-poll', title:'Museum poll', runtime:'flask-guided', files:['app.py'], entry:'app.py',
    lessons:[
      lesson(0,'Accept a vote',
        'GET asks for a page. POST sends a form. A Flask route decides which methods it accepts.',
        ['Choose Run, then Vote. Look for 405. The page exists, but its route only accepts GET.',
         'Replace @app.get("/") with @app.route("/", methods=["GET", "POST"]). Keep the brackets and both method names.',
         'Run again and vote. Compare the method and status above the poll.'],
        'GET / and POST / should both return 200. Why does the page say “No matching exhibit”? Find the two different names in the code.',
        'The form uses method="post". The route needs POST as well as GET. Level 5 connects the field.'),
      lesson(1,'Read the form field',
        'The name on a form field tells Flask where to find its value.',
        ['Run the poll and vote for Space. Find name="exhibit" in the HTML.',
         'In request.form.get("pick", ""), change only pick to exhibit.',
         'Run again. Vote for Space and then Fossils.'],
        'Both choices should say “Vote received.” Which word connected the menu to Python?',
        'Match the field name, not the displayed choice. Keep the empty quotes for a missing value.'),
      lesson(2,'Show the visitor’s choice',
        'A Jinja template places a Python value inside HTML. One template can show different replies.',
        ['Find choice=choice in render_template_string. The first choice names the value the template receives.',
         'In the page text, replace Vote received. with You chose {{ choice }}.',
         'Run and vote for each exhibit. Leave the code alone between votes.'],
        'Look for “You chose Space.” and “You chose Fossils.” Why do the two totals still show zero?',
        'Use two braces on each side of choice and keep the final period. The response comes from Flask.'),
      lesson(3,'Count votes in memory',
        'A dictionary stores one total per exhibit while the app is running.',
        ['Run and vote once. Notice that the reply changes while both totals stay at zero.',
         'Remove # and the following space from # votes[choice] += 1. Keep the line aligned with return below it.',
         'Run. Vote twice for Fossils and once for Space. Choose Run again to request the page without voting.'],
        'Expect Fossils · 2 and Space · 1. Predict the totals after Stop, then Run. Explain why saving code does not save votes.',
        'Only a valid choice adds one. Stop, changing the program, reloading or leaving the project clears the preview totals.')
    ]
  };
  return {profile,settings,program};
})();
