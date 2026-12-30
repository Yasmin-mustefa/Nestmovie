
// Get form elements
const themeSelect = document.getElementById("theme");
const languageSelect = document.getElementById("language");
const preferencesForm = document.getElementById("preferences-form");

const genresForm = document.getElementById("genres-form");
const genreCheckboxes = document.querySelectorAll('input[name="genres"]');

const personalInfoForm = document.getElementById("personal-info-form");
const fullnameInput = document.getElementById("fullname");
const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");

// Apply selected theme
function applyTheme(theme) {
    document.body.classList.remove("dark-mode", "light-mode");
    document.body.classList.add(`${theme}-mode`);
}

// Load saved preferences
const savedTheme = localStorage.getItem("theme") || "dark";
const savedLanguage = localStorage.getItem("language") || "english";

applyTheme(savedTheme);
themeSelect.value = savedTheme;
languageSelect.value = savedLanguage;

// Save language and theme preferences
preferencesForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const selectedTheme = themeSelect.value;
    const selectedLanguage = languageSelect.value;

    localStorage.setItem("theme", selectedTheme);
    localStorage.setItem("language", selectedLanguage);

    applyTheme(selectedTheme);

    alert("Your preferences have been saved!");
});

// Load saved favorite genres
const savedGenres = JSON.parse(
    localStorage.getItem("favoriteGenres") || "[]"
);

genreCheckboxes.forEach(function (checkbox) {
    checkbox.checked = savedGenres.includes(checkbox.value);
});

// Save favorite genres
genresForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const selectedGenres = Array.from(
        document.querySelectorAll('input[name="genres"]:checked')
    ).map(function (checkbox) {
        return checkbox.value;
    });

    localStorage.setItem("favoriteGenres", JSON.stringify(selectedGenres));

    alert("Your favorite genres have been saved!");
});

// Load personal information
const savedProfile = JSON.parse(
    localStorage.getItem("profileInfo") ||
    localStorage.getItem("registeredUser") ||
    "{}"
);

fullnameInput.value = savedProfile.fullname || "";
usernameInput.value = savedProfile.username || "";
emailInput.value = savedProfile.email || "";

// Save personal information
personalInfoForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const profileInfo = {
        fullname: fullnameInput.value.trim(),
        username: usernameInput.value.trim(),
        email: emailInput.value.trim()
    };

    localStorage.setItem("profileInfo", JSON.stringify(profileInfo));

    alert("Your personal information has been saved!");
});


 // Profile picture functionality
const profileImageInput = document.getElementById("profile-image");
const profilePreview = document.getElementById("profile-preview");

// Load saved profile picture
const savedProfilePicture = localStorage.getItem("profilePicture");

if (savedProfilePicture) {
    profilePreview.src = savedProfilePicture;
}

// Preview and save selected picture
profileImageInput.addEventListener("change", function () {
    const file = profileImageInput.files[0];

    if (!file) {
        return;
    }

    // Check image type
    if (!["image/png", "image/jpeg"].includes(file.type)) {
        alert("Please select a PNG or JPEG image.");
        profileImageInput.value = "";
        return;
    }

    // Check image size (maximum 2 MB)
    if (file.size > 2 * 1024 * 1024) {
        alert("Please select an image smaller than 2 MB.");
        profileImageInput.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function (event) {
        profilePreview.src = event.target.result;

        // Save image in localStorage
        localStorage.setItem("profilePicture", event.target.result);

        alert("Profile picture updated successfully!");
    };

    reader.onerror = function () {
        alert("Unable to read this image. Please try another one.");
    };

    reader.readAsDataURL(file);
});
