
import {
    usernameRegex,
    emailRegex,
    passwordRegex,
    showError,
    clearError
} from "../utils/validation.js";

// Registration form and input fields
const registerForm = document.querySelector("form");

const fullname = document.getElementById("fullname");
const username = document.getElementById("username");
const email = document.getElementById("email");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirm-password");

// Registration form validation
registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    let isValid = true;

    if (fullname.value.trim().length < 3) {
        showError(fullname, "Full name must contain at least 3 characters.");
        isValid = false;
    } else {
        clearError(fullname);
    }

    if (!usernameRegex.test(username.value.trim())) {
        showError(
            username,
            "Username must be 3–20 characters and contain only letters, numbers, or underscores."
        );
        isValid = false;
    } else {
        clearError(username);
    }

    if (!emailRegex.test(email.value.trim())) {
        showError(email, "Please enter a valid email address.");
        isValid = false;
    } else {
        clearError(email);
    }

    if (!passwordRegex.test(password.value)) {
        showError(
            password,
            "Password must be at least 8 characters and contain a letter and a number."
        );
        isValid = false;
    } else {
        clearError(password);
    }

    if (confirmPassword.value !== password.value) {
        showError(confirmPassword, "Passwords do not match.");
        isValid = false;
    } else {
        clearError(confirmPassword);
    }

    if (isValid) {
        const user = {
            fullname: fullname.value.trim(),
            username: username.value.trim(),
            email: email.value.trim(),
            password: password.value,
            favoriteGenres: Array.from(
                document.querySelectorAll('input[name="genres"]:checked')
            ).map(genre => genre.value)
        };

        localStorage.setItem("registeredUser", JSON.stringify(user));

        alert("Registration successful!");
    }
});

// Password visibility toggles
const togglePassword = document.getElementById("toggle-password");
const toggleConfirmPassword = document.getElementById(
    "toggle-confirm-password"
);

function setupPasswordToggle(input, button) {
    button.addEventListener("click", function () {
        if (input.type === "password") {
            input.type = "text";
            button.textContent = "🙈";
            button.setAttribute("aria-label", "Hide password");
            button.setAttribute("title", "Hide password");
        } else {
            input.type = "password";
            button.textContent = "👁️";
            button.setAttribute("aria-label", "Show password");
            button.setAttribute("title", "Show password");
        }
    });
}

setupPasswordToggle(password, togglePassword);
setupPasswordToggle(confirmPassword, toggleConfirmPassword);
