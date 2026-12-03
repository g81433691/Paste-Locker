const express = require("express");
const { initDatabase, listPastes, createPaste, createUser, getPaste, getUser, deletePaste } = require("./database");
const db = initDatabase();
const session = require("express-session");
const path = require("path");
const app = express();
const PORT = 3000;

//  static files from public 
app.use(express.static('public'));

app.use(session({
  secret: process.env.SESSION_SECRET || "dev-only",
  resave: false,
  saveUninitialized: false,
  cookie: {httpOnly: true, sameSite: "lax"},//will need to reevaluate how to do it in variation
}));

app.use((req, res, next) => {
  res.locals.user = req.session.userId ? { username: req.session.username } : null;
  next();
});

app.use(express.urlencoded({ extended: true })); 
app.set("view engine", "ejs");

//GI-01: SQL Injection demo
app.get("/search-insecure", (req, res) => {
  const q = req.query.q;
  // incsecure implementation:  string concat - vulnerable to SQL injection - attacher builds their own query
  const sql = `SELECT * FROM pastes WHERE content LIKE '%${q}%'`;
  const results = db.prepare(sql).all();
  res.render("index", { Paste: results }); // 
});

app.get("/", (req, res) => {
  const pastes = listPastes(db, req.session.userId); // public, for everyone
  res.render("index", { Paste: pastes });
});

app.get("/login", (req, res) => {
  res.render("login", {error: null});
});

//GI-01: demoing reflected XSS vulnerability in the login directly
app.post("/login-insecure", (req, res) => {
  const { username, password } = req.body;
  // insecure implementation: Direct reflect of input in a response gets rendered here
  res.send(`<h1>Login results for "${username}"</h1><p>Invalid credentials</p>`);
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = getUser(db, username);
  if (!user || user.password !== password) {
    return res.render("login", { 
      error: "Invalid username or password" 
    });
  }
  req.session.userId = user.id;
  req.session.username = user.username;
  res.redirect("/");
});

app.get("/register", (req, res) => {
  res.render("register", { error: null });
});

app.post("/register", (req, res) => {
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
  createUser(db, {username, password});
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
  res.redirect("/");
});

app.get("/paste/:id", (req, res) => {
  const paste = getPaste(db, req.params.id);
  if (!paste) {
    return res.status(404).send("Paste not found");
  }
  if (paste.visibility === "private" && paste.owner_id !== req.session.userId) {
    return res.status(404).send("Paste not found");
  }
  res.render("paste", { paste });
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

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
  res.redirect("/");
});

// GI-01: demoing DOM-based XSS vulnerabilities jere
app.get("/dom-xss", (req, res) => {
  // for this route just serve the page with vulnerable JS for simplicity
  res.render("dom-xss-page");
});

app.use(express.static(path.join(__dirname, "..", "public"))) //express for CSS stylesheet 

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`); 
});