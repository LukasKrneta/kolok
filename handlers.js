const crypto = require("crypto");

function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

module.exports = {
  "POST /login": (req, res, body, db) => {
    db.get(
      "SELECT * FROM users WHERE username = ? AND password = ?",
      [body.username, body.password],
      (err, user) => {
        if (!user) return send(res, 401, { error: "invalid login" });

        let uuid = crypto.randomUUID();
        let created = Date.now();

        db.run(
          "INSERT INTO sessions(uuid, user_id, created) VALUES (?, ?, ?)",
          [uuid, user.id, created]
        );

        send(res, 200, { auth: uuid });
      }
    );
  },

  "GET /users": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.all("SELECT * FROM users", [], (err, rows) => {
      send(res, 200, rows);
    });
  },

  "POST /users": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.run(
      "INSERT INTO users(username, password) VALUES (?, ?)",
      [body.username, body.password],
      function () {
        send(res, 200, { id: this.lastID });
      }
    );
  },

  "PUT /users": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.run(
      "UPDATE users SET username=?, password=? WHERE id=?",
      [body.username, body.password, body.id],
      () => {
        send(res, 200, { ok: true });
      }
    );
  },

  "DELETE /users": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.run("DELETE FROM users WHERE id=?", [body.id], () => {
      send(res, 200, { ok: true });
    });
  },

  "GET /notes": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.all(
      "SELECT * FROM notes WHERE user_id = ?",
      [session.user_id],
      (err, rows) => {
        send(res, 200, rows);
      }
    );
  },

  "POST /notes": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.run(
      "INSERT INTO notes(user_id, text) VALUES (?, ?)",
      [session.user_id, body.text],
      function () {
        send(res, 200, { id: this.lastID });
      }
    );
  },

  "PUT /notes": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.run(
      "UPDATE notes SET text=? WHERE id=? AND user_id=?",
      [body.text, body.id, session.user_id],
      () => {
        send(res, 200, { ok: true });
      }
    );
  },

  "DELETE /notes": (req, res, body, db, session) => {
    if (!session) return send(res, 403, { error: "not authorized" });

    db.run(
      "DELETE FROM notes WHERE id=? AND user_id=?",
      [body.id, session.user_id],
      () => {
        send(res, 200, { ok: true });
      }
    );
  },
};
