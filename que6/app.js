const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

// ✅ Route to serve index.html manually
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));  // directly load index.html
});

// ✅ API route for jokes
app.get("/api/joke", async (req, res) => {
  try {
    const response = await fetch("https://official-joke-api.appspot.com/random_joke");
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch joke" });
  }
});

app.listen(PORT, () => {
  console.log(`😂 Server running at http://localhost:${PORT}`);
});
