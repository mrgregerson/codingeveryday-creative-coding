from flask import Flask, render_template_string, request
import tickets

app = Flask(__name__)
FORM = """<!doctype html><html lang="en"><meta charset="utf-8">
<title>Museum tickets</title>
<style>body{max-width:36rem;margin:3rem auto;padding:1rem;font:18px system-ui;color:#16374a}
input,button{font:inherit;padding:.45rem}button{background:#124c55;color:white;border:0}</style>
<h1>Museum tickets</h1>
<p>${{ price }} per visitor · 0 to {{ capacity }} tickets
{% if fifth_free %} · Every fifth ticket is free{% endif %}</p>
<form method="post" action="/tickets">
<label>Tickets <input name="count" size="5" value="{{ raw }}"></label>
<button>Calculate</button></form><p>{{ message }}</p></html>"""


@app.route('/tickets', methods=['GET', 'POST'])
def ticket_form():
    raw = request.form.get('count', '')
    status = 200
    message = 'Choose a ticket count.'
    if request.method == 'POST':
        value = tickets.total(raw)
        if value is None:
            message = tickets.error_message()
            status = 400
        else:
            message = f'Total cost: ${value}'

    return render_template_string(
        FORM, raw=raw, message=message,
        price=tickets.PRICE, capacity=tickets.CAPACITY,
        fifth_free=tickets.FIFTH_FREE
    ), status
