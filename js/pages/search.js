import { getAllMovies } from "../services/movieService.js";
import { createMovieCard } from "../components/movieCard.js";
import {
    addToWatchlist,
    getWatchlist,
    isInWatchlist,
    removeFromWatchlist,
    resolveCurrentUser
} from "../services/watchlistService.js";

const form = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const genreSelect = document.getElementById("genre-select");
const ratingSelect = document.getElementById("rating-select");
const yearInput = document.getElementById("year-input");
const languageSelect = document.getElementById("language-select");
const sortSelect = document.getElementById("sort-select");
const resultCount = document.getElementById("result-count");
const activeBadge = document.getElementById("active-filter-badge");
const resultsEl = document.getElementById("search-results");
const loadingEl = document.getElementById("search-loading");
const emptyEl = document.getElementById("search-empty");
const errorEl = document.getElementById("search-error");
const emptyResetBtn = document.getElementById("empty-reset-btn");
const retryBtn = document.getElementById("retry-btn");

let allMovies = [];
let savedIds = new Set();

function normalize(value) {
    return String(value || "").trim().toLowerCase();
}

function setState({ loading = false, empty = false, error = false } = {}) {
    if (loadingEl) loadingEl.hidden = !loading;
    if (emptyEl) emptyEl.hidden = !empty;
    if (errorEl) errorEl.hidden = !error;
}

function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    if (searchInput && params.get("q")) {
        searchInput.value = params.get("q");
    }

    const genreParam = normalize(params.get("genre"));
    if (genreSelect && genreParam) {
        const option = Array.from(genreSelect.options).find(
            (opt) => normalize(opt.value) === genreParam
        );
        if (option) genreSelect.value = option.value;
    }

    const langParam = normalize(params.get("language"));
    if (languageSelect && langParam) {
        const option = Array.from(languageSelect.options).find(
            (opt) => normalize(opt.value) === langParam
        );
        if (option) languageSelect.value = option.value;
    }

    if (ratingSelect && params.get("rating")) {
        ratingSelect.value = params.get("rating");
    }

    if (sortSelect && params.get("sort")) {
        sortSelect.value = params.get("sort");
    }

    return normalize(params.get("country"));
}

function filterAndSort(countryParam = "") {
    const q = normalize(searchInput?.value);
    const genre = normalize(genreSelect?.value);
    const minRating = Number(ratingSelect?.value || 0);
    const yearValue = String(yearInput?.value || "").slice(0, 4);
    const language = normalize(languageSelect?.value);
    const sort = sortSelect?.value || "rating";

    const activeCount = [q, genre, minRating > 0 ? "r" : "", yearValue, language, countryParam]
        .filter(Boolean).length;

    if (activeBadge) {
        activeBadge.hidden = activeCount === 0;
        activeBadge.textContent = `${activeCount} active`;
    }

    let list = allMovies.filter((movie) => {
        if (q) {
            const haystack = [
                movie.title,
                movie.director,
                movie.synopsis,
                ...(Array.isArray(movie.genres) ? movie.genres : []),
                ...(Array.isArray(movie.cast) ? movie.cast.map((c) => c?.name) : [])
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            if (!haystack.includes(q)) return false;
        }

        if (genre) {
            const hasGenre = Array.isArray(movie.genres) &&
                movie.genres.some((g) => normalize(g) === genre);
            if (!hasGenre) return false;
        }

        if (countryParam) {
            const countrySlug = countryParam.replace(/-/g, " ");
            const hasCountry = Array.isArray(movie.countries) &&
                movie.countries.some((c) => normalize(c) === countrySlug || normalize(c).replace(/\s+/g, "-") === countryParam);
            if (!hasCountry) return false;
        }

        if (minRating > 0 && (Number(movie.rating) || 0) < minRating) {
            return false;
        }

        if (yearValue && !String(movie.releaseDate || "").startsWith(yearValue)) {
            return false;
        }

        if (language && normalize(movie.language) !== language) {
            return false;
        }

        return true;
    });

    list = [...list].sort((a, b) => {
        switch (sort) {
            case "newest":
                return String(b.releaseDate || "").localeCompare(String(a.releaseDate || ""));
            case "oldest":
                return String(a.releaseDate || "").localeCompare(String(b.releaseDate || ""));
            case "az":
                return String(a.title || "").localeCompare(String(b.title || ""));
            case "rating":
            default:
                return (Number(b.rating) || 0) - (Number(a.rating) || 0);
        }
    });

    if (resultCount) resultCount.textContent = String(list.length);
    if (!resultsEl) return;
    resultsEl.replaceChildren();

    if (!list.length) {
        setState({ empty: true });
        return;
    }

    setState();
    list.forEach((movie) => {
        resultsEl.append(
            createMovieCard(movie, {
                showWatchlistButton: true,
                inWatchlist: savedIds.has(String(movie.id))
            })
        );
    });
}

async function load() {
    setState({ loading: true });
    try {
        const [movies, wl] = await Promise.all([
            getAllMovies(),
            getWatchlist()
        ]);
        allMovies = movies;
        savedIds = new Set(wl.map((item) => String(item.movieId)));

        if (!allMovies.length) {
            setState({ error: true });
            return;
        }

        const countryParam = applyUrlParams();
        filterAndSort(countryParam);
    } catch (err) {
        console.error("NestMovie search error:", err);
        setState({ error: true });
    }
}

form?.addEventListener("submit", (event) => {
    event.preventDefault();
    filterAndSort();
});

[searchInput, genreSelect, ratingSelect, yearInput, languageSelect, sortSelect].forEach((el) => {
    el?.addEventListener("input", () => filterAndSort());
    el?.addEventListener("change", () => filterAndSort());
});

form?.addEventListener("reset", () => {
    window.setTimeout(() => filterAndSort(), 0);
});

emptyResetBtn?.addEventListener("click", () => {
    form?.reset();
    window.history.replaceState({}, "", window.location.pathname);
    filterAndSort();
});

retryBtn?.addEventListener("click", load);

resultsEl?.addEventListener("click", async (event) => {
    const btn = event.target.closest('button[data-action="add-watchlist"], button[data-action="remove-watchlist"]');
    if (!btn) return;
    event.preventDefault();

    const user = await resolveCurrentUser();
    if (!user?.id) {
        window.location.href = `login.html?next=${encodeURIComponent(window.location.href)}`;
        return;
    }

    const movieId = btn.dataset.movieId;
    if (!movieId) return;

    const currentlySaved = await isInWatchlist(movieId);
    if (currentlySaved) {
        await removeFromWatchlist(movieId);
        savedIds.delete(String(movieId));
    } else {
        await addToWatchlist(movieId);
        savedIds.add(String(movieId));
    }

    const nextSaved = !currentlySaved;
    btn.dataset.action = nextSaved ? "remove-watchlist" : "add-watchlist";
    btn.setAttribute("aria-pressed", String(nextSaved));
    btn.textContent = nextSaved ? "♥ Saved" : "♡ Watchlist";
});

load();
