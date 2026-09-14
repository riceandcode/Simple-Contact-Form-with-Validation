/* =========================================================
   auth.js
   Client-side, demo-only authentication. Nothing here is a
   real security boundary: it exists to make the rest of the
   project (profiles, dashboards, admin views) demonstrable.
   ========================================================= */

var DEMO_ADMIN_EMAIL = "admin@contactdesk.local";
var DEMO_ADMIN_PASSWORD = "Admin123!";

/* Create one demo admin account the first time the site is opened,
   so the admin-only views in this project have something to show.
   This is a functional demo account, not fabricated content. */
function seedDemoAdmin() {
  var users = getUsers();
  var hasAdmin = users.some(function (u) { return u.role === "admin"; });
  if (hasAdmin) return;

  users.push({
    id: generateId("user"),
    name: "Site Administrator",
    email: DEMO_ADMIN_EMAIL,
    password: DEMO_ADMIN_PASSWORD,
    phone: "",
    bio: "",
    role: "admin",
    createdAt: new Date().toISOString()
  });
  saveUsers(users);
}

function findUserByEmail(email) {
  var normalized = String(email).trim().toLowerCase();
  return getUsers().find(function (u) {
    return u.email.toLowerCase() === normalized;
  });
}

function registerUser(data) {
  var users = getUsers();
  var newUser = {
    id: generateId("user"),
    name: data.name.trim(),
    email: data.email.trim(),
    password: data.password,
    phone: "",
    bio: "",
    role: "user",
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  saveUsers(users);
  return newUser;
}

function loginUser(email, password) {
  var user = findUserByEmail(email);
  if (!user) return null;
  if (user.password !== password) return null;
  writeJSON(STORAGE_KEYS.CURRENT_USER, user.id);
  return user;
}

function logout() {
  window.localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}

function getCurrentUser() {
  var currentId = readJSON(STORAGE_KEYS.CURRENT_USER, null);
  if (!currentId) return null;
  var users = getUsers();
  var user = users.find(function (u) { return u.id === currentId; });
  if (!user) {
    // The stored session points at a user that no longer exists.
    window.localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    return null;
  }
  return user;
}

function isLoggedIn() {
  return getCurrentUser() !== null;
}

function isAdmin() {
  var user = getCurrentUser();
  return !!user && user.role === "admin";
}

function updateCurrentUserRecord(updates) {
  var user = getCurrentUser();
  if (!user) return null;
  var users = getUsers();
  var index = users.findIndex(function (u) { return u.id === user.id; });
  if (index === -1) return null;
  users[index] = Object.assign({}, users[index], updates);
  saveUsers(users);
  return users[index];
}

/* Redirect away from pages that require a logged-in user.
   Call at the top of protected pages, before rendering content. */
function requireLogin() {
  if (!isLoggedIn()) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}
