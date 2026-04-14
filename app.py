from flask import Flask, render_template
from app.routes.api import api
import os

app = Flask(
    __name__,
    template_folder=os.path.join('app', 'templates'),
    static_folder=os.path.join('app', 'static'),
)
app.register_blueprint(api, url_prefix='/api')

@app.route('/')
def index():
    return render_template('index.html')

if __name__ == '__main__':
    app.run(debug=True)