const express = require("express");
const session = require("express-session");
const RedisStore = require("connect-redis").default;  // ✅ correct import
const { createClient } = require("redis");            // ✅ using node-redis v4
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
const PORT = 3000;

// ---- Redis client ----
const redisClient = createClient({
  socket: {
    host: "127.0.0.1",
    port: 6379
  }
});

redisClient.connect().catch(console.error);

// ---- Redis store ----
const store = RedisStore({
  client: redisClient,
  prefix: "sess:" // optional prefix
});

// ---- Session middleware ----
app.use(
  session({
    store: store,
    secret: "mysecret", // change this in production
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // secure:true if using https
  })
);

// ---- Middleware ----
app.use(bodyParser.urlencoded({ extended: true }));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ---- Routes ----
app.get("/", (req, res) => {
  if (req.session.user) {
    res.render("dashboard", { user: req.session.user });
  } else {
    res.redirect("/login");
  }
});

app.get("/login", (req, res) => {
  res.render("login", { error: null });
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;

  // Hardcoded user
  if (username === "admin" && password === "password123") {
    req.session.user = { username };
    return res.redirect("/");
  } else {
    return res.render("login", { error: "Invalid credentials!" });
  }
});

app.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error(err);
    res.redirect("/login");
  });
});

// ---- Start server ----
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
