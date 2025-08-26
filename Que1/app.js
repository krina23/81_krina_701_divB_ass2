const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const { body, validationResult } = require("express-validator");
const multer = require("multer");
const fs = require("fs");

const app = express();
const PORT = 3000;

// Set EJS
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middlewares
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("uploads"));
app.use(express.static("downloads"));

// Multer setup (file uploads)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});

// GET Register Form
app.get("/", (req, res) => {
  res.render("register", { errors: [], old: {} });
});

// POST Register Form
app.post(
  "/register",
  upload.fields([{ name: "profilePic", maxCount: 1 }, { name: "otherPics", maxCount: 5 }]),
  [
    body("username").notEmpty().withMessage("Username is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 chars"),
    body("confirmPassword").custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
    body("email").isEmail().withMessage("Invalid email"),
    body("gender").notEmpty().withMessage("Gender is required"),
    body("hobbies").isArray().withMessage("Select at least one hobby"),
  ],
  (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      // On validation errors -> re-render with old values
      return res.render("register", { errors: errors.array(), old: req.body });
    }

    // Extract Data
    const { username, email, gender, hobbies } = req.body;
    const profilePic = req.files["profilePic"] ? req.files["profilePic"][0].filename : null;
    const otherPics = req.files["otherPics"] ? req.files["otherPics"].map(f => f.filename) : [];

    // Create downloadable file
    const downloadData = `
User Registration Data
-----------------------
Username: ${username}
Email: ${email}
Gender: ${gender}
Hobbies: ${hobbies.join(", ")}
Profile Pic: ${profilePic}
Other Pics: ${otherPics.join(", ")}
    `;

    const filePath = path.join(__dirname, "downloads", `${username}-data.txt`);
    fs.writeFileSync(filePath, downloadData);

    // Render success page
    res.render("success", {
      data: { username, email, gender, hobbies, profilePic, otherPics },
      filePath: `/downloads/${username}-data.txt`,
    });
  }
);

// File Download Route
app.get("/download/:filename", (req, res) => {
  const filePath = path.join(__dirname, "downloads", req.params.filename);
  res.download(filePath);
});

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
