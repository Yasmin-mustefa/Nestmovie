const STORAGE_PREFIX = "nestmovie:watchlist:";

function getStorageKey(userId) {
    return `${STORAGE_PREFIX}${userId}`;
}

export async function resolveCurrentUser() {
    try {
        const auth = await import("./authService.js");
        const user = await auth.getCurrentUser?.();
        if (user?.id) return user;
    } catch {
        
    }

    
    try {
        const raw = window.localStorage.getItem("loggedInUser");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;

        const id = parsed.id || parsed.email || parsed.username;
        if (!id) return null;

        return {
            ...parsed,
            id: String(id).trim().toLowerCase(),
            fullName: parsed.fullName || parsed.fullname || parsed.username || ""
        };
    } catch {
        return null;
    }
}

async function resolveUserId(explicitUserId) {
    if (explicitUserId) return String(explicitUserId).trim().toLowerCase();
    const user = await resolveCurrentUser();
    return user?.id ? String(user.id) : "";
}

function readList(userId) {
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

function writeList(userId, items) {
    if (!userId) return false;
    try {
        window.localStorage.setItem(getStorageKey(userId), JSON.stringify(items));
        return true;
    } catch {
        return false;
    }
}

export async function getWatchlist(explicitUserId) {
    const userId = await resolveUserId(explicitUserId);
    if (!userId) return [];
    return readList(userId);
}

export async function getWatchlistCount(explicitUserId) {
    const list = await getWatchlist(explicitUserId);
    return list.length;
}

export async function isInWatchlist(movieId, explicitUserId) {
    const id = String(movieId || "").trim();
    if (!id) return false;
    const list = await getWatchlist(explicitUserId);
    return list.some((item) => String(item?.movieId) === id);
}

export async function addToWatchlist(movieId, explicitUserId) {
    const id = String(movieId || "").trim();
    const userId = await resolveUserId(explicitUserId);
    if (!id || !userId) return null;

    const list = readList(userId);
    const existing = list.find((item) => String(item?.movieId) === id);
    if (existing) return existing;

    const record = {
        movieId: id,
        addedAt: new Date().toISOString(),
        watched: false,
        watchedAt: "",
        favorite: false
    };
    list.unshift(record);
    return writeList(userId, list) ? record : null;
}

export async function removeFromWatchlist(movieId, explicitUserId) {
    const id = String(movieId || "").trim();
    const userId = await resolveUserId(explicitUserId);
    if (!id || !userId) return false;

    const list = readList(userId);
    const next = list.filter((item) => String(item?.movieId) !== id);
    return writeList(userId, next);
}

export async function toggleWatched(movieId, explicitUserId) {
    const id = String(movieId || "").trim();
    const userId = await resolveUserId(explicitUserId);
    if (!id || !userId) return null;

    const list = readList(userId);
    const item = list.find((entry) => String(entry?.movieId) === id);
    if (!item) return null;

    item.watched = !item.watched;
    item.watchedAt = item.watched ? new Date().toISOString() : "";
    return writeList(userId, list) ? item : null;
}

export async function toggleFavorite(movieId, explicitUserId) {
    const id = String(movieId || "").trim();
    const userId = await resolveUserId(explicitUserId);
    if (!id || !userId) return null;

    const list = readList(userId);
    const item = list.find((entry) => String(entry?.movieId) === id);
    if (!item) return null;

    item.favorite = !item.favorite;
    return writeList(userId, list) ? item : null;
}
