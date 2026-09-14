/* =========================================================
   app.js
   Shared utilities used across every page: safe localStorage
   access, id/date helpers, validation helpers, and the
   navigation bar renderer.
   ========================================================= */

var STORAGE_KEYS = {
  USERS: "cf_users",
  CONTACTS: "cf_contacts",
  CURRENT_USER: "cf_currentUser"
};

/* ---------- Safe localStorage wrappers ---------- */

function storageAvailable() {
  try {
    var testKey = "__cf_test__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return true;
  } catch (err) {
    return false;
  }
}

function readJSON(key, fallback) {
  if (!storageAvailable()) return fallback;
  var raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    var parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (err) {
    console.warn("Stored data for '" + key + "' was invalid and has been ignored.", err);
    return fallback;
  }
}

function writeJSON(key, value) {
  if (!storageAvailable()) {
    console.warn("LocalStorage is not available. Changes will not be saved.");
    return false;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn("Could not save data for '" + key + "'.", err);
    return false;
  }
}

/* ---------- Users ---------- */

function getUsers() {
  return readJSON(STORAGE_KEYS.USERS, []);
}

function saveUsers(users) {
  return writeJSON(STORAGE_KEYS.USERS, users);
}

/* ---------- Contacts ---------- */

function getContacts() {
  return readJSON(STORAGE_KEYS.CONTACTS, []);
}

function saveContacts(contacts) {
  return writeJSON(STORAGE_KEYS.CONTACTS, contacts);
}

/* ---------- IDs and dates ---------- */

function generateId(prefix) {
  var random = Math.random().toString(36).slice(2, 9);
  var time = Date.now().toString(36);
  return (prefix ? prefix + "-" : "") + time + "-" + random;
}

function formatDateTime(isoString) {
  if (!isoString) return "";
  var date = new Date(isoString);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) +
    " at " +
    date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

/* ---------- Validation helpers ---------- */

function validateEmail(value) {
  var pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(String(value).trim());
}

function validatePhone(value) {
  var trimmed = String(value).trim();
  if (trimmed === "") return true; // phone is only checked for format, not required everywhere
  var pattern = /^[0-9+()\-.\s]{7,20}$/;
  return pattern.test(trimmed) && trimmed.replace(/\D/g, "").length >= 7;
}

function isBlank(value) {
  return String(value === undefined || value === null ? "" : value).trim().length === 0;
}

/* ---------- Form error helpers ---------- */

function setFieldError(fieldId, message) {
  var field = document.getElementById(fieldId);
  if (!field) return;
  var wrapper = field.closest(".field");
  if (!wrapper) return;
  wrapper.classList.add("has-error");
  var errorEl = wrapper.querySelector(".error-message");
  if (errorEl) errorEl.textContent = message;
  field.setAttribute("aria-invalid", "true");
}

function clearFieldError(fieldId) {
  var field = document.getElementById(fieldId);
  if (!field) return;
  var wrapper = field.closest(".field");
  if (!wrapper) return;
  wrapper.classList.remove("has-error");
  var errorEl = wrapper.querySelector(".error-message");
  if (errorEl) errorEl.textContent = "";
  field.removeAttribute("aria-invalid");
}

function clearAllFieldErrors(formEl) {
  if (!formEl) return;
  var errorFields = formEl.querySelectorAll(".field.has-error");
  errorFields.forEach(function (wrapper) {
    wrapper.classList.remove("has-error");
    var errorEl = wrapper.querySelector(".error-message");
    if (errorEl) errorEl.textContent = "";
  });
}

/* Attach a "clear error as you type" listener to a field */
function clearErrorOnInput(fieldId) {
  var field = document.getElementById(fieldId);
  if (!field) return;
  field.addEventListener("input", function () {
    clearFieldError(fieldId);
  });
}

/* ---------- Escaping (avoid injecting raw user text as HTML) ---------- */

function escapeHtml(value) {
  var text = value === undefined || value === null ? "" : String(value);
  return text.replace(/[&<>"']/g, function (ch) {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

/* ---------- Navigation ---------- */

function renderNav(activePage) {
  var mount = document.getElementById("site-nav");
  if (!mount) return;

  var user = getCurrentUser();
  var links = [
    { href: "index.html", label: "Home", key: "index" },
    { href: "contact.html", label: "Contact", key: "contact" }
  ];

  if (user) {
    links.push({ href: "dashboard.html", label: "Dashboard", key: "dashboard" });
    links.push({ href: "contacts.html", label: "Contacts", key: "contacts" });
    links.push({ href: "profile.html", label: "Profile", key: "profile" });
  }

  var linksHtml = links.map(function (link) {
    var activeClass = link.key === activePage ? " active" : "";
    var current = link.key === activePage ? ' aria-current="page"' : "";
    return '<li><a class="' + "nav-link" + activeClass + '" href="' + link.href + '"' + current + ">" + link.label + "</a></li>";
  }).join("");

  var authHtml;
  if (user) {
    var name = escapeHtml(user.name.split(" ")[0] || user.name);
    authHtml =
      '<li class="nav-user">Signed in as ' + name + (user.role === "admin" ? ' <span class="badge badge-admin">Admin</span>' : "") + "</li>" +
      '<li><button type="button" class="btn btn-secondary btn-small" id="nav-logout-btn">Log out</button></li>';
  } else {
    authHtml =
      '<li><a href="login.html"' + (activePage === "login" ? ' class="active" aria-current="page"' : "") + ">Log in</a></li>" +
      '<li><a href="register.html"' + (activePage === "register" ? ' class="active" aria-current="page"' : "") + ">Register</a></li>";
  }

  mount.innerHTML =
    '<nav class="nav container" aria-label="Main navigation">' +
      '<a class="nav-brand" href="index.html"><span class="mark">CD</span>Contact Desk</a>' +
      '<button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="nav-links-list" aria-label="Toggle navigation menu">' +
        "<span></span><span></span><span></span>" +
      "</button>" +
      '<ul class="nav-links" id="nav-links-list">' + linksHtml + authHtml + "</ul>" +
    "</nav>";

  var toggle = document.getElementById("nav-toggle");
  var linkList = document.getElementById("nav-links-list");
  if (toggle && linkList) {
    toggle.addEventListener("click", function () {
      var isOpen = linkList.classList.toggle("open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
  }

  var logoutBtn = document.getElementById("nav-logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      logout();
      window.location.href = "index.html";
    });
  }
}

function renderFooter() {
  var mount = document.getElementById("site-footer");
  if (!mount) return;
  var year = new Date().getFullYear();
  mount.innerHTML =
    '<div class="container footer-inner">' +
      "<p>Contact Desk &copy; " + year + ". A frontend student project.</p>" +
      '<ul class="footer-links">' +
        '<li><a href="privacy.html">Privacy Policy</a></li>' +
        '<li><a href="terms.html">Terms &amp; Conditions</a></li>' +
      "</ul>" +
    "</div>";
}
