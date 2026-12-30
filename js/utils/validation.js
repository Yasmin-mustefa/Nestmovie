
// Regular expressions
export const usernameRegex = /^[A-Za-z0-9_]{3,20}$/;

export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Get error container
export function getErrorContainer(input) {
    return input.closest(".password-wrapper") || input.parentElement;
}

// Display error message
export function showError(input, message) {
    const container = getErrorContainer(input);

    let error = document.getElementById(`${input.id}-error`);

    if (!error) {
        error = document.createElement("small");
        error.id = `${input.id}-error`;
        error.className = "error-message";
        container.insertAdjacentElement("afterend", error);
    }

    error.textContent = message;
    input.classList.add("invalid");
}

// Remove error message
export function clearError(input) {
    const error = document.getElementById(`${input.id}-error`);

    if (error) {
        error.remove();
    }

    input.classList.remove("invalid");
}
