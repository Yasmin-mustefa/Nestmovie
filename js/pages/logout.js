
// Select the logout button
const logoutButton = document.getElementById("logout-button");

// Handle logout
logoutButton.addEventListener("click", function () {

    // Remove only the logged-in user's session
    localStorage.removeItem("loggedInUser");

    // Show confirmation
    alert("You have successfully logged out!");

    // Redirect to login page
    window.location.href = "login.html";
});
