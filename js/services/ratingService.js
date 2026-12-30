const STORAGE_PREFIX = "nestmovie:ratings:";

function getStorageKey(userId) {
    return `${STORAGE_PREFIX}${userId}`;
}

function readRatings(userId) {
    if (!userId) return [];

    try {
        const raw = window.localStorage.getItem(getStorageKey(userId));
        if (!raw) return [];

        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeRatings(userId, ratings) {
    if (!userId) return false;

    try {
        window.localStorage.setItem(getStorageKey(userId), JSON.stringify(ratings));
        return true;
    } catch {
        return false;
    }
}

async function resolveUserId(explicitUserId) {
    if (explicitUserId) return String(explicitUserId).trim().toLowerCase();

    
    try {
        const auth = await import("./authService.js");
        const user = await auth.getCurrentUser?.();
        if (user?.id) return String(user.id).trim().toLowerCase();
    } catch {
        
    }

    
    try {
        const raw = window.localStorage.getItem("loggedInUser");
        if (!raw) return "";
        const parsed = JSON.parse(raw);
        const id = parsed?.id || parsed?.email || parsed?.username;
        return id ? String(id).trim().toLowerCase() : "";
    } catch {
        return "";
    }
}

function normalizeValue(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return null;
    const rounded = Math.round(num);
    if (rounded < 1 || rounded > 5) return null;
    return rounded;
}





export async function rateMovie(movieId, value, explicitUserId) {
    const id = movieId ? String(movieId).trim() : "";
    const stars = normalizeValue(value);
    const userId = await resolveUserId(explicitUserId);

    if (!id || stars === null || !userId) {
        return null;
    }

    const ratings = readRatings(userId);
    const record = {
        movieId: id,
        value: stars,
        ratedAt: new Date().toISOString()
    };

    const existingIndex = ratings.findIndex((item) => String(item?.movieId) === id);
    if (existingIndex >= 0) {
        ratings[existingIndex] = record;
    } else {
        ratings.push(record);
    }

    return writeRatings(userId, ratings) ? record : null;
}





export async function getUserRating(movieId, explicitUserId) {
    const id = movieId ? String(movieId).trim() : "";
    const userId = await resolveUserId(explicitUserId);

    if (!id || !userId) {
        return null;
    }

    const ratings = readRatings(userId);
    return ratings.find((item) => String(item?.movieId) === id) || null;
}
