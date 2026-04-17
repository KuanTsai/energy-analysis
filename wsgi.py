from flask import Flask, render_template
from app.routes.api import api
import os

application = Flask(
    __name__,
    template_folder=os.path.join('app', 'templates'),
    static_folder=os.path.join('app', 'static'),
)
application.register_blueprint(api, url_prefix='/api')

@application.route('/')
def index():
    return render_template('index.html')
