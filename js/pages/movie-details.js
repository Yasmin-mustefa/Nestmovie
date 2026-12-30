/* =========================================================
   NestMovie — Movie Details Page Controller (ES Module)
   File: js/pages/movie-details.js
   ========================================================= */

import { loadDetailsDeps } from "../features/details/deps.js";
import { setupTrailer } from "../features/details/trailerModal.js";
import { renderGallery } from "../features/details/gallery.js";
import { renderRatingWidget } from "../features/details/ratingWidget.js";
import { renderSimilarMovies } from "../features/details/similarMovies.js";
import {
    BACKDROP_FALLBACK_DATA_URI,
    POSTER_FALLBACK_DATA_URI
} from "../components/movieCard.js";

const $ = (selector) => document.querySelector(selector);

const elements = {
    backdrop: $("#movie-backdrop"),
    notFoundPanel: $("#not-found-panel"),
    notFoundMessage: $("#not-found-message"),
    movieContent: $("#movie-content"),
    poster: $("#movie-poster"),
    title: $("#movie-title"),
    genres: $("#movie-genres"),
    facts: $("#quick-facts"),
    rating: $("#movie-rating"),
    ratingStars: $("#rating-stars"),
    ratingStatus: $("#rating-status"),
    synopsis: $("#movie-synopsis"),
    information: $("#movie-information"),
    cast: $("#cast-list"),
    gallery: $("#movie-gallery"),
    galleryDialog: $("#gallery-dialog"),
    trailerPreview: $("#trailer-preview"),
    youtubeLink: $("#watch-on-youtube"),
    openTrailerBtn: $("#open-trailer"),
    openTheaterBtn: $("#open-theater"),
    trailerDialog: $("#trailer-dialog"),
    watchlistBtn: $("#watchlist-button"),
    shareBtn: $("#share-movie"),
    similar: $("#similar-movies")
};

function safeText(value, fallback = "Not available") {
    if (value === undefined || value === null || value === "") {
        return fallback;
    }
    return String(value);
}

function deriveYear(releaseDate) {
    if (!releaseDate) return "";
    const match = String(releaseDate).match(/^(\d{4})/);
    return match ? match[1] : "";
}

function formatRuntime(minutes) {
    const num = Number(minutes);
    if (!Number.isFinite(num) || num <= 0) return "";
    const hrs = Math.floor(num / 60);
    const mins = num % 60;
    if (hrs === 0) return `${mins} min`;
    return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

function formatCountries(movie) {
    if (Array.isArray(movie?.countries) && movie.countries.length) {
        return movie.countries.filter(Boolean).join(", ");
    }
    return movie?.country ? String(movie.country) : "";
}

function getInitials(name) {
    const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function showNotFound(message) {
    document.title = "Movie not found | NestMovie";
    if (elements.movieContent) elements.movieContent.hidden = true;
    if (elements.notFoundPanel) elements.notFoundPanel.hidden = false;
    if (elements.notFoundMessage && message) {
        elements.notFoundMessage.textContent = message;
    }
    if (elements.backdrop) {
        elements.backdrop.style.backgroundImage = "none";
    }
}

function createInfoItem(label, value) {
    const wrapper = document.createElement("div");
    wrapper.className = "info-item";

    const dt = document.createElement("dt");
    dt.textContent = label;

    const dd = document.createElement("dd");
    dd.textContent = safeText(value);

    wrapper.append(dt, dd);
    return wrapper;
}

function renderCast(cast, resolveAsset) {
    if (!elements.cast) return;
    elements.cast.replaceChildren();

    const list = Array.isArray(cast) ? cast : [];
    if (!list.length) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "Cast information is not available yet.";
        elements.cast.append(empty);
        return;
    }

    list.forEach((person) => {
        const card = document.createElement("article");
        card.className = "cast-card";

        const avatar = document.createElement("div");
        avatar.className = "cast-avatar";
        avatar.setAttribute("aria-hidden", "true");

        const photoSrc = resolveAsset(person?.photo || "");
        if (photoSrc) {
            const img = document.createElement("img");
            img.src = photoSrc;
            img.alt = person?.name ? `Portrait of ${person.name}` : "Cast member";
            img.loading = "lazy";
            img.addEventListener("error", () => {
                avatar.replaceChildren();
                avatar.textContent = getInitials(person?.name);
            });
            avatar.append(img);
        } else {
            avatar.textContent = getInitials(person?.name);
        }

        const meta = document.createElement("div");
        meta.className = "cast-meta";

        const name = document.createElement("strong");
        name.textContent = safeText(person?.name);

        const character = document.createElement("span");
        character.textContent = safeText(person?.character || person?.role, "");

        meta.append(name, character);
        card.append(avatar, meta);
        elements.cast.append(card);
    });
}

async function setupWatchlistButton(movie, watchlistService, user) {
    const btn = elements.watchlistBtn;
    if (!btn) return;

    if (!watchlistService) {
        btn.hidden = true;
        return;
    }

    btn.hidden = false;
    const movieId = String(movie.id);

    const updateLabel = async () => {
        let saved = false;
        try {
            saved = Boolean(await watchlistService.isInWatchlist(movieId));
        } catch {
            saved = false;
        }
        btn.classList.toggle("button-in-watchlist", saved);
        btn.classList.toggle("button-primary", !saved);
        btn.setAttribute("aria-pressed", String(saved));
        btn.textContent = saved ? "♥ In watchlist" : "♡ Add to watchlist";
        return saved;
    };

    await updateLabel();

    btn.addEventListener("click", async () => {
        if (!user?.id) {
            const next = encodeURIComponent(window.location.href);
            window.location.href = `login.html?next=${next}`;
            return;
        }

        try {
            const currentlySaved = Boolean(await watchlistService.isInWatchlist(movieId));
            if (currentlySaved) {
                await watchlistService.removeFromWatchlist(movieId);
            } else {
                await watchlistService.addToWatchlist(movieId);
            }
            await updateLabel();
        } catch (error) {
            console.error("NestMovie watchlist toggle failed:", error);
        }
    });
}

function setupShareButton(movie) {
    const btn = elements.shareBtn;
    if (!btn) return;

    btn.addEventListener("click", async () => {
        const shareData = {
            title: `${movie.title} | NestMovie`,
            text: `Check out ${movie.title} on NestMovie`,
            url: window.location.href
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
                return;
            } catch (error) {
                if (error?.name === "AbortError") return;
            }
        }

        try {
            await navigator.clipboard.writeText(window.location.href);
            btn.textContent = "✓ Link copied";
            window.setTimeout(() => {
                btn.textContent = "↗ Share movie";
            }, 2200);
        } catch {
            btn.textContent = "Copy unavailable";
        }
    });
}

function renderMovie(movie, allMovies, deps, user) {
    const { resolveAsset, watchlistService, movieCard } = deps;
    const title = safeText(movie.title, "Untitled movie");
    const year = deriveYear(movie.releaseDate);
    const runtimeLabel = formatRuntime(movie.runtime);
    const countriesLabel = formatCountries(movie);
    const posterSrc = resolveAsset(movie.poster);
    const backdropSrc = resolveAsset(movie.backdrop);

    document.title = `${title} | NestMovie`;
    if (elements.notFoundPanel) elements.notFoundPanel.hidden = true;
    if (elements.movieContent) elements.movieContent.hidden = false;

    if (elements.backdrop) {
        elements.backdrop.style.backgroundImage = backdropSrc
            ? `url("${backdropSrc}"), url("${BACKDROP_FALLBACK_DATA_URI}")`
            : `url("${BACKDROP_FALLBACK_DATA_URI}")`;
    }

    if (elements.poster) {
        elements.poster.src = posterSrc || POSTER_FALLBACK_DATA_URI;
        elements.poster.alt = `${title} poster`;
        elements.poster.onerror = () => {
            if (elements.poster.src !== POSTER_FALLBACK_DATA_URI) {
                elements.poster.src = POSTER_FALLBACK_DATA_URI;
            }
        };
    }

    if (elements.title) {
        elements.title.textContent = title;
    }

    if (elements.genres) {
        elements.genres.replaceChildren();
        (Array.isArray(movie.genres) ? movie.genres : []).forEach((genre) => {
            const chip = document.createElement("span");
            chip.className = "genre-chip";
            chip.textContent = genre;
            elements.genres.append(chip);
        });
    }

    if (elements.facts) {
        elements.facts.replaceChildren();
        [year, runtimeLabel, countriesLabel, movie.language]
            .filter(Boolean)
            .forEach((value) => {
                const span = document.createElement("span");
                span.textContent = value;
                elements.facts.append(span);
            });
    }

    if (elements.rating) {
        const numericRating = Number(movie.rating);
        elements.rating.textContent = Number.isFinite(numericRating)
            ? `${numericRating.toFixed(1)}/10`
            : "—";
    }

    if (elements.synopsis) {
        elements.synopsis.textContent = safeText(movie.synopsis);
    }

    if (elements.information) {
        elements.information.replaceChildren();
        [
            ["Director", movie.director],
            ["Release date", movie.releaseDate],
            ["Runtime", runtimeLabel],
            ["Country", countriesLabel],
            ["Language", movie.language],
            ["Genres", Array.isArray(movie.genres) ? movie.genres.join(", ") : ""]
        ].forEach(([label, value]) => {
            elements.information.append(createInfoItem(label, value));
        });
    }

    renderCast(movie.cast, resolveAsset);

    renderGallery({
        movie,
        containerEl: elements.gallery,
        dialogEl: elements.galleryDialog,
        resolveAsset
    });

    setupTrailer({
        movie,
        previewEl: elements.trailerPreview,
        youtubeLinkEl: elements.youtubeLink,
        openButtons: [elements.openTrailerBtn, elements.openTheaterBtn],
        dialogEl: elements.trailerDialog
    });

    renderRatingWidget({
        movieId: movie.id,
        containerEl: elements.ratingStars,
        statusEl: elements.ratingStatus,
        user
    });

    setupWatchlistButton(movie, watchlistService, user);
    setupShareButton(movie);

    renderSimilarMovies({
        currentMovie: movie,
        allMovies,
        containerEl: elements.similar,
        resolveAsset,
        movieCard
    });
}

async function init() {
    const params = new URLSearchParams(window.location.search);
    const requestedId = (params.get("id") || "").trim();

    if (!requestedId) {
        showNotFound("No movie ID was provided in the URL. Return to Discover and select a movie.");
        return;
    }

    const deps = await loadDetailsDeps();
    const [allMovies, user] = await Promise.all([
        deps.getAllMovies(),
        deps.getCurrentUser()
    ]);

    if (!allMovies.length) {
        showNotFound("Could not load movie data. Make sure you opened the site through a local server.");
        return;
    }

    const movie = await deps.getMovieById(requestedId, allMovies);
    if (!movie) {
        showNotFound(`We could not find a movie with ID "${requestedId}".`);
        return;
    }

    renderMovie(movie, allMovies, deps, user);
}

init().catch((error) => {
    console.error("NestMovie details page failed to initialize:", error);
    showNotFound("Something went wrong while loading this movie.");
});
