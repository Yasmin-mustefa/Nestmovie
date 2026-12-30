
// Select the registration form and its input fields
const registerForm = document.querySelector("form");

const fullname = document.getElementById("fullname");
const username = document.getElementById("username");
const email = document.getElementById("email");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirm-password");

// Regular expressions
const usernameRegex = /^[A-Za-z0-9_]{3,20}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Display an error message below an input
function showError(input, message) {
    let error = input.parentElement.querySelector(".error-message");

    if (!error) {
        error = document.createElement("small");
        error.className = "error-message";
        input.parentElement.appendChild(error);
    }

    error.textContent = message;
    input.classList.add("invalid");
}

// Remove an error message
function clearError(input) {
    const error = input.parentElement.querySelector(".error-message");

    if (error) {
        error.remove();
    }

    input.classList.remove("invalid");
}

// Validate registration form when submitted
registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    let isValid = true;

    // Full name validation
    if (fullname.value.trim().length < 3) {
        showError(fullname, "Full name must contain at least 3 characters.");
        isValid = false;
    } else {
        clearError(fullname);
    }

    // Username validation
    if (!usernameRegex.test(username.value.trim())) {
        showError(username, "Username must be 3–20 characters and contain only letters, numbers, or underscores.");
        isValid = false;
    } else {
        clearError(username);
    }

    // Email validation
    if (!emailRegex.test(email.value.trim())) {
        showError(email, "Please enter a valid email address.");
        isValid = false;
    } else {
        clearError(email);
    }

    // Password validation
    if (!passwordRegex.test(password.value)) {
        showError(password, "Password must be at least 8 characters and contain a letter and a number.");
        isValid = false;
    } else {
        clearError(password);
    }

    // Confirm password validation
    if (confirmPassword.value !== password.value) {
        showError(confirmPassword, "Passwords do not match.");
        isValid = false;
    } else {
        clearError(confirmPassword);
    }

    // If every field is valid
    if (isValid) {
        alert("Registration form is valid!");
    }
});
