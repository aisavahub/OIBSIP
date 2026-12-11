// ===== KEYS =====
const USERS_KEY = "oibsip-users";       // localStorage: list of registered users
const SESSION_KEY = "oibsip-session";   // sessionStorage: who is logged in right now

// ===== STORAGE HELPERS (try/catch in case storage is blocked) =====
function getUsers() {
  try {
    const list = JSON.parse(localStorage.getItem(USERS_KEY));
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return true;
  } catch (e) {
    return false;
  }
}

function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch (e) {
    return null;
  }
}

// ===== PASSWORD HASHING (SHA-256 with a random salt) =====
function toHex(bytes) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

function makeSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

// ===== SMALL UI HELPERS =====
const page = document.body.dataset.page;
const card = document.getElementById("card");
const messageEl = document.getElementById("message");

function showMessage(text, isSuccess) {
  messageEl.textContent = text;
  messageEl.classList.toggle("success", Boolean(isSuccess));
  messageEl.hidden = false;
  if (!isSuccess) {
    card.classList.remove("shake");
    void card.offsetWidth;            // restart the shake animation
    card.classList.add("shake");
  }
}

function clearInvalid(...inputs) {
  inputs.forEach(i => i.classList.remove("invalid"));
}

// Show / hide password button
const toggleBtn = document.getElementById("toggle-pw");
if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    const pw = document.getElementById("password");
    const showing = pw.type === "text";
    pw.type = showing ? "password" : "text";
    toggleBtn.textContent = showing ? "Show" : "Hide";
    toggleBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });
}

// Glass card follows the cursor: soft highlight and a gentle tilt
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (card && !reduceMotion) {
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    card.style.setProperty("--mx", (x * 100) + "%");
    card.style.setProperty("--my", (y * 100) + "%");
    card.style.transform =
      "perspective(900px) rotateX(" + ((0.5 - y) * 5) + "deg) rotateY(" + ((x - 0.5) * 5) + "deg)";
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
  });
}

// If the browser cannot hash (needs https or localhost), say so clearly
function hashingAvailable() {
  return window.crypto && window.crypto.subtle;
}

// ===== REGISTER PAGE =====
if (page === "register") {
  if (getSession()) location.replace("dashboard.html");

  const form = document.getElementById("register-form");
  const usernameEl = document.getElementById("username");
  const passwordEl = document.getElementById("password");
  const ruleLength = document.getElementById("rule-length");
  const ruleNumber = document.getElementById("rule-number");
  const meterBar = document.getElementById("meter-bar");
  const meterLabel = document.getElementById("meter-label");

  // Live feedback while typing the password
  passwordEl.addEventListener("input", () => {
    const pw = passwordEl.value;
    const longEnough = pw.length >= 8;
    const hasNumber = /\d/.test(pw);

    ruleLength.classList.toggle("met", longEnough);
    ruleNumber.classList.toggle("met", hasNumber);

    let score = 0;
    if (longEnough) score++;
    if (hasNumber) score++;
    if (pw.length >= 12) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    const levels = [
      ["Strength: start typing", "0%", "#fda4af"],
      ["Strength: weak", "25%", "#fda4af"],
      ["Strength: fair", "50%", "#fcd34d"],
      ["Strength: good", "75%", "#a5b4fc"],
      ["Strength: strong", "100%", "#86efac"]
    ];
    const level = pw.length === 0 ? 0 : Math.min(Math.ceil(score * 4 / 5), 4) || 1;
    meterLabel.textContent = levels[level][0];
    meterBar.style.width = levels[level][1];
    meterBar.style.background = levels[level][2];
    clearInvalid(passwordEl);
  });
  usernameEl.addEventListener("input", () => clearInvalid(usernameEl));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    messageEl.hidden = true;

    const username = usernameEl.value.trim();
    const password = passwordEl.value;

    // 1. No empty submissions
    if (username === "" || password === "") {
      if (username === "") usernameEl.classList.add("invalid");
      if (password === "") passwordEl.classList.add("invalid");
      showMessage("Please fill in both fields.");
      return;
    }

    // 2. Password rules: at least 8 characters and at least 1 number
    if (password.length < 8 || !/\d/.test(password)) {
      passwordEl.classList.add("invalid");
      showMessage("Password must be at least 8 characters and include a number.");
      return;
    }

    if (!hashingAvailable()) {
      showMessage("This browser cannot hash passwords here. Open the page with Live Server or https.");
      return;
    }

    // 3. Duplicate check (ignore upper/lower case)
    const users = getUsers();
    const exists = users.some(u => u.username.toLowerCase() === username.toLowerCase());
    if (exists) {
      usernameEl.classList.add("invalid");
      showMessage("That username or email is already registered.");
      return;
    }

    // 4. Hash the password and save (the real password is never stored)
    const submitBtn = form.querySelector("button[type='submit']");
    submitBtn.disabled = true;

    const salt = makeSalt();
    const hash = await hashPassword(password, salt);
    users.push({ username: username, salt: salt, hash: hash, createdAt: Date.now() });

    if (!saveUsers(users)) {
      submitBtn.disabled = false;
      showMessage("Could not save your account. Browser storage may be blocked.");
      return;
    }

    showMessage("Account created! Taking you to login...", true);
    setTimeout(() => location.replace("login.html"), 1400);
  });
}

// ===== LOGIN PAGE =====
if (page === "login") {
  if (getSession()) location.replace("dashboard.html");

  const form = document.getElementById("login-form");
  const usernameEl = document.getElementById("username");
  const passwordEl = document.getElementById("password");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    messageEl.hidden = true;
    clearInvalid(usernameEl, passwordEl);

    const username = usernameEl.value.trim();
    const password = passwordEl.value;

    if (username === "" || password === "") {
      if (username === "") usernameEl.classList.add("invalid");
      if (password === "") passwordEl.classList.add("invalid");
      showMessage("Please fill in both fields.");
      return;
    }

    if (!hashingAvailable()) {
      showMessage("This browser cannot hash passwords here. Open the page with Live Server or https.");
      return;
    }

    const user = getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
    const attempt = user ? await hashPassword(password, user.salt) : null;

    // One shared message: never reveal whether the username or the password was wrong
    if (!user || attempt !== user.hash) {
      showMessage("Incorrect username or password.");
      return;
    }

    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username: user.username, loginAt: Date.now() }));
    location.replace("dashboard.html");
  });
}

// ===== DASHBOARD PAGE (protected) =====
if (page === "dashboard") {
  const session = getSession();
  const user = session && getUsers().find(u => u.username === session.username);

  // No valid session: clear anything stale and go back to login
  if (!session || !user) {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
    location.replace("login.html");
  } else {
    const fmt = { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };
    document.getElementById("user-name").textContent = user.username;
    document.getElementById("created-at").textContent = new Date(user.createdAt).toLocaleString([], fmt);
    document.getElementById("login-at").textContent = new Date(session.loginAt).toLocaleString([], fmt);

    document.getElementById("logout-btn").addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
      location.replace("login.html");
    });
  }
}