const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.set("view engine", "ejs");
app.use(bodyParser.urlencoded({ extended: true }));
// connect mongo
mongoose.connect("mongodb://127.0.0.1:27017/erp_easy", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// models
const Employee = mongoose.model(
  "Employee",
  new mongoose.Schema({
    name: String,
    email: String,
    password: String,
  })
);

const Leave = mongoose.model(
  "Leave",
  new mongoose.Schema({
    empId: mongoose.Schema.Types.ObjectId,
    date: String,
    reason: String,
    granted: { type: Boolean, default: false },
  })
);

// seed admin employee
(async () => {
  let user = await Employee.findOne({ email: "emp@test.com" });
  if (!user) {
    const hashed = await bcrypt.hash("1234", 10);
    await Employee.create({
      name: "Test Employee",
      email: "emp@test.com",
      password: hashed,
    });
    console.log("Seed user: emp@test.com / 1234");
  }
})();

// login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const emp = await Employee.findOne({ email });
  if (!emp) return res.status(400).json({ msg: "No user" });
  const ok = await bcrypt.compare(password, emp.password);
  if (!ok) return res.status(400).json({ msg: "Wrong password" });
  const token = jwt.sign({ id: emp._id }, "secretkey");
  res.json({ token });
});

// middleware
function auth(req, res, next) {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json({ msg: "No token" });
  jwt.verify(token, "secretkey", (err, decoded) => {
    if (err) return res.status(403).json({ msg: "Bad token" });
    req.userId = decoded.id;
    next();
  });
}

// profile
app.get("/profile", auth, async (req, res) => {
  const emp = await Employee.findById(req.userId).select("-password");
  res.json(emp);
});

// leave add
app.post("/leave", auth, async (req, res) => {
  const leave = await Leave.create({
    empId: req.userId,
    date: req.body.date,
    reason: req.body.reason,
  });
  res.json(leave);
});

// leave list
app.get("/leave", auth, async (req, res) => {
  const leaves = await Leave.find({ empId: req.userId });
  res.json(leaves);
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));
