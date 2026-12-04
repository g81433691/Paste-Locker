const express = require("express");
const { initDatabase, listPastes, createPaste, createUser, getPaste, getUser, deletePaste, logEvent, recentFailures } = require("./database");
const argon2 = require("argon2"); // GI-02 - Secure variation : hashing the passwords with argon2
const db = initDatabase();
const session = require("express-session");
const path = require("path");
const app = express();
const PORT = 3000;

  // GI-02 fix: the DOM-XSS route and its insecure/js was omitted from this secure build.

//  static files from public 
app.use(express.static('public'));

app.use(session({
  secret: process.env.SESSION_SECRET || "dev-only",
  resave: false,
  saveUninitialized: false,
  cookie: {httpOnly: true, sameSite: "lax"},//will need to reevaluate how to do it in variation
}));

app.use((req, res, next) => {
  res.locals.user = req.session.userId ? { id: req.session.userId, username: req.session.username } : null;
  next();
});

app.use(express.urlencoded({ extended: true })); 
app.set("view engine", "ejs");

app.get("/", (req, res) => {
  const pastes = listPastes(db, req.session.userId); // public, for everyone
  res.render("index", { Paste: pastes });
});

app.get("/login", (req, res) => {
  res.render("login", {error: null});
});

app.post("/login", async (req, res) => { // added async
  const { username, password } = req.body;
  const user = getUser(db, username);
  if (!user) {
    logEvent(db, "LOGIN_FAILURE", "failure", username, "unknown user");
    if (recentFailures(db, username) >= 5) {
      console.warn("ALERT: 5+ failed logins for " + username + " in 10 minutes");
      logEvent(db, "LOGIN_ALERT", "failure", username, "5+ failures in 10 minutes");
    }
    return res.render("login", { 
      error: "Invalid username or password" 
    });
  }
  try {
    if (await argon2.verify(user.password, password)) {
      req.session.userId = user.id;
      req.session.username = user.username;
      logEvent(db, "LOGIN_SUCCESS", "success", username);
      res.redirect("/");
    } else {
      logEvent(db, "LOGIN_FAILURE", "failure", username, "bad password");
      if (recentFailures(db, username) >= 5) {
        console.warn("ALERT: 5+ failed logins for " + username + " in 10 minutes");
        logEvent(db, "LOGIN_ALERT", "failure", username, "5+ failures in 10 minutes");
      }
      return res.render("login", { 
        error: "Invalid username or password" 
      });
    }
  } catch (err) {
    logEvent(db, "LOGIN_ERROR", "failure", username, "verify failed");
    if (recentFailures(db, username) >= 5) {
      console.warn("ALERT: 5+ failed logins for " + username + " in 10 minutes");
      logEvent(db, "LOGIN_ALERT", "failure", username, "5+ failures in 10 minutes");
    }
    return res.render("login", { 
      error: "Internal server error" 
    });
  }
});

app.get("/register", (req, res) => {
  res.render("register", { error: null });
});

app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.render("register", { 
      error: "Username and password are required" 
    });
  }
  const existingUser = getUser(db, username);
  if (existingUser) {
    return res.render("register", { 
      error: "Username already exists" 
    });
  }
  if (username.length < 3) {
    return res.render("register", { 
      error: "Username must be at least 3 characters long" 
    });
  }
  if (password.length < 6) {
    return res.render("register", { 
      error: "Password must be at least 6 characters long" 
    });
  }
  await createUser(db, {username, password});
  logEvent(db, "REGISTER", "success", username);
  res.redirect("/login");
});

app.get("/add", (req, res) => {
  if (!req.session.userId) return res.redirect("/login");
  res.render("add"); 
});

app.post("/add", (req, res) => {
  if (!req.session.userId) return res.redirect("/login");
  const { content, visibility } = req.body;
  createPaste(db, {
    content,
    owner_id: req.session.userId,
    visibility: visibility // pass through straight
  });
  logEvent(db, "PASTE_CREATE", "success", req.session.username, "id=" + req.params.id);
  res.redirect("/");
});

app.get("/paste/:id", (req, res) => {
  const paste = getPaste(db, req.params.id);
  if (!paste) {
    return res.status(404).send("Paste not found");
  }
  if (paste.visibility === "private" && paste.owner_id !== req.session.userId) {
    logEvent(db, "PASTE_DENIED", "denied", req.session.username, "id=" + req.params.id);
    return res.status(404).send("Paste not found");
  }
  res.render("paste", { paste });
});

app.get("/logout", (req, res) => {
  const who = req.session.username;
  req.session.destroy(() => {
    logEvent(db, "LOGOUT", "success", who);
    res.redirect("/");
  });
});

app.post("/paste/:id/delete", (req, res) => {
  if (!req.session.userId) return res.redirect("/login");
  const paste = getPaste(db, req.params.id);
app.post("/paste/:id/delete", (req, res) => {
  if (!req.session.userId) return res.redirect("/login");
  const paste = getPaste(db, req.params.id);
  if (!paste) {
    return res.status(404).send("Paste not found");
  }
  if (paste.owner_id !== req.session.userId) {
    return res.status(404).send("Paste not found");
  }
  deletePaste(db, req.params.id);
  logEvent(db, "PASTE_DELETE", "success", req.session.username, "id=" + req.params.id);
  res.redirect("/");
});

app.get("/logs", (req, res) => {
  if (!req.session.userId) return res.redirect("/login");
  const rows = db.prepare("SELECT * FROM audit_log ORDER BY id DESC LIMIT 50").all();
  const text = rows.map(r =>
    `${r.created_at}  ${r.event}  ${r.outcome}  user=${r.username || "-"}  ${r.detail || ""}`
  ).join("\n");
  res.type("text/plain").send(text || "No events logged yet.");
});

app.use(express.static(path.join(__dirname, "..", "public"))) //express for CSS stylesheet 
  if (!paste) {
    return res.status(404).send("Paste not found");
  }
  if (paste.owner_id !== req.session.userId) {
    return res.status(404).send("Paste not found");
  }
  deletePaste(db, req.params.id);
  logEvent(db, "PASTE_DELETE", "success", req.session.username, "id=" + req.params.id);
  res.redirect("/");
});

app.use(express.static(path.join(__dirname, "..", "public"))) //express for CSS stylesheet 

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`); 
});