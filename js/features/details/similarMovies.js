function deriveYear(releaseDate) {
    if (!releaseDate) return "";
    const match = String(releaseDate).match(/^(\d{4})/);
    return match ? match[1] : "";
}

export function getSimilarMovies(currentMovie, allMovies, limit = 5) {
    if (!currentMovie || !Array.isArray(allMovies)) return [];

    const currentGenres = new Set(
        Array.isArray(currentMovie.genres) ? currentMovie.genres : []
    );
    const currentLanguage = String(currentMovie.language || "").toLowerCase();
    const currentRating = Number(currentMovie.rating) || 0;

    return allMovies
        .filter((movie) => movie && String(movie.id) !== String(currentMovie.id))
        .map((movie) => {
            const genres = Array.isArray(movie.genres) ? movie.genres : [];
            const sharedGenres = genres.filter((genre) => currentGenres.has(genre)).length;
            const sameLanguage =
                Boolean(currentLanguage) &&
                String(movie.language || "").toLowerCase() === currentLanguage
                    ? 1
                    : 0;
            const rating = Number(movie.rating) || 0;
            const ratingDiff = Math.abs(rating - currentRating);

            return { movie, sharedGenres, sameLanguage, rating, ratingDiff };
        })
        .sort((a, b) => {
            if (b.sharedGenres !== a.sharedGenres) return b.sharedGenres - a.sharedGenres;
            if (b.sameLanguage !== a.sameLanguage) return b.sameLanguage - a.sameLanguage;
            if (a.ratingDiff !== b.ratingDiff) return a.ratingDiff - b.ratingDiff;
            return b.rating - a.rating;
        })
        .slice(0, limit)
        .map((item) => item.movie);
}

function buildFallbackCard(movie, resolveAsset) {
    const link = document.createElement("a");
    link.className = "similar-card";
    link.href = `movie.html?id=${encodeURIComponent(movie.id)}`;

    const img = document.createElement("img");
    img.src = resolveAsset(movie.poster);
    img.alt = `${movie.title || "Movie"} poster`;
    img.loading = "lazy";
    img.addEventListener("error", () => {
        img.style.visibility = "hidden";
    }, { once: true });

    const details = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = movie.title || "Untitled";

    const meta = document.createElement("span");
    const year = deriveYear(movie.releaseDate);
    const ratingText = movie.rating != null ? `★ ${Number(movie.rating).toFixed(1)}` : "";
    meta.textContent = [year, ratingText].filter(Boolean).join(" · ");

    details.append(title, meta);
    link.append(img, details);
    return link;
}

export function renderSimilarMovies({
    currentMovie,
    allMovies,
    containerEl,
    resolveAsset,
    movieCard
}) {
    if (!containerEl) return;

    containerEl.replaceChildren();
    const recommendations = getSimilarMovies(currentMovie, allMovies, 5);

    if (!recommendations.length) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "No similar movies found.";
        containerEl.append(empty);
        return;
    }

    const cardFactory =
        movieCard?.createMovieCard ||
        movieCard?.renderMovieCard ||
        (typeof movieCard?.default === "function" ? movieCard.default : null);

    recommendations.forEach((movie) => {
        if (cardFactory) {
            try {
                const card = cardFactory(movie, {
                    variant: "compact",
                    showWatchlistButton: false,
                    showHoverPreview: false
                });
                if (card instanceof Node) {
                    containerEl.append(card);
                    return;
                }
            } catch {
                // Fall back to .similar-card link below.
            }
        }

        containerEl.append(buildFallbackCard(movie, resolveAsset));
    });
}
