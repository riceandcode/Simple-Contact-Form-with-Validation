/* =========================================================
   dashboard.js
   Renders dashboard statistics and recent submissions.
   Every number here is computed from localStorage; nothing
   is hardcoded.
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  if (!requireLogin()) return;

  var user = getCurrentUser();
  var admin = isAdmin();
  var allContacts = getContacts();
  var scopedContacts = admin
    ? allContacts
    : allContacts.filter(function (c) { return c.userId === user.id; });

  var scopeNote = document.getElementById("dashboard-scope-note");
  if (scopeNote) {
    scopeNote.textContent = admin
      ? "Showing statistics for every contact record in this browser's storage."
      : "Showing statistics for the contact requests submitted from your account.";
  }

  renderStatCards(scopedContacts);
  renderRecentContacts(scopedContacts);
});

function renderStatCards(contacts) {
  var total = contacts.length;
  var pending = contacts.filter(function (c) { return c.status === "Pending"; }).length;
  var progress = contacts.filter(function (c) { return c.status === "In Progress"; }).length;
  var resolved = contacts.filter(function (c) { return c.status === "Resolved"; }).length;

  setText("stat-total", total);
  setText("stat-pending", pending);
  setText("stat-progress", progress);
  setText("stat-resolved", resolved);
}

function setText(id, value) {
  var el = document.getElementById(id);
  if (el) el.textContent = String(value);
}

function renderRecentContacts(contacts) {
  var mount = document.getElementById("recent-contacts-list");
  if (!mount) return;

  if (contacts.length === 0) {
    mount.innerHTML =
      '<div class="empty-state">' +
        "<h3>No contact submissions yet</h3>" +
        "<p>Submit your first contact request to see it appear here.</p>" +
        '<a class="btn btn-primary" href="contact.html">Go to contact form</a>' +
      "</div>";
    return;
  }

  var sorted = contacts.slice().sort(function (a, b) {
    return new Date(b.createdAt) - new Date(a.createdAt);
  }).slice(0, 6);

  var html = '<div class="recent-list">' + sorted.map(function (c) {
    return (
      '<div class="recent-item">' +
        "<div>" +
          '<div class="who">' + escapeHtml(c.subject) + "</div>" +
          '<div class="what">' + escapeHtml(c.name) + " &middot; " + formatDateTime(c.createdAt) + "</div>" +
        "</div>" +
        statusBadge(c.status) +
      "</div>"
    );
  }).join("") + "</div>";

  mount.innerHTML = html;
}

function statusBadge(status) {
  var cls = "badge-pending";
  if (status === "In Progress") cls = "badge-progress";
  if (status === "Resolved") cls = "badge-resolved";
  return '<span class="badge ' + cls + '">' + escapeHtml(status) + "</span>";
}
