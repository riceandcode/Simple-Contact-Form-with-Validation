/* =========================================================
   contacts.js
   List, search, filter, edit, and delete contact records.
   Admin accounts can manage every record; standard users can
   only manage the records tied to their own account.
   ========================================================= */

var contactsState = {
  editingId: null,
  deletingId: null
};

document.addEventListener("DOMContentLoaded", function () {
  if (!requireLogin()) return;

  var user = getCurrentUser();
  var admin = isAdmin();

  var searchInput = document.getElementById("search-input");
  var statusFilter = document.getElementById("status-filter");
  var categoryFilter = document.getElementById("category-filter");
  var clearFiltersBtn = document.getElementById("clear-filters-btn");

  var scopeNote = document.getElementById("contacts-scope-note");
  if (scopeNote) {
    scopeNote.textContent = admin
      ? "You are viewing every contact record stored in this browser."
      : "You are viewing the contact records linked to your account.";
  }

  function getScopedContacts() {
    var all = getContacts();
    return admin ? all : all.filter(function (c) { return c.userId === user.id; });
  }

  function populateCategoryFilter() {
    var categories = Array.from(new Set(getScopedContacts().map(function (c) { return c.category || "General"; })));
    categories.sort();
    var current = categoryFilter.value;
    categoryFilter.innerHTML = '<option value="all">All categories</option>' +
      categories.map(function (cat) {
        return '<option value="' + escapeHtml(cat) + '">' + escapeHtml(cat) + "</option>";
      }).join("");
    if (categories.indexOf(current) !== -1) categoryFilter.value = current;
  }

  function applyFiltersAndRender() {
    var term = searchInput.value.trim().toLowerCase();
    var status = statusFilter.value;
    var category = categoryFilter.value;

    var filtered = getScopedContacts().filter(function (c) {
      var matchesTerm = term === "" ||
        c.name.toLowerCase().indexOf(term) !== -1 ||
        c.email.toLowerCase().indexOf(term) !== -1 ||
        c.subject.toLowerCase().indexOf(term) !== -1;
      var matchesStatus = status === "all" || c.status === status;
      var matchesCategory = category === "all" || (c.category || "General") === category;
      return matchesTerm && matchesStatus && matchesCategory;
    }).sort(function (a, b) {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    renderTable(filtered, admin);
    renderCards(filtered, admin);
  }

  searchInput.addEventListener("input", applyFiltersAndRender);
  statusFilter.addEventListener("change", applyFiltersAndRender);
  categoryFilter.addEventListener("change", applyFiltersAndRender);
  clearFiltersBtn.addEventListener("click", function () {
    searchInput.value = "";
    statusFilter.value = "all";
    categoryFilter.value = "all";
    applyFiltersAndRender();
  });

  document.body.addEventListener("click", function (event) {
    var editBtn = event.target.closest("[data-edit-id]");
    var deleteBtn = event.target.closest("[data-delete-id]");
    if (editBtn) openEditModal(editBtn.getAttribute("data-edit-id"), admin);
    if (deleteBtn) openDeleteModal(deleteBtn.getAttribute("data-delete-id"));
  });

  setupEditModal(admin, function () {
    populateCategoryFilter();
    applyFiltersAndRender();
  });
  setupDeleteModal(function () {
    populateCategoryFilter();
    applyFiltersAndRender();
  });

  populateCategoryFilter();
  applyFiltersAndRender();
});

/* ---------- Rendering ---------- */

function renderTable(contacts, admin) {
  var wrap = document.getElementById("table-wrap");
  var emptyState = document.getElementById("contacts-empty-state");
  if (!wrap) return;

  if (contacts.length === 0) {
    wrap.innerHTML = "";
    if (emptyState) emptyState.style.display = "block";
    return;
  }
  if (emptyState) emptyState.style.display = "none";

  var rows = contacts.map(function (c) {
    return (
      "<tr>" +
        "<td>" + escapeHtml(c.name) + "<br><span class=\"muted\">" + escapeHtml(c.email) + "</span></td>" +
        "<td>" + escapeHtml(c.subject) + "</td>" +
        "<td>" + escapeHtml(c.category || "General") + "</td>" +
        "<td>" + statusBadgeFor(c.status) + "</td>" +
        "<td>" + formatDateTime(c.createdAt) + "</td>" +
        '<td><div class="record-actions">' +
          '<button type="button" class="btn btn-secondary btn-small" data-edit-id="' + c.id + '">Edit</button>' +
          '<button type="button" class="btn btn-danger btn-small" data-delete-id="' + c.id + '">Delete</button>' +
        "</div></td>" +
      "</tr>"
    );
  }).join("");

  wrap.innerHTML =
    '<table class="records-table">' +
      "<thead><tr><th>Contact</th><th>Subject</th><th>Category</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead>" +
      "<tbody>" + rows + "</tbody>" +
    "</table>";
}

function renderCards(contacts, admin) {
  var mount = document.getElementById("record-cards-wrap");
  if (!mount) return;

  if (contacts.length === 0) {
    mount.innerHTML = "";
    return;
  }

  mount.innerHTML = contacts.map(function (c) {
    return (
      '<div class="record-card">' +
        '<div class="record-card-row"><span class="record-card-label">Name</span><span>' + escapeHtml(c.name) + "</span></div>" +
        '<div class="record-card-row"><span class="record-card-label">Email</span><span>' + escapeHtml(c.email) + "</span></div>" +
        '<div class="record-card-row"><span class="record-card-label">Subject</span><span>' + escapeHtml(c.subject) + "</span></div>" +
        '<div class="record-card-row"><span class="record-card-label">Category</span><span>' + escapeHtml(c.category || "General") + "</span></div>" +
        '<div class="record-card-row"><span class="record-card-label">Status</span><span>' + statusBadgeFor(c.status) + "</span></div>" +
        '<div class="record-card-row"><span class="record-card-label">Submitted</span><span>' + formatDateTime(c.createdAt) + "</span></div>" +
        '<div class="record-actions" style="margin-top:0.75rem;">' +
          '<button type="button" class="btn btn-secondary btn-small" data-edit-id="' + c.id + '">Edit</button>' +
          '<button type="button" class="btn btn-danger btn-small" data-delete-id="' + c.id + '">Delete</button>' +
        "</div>" +
      "</div>"
    );
  }).join("");
}

function statusBadgeFor(status) {
  var cls = "badge-pending";
  if (status === "In Progress") cls = "badge-progress";
  if (status === "Resolved") cls = "badge-resolved";
  return '<span class="badge ' + cls + '">' + escapeHtml(status) + "</span>";
}

/* ---------- Edit modal ---------- */

function setupEditModal(admin, onSaved) {
  var overlay = document.getElementById("edit-modal-overlay");
  var form = document.getElementById("edit-contact-form");
  var cancelBtn = document.getElementById("edit-cancel-btn");
  var statusField = document.getElementById("edit-status");
  var statusFieldWrap = document.getElementById("edit-status-field");

  if (!overlay || !form) return;

  if (statusFieldWrap) {
    statusFieldWrap.style.display = admin ? "block" : "none";
  }

  ["edit-name", "edit-contact-email", "edit-phone", "edit-subject", "edit-message"].forEach(clearErrorOnInput);

  cancelBtn.addEventListener("click", function () {
    closeModal(overlay);
  });

  overlay.addEventListener("click", function (event) {
    if (event.target === overlay) closeModal(overlay);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var values = {
      name: document.getElementById("edit-name").value,
      email: document.getElementById("edit-contact-email").value,
      phone: document.getElementById("edit-phone").value,
      subject: document.getElementById("edit-subject").value,
      message: document.getElementById("edit-message").value,
      category: document.getElementById("edit-category").value
    };

    if (!validateEditContactForm(values)) return;

    var contacts = getContacts();
    var index = contacts.findIndex(function (c) { return c.id === contactsState.editingId; });
    if (index === -1) {
      closeModal(overlay);
      return;
    }

    contacts[index].name = values.name.trim();
    contacts[index].email = values.email.trim();
    contacts[index].phone = values.phone.trim();
    contacts[index].subject = values.subject.trim();
    contacts[index].message = values.message.trim();
    contacts[index].category = values.category;
    contacts[index].updatedAt = new Date().toISOString();

    if (admin && statusField) {
      contacts[index].status = statusField.value;
    }

    saveContacts(contacts);
    closeModal(overlay);
    if (typeof onSaved === "function") onSaved();
  });
}

function validateEditContactForm(values) {
  var valid = true;

  if (isBlank(values.name) || values.name.trim().length < 2) {
    setFieldError("edit-name", "Enter a full name (at least 2 characters).");
    valid = false;
  } else {
    clearFieldError("edit-name");
  }

  if (isBlank(values.email) || !validateEmail(values.email)) {
    setFieldError("edit-contact-email", "Enter a valid email address.");
    valid = false;
  } else {
    clearFieldError("edit-contact-email");
  }

  if (isBlank(values.phone) || !validatePhone(values.phone)) {
    setFieldError("edit-phone", "Enter a valid phone number.");
    valid = false;
  } else {
    clearFieldError("edit-phone");
  }

  if (isBlank(values.subject) || values.subject.trim().length < 4) {
    setFieldError("edit-subject", "Subject must be at least 4 characters.");
    valid = false;
  } else {
    clearFieldError("edit-subject");
  }

  if (isBlank(values.message) || values.message.trim().length < 10) {
    setFieldError("edit-message", "Message must be at least 10 characters.");
    valid = false;
  } else {
    clearFieldError("edit-message");
  }

  return valid;
}

function openEditModal(id, admin) {
  var contacts = getContacts();
  var record = contacts.find(function (c) { return c.id === id; });
  if (!record) return;

  contactsState.editingId = id;

  document.getElementById("edit-name").value = record.name;
  document.getElementById("edit-contact-email").value = record.email;
  document.getElementById("edit-phone").value = record.phone;
  document.getElementById("edit-subject").value = record.subject;
  document.getElementById("edit-message").value = record.message;
  document.getElementById("edit-category").value = record.category || "General";

  var statusField = document.getElementById("edit-status");
  if (statusField) statusField.value = record.status;

  var form = document.getElementById("edit-contact-form");
  clearAllFieldErrors(form);

  openModal(document.getElementById("edit-modal-overlay"));
}

/* ---------- Delete modal ---------- */

function setupDeleteModal(onDeleted) {
  var overlay = document.getElementById("delete-modal-overlay");
  var confirmBtn = document.getElementById("delete-confirm-btn");
  var cancelBtn = document.getElementById("delete-cancel-btn");

  if (!overlay || !confirmBtn) return;

  cancelBtn.addEventListener("click", function () {
    closeModal(overlay);
  });

  overlay.addEventListener("click", function (event) {
    if (event.target === overlay) closeModal(overlay);
  });

  confirmBtn.addEventListener("click", function () {
    var contacts = getContacts().filter(function (c) { return c.id !== contactsState.deletingId; });
    saveContacts(contacts);
    closeModal(overlay);
    if (typeof onDeleted === "function") onDeleted();
  });
}

function openDeleteModal(id) {
  contactsState.deletingId = id;
  openModal(document.getElementById("delete-modal-overlay"));
}

/* ---------- Modal helpers ---------- */

function openModal(overlay) {
  if (!overlay) return;
  overlay.classList.add("open");
  var focusTarget = overlay.querySelector("input, textarea, select, button");
  if (focusTarget) focusTarget.focus();
}

function closeModal(overlay) {
  if (!overlay) return;
  overlay.classList.remove("open");
}
