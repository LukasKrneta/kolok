const http = require("http");
const fs = require("fs");
const url = require("url");
const sqlite3 = require("sqlite3").verbose();
const handlers = require("./handlers.js");

const db = new sqlite3.Database("./baza.db");

function parseBody(req, callback) {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    if (!body) return callback({});
    try {
      callback(JSON.parse(body));
    } catch (_) {
      callback({});
    }
  });
}

function getSession(req, callback) {
  let auth = req.headers["auth"];
  if (!auth) return callback(null);

  db.get("SELECT * FROM sessions WHERE uuid = ?", [auth], (err, row) => {
    if (err || !row) return callback(null);
    callback(row);
  });
}

http
  .createServer((req, res) => {
    let parsed = url.parse(req.url, true);
    let key = req.method + " " + parsed.pathname;

    if (handlers[key]) {
      parseBody(req, (body) => {
        getSession(req, (session) => {
          handlers[key](req, res, body, db, session);
        });
      });
    } else {
      // ← Fix: default "/" to index.html
      let path = parsed.pathname === "/" ? "/index.html" : parsed.pathname;

      fs.readFile("public" + path, (err, data) => {
        if (err) {
          res.writeHead(404);
          return res.end("Not found");
        }
        res.writeHead(200);
        res.end(data);
      });
    }
  })
  .listen(3000);

console.log("Server running on http://localhost:3000");
