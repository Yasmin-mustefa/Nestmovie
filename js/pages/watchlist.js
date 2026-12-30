import { getAllMovies, resolveAssetUrl } from "../services/movieService.js";
import {
    POSTER_FALLBACK_DATA_URI,
    getMovieDetailsHref
} from "../components/movieCard.js";
import {
    getWatchlist,
    removeFromWatchlist,
    resolveCurrentUser,
    toggleFavorite,
    toggleWatched
} from "../services/watchlistService.js";

const gridEl = document.querySelector(".watchlist__grid");
const emptyEl = document.getElementById("watchlist-empty");
const loadingEl = document.getElementById("watchlist-loading");
const errorEl = document.getElementById("watchlist-error");
const headerCountEl = document.querySelector(".watchlist-header data");
const filterBadgeEl = document.querySelector(".watchlist-filters .filter-panel__badge");
const summaryValues = document.querySelectorAll(".watchlist-summary__grid dd data");
const filterSelect = document.getElementById("watchlist-filter");
const sortSelect = document.getElementById("watchlist-sort");
const filterForm = document.querySelector(".watchlist-filters");

let movieMap = new Map();
let savedItems = [];

function deriveYear(releaseDate) {
    const match = String(releaseDate || "").match(/^(\d{4})/);
    return match ? match[1] : "";
}

function updateSummary() {
    const total = savedItems.length;
    const watched = savedItems.filter((item) => item.watched).length;
    const unwatched = total - watched;
    const favorites = savedItems.filter((item) => item.favorite).length;

    if (headerCountEl) {
        headerCountEl.value = String(total);
        headerCountEl.textContent = String(total);
    }
    if (filterBadgeEl) {
        filterBadgeEl.textContent = `${total} saved`;
    }
    if (summaryValues[0]) {
        summaryValues[0].value = String(watched);
        summaryValues[0].textContent = String(watched);
    }
    if (summaryValues[1]) {
        summaryValues[1].value = String(unwatched);
        summaryValues[1].textContent = String(unwatched);
    }
    if (summaryValues[2]) {
        summaryValues[2].value = String(favorites);
        summaryValues[2].textContent = String(favorites);
    }
}

function createWatchlistCard(entry, movie) {
    const id = String(entry.movieId);
    const title = movie?.title || id;
    const href = getMovieDetailsHref(id);

    const article = document.createElement("article");
    article.className = "movie-card watchlist-card";
    article.dataset.movieId = id;

    const posterLink = document.createElement("a");
    posterLink.className = "movie-card__poster-link";
    posterLink.href = href;
    posterLink.setAttribute("aria-label", `View details for ${title}`);

    const img = document.createElement("img");
    img.src = resolveAssetUrl(movie?.poster) || POSTER_FALLBACK_DATA_URI;
    img.alt = `${title} poster`;
    img.loading = "lazy";
    img.addEventListener("error", () => {
        if (img.src !== POSTER_FALLBACK_DATA_URI) {
            img.src = POSTER_FALLBACK_DATA_URI;
        }
    });
    posterLink.append(img);

    const content = document.createElement("div");
    content.className = "movie-card__content";

    const heading = document.createElement("h3");
    const titleLink = document.createElement("a");
    titleLink.href = href;
    titleLink.textContent = title;
    heading.append(titleLink);

    const meta = document.createElement("p");
    const year = deriveYear(movie?.releaseDate);
    const rating = movie?.rating != null ? `⭐ ${Number(movie.rating).toFixed(1)}/10` : "";
    meta.textContent = [year, rating].filter(Boolean).join(" · ");

    const badges = document.createElement("p");
    badges.className = "watchlist-card__badges";
    if (entry.watched) {
        const b = document.createElement("span");
        b.textContent = "Watched";
        badges.append(b);
    }
    if (entry.favorite) {
        const b = document.createElement("span");
        b.textContent = "Favorite";
        badges.append(b);
    }

    const actions = document.createElement("div");
    actions.className = "movie-card__actions watchlist-card__actions";

    const watchedBtn = document.createElement("button");
    watchedBtn.type = "button";
    watchedBtn.dataset.action = "toggle-watched";
    watchedBtn.dataset.movieId = id;
    watchedBtn.setAttribute("aria-pressed", String(Boolean(entry.watched)));
    watchedBtn.textContent = entry.watched ? "Mark unwatched" : "Mark watched";

    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.dataset.action = "toggle-favorite";
    favBtn.dataset.movieId = id;
    favBtn.setAttribute("aria-pressed", String(Boolean(entry.favorite)));
    favBtn.textContent = entry.favorite ? "Unfavorite" : "Favorite";

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.dataset.action = "remove";
    removeBtn.dataset.movieId = id;
    removeBtn.textContent = "Remove";

    actions.append(watchedBtn, favBtn, removeBtn);
    content.append(heading, meta);
    if (badges.childElementCount > 0) content.append(badges);
    content.append(actions);
    article.append(posterLink, content);
    return article;
}

function render() {
    updateSummary();
    if (!gridEl) return;

    const filter = filterSelect?.value || "all";
    const sort = sortSelect?.value || "newest";

    let list = savedItems.filter((item) => {
        if (filter === "watched") return Boolean(item.watched);
        if (filter === "unwatched") return !item.watched;
        if (filter === "favorites") return Boolean(item.favorite);
        return true;
    });

    list = [...list].sort((a, b) => {
        const movieA = movieMap.get(String(a.movieId));
        const movieB = movieMap.get(String(b.movieId));
        switch (sort) {
            case "oldest":
                return String(a.addedAt || "").localeCompare(String(b.addedAt || ""));
            case "az":
                return String(movieA?.title || a.movieId).localeCompare(String(movieB?.title || b.movieId));
            case "rating":
                return (Number(movieB?.rating) || 0) - (Number(movieA?.rating) || 0);
            case "newest":
            default:
                return String(b.addedAt || "").localeCompare(String(a.addedAt || ""));
        }
    });

    gridEl.replaceChildren();
    if (!list.length) {
        if (emptyEl) emptyEl.hidden = false;
        return;
    }

    if (emptyEl) emptyEl.hidden = true;
    list.forEach((entry) => {
        gridEl.append(createWatchlistCard(entry, movieMap.get(String(entry.movieId))));
    });
}

async function init() {
    const user = await resolveCurrentUser();
    if (!user?.id) {
        
        document.querySelectorAll(".watchlist-card[data-movie-id]").forEach((card) => {
            const id = card.dataset.movieId;
            const titleEl = card.querySelector("h3");
            if (titleEl && !titleEl.querySelector("a")) {
                const a = document.createElement("a");
                a.href = getMovieDetailsHref(id);
                a.textContent = titleEl.textContent;
                titleEl.replaceChildren(a);
            }
        });
        return;
    }

    if (loadingEl) loadingEl.hidden = false;
    try {
        const [movies, list] = await Promise.all([
            getAllMovies(),
            getWatchlist(user.id)
        ]);
        movieMap = new Map(movies.map((m) => [String(m.id), m]));
        savedItems = list;
        if (loadingEl) loadingEl.hidden = true;
        render();
    } catch (error) {
        console.error("NestMovie watchlist load error:", error);
        if (loadingEl) loadingEl.hidden = true;
        if (errorEl) errorEl.hidden = false;
    }
}

gridEl?.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-action][data-movie-id]");
    if (!btn) return;

    const user = await resolveCurrentUser();
    if (!user?.id) {
        window.location.href = `login.html?next=${encodeURIComponent(window.location.href)}`;
        return;
    }

    const { action, movieId } = btn.dataset;
    if (action === "toggle-watched") {
        await toggleWatched(movieId, user.id);
    } else if (action === "toggle-favorite") {
        await toggleFavorite(movieId, user.id);
    } else if (action === "remove") {
        await removeFromWatchlist(movieId, user.id);
    }

    savedItems = await getWatchlist(user.id);
    render();
});

filterSelect?.addEventListener("change", render);
sortSelect?.addEventListener("change", render);
filterForm?.addEventListener("reset", () => window.setTimeout(render, 0));

init();
