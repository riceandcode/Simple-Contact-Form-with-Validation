/* =========================================================
   profile.js
   View and edit the logged-in user's profile information.
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  if (!requireLogin()) return;

  var user = getCurrentUser();

  var viewMode = document.getElementById("profile-view");
  var editMode = document.getElementById("profile-edit");
  var editBtn = document.getElementById("profile-edit-btn");
  var cancelBtn = document.getElementById("profile-cancel-btn");
  var form = document.getElementById("profile-form");
  var successAlert = document.getElementById("profile-success");

  function fillView(u) {
    setText("view-name", u.name);
    setText("view-email", u.email);
    setText("view-phone", u.phone || "Not provided");
    setText("view-bio", u.bio || "Complete your profile information.");
    setText("view-role", u.role === "admin" ? "Administrator" : "Standard user");
    setText("view-joined", formatDateTime(u.createdAt));
  }

  function fillForm(u) {
    document.getElementById("edit-name").value = u.name;
    document.getElementById("edit-email").value = u.email;
    document.getElementById("edit-phone").value = u.phone || "";
    document.getElementById("edit-bio").value = u.bio || "";
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  fillView(user);
  fillForm(user);

  ["edit-name", "edit-email", "edit-phone"].forEach(clearErrorOnInput);

  editBtn.addEventListener("click", function () {
    viewMode.style.display = "none";
    editMode.style.display = "block";
    if (successAlert) successAlert.style.display = "none";
  });

  cancelBtn.addEventListener("click", function () {
    fillForm(getCurrentUser());
    clearAllFieldErrors(form);
    editMode.style.display = "none";
    viewMode.style.display = "block";
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var name = document.getElementById("edit-name").value;
    var email = document.getElementById("edit-email").value;
    var phone = document.getElementById("edit-phone").value;
    var bio = document.getElementById("edit-bio").value;

    var valid = true;

    if (isBlank(name) || name.trim().length < 2) {
      setFieldError("edit-name", "Name must be at least 2 characters.");
      valid = false;
    } else {
      clearFieldError("edit-name");
    }

    if (isBlank(email) || !validateEmail(email)) {
      setFieldError("edit-email", "Enter a valid email address.");
      valid = false;
    } else {
      var existing = findUserByEmail(email);
      if (existing && existing.id !== getCurrentUser().id) {
        setFieldError("edit-email", "Another account already uses this email.");
        valid = false;
      } else {
        clearFieldError("edit-email");
      }
    }

    if (!isBlank(phone) && !validatePhone(phone)) {
      setFieldError("edit-phone", "Enter a valid phone number, or leave this blank.");
      valid = false;
    } else {
      clearFieldError("edit-phone");
    }

    if (!valid) return;

    var updated = updateCurrentUserRecord({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      bio: bio.trim()
    });

    if (!updated) return;

    fillView(updated);
    editMode.style.display = "none";
    viewMode.style.display = "block";

    if (successAlert) {
      successAlert.style.display = "block";
      successAlert.textContent = "Profile updated successfully.";
    }

    renderNav("profile");
  });
});
