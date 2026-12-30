
import {
    emailRegex,
    showError,
    clearError
} from "../utils/validation.js";

// Select the login form and input fields
const loginForm = document.querySelector("form");

const email = document.getElementById("email");
const password = document.getElementById("password");

// Validate the login form
loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    let isValid = true;

    // Check email
    if (!emailRegex.test(email.value.trim())) {
        showError(email, "Please enter a valid email address.");
        isValid = false;
    } else {
        clearError(email);
    }

    // Check password
    if (password.value.length < 8) {
        showError(password, "Password must contain at least 8 characters.");
        isValid = false;
    } else {
        clearError(password);
    }

    // If all fields are valid
    if (isValid) {
        try {
            const savedUser = localStorage.getItem("registeredUser");

            if (!savedUser) {
                showError(
                    email,
                    "No registered account found. Please register first."
                );
                return;
            }

            const user = JSON.parse(savedUser);

            if (
                email.value.trim() === user.email &&
                password.value === user.password
            ) {
                const loggedInUser = {
                    fullname: user.fullname,
                    username: user.username,
                    email: user.email
                };

                localStorage.setItem(
                    "loggedInUser",
                    JSON.stringify(loggedInUser)
                );

                alert("Login successful!");
            } else {
                showError(email, "Incorrect email or password.");
            }

        } catch (error) {
            console.error("Login error:", error);
            alert("Something went wrong. Please try again.");
        }
    }
});

// Password visibility toggle
const togglePassword = document.getElementById("toggle-password");

togglePassword.addEventListener("click", function () {
    if (password.type === "password") {
        password.type = "text";
        togglePassword.textContent = "🙈";
        togglePassword.setAttribute("aria-label", "Hide password");
        togglePassword.setAttribute("title", "Hide password");
    } else {
        password.type = "password";
        togglePassword.textContent = "👁️";
        togglePassword.setAttribute("aria-label", "Show password");
        togglePassword.setAttribute("title", "Show password");
    }
});
