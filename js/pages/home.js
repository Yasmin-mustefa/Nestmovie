import {
    getAllMovies,
    getFeatured,
    getNewReleases,
    getTrending,
    resolveAssetUrl
} from "../services/movieService.js";
import {
    POSTER_FALLBACK_DATA_URI,
    createMovieCard,
    getMovieDetailsHref
} from "../components/movieCard.js";
import {
    addToWatchlist,
    getWatchlist,
    isInWatchlist,
    removeFromWatchlist,
    resolveCurrentUser
} from "../services/watchlistService.js";

function deriveYear(releaseDate) {
    const match = String(releaseDate || "").match(/^(\d{4})/);
    return match ? match[1] : "";
}

function renderFeatured(movie) {
    const section = document.querySelector(".featured");
    if (!section || !movie) return;

    const titleEl = section.querySelector(".featured__title");
    const metaEl = section.querySelector(".featured__meta");
    const descEl = section.querySelector(".featured__description");
    const buttonEl = section.querySelector(".featured__button");
    const posterImg = section.querySelector(".featured__poster img");

    if (titleEl) titleEl.textContent = movie.title || "Featured Movie";

    if (metaEl) {
        metaEl.replaceChildren();
        const year = deriveYear(movie.releaseDate);
const rating = Number.isFinite(Number(movie.rating))
    ? `Rating: ${Number(movie.rating).toFixed(1)}/10`
    : "";        const genres = Array.isArray(movie.genres) ? movie.genres.slice(0, 2).join(" / ") : "";
        [year, rating, genres].filter(Boolean).forEach((text) => {
            const span = document.createElement("span");
            span.textContent = text;
            metaEl.append(span);
        });
    }

    if (descEl) descEl.textContent = movie.synopsis || "";
    if (buttonEl) buttonEl.href = getMovieDetailsHref(movie.id);

    if (posterImg) {
        posterImg.src = resolveAssetUrl(movie.poster) || POSTER_FALLBACK_DATA_URI;
        posterImg.alt = `${movie.title || "Featured movie"} poster`;
        posterImg.addEventListener("error", () => {
            if (posterImg.src !== POSTER_FALLBACK_DATA_URI) {
                posterImg.src = POSTER_FALLBACK_DATA_URI;
            }
        }, { once: true });
    }
}

function renderGrid(container, movies, savedIds) {
    if (!container) return;
    container.replaceChildren();

    movies.forEach((movie) => {
        container.append(
            createMovieCard(movie, {
                showWatchlistButton: true,
                inWatchlist: savedIds.has(String(movie.id))
            })
        );
    });
}

function attachWatchlistDelegation() {
    document.querySelector("main")?.addEventListener("click", async (event) => {
        const btn = event.target.closest('button[data-action="add-watchlist"], button[data-action="remove-watchlist"]');
        if (!btn) return;

        event.preventDefault();
        const user = await resolveCurrentUser();
        if (!user?.id) {
            const next = encodeURIComponent(window.location.href);
            window.location.href = `login.html?next=${next}`;
            return;
        }

        const movieId = btn.dataset.movieId;
        if (!movieId) return;

        const currentlySaved = await isInWatchlist(movieId);
        if (currentlySaved) {
            await removeFromWatchlist(movieId);
        } else {
            await addToWatchlist(movieId);
        }

        const updatedSaved = !currentlySaved;
        document.querySelectorAll(`button[data-movie-id="${CSS.escape(movieId)}"]`).forEach((el) => {
            el.dataset.action = updatedSaved ? "remove-watchlist" : "add-watchlist";
            el.setAttribute("aria-pressed", String(updatedSaved));
            el.textContent = updatedSaved ? "♥ Saved" : "♡ Watchlist";
        });
    });
}

async function init() {
    const allMovies = await getAllMovies();
    if (!allMovies.length) return;

    const [featuredList, trendingList, newReleases, watchlist] = await Promise.all([
        getFeatured(),
        getTrending(),
        getNewReleases(8),
        getWatchlist()
    ]);

    const savedIds = new Set(watchlist.map((item) => String(item.movieId)));

    
    const featuredMovie =
        featuredList.find((m) => m.slug === "interstellar") ||
        featuredList[0] ||
        allMovies[0];
    renderFeatured(featuredMovie);

    
    renderGrid(document.getElementById("new-movies-grid"), newReleases, savedIds);

    
    const popularMovies = trendingList.length >= 6 ? trendingList : allMovies.slice(0, 18);
    renderGrid(document.getElementById("popular-movies-grid"), popularMovies, savedIds);

    
    const topRated = [...allMovies]
        .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
        .slice(0, 8);
    renderGrid(document.getElementById("top-rated-grid"), topRated, savedIds);

    attachWatchlistDelegation();
}

init().catch((error) => {
    console.error("NestMovie Discover page failed:", error);
});
