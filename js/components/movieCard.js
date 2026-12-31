
import { resolveAssetUrl } from "../services/movieService.js";

export const POSTER_FALLBACK_DATA_URI =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" role="img" aria-label="No poster">
            <rect width="400" height="600" fill="#171e2b"/>
            <rect x="24" y="24" width="352" height="552" rx="14" fill="none" stroke="#293449" stroke-width="2" stroke-dasharray="8 8"/>
            <text x="200" y="285" text-anchor="middle" fill="#f5c518" font-family="Arial, sans-serif" font-size="28" font-weight="800" letter-spacing="4">NESTMOVIE</text>
            <text x="200" y="325" text-anchor="middle" fill="#94a3b8" font-family="Arial, sans-serif" font-size="16">Poster unavailable</text>
        </svg>`
    );

export const BACKDROP_FALLBACK_DATA_URI =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" role="img" aria-label="No backdrop">
            <defs>
                <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#171e2b"/>
                    <stop offset="100%" stop-color="#0b0e14"/>
                </linearGradient>
            </defs>
            <rect width="1280" height="720" fill="url(#bg)"/>
        </svg>`
    );

function deriveYear(releaseDate) {
    const match = String(releaseDate || "").match(/^(\d{4})/);
    return match ? match[1] : "";
}

export function getMovieDetailsHref(movieId) {
    const inPagesDir = /\/pages\/[^/]*$/.test(window.location.pathname);
    const prefix = inPagesDir ? "" : "pages/";

    return `${prefix}movie.html?id=${encodeURIComponent(String(movieId || ""))}`;
}

export function createMovieCard(movie, options = {}) {
    const {
        showWatchlistButton = false,
        inWatchlist = false
    } = options;

    const id = String(movie?.id || "");
    const titleText = String(movie?.title || "Untitled movie");
    const year = deriveYear(movie?.releaseDate);

    const genres = Array.isArray(movie?.genres)
        ? movie.genres.slice(0, 3).join(" / ")
        : "";

    const ratingNum = Number(movie?.rating);
    const ratingLabel = Number.isFinite(ratingNum)
        ? `Rating: ${ratingNum.toFixed(1)}/10`
        : "Rating unavailable";

    const href = getMovieDetailsHref(id);

    const article = document.createElement("article");
    article.className = "movie-card";
    article.dataset.movieId = id;

    const posterLink = document.createElement("a");
    posterLink.className = "movie-card__poster-link";
    posterLink.href = href;
    posterLink.setAttribute("aria-label", `View details for ${titleText}`);

    const img = document.createElement("img");
    const resolvedPoster = resolveAssetUrl(movie?.poster);

    img.src = resolvedPoster || POSTER_FALLBACK_DATA_URI;
    img.alt = `${titleText} movie poster`;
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
    titleLink.textContent = titleText;
    heading.append(titleLink);

    const meta = document.createElement("p");
    meta.textContent = [year, genres].filter(Boolean).join(" | ");

    const rating = document.createElement("span");
    rating.textContent = ratingLabel;

    const viewLink = document.createElement("a");
    viewLink.className = "movie-card__view-link";
    viewLink.href = href;
    viewLink.textContent = "View Movie";

    content.append(heading, meta, rating, viewLink);

    if (showWatchlistButton) {
        const wlBtn = document.createElement("button");

        wlBtn.type = "button";
        wlBtn.className = "movie-card__watchlist-btn";
        wlBtn.dataset.action = inWatchlist
            ? "remove-watchlist"
            : "add-watchlist";

        wlBtn.dataset.movieId = id;
        wlBtn.setAttribute("aria-pressed", String(inWatchlist));
        wlBtn.textContent = inWatchlist ? "Saved" : "Add to Watchlist";

        content.append(wlBtn);
    }

    article.append(posterLink, content);

    return article;
}

export default createMovieCard;
