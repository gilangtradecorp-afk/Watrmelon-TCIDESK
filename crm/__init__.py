import os

from flask import Flask
from flask_login import LoginManager
from flask_sqlalchemy import SQLAlchemy
from flask_wtf import CSRFProtect
from sqlalchemy import event
from sqlalchemy.engine import Engine

db = SQLAlchemy()
login_manager = LoginManager()
csrf = CSRFProtect()


@event.listens_for(Engine, "connect")
def _sqlite_pragmas(dbapi_conn, _record):
    if dbapi_conn.__class__.__module__.startswith("sqlite3"):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA journal_mode=WAL")
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.from_object("config.Config")
    if overrides:
        app.config.update(overrides)
    os.makedirs(app.config["UPLOAD_DIR"], exist_ok=True)
    if app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite:///"):
        os.makedirs(os.path.dirname(app.config["SQLALCHEMY_DATABASE_URI"][10:]), exist_ok=True)

    db.init_app(app)
    login_manager.init_app(app)
    login_manager.login_view = "auth.login"
    login_manager.login_message = "Silakan login dulu."
    csrf.init_app(app)

    from . import models  # noqa: F401
    from .views import auth, enquiries, dash, hub, sales, chat, admin
    for bp in (auth.bp, enquiries.bp, dash.bp, hub.bp, sales.bp, chat.bp, admin.bp):
        app.register_blueprint(bp)

    from . import filters
    filters.register(app)

    from . import cli
    cli.register(app)

    with app.app_context():
        db.create_all()
        add_missing_columns(app)
    return app


# Kolom yang ditambahkan setelah database dipakai. create_all() membuat tabel baru, tapi tidak menambah kolom.
# shortcut: hanya menambah kolom nullable, tidak mengubah/menghapus; ganti dengan Alembic sebelum ada perubahan skema lain.
NEW_COLUMNS = {"quote": {"layout": "VARCHAR(2)", "doc": "JSON"}, "user": {"email": "VARCHAR(120)"}}


def add_missing_columns(app):
    from sqlalchemy import inspect, text
    insp = inspect(db.engine)
    todo = [(t, c, typ) for t, cols in NEW_COLUMNS.items() if insp.has_table(t)
            for c, typ in cols.items() if c not in {x["name"] for x in insp.get_columns(t)}]
    if not todo:
        return
    uri = app.config["SQLALCHEMY_DATABASE_URI"]
    if uri.startswith("sqlite:///") and os.path.exists(uri[10:]):
        import shutil
        from datetime import datetime
        backup = f"{uri[10:]}.backup-{datetime.now():%Y%m%d-%H%M%S}"
        shutil.copy2(uri[10:], backup)
        app.logger.warning("Database dicadangkan ke %s sebelum menambah kolom.", backup)
    with db.engine.begin() as conn:
        for t, c, typ in todo:
            conn.execute(text(f'ALTER TABLE "{t}" ADD COLUMN {c} {typ}'))
            app.logger.warning("Kolom %s.%s ditambahkan.", t, c)
