const API = "http://localhost:3000/api";

// ===== Admin Functions =====
async function addCategory() {
  const name = document.getElementById("catName")?.value;
  if (!name) return;

  await fetch(`${API}/categories`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  loadCategories();
}

async function addProduct() {
  const name = document.getElementById("prodName")?.value;
  const price = parseFloat(document.getElementById("prodPrice")?.value);
  const categoryId = parseInt(document.getElementById("prodCat")?.value);

  if (!name || isNaN(price) || isNaN(categoryId)) return;

  await fetch(`${API}/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, price, categoryId }),
  });

  loadProducts();
}

// ===== Load Categories =====
async function loadCategories() {
  const res = await fetch(`${API}/categories`);
  const cats = await res.json();
  const catTable = document.getElementById("catTable");
  const select = document.getElementById("prodCat");

  if (catTable) catTable.innerHTML = "";
  if (select) select.innerHTML = "";

  cats.forEach((c) => {
    if (catTable)
      catTable.innerHTML += `
        <tr>
          <td>${c.id}</td>
          <td>${c.name}</td>
        </tr>`;

    if (select)
      select.innerHTML += `<option value="${c.id}">${c.name}</option>`;
  });
}

// ===== Load Products (works for both Admin & User) =====
async function loadProducts() {
  const res = await fetch(`${API}/products`);
  const prods = await res.json();

  const prodTable = document.getElementById("prodTable");       // admin
  const userProdTable = document.getElementById("userProdTable"); // user

  if (prodTable) prodTable.innerHTML = "";
  if (userProdTable) userProdTable.innerHTML = "";

  prods.forEach((p) => {
    // Category name (for admin view)
    const category = (p.categoryId)
      ? (document.querySelector(`#prodCat option[value="${p.categoryId}"]`)?.textContent || "N/A")
      : "N/A";

    if (prodTable) {
      prodTable.innerHTML += `
        <tr>
          <td>${p.id}</td>
          <td>${p.name}</td>
          <td>₹${p.price}</td>
          <td>${category}</td>
        </tr>`;
    }

    if (userProdTable) {
      userProdTable.innerHTML += `
        <tr>
          <td>${p.id}</td>
          <td>${p.name}</td>
          <td>₹${p.price}</td>
          <td><button onclick="addToCart(${p.id})">Add to Cart</button></td>
        </tr>`;
    }
  });
}

// ===== User Functions =====
async function addToCart(productId) {
  await fetch(`${API}/cart`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId }),
  });

  loadCart();
}

async function loadCart() {
  const res = await fetch(`${API}/cart`);
  const items = await res.json();
  const cartTable = document.getElementById("cartTable");
  const totalSpan = document.getElementById("cartTotal");

  if (cartTable) cartTable.innerHTML = "";
  let total = 0;

  items.forEach((p) => {
    if (cartTable)
      cartTable.innerHTML += `
        <tr>
          <td>${p.name}</td>
          <td>₹${p.price}</td>
        </tr>`;
    total += p.price;
  });

  if (totalSpan) totalSpan.textContent = total;
}

// ===== Initial Load =====
window.onload = () => {
  loadCategories();
  loadProducts();
  loadCart();
};
