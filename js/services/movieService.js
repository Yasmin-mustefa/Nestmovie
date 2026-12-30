/* =========================================================
   NestMovie — Movie Service (Shared Catalog Access)
   Public API (per docs/data-contract.md):
   - getAllMovies()
   - getMovieById(id)
   - getTrending()
   - getFeatured()
   - getByGenre(genre)
   - getAllGenres()
   - getAllLanguages()
   ========================================================= */

const FIXED_GENRES = [
    "Action",
    "Adventure",
    "Animation",
    "Comedy",
    "Crime",
    "Documentary",
    "Drama",
    "Fantasy",
    "Horror",
    "Mystery",
    "Romance",
    "Sci-Fi",
    "Thriller"
];

const FIXED_LANGUAGES = [
    "English",
    "Amharic",
    "Spanish",
    "French",
    "Hindi",
    "Korean",
    "Japanese"
];

let cachedMovies = null;
let loadPromise = null;

function resolveDataUrl(relativeFromRoot) {
    // Resolves reliably whether called from /index.html or /pages/*.html
    return new URL(`../../${relativeFromRoot}`, import.meta.url).href;
}

async function fetchCatalog(relativeFromRoot) {
    try {
        const response = await fetch(resolveDataUrl(relativeFromRoot));
        if (!response.ok) return null;

        const payload = await response.json();
        const list = Array.isArray(payload)
            ? payload
            : Array.isArray(payload?.movies)
                ? payload.movies
                : Array.isArray(payload?.data)
                    ? payload.data
                    : null;

        return list && list.length > 0 ? list : null;
    } catch {
        return null;
    }
}

function normalizeSlug(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function resolveAssetUrl(path) {
    if (!path) return "";
    const value = String(path).trim();
    if (
        value.startsWith("http://") ||
        value.startsWith("https://") ||
        value.startsWith("data:") ||
        value.startsWith("/") ||
        value.startsWith("../")
    ) {
        return value;
    }
    const clean = value.replace(/^\.?\//, "");
    const inPagesDir = /\/pages\/[^/]*$/.test(window.location.pathname);
    return inPagesDir ? `../${clean}` : clean;
}

export async function getAllMovies({ forceRefresh = false } = {}) {
    if (!forceRefresh && Array.isArray(cachedMovies) && cachedMovies.length > 0) {
        return cachedMovies;
    }

    if (!forceRefresh && loadPromise) {
        return loadPromise;
    }

    loadPromise = (async () => {
        const primary = await fetchCatalog("data/movies.json");
        if (primary) {
            cachedMovies = primary;
            return cachedMovies;
        }

        const fallback = await fetchCatalog("data/p5-movies.json");
        if (fallback) {
            cachedMovies = fallback;
            return cachedMovies;
        }

        cachedMovies = [];
        return cachedMovies;
    })();

    try {
        return await loadPromise;
    } finally {
        loadPromise = null;
    }
}

/**
 * Find a movie by canonical id (e.g. "m001") OR legacy slug
 * (e.g. "inception", "grand-budapest-hotel") so links never break.
 */
export async function getMovieById(id) {
    const raw = String(id || "").trim();
    if (!raw) return null;

    const movies = await getAllMovies();
    const lower = raw.toLowerCase();
    const slugQuery = normalizeSlug(raw);

    return (
        movies.find((m) => String(m?.id || "").toLowerCase() === lower) ||
        movies.find((m) => normalizeSlug(m?.slug) === slugQuery) ||
        movies.find((m) => Array.isArray(m?.aliases) && m.aliases.some((a) => normalizeSlug(a) === slugQuery)) ||
        movies.find((m) => normalizeSlug(m?.title) === slugQuery) ||
        null
    );
}

export async function getTrending() {
    const movies = await getAllMovies();
    return movies.filter((m) => Boolean(m?.isTrending));
}

export async function getFeatured() {
    const movies = await getAllMovies();
    return movies.filter((m) => Boolean(m?.isFeatured));
}

export async function getByGenre(genre) {
    const target = String(genre || "").trim().toLowerCase();
    if (!target) return [];
    const movies = await getAllMovies();
    return movies.filter(
        (m) => Array.isArray(m?.genres) && m.genres.some((g) => String(g).toLowerCase() === target)
    );
}

export async function getNewReleases(limit = 8) {
    const movies = await getAllMovies();
    return [...movies]
        .sort((a, b) => String(b?.releaseDate || "").localeCompare(String(a?.releaseDate || "")))
        .slice(0, limit);
}

export function getAllGenres() {
    return [...FIXED_GENRES];
}

export function getAllLanguages() {
    return [...FIXED_LANGUAGES];
}
