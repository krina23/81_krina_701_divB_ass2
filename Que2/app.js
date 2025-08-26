const express = require('express');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const { body, validationResult } = require('express-validator');

const app = express();
const PORT = 3000;

// ---------- View & Body Parsing ----------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));

// ---------- Sessions (FILE STORE) ----------
app.use(
  session({
    store: new FileStore({
      path: path.join(__dirname, 'sessions'), // file location for session JSON
      fileExtension: '.json',
      retries: 1,
      ttl: 24 * 60 * 60, // seconds
      logFn: function () {} // silence logs
    }),
    secret: 'change-this-secret-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    }
  })
);

// ---------- Simple file-based user store ----------
const USERS_FILE = path.join(__dirname, 'users.json');

function loadUsers() {
  if (!fs.existsSync(USERS_FILE)) return [];
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Seed a demo user if none exist (username: admin, password: Pass@123)
(function seedDemoUser() {
  let users = loadUsers();
  if (users.length === 0) {
    const hash = bcrypt.hashSync('Pass@123', 10);
    users.push({ username: 'admin', email: 'admin@example.com', passwordHash: hash });
    saveUsers(users);
    console.log('Seeded demo user -> username: admin, password: Pass@123');
  }
})();

// ---------- Auth helpers ----------
function ensureAuth(req, res, next) {
  if (req.session.user) return next();
  return res.redirect('/login');
}

function redirectIfAuthed(req, res, next) {
  if (req.session.user) return res.redirect('/dashboard');
  return next();
}

// ---------- Routes ----------
app.get('/', (req, res) => {
  return req.session.user ? res.redirect('/dashboard') : res.redirect('/login');
});

// Login
app.get('/login', redirectIfAuthed, (req, res) => {
  res.render('login', { errors: [], old: {}, msg: req.query.msg || '' });
});

app.post(
  '/login',
  redirectIfAuthed,
  [
    body('username').trim().notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    const { username, password } = req.body;

    if (!errors.isEmpty()) {
      return res.status(400).render('login', { errors: errors.array(), old: { username }, msg: '' });
    }

    const users = loadUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
      return res.status(401).render('login', {
        errors: [{ msg: 'Invalid username or password' }],
        old: { username },
        msg: ''
      });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).render('login', {
        errors: [{ msg: 'Invalid username or password' }],
        old: { username },
        msg: ''
      });
    }

    // Save minimal user info in session
    req.session.user = { username: user.username, email: user.email };
    return res.redirect('/dashboard');
  }
);

// Register (optional)
app.get('/register', redirectIfAuthed, (req, res) => {
  res.render('register', { errors: [], old: {} });
});

app.post(
  '/register',
  redirectIfAuthed,
  [
    body('username').trim().notEmpty().withMessage('Username is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('confirmPassword')
      .custom((v, { req }) => v === req.body.password)
      .withMessage('Passwords do not match')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    const { username, email, password } = req.body;

    if (!errors.isEmpty()) {
      return res.status(400).render('register', { errors: errors.array(), old: req.body });
    }

    const users = loadUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(400).render('register', {
        errors: [{ msg: 'Username already exists' }],
        old: req.body
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    users.push({ username, email, passwordHash });
    saveUsers(users);

    return res.redirect('/login?msg=Registration%20successful.%20Please%20login.');
  }
);

// Protected dashboard
app.get('/dashboard', ensureAuth, (req, res) => {
  res.render('dashboard', { user: req.session.user });
});

// Logout
app.post('/logout', ensureAuth, (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).send('Error logging out');
    res.clearCookie('connect.sid');
    return res.redirect('/login?msg=Logged%20out');
  });
});

// ---------- Start ----------
app.listen(PORT, () => {
  console.log(`✅ Server running: http://localhost:${PORT}`);
});
