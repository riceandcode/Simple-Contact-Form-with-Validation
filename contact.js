/* =========================================================
   contact.js
   Validation and submission workflow for the contact form.
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  var form = document.getElementById("contact-form");
  if (!form) return;

  var successAlert = document.getElementById("contact-success");
  var user = getCurrentUser();

  var nameField = document.getElementById("cf-name");
  var emailField = document.getElementById("cf-email");
  var phoneField = document.getElementById("cf-phone");

  // Prefill and lock name/email for a signed-in visitor so the
  // submission can be tied back to their account.
  if (user) {
    nameField.value = user.name;
    emailField.value = user.email;
    if (user.phone) phoneField.value = user.phone;
  }

  ["cf-name", "cf-email", "cf-phone", "cf-subject", "cf-message"].forEach(clearErrorOnInput);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (successAlert) successAlert.style.display = "none";

    var values = {
      name: nameField.value,
      email: emailField.value,
      phone: phoneField.value,
      subject: document.getElementById("cf-subject").value,
      message: document.getElementById("cf-message").value,
      category: document.getElementById("cf-category") ? document.getElementById("cf-category").value : "General"
    };

    var isValid = validateContactForm(values);
    if (!isValid) return;

    var record = {
      id: generateId("contact"),
      userId: user ? user.id : null,
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      subject: values.subject.trim(),
      message: values.message.trim(),
      category: values.category || "General",
      status: "Pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    var contacts = getContacts();
    contacts.push(record);
    var saved = saveContacts(contacts);

    if (!saved) {
      if (successAlert) {
        successAlert.className = "alert alert-error";
        successAlert.textContent = "Your message could not be saved. Local storage may be full or disabled in this browser.";
        successAlert.style.display = "block";
      }
      return;
    }

    form.reset();
    if (user) {
      nameField.value = user.name;
      emailField.value = user.email;
      if (user.phone) phoneField.value = user.phone;
    }

    if (successAlert) {
      successAlert.className = "alert alert-success";
      successAlert.textContent = "Your message has been submitted successfully. Reference ID: " + record.id;
      successAlert.style.display = "block";
      successAlert.setAttribute("tabindex", "-1");
      successAlert.focus();
    }
  });
});

function validateContactForm(values) {
  var valid = true;

  if (isBlank(values.name) || values.name.trim().length < 2) {
    setFieldError("cf-name", "Enter your full name (at least 2 characters).");
    valid = false;
  } else {
    clearFieldError("cf-name");
  }

  if (isBlank(values.email)) {
    setFieldError("cf-email", "Email address is required.");
    valid = false;
  } else if (!validateEmail(values.email)) {
    setFieldError("cf-email", "Enter a valid email address, like name@example.com.");
    valid = false;
  } else {
    clearFieldError("cf-email");
  }

  if (isBlank(values.phone)) {
    setFieldError("cf-phone", "Phone number is required.");
    valid = false;
  } else if (!validatePhone(values.phone)) {
    setFieldError("cf-phone", "Enter a valid phone number (digits, spaces, + or - only).");
    valid = false;
  } else {
    clearFieldError("cf-phone");
  }

  if (isBlank(values.subject) || values.subject.trim().length < 4) {
    setFieldError("cf-subject", "Subject must be at least 4 characters.");
    valid = false;
  } else {
    clearFieldError("cf-subject");
  }

  if (isBlank(values.message) || values.message.trim().length < 10) {
    setFieldError("cf-message", "Message must be at least 10 characters, and cannot be blank spaces only.");
    valid = false;
  } else {
    clearFieldError("cf-message");
  }

  return valid;
}
