async function tryImport(path) {
    try {
        return await import(path);
    } catch {
        return null;
    }
}

async function fetchJsonArray(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) return null;

        const payload = await response.json();
        if (Array.isArray(payload)) return payload;
        if (Array.isArray(payload?.movies)) return payload.movies;
        if (Array.isArray(payload?.data)) return payload.data;
        return null;
    } catch {
        return null;
    }
}

function defaultResolveAsset(path) {
    if (!path) return "";
    const value = String(path).trim();
    if (
        value.startsWith("http://") ||
        value.startsWith("https://") ||
        value.startsWith("data:") ||
        value.startsWith("../") ||
        value.startsWith("/")
    ) {
        return value;
    }
    return `../${value.replace(/^\.?\//, "")}`;
}

function readLegacyLoggedInUser() {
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

export async function loadDetailsDeps() {
    const [
        configMod,
        movieServiceMod,
        authServiceMod,
        watchlistServiceMod,
        movieCardMod
    ] = await Promise.all([
        tryImport("../../core/config.js"),
        tryImport("../../services/movieService.js"),
        tryImport("../../services/authService.js"),
        tryImport("../../services/watchlistService.js"),
        tryImport("../../components/movieCard.js")
    ]);

    const resolveAsset = (path) => {
        if (!path) return "";
        if (typeof movieServiceMod?.resolveAssetUrl === "function") {
            return movieServiceMod.resolveAssetUrl(path);
        }
        if (typeof configMod?.resolvePath === "function") {
            return configMod.resolvePath(path);
        }
        if (typeof configMod?.getAssetPath === "function") {
            return configMod.getAssetPath(path);
        }
        if (typeof configMod?.assetUrl === "function") {
            return configMod.assetUrl(path);
        }
        return defaultResolveAsset(path);
    };

    const getAllMovies = async () => {
        if (typeof movieServiceMod?.getAllMovies === "function") {
            try {
                const movies = await movieServiceMod.getAllMovies();
                if (Array.isArray(movies) && movies.length > 0) {
                    return movies;
                }
            } catch {
                // Fall through to direct JSON fetch.
            }
        }

        const primary = await fetchJsonArray("../data/movies.json");
        if (primary && primary.length > 0) return primary;

        const fallback = await fetchJsonArray("../data/p5-movies.json");
        if (fallback && fallback.length > 0) return fallback;

        return [];
    };

    const getMovieById = async (id, cachedMovies) => {
        if (!id) return null;

        if (typeof movieServiceMod?.getMovieById === "function") {
            try {
                const found = await movieServiceMod.getMovieById(id);
                if (found) return found;
            } catch {
                
            }
        }

        const list = Array.isArray(cachedMovies) ? cachedMovies : await getAllMovies();
        const lower = String(id).trim().toLowerCase();
        return (
            list.find((movie) => String(movie?.id || "").toLowerCase() === lower) ||
            list.find((movie) => String(movie?.slug || "").toLowerCase() === lower) ||
            null
        );
    };

    const getCurrentUser = async () => {
        if (typeof authServiceMod?.getCurrentUser === "function") {
            try {
                const user = await authServiceMod.getCurrentUser();
                if (user?.id) return user;
            } catch {
                
            }
        }
        return readLegacyLoggedInUser();
    };

    const hasWatchlist = Boolean(
        watchlistServiceMod &&
        typeof watchlistServiceMod.isInWatchlist === "function" &&
        typeof watchlistServiceMod.addToWatchlist === "function" &&
        typeof watchlistServiceMod.removeFromWatchlist === "function"
    );

    const hasMovieCard = Boolean(
        movieCardMod &&
        (typeof movieCardMod.createMovieCard === "function" ||
         typeof movieCardMod.renderMovieCard === "function" ||
         typeof movieCardMod.default === "function")
    );

    return {
        config: configMod,
        resolveAsset,
        getAllMovies,
        getMovieById,
        getCurrentUser,
        watchlistService: hasWatchlist ? watchlistServiceMod : null,
        movieCard: hasMovieCard ? movieCardMod : null
    };
}
