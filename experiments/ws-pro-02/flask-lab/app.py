from flask import Flask, render_template_string, request
from tickets import total

app = Flask(__name__)
FORM = """<!doctype html><html lang="en"><meta charset="utf-8">
<title>Museum tickets</title>
<style>body{max-width:36rem;margin:3rem auto;padding:1rem;font:18px system-ui;color:#16374a}
input,button{font:inherit;padding:.45rem}button{background:#124c55;color:white;border:0}</style>
<h1>Museum tickets</h1><p>$4 per visitor · 0 to 30 tickets</p>
<form method="post" action="/tickets"><label>Tickets <input name="count" size="5" value="{{ raw }}"></label>
<button>Calculate</button></form><p>{{ message }}</p></html>"""

@app.route('/tickets', methods=['GET','POST'])
def tickets():
    raw = request.form.get('count','')
    if request.method == 'GET':
        return render_template_string(FORM,raw='',message='Choose a ticket count.')
    value = total(raw)
    message = 'Enter 0 to 30 whole tickets.' if value is None else f'Total cost: ${value}'
    return render_template_string(FORM,raw=raw,message=message), 400 if value is None else 200
