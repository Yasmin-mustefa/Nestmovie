export function createModal(dialog, { onClose } = {}) {
    if (!dialog) {
        return {
            open() {},
            close() {},
            setTitle() {},
            setContent() {},
            isOpen: () => false
        };
    }

    const titleEl = dialog.querySelector("[data-modal-title]");
    const bodyEl = dialog.querySelector("[data-modal-body]");
    const closeButtons = dialog.querySelectorAll("[data-modal-close]");
    let lastFocused = null;
    let cleanedUp = true;

    const runCleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        if (typeof onClose === "function") {
            onClose(bodyEl);
        }
        if (lastFocused && typeof lastFocused.focus === "function") {
            lastFocused.focus();
        }
        lastFocused = null;
    };

    const close = () => {
        if (typeof dialog.close === "function" && dialog.open) {
            dialog.close();
        } else {
            dialog.removeAttribute("open");
            runCleanup();
        }
    };

    const open = ({ title, content } = {}) => {
        if (titleEl && title !== undefined) {
            titleEl.textContent = String(title);
        }

        if (bodyEl && content !== undefined) {
            bodyEl.replaceChildren();
            if (Array.isArray(content)) {
                bodyEl.append(...content);
            } else if (content instanceof Node) {
                bodyEl.append(content);
            } else {
                bodyEl.textContent = String(content);
            }
        }

        lastFocused = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        cleanedUp = false;

        if (typeof dialog.showModal === "function") {
            if (!dialog.open) {
                dialog.showModal();
            }
        } else {
            dialog.setAttribute("open", "");
        }
    };

    closeButtons.forEach((btn) => {
        btn.addEventListener("click", close);
    });

    // Native Escape fires "cancel" before closing the <dialog>.
    dialog.addEventListener("cancel", () => {
        runCleanup();
    });

    
    dialog.addEventListener("close", () => {
        runCleanup();
    });

    
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
            close();
        }
    });

    return {
        open,
        close,
        setTitle(text) {
            if (titleEl) titleEl.textContent = String(text ?? "");
        },
        setContent(node) {
            if (!bodyEl) return;
            bodyEl.replaceChildren();
            if (node instanceof Node) bodyEl.append(node);
            else if (node !== undefined && node !== null) bodyEl.textContent = String(node);
        },
        isOpen: () => Boolean(dialog.open)
    };
}
