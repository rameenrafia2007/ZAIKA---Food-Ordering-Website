/* =========================================================
   ZAIKA - Online Food Ordering
   Assignment 02 (JavaScript) + Lab 03/04 (Express, sessions, PostgreSQL)
   Menu comes from the database, checkout saves orders in the database
   Web Technologies (CSC336)

   Concepts used in this file:
   1. Variables, data types and operators
   2. Functions and scope (global, function and block scope)
   3. Closures (createCounter and createCart)
   ========================================================= */
'use strict';

/* =========================================================
   1. VARIABLES, DATA TYPES AND OPERATORS
   ========================================================= */

// --- const: values that never change (GLOBAL scope) ---
const RESTAURANT_NAME = 'Zaika';        // string
const DELIVERY_FEE = 150;               // number (Rs.)
const FREE_DELIVERY_ABOVE = 1500;       // number (Rs.)
const MAX_QTY_PER_ITEM = 10;            // number
const PROMO_CODES = {                   // object (code -> discount rate)
  ZAIKA10: 0.10,
  DESI20: 0.20
};
const MEAL_TIMES = ['breakfast', 'lunch', 'dinner']; // array

// --- let: values that change while the user uses the site (GLOBAL scope) ---
let appliedPromo = null;                // null  -> "no promo applied yet"
let isCheckingOut = false;              // boolean
let lastAddedDish;                      // undefined until the first add

// --- DOM references (global, looked up once) ---
const countEl   = document.getElementById('cartCount');
const listEl    = document.getElementById('cartList');
const emptyEl   = document.getElementById('cartEmpty');
const footerEl  = document.getElementById('cartTotalBox');
const hintEl    = document.getElementById('deliveryHint');
const promoMsg  = document.getElementById('promoMsg');
const orderMsg  = document.getElementById('orderMsg');
const visitEl   = document.getElementById('visitCount');

/* Prints every data type used in this project to the browser console.
   Open DevTools (F12) > Console to see the table. */
function logDataTypes() {
  const samples = {
    string: RESTAURANT_NAME,
    number: DELIVERY_FEE,
    boolean: isCheckingOut,
    object: PROMO_CODES,
    array: MEAL_TIMES,
    null: appliedPromo,
    undefined: lastAddedDish
  };
  const rows = Object.entries(samples).map(([label, value]) => ({
    'data type': label,
    'example value': Array.isArray(value) ? '[' + value.join(', ') + ']' : JSON.stringify(value) ?? 'undefined',
    'typeof result': typeof value
  }));
  console.table(rows);
}

/* =========================================================
   2. FUNCTIONS AND SCOPE
   ========================================================= */

// Function declaration with a default parameter.
// "hour" is LOCAL to the function. It cannot be used outside it.
function getGreeting(hour = new Date().getHours()) {
  let message;                           // function scope
  if (hour < 12) {
    message = 'Good morning';
  } else if (hour < 18) {
    message = 'Good afternoon';
  } else {
    message = 'Good evening';
  }
  return message + '! Hungry?';
}

// Function expression that returns a value (arithmetic operators + toLocaleString)
const formatPrice = function (amount) {
  return 'Rs. ' + amount.toLocaleString('en-PK');
};

// Arrow function: stops anything nasty in a dish name from being read as HTML
const escapeHTML = (text) =>
  String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// Pure function: calculates the bill.
// Uses arithmetic (-, *, +), comparison (>=, ===), logical (||) and ternary (? :) operators.
function calculateTotals(subtotal, promoRate = 0) {
  const discount = Math.round(subtotal * promoRate);         // local constant
  const delivery = (subtotal === 0 || subtotal >= FREE_DELIVERY_ABOVE) ? 0 : DELIVERY_FEE;
  const total = subtotal - discount + delivery;
  return { subtotal, discount, delivery, total };            // returns an object
}

// Shows how much more the user needs for free delivery
function getDeliveryHint(subtotal) {
  if (subtotal === 0) return '';
  const remaining = FREE_DELIVERY_ABOVE - subtotal;
  // Ternary operator picks one of two messages
  return remaining > 0
    ? `Add ${formatPrice(remaining)} more for free delivery`
    : 'You get free delivery on this order';
}

// Small toast message at the bottom of the screen
function showToast(message) {
  const toast = document.createElement('div');   // "toast" has BLOCK/function scope only
  toast.className = 'zk-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 20);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2200);
}

/* =========================================================
   3. CLOSURES
   ========================================================= */

/* ---- Closure 1: createCounter ----
   "count" is a private variable. After createCounter() finishes, the
   returned functions still remember it. Nothing outside can change it
   except through next(), value() and reset(). */
function createCounter(start = 0, step = 1) {
  let count = start;                   // private (closed-over) variable
  return {
    next() { count += step; return count; },
    value() { return count; },
    reset() { count = start; }
  };
}

const visitCounter = createCounter(0);      // dishes added in this visit

/* ---- Closure 2: createCart ----
   The "items" object is private. The only way to change the cart is
   through the methods below, so the quantity rules (min 1 / max 10)
   can never be bypassed from outside. */
function createCart(maxQty) {
  const items = {};                    // private (closed-over) variable

  function add(name, price, id) {
    const current = items[name] ? items[name].qty : 0;
    if (current >= maxQty) return false;           // limit reached
    items[name] = { id, price, qty: current + 1 };
    return true;
  }

  function changeQty(name, delta) {
    if (!items[name]) return;
    const newQty = items[name].qty + delta;
    if (newQty > maxQty) return;                   // cannot go above the limit
    if (newQty < 1) { delete items[name]; return; } // 0 means remove
    items[name].qty = newQty;
  }

  function remove(name) { delete items[name]; }
  function clear() { Object.keys(items).forEach((key) => delete items[key]); }

  // Returns a COPY so outside code cannot edit the private object
  function getItems() {
    return Object.entries(items).map(([name, item]) => ({ name, ...item }));
  }

  function count() { return getItems().reduce((sum, item) => sum + item.qty, 0); }
  function subtotal() { return getItems().reduce((sum, item) => sum + item.price * item.qty, 0); }

  return { add, changeQty, remove, clear, getItems, count, subtotal };
}

const cart = createCart(MAX_QTY_PER_ITEM);

/* =========================================================
   CART SCREEN (uses everything above)
   ========================================================= */
function renderCart() {
  listEl.innerHTML = '';
  const items = cart.getItems();

  for (const item of items) {          // "item" exists only inside this loop (block scope)
    const lineTotal = item.price * item.qty;
    listEl.insertAdjacentHTML('beforeend', `
      <li class="cart-item">
        <div class="ci-info">
          <b>${escapeHTML(item.name)}</b>
          <small>${formatPrice(item.price)} each</small>
          <div class="qty" role="group" aria-label="Quantity of ${escapeHTML(item.name)}">
            <button type="button" data-action="dec" data-name="${escapeHTML(item.name)}" aria-label="Decrease">−</button>
            <span>${item.qty}</span>
            <button type="button" data-action="inc" data-name="${escapeHTML(item.name)}" aria-label="Increase">+</button>
          </div>
        </div>
        <div class="ci-side">
          <span>${formatPrice(lineTotal)}</span>
          <button type="button" class="ci-remove" data-action="remove" data-name="${escapeHTML(item.name)}" aria-label="Remove ${escapeHTML(item.name)}"><i class="bi bi-trash3"></i></button>
        </div>
      </li>`);
  }

  const itemCount = cart.count();
  const promoRate = appliedPromo ? PROMO_CODES[appliedPromo] : 0;
  const bill = calculateTotals(cart.subtotal(), promoRate);

  countEl.textContent = itemCount;
  countEl.classList.toggle('on', itemCount > 0);
  emptyEl.classList.toggle('d-none', itemCount > 0);
  footerEl.classList.toggle('d-none', itemCount === 0);

  document.getElementById('billSubtotal').textContent = formatPrice(bill.subtotal);
  document.getElementById('billDiscount').textContent = '− ' + formatPrice(bill.discount);
  document.getElementById('billDiscountRow').classList.toggle('d-none', bill.discount === 0);
  document.getElementById('billDelivery').textContent = bill.delivery === 0 ? 'Free' : formatPrice(bill.delivery);
  document.getElementById('cartTotal').textContent = formatPrice(bill.total);
  hintEl.textContent = getDeliveryHint(bill.subtotal);
  visitEl.textContent = visitCounter.value();
}

function addToCart(button) {
  const name = button.dataset.name;
  const price = Number(button.dataset.price);        // string -> number conversion
  const id = Number(button.dataset.id);              // id of the row in the menu_items table

  if (!cart.add(name, price, id)) {
    showToast(`Maximum ${MAX_QTY_PER_ITEM} of "${name}" per order`);
    return;
  }
  lastAddedDish = name;                              // assigns the global variable
  visitCounter.next();                               // closure: counts the add
  orderMsg.classList.add('d-none');                  // hide an old order confirmation
  renderCart();
  showToast(`${name} added to your order`);

  countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
  button.classList.add('added'); setTimeout(() => button.classList.remove('added'), 600);
}

function applyPromo() {
  const input = document.getElementById('promoInput');
  const code = input.value.trim().toUpperCase();

  if (code === '') {
    promoMsg.textContent = 'Type a promo code first.';
    promoMsg.className = 'promo-msg bad';
  } else if (code in PROMO_CODES) {
    appliedPromo = code;
    promoMsg.textContent = `${code} applied: ${PROMO_CODES[code] * 100}% off`;
    promoMsg.className = 'promo-msg ok';
  } else {
    appliedPromo = null;
    promoMsg.textContent = 'That code is not valid.';
    promoMsg.className = 'promo-msg bad';
  }
  renderCart();
}

// Checkout now saves the order in the PostgreSQL database (POST /api/orders).
// One row is saved for every dish in the cart. Only a logged in user can order.
async function checkout() {
  if (isCheckingOut || cart.count() === 0) return;   // logical OR + comparison

  if (!currentUser) {                                // not logged in -> ask to log in
    document.getElementById('loginNote').classList.remove('d-none');
    showToast('Please log in to place your order');
    return;
  }
  const address = document.getElementById('cartAddress').value.trim();
  if (address.length < 5) {
    showToast('Please type your delivery address');
    document.getElementById('cartAddress').focus();
    return;
  }

  isCheckingOut = true;
  const checkoutBtn = document.getElementById('checkoutBtn');
  checkoutBtn.disabled = true;

  const promoRate = appliedPromo ? PROMO_CODES[appliedPromo] : 0;
  const bill = calculateTotals(cart.subtotal(), promoRate);
  const lines = cart.getItems();
  const itemCount = cart.count();

  try {
    let firstId = null;
    for (const line of lines) {
      const saved = await postOrder({ menu_item_id: line.id, quantity: line.qty, address });
      if (firstId === null) firstId = saved.id;
    }
    const orderNo = 'ZK-' + (1000 + firstId);        // order number made from the database id

    orderMsg.innerHTML = `<i class="bi bi-check-circle-fill"></i> <b>Order ${orderNo} placed!</b><br>
      ${itemCount} item(s), total ${formatPrice(bill.total)}. Your food is on the way.
      <br><a href="/user/orders">See my orders</a>`;
    orderMsg.classList.remove('d-none');

    cart.clear();
    appliedPromo = null;
    document.getElementById('promoInput').value = '';
    promoMsg.textContent = '';
    renderCart();
  } catch (err) {
    showToast(err.message);
  } finally {
    isCheckingOut = false;
    checkoutBtn.disabled = false;
  }
}

async function postOrder(body) {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not place the order');
  return data;
}

/* =========================================================
   EVENTS
   ========================================================= */
// Menu cards are made from the database after the page loads, so one
// listener on the whole page handles every "+" button (event delegation)
document.addEventListener('click', (event) => {
  const btn = event.target.closest('.add-btn');
  if (btn) addToCart(btn);
});

// One listener handles all +, - and remove buttons (event delegation)
listEl.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const { action, name } = btn.dataset;
  if (action === 'inc') {
    if (cart.getItems().find((i) => i.name === name).qty >= MAX_QTY_PER_ITEM) {
      showToast(`Maximum ${MAX_QTY_PER_ITEM} of "${name}" per order`);
    }
    cart.changeQty(name, +1);
  } else if (action === 'dec') {
    cart.changeQty(name, -1);
  } else if (action === 'remove') {
    cart.remove(name);
  }
  renderCart();
});

document.getElementById('promoBtn').addEventListener('click', applyPromo);
document.getElementById('promoInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); applyPromo(); }
});
document.getElementById('checkoutBtn').addEventListener('click', checkout);

/* =========================================================
   PAGE EXTRAS (scroll reveal, rail arrows, menu filter)
   ========================================================= */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('show'); io.unobserve(e.target); } });
}, { threshold: .12 });
const watchReveal = (root = document) => root.querySelectorAll('.reveal').forEach((el) => io.observe(el));
watchReveal();

const rail = document.getElementById('rail');
document.getElementById('railNext').onclick = () => rail.scrollBy({ left: 280, behavior: 'smooth' });
document.getElementById('railPrev').onclick = () => rail.scrollBy({ left: -280, behavior: 'smooth' });

/* =========================================================
   MENU FROM THE DATABASE  (GET /api/menu)
   ========================================================= */
const BG_CLASSES = ['bg-a', 'bg-b', 'bg-c', 'bg-d', 'bg-e'];
const TAG_CLASS = { spicy: 'hot', fresh: 'green' };
const CATEGORY_EMOJI = { desi: '🍛', bbq: '🍢', 'fast food': '🍔', sweet: '🍰' };

function dishImage(item) {
  return item.image
    ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" />`
    : '<span class="no-photo">🍽️</span>';
}

function renderMenu(items) {
  // Featured rail = first 8 dishes
  rail.innerHTML = items.slice(0, 8).map((item, i) => `
    <article class="rail-card">
      <div class="rail-plate p${(i % 5) + 1}">${dishImage(item)}</div>
      <h6>${escapeHTML(item.name)}</h6><small>${formatPrice(item.price)}</small>
    </article>`).join('');

  // Filter chips = one for every category found in the database
  const categories = [...new Set(items.map((item) => item.category))];
  document.getElementById('chips').innerHTML =
    '<button class="chip active" data-filter="all">All</button>' +
    categories.map((cat) => {
      const emoji = CATEGORY_EMOJI[cat.toLowerCase()] || '🍽️';
      return `<button class="chip" data-filter="${escapeHTML(cat)}">${emoji} ${escapeHTML(cat)}</button>`;
    }).join('');

  // Dish cards
  document.getElementById('menuGrid').innerHTML = items.map((item, i) => {
    const tag = item.tag
      ? `<span class="tag ${TAG_CLASS[item.tag.toLowerCase()] || ''}">${escapeHTML(item.tag)}</span>` : '';
    return `
      <div class="col-md-6 col-lg-3 dish reveal" data-cat="${escapeHTML(item.category)}">
        <div class="dish-card">
          ${tag}
          <div class="dish-img ${BG_CLASSES[i % BG_CLASSES.length]}">${dishImage(item)}</div>
          <h5>${escapeHTML(item.name)}</h5>
          <p>${escapeHTML(item.description || '')}</p>
          <div class="dish-foot"><b>${formatPrice(item.price)}</b>
            <button class="add-btn" data-id="${item.id}" data-name="${escapeHTML(item.name)}"
              data-price="${item.price}" aria-label="Add ${escapeHTML(item.name)}"><i class="bi bi-plus-lg"></i></button></div>
        </div>
      </div>`;
  }).join('');
  watchReveal(document.getElementById('menuGrid'));
  watchReveal(rail);
}

document.getElementById('chips').addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  chip.classList.add('active');
  const filter = chip.dataset.filter;
  document.querySelectorAll('.dish').forEach((d) =>
    d.classList.toggle('d-none', filter !== 'all' && d.dataset.cat !== filter));
});

async function loadMenu() {
  const menuMsg = document.getElementById('menuMsg');
  try {
    const res = await fetch('/api/menu');
    if (!res.ok) throw new Error('bad response');
    const items = await res.json();
    menuMsg.textContent = items.length === 0 ? 'The menu is empty. Log in and add dishes from Manage Menu.' : '';
    renderMenu(items);
  } catch (err) {
    menuMsg.textContent = 'Could not load the menu. Is the server running?';
  }
}

/* =========================================================
   LOGIN STATE  (GET /api/auth/me)
   ========================================================= */
let currentUser = null;      // null until we know who is logged in

async function loadUser() {
  const box = document.getElementById('authLinks');
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    currentUser = data.loggedIn ? data : null;
  } catch (err) {
    currentUser = null;
  }
  box.innerHTML = currentUser
    ? `<span class="zk-hello d-none d-xxl-inline">Hi, ${escapeHTML(currentUser.username)}</span>
       <a href="/user/dashboard" class="zk-link">Dashboard</a>
       <a href="/user/orders" class="zk-link">My Orders</a>
       <a href="/logout" class="zk-link">Logout</a>`
    : `<a href="/login" class="zk-link">Log in</a>
       <a href="/register" class="zk-link">Sign up</a>`;
}

/* =========================================================
   START
   ========================================================= */
document.getElementById('greeting').textContent = getGreeting();
logDataTypes();
renderCart();
loadMenu();
loadUser();
