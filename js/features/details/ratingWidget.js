import { getUserRating, rateMovie } from "../../services/ratingService.js";

export async function renderRatingWidget({
    movieId,
    containerEl,
    statusEl,
    user
}) {
    if (!containerEl) return;

    containerEl.replaceChildren();
    let currentValue = 0;
    let hoveredValue = 0;

    if (user?.id) {
        const saved = await getUserRating(movieId, user.id);
        if (saved?.value) {
            currentValue = Number(saved.value);
        }
    }

    const stars = [];

    const paintStars = (activeCount) => {
        stars.forEach((btn, idx) => {
            const starNumber = idx + 1;
            const filled = starNumber <= activeCount;
            btn.classList.toggle("is-filled", filled);
            btn.setAttribute("aria-pressed", String(starNumber <= currentValue));
            btn.textContent = filled ? "★" : "☆";
        });
    };

    const updateStatus = (text) => {
        if (statusEl) {
            statusEl.textContent = text;
        }
    };

    for (let value = 1; value <= 5; value += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rating-star";
        button.dataset.value = String(value);
        button.setAttribute("aria-label", `Rate ${value} out of 5 stars`);
        button.setAttribute("aria-pressed", "false");
        button.textContent = "☆";

        button.addEventListener("mouseenter", () => {
            hoveredValue = value;
            paintStars(hoveredValue);
        });

        button.addEventListener("focus", () => {
            hoveredValue = value;
            paintStars(hoveredValue);
        });

        button.addEventListener("mouseleave", () => {
            hoveredValue = 0;
            paintStars(currentValue);
        });

        button.addEventListener("blur", () => {
            hoveredValue = 0;
            paintStars(currentValue);
        });

        button.addEventListener("click", async () => {
            if (!user?.id) {
                const next = encodeURIComponent(window.location.href);
                window.location.href = `login.html?next=${next}`;
                return;
            }

            const saved = await rateMovie(movieId, value, user.id);
            if (saved) {
                currentValue = saved.value;
                paintStars(currentValue);
                updateStatus(`Your rating: ${currentValue}/5 stars (saved)`);
            } else {
                updateStatus("Could not save rating.");
            }
        });

        stars.push(button);
        containerEl.append(button);
    }

    paintStars(currentValue);

    if (!user?.id) {
        updateStatus("Sign in to save your rating.");
    } else if (currentValue > 0) {
        updateStatus(`Your rating: ${currentValue}/5 stars`);
    } else {
        updateStatus("Select 1 to 5 stars.");
    }
}
