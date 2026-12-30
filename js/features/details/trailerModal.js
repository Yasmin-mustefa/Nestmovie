import { createModal } from "../../components/modal.js";

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;





export function extractYouTubeId(rawUrl) {
    if (!rawUrl) return "";
    const value = String(rawUrl).trim();
    if (!value) return "";

    if (YOUTUBE_ID_PATTERN.test(value)) {
        return value;
    }

    try {
        const parsed = new URL(value);
        let id = "";

        if (parsed.hostname.includes("youtu.be")) {
            id = parsed.pathname.replace(/^\//, "").split("/")[0];
        } else if (
            parsed.hostname.includes("youtube.com") ||
            parsed.hostname.includes("youtube-nocookie.com")
        ) {
            id =
                parsed.searchParams.get("v") ||
                parsed.pathname.split("/").filter(Boolean).pop() ||
                "";
        }

        return YOUTUBE_ID_PATTERN.test(id) ? id : "";
    } catch {
        return "";
    }
}

export function buildEmbedUrl(videoId, { autoplay = false } = {}) {
    if (!videoId) return "";
    const params = new URLSearchParams({
        rel: "0",
        modestbranding: "1"
    });
    if (autoplay) {
        params.set("autoplay", "1");
    }
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function buildWatchUrl(videoId) {
    if (!videoId) return "";
    return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

function createTrailerIframe(videoId, title, { autoplay = false, lazy = false } = {}) {
    const iframe = document.createElement("iframe");
    iframe.src = buildEmbedUrl(videoId, { autoplay });
    iframe.title = `${title} trailer`;
    iframe.allowFullscreen = true;
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    iframe.allow = autoplay
        ? "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        : "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    if (lazy) {
        iframe.loading = "lazy";
    }
    return iframe;
}

export function setupTrailer({
    movie,
    previewEl,
    youtubeLinkEl,
    openButtons = [],
    dialogEl
}) {
    const title = movie?.title ? String(movie.title) : "Movie";
    const videoId = extractYouTubeId(movie?.trailerUrl);

    
    if (previewEl) {
        previewEl.replaceChildren();
        if (!videoId) {
            const empty = document.createElement("p");
            empty.className = "trailer-empty";
            empty.textContent = "No trailer available";
            previewEl.append(empty);
        } else {
            previewEl.append(createTrailerIframe(videoId, title, { autoplay: false, lazy: true }));
        }
    }

    
    if (youtubeLinkEl) {
        if (!videoId) {
            youtubeLinkEl.hidden = true;
            youtubeLinkEl.removeAttribute("href");
        } else {
            youtubeLinkEl.hidden = false;
            youtubeLinkEl.href = buildWatchUrl(videoId);
        }
    }

    
    const modal = createModal(dialogEl, {
        onClose(bodyEl) {
            // Removing the iframe immediately stops playback and releases resources.
            bodyEl?.replaceChildren();
        }
    });

    openButtons.forEach((button) => {
        if (!button) return;

        if (!videoId) {
            button.disabled = true;
            button.setAttribute("aria-disabled", "true");
            button.textContent = "No trailer available";
            return;
        }

        button.disabled = false;
        button.removeAttribute("aria-disabled");
        button.addEventListener("click", () => {
            modal.open({
                title: `${title} — Trailer`,
                content: createTrailerIframe(videoId, title, { autoplay: true })
            });
        });
    });

    return modal;
}
