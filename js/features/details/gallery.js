import { createModal } from "../../components/modal.js";

export function renderGallery({
    movie,
    containerEl,
    dialogEl,
    resolveAsset
}) {
    if (!containerEl) return;

    const sectionEl = containerEl.closest(".content-section");
    const items = Array.isArray(movie?.gallery)
        ? movie.gallery.filter(Boolean)
        : [];

    containerEl.replaceChildren();

    if (!items.length) {
        if (sectionEl) sectionEl.hidden = true;
        return;
    }

    if (sectionEl) sectionEl.hidden = false;

    const title = movie?.title ? String(movie.title) : "Movie";
    const modal = createModal(dialogEl, {
        onClose(bodyEl) {
            bodyEl?.replaceChildren();
        }
    });

    items.forEach((rawPath, index) => {
        const src = resolveAsset(rawPath);
        if (!src) return;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "gallery-item";
        button.setAttribute("aria-label", `Open gallery image ${index + 1} for ${title}`);

        const img = document.createElement("img");
        img.src = src;
        img.alt = `${title} still ${index + 1}`;
        img.loading = "lazy";
        img.addEventListener("error", () => {
            button.remove();
            if (!containerEl.childElementCount && sectionEl) {
                sectionEl.hidden = true;
            }
        }, { once: true });

        button.append(img);
        button.addEventListener("click", () => {
            const fullImg = document.createElement("img");
            fullImg.src = src;
            fullImg.alt = `${title} still ${index + 1}`;

            modal.open({
                title: `${title} — Photo ${index + 1} of ${items.length}`,
                content: fullImg
            });
        });

        containerEl.append(button);
    });
}
