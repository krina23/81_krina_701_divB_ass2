const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.use(express.static("public")); // serve HTML files

// ===== In-memory storage =====
let categories = [];
let products = [];
let cart = [];

// ===== CATEGORY ROUTES =====
app.get("/api/categories", (req, res) => {
  res.json(categories);
});

app.post("/api/categories", (req, res) => {
  const { name } = req.body;
  const newCat = { id: categories.length + 1, name };
  categories.push(newCat);
  res.json(newCat);
});

// ===== PRODUCT ROUTES =====
app.get("/api/products", (req, res) => {
  res.json(products);
});

app.post("/api/products", (req, res) => {
  const { name, price, categoryId } = req.body;
  const newProd = { id: products.length + 1, name, price, categoryId };
  products.push(newProd);
  res.json(newProd);
});

// ===== CART ROUTES =====
app.get("/api/cart", (req, res) => {
  res.json(cart);
});

app.post("/api/cart", (req, res) => {
  const { productId } = req.body;
  const product = products.find((p) => p.id === productId);
  if (product) {
    cart.push(product);
    res.json({ message: "Added to cart", cart });
  } else {
    res.status(404).json({ error: "Product not found" });
  }
});

// ===== START SERVER =====
app.listen(3000, () => console.log("Server running on http://localhost:3000"));
