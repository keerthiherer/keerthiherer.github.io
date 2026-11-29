const dialog = document.getElementById("contentModal");
const eyebrowEl = dialog?.querySelector("[data-modal-eyebrow]");
const titleEl = dialog?.querySelector("[data-modal-title]");
const metaEl = dialog?.querySelector("[data-modal-meta]");
const contentEl = dialog?.querySelector("[data-modal-content]");

export function openContentModal({ eyebrow = "", title = "", meta = "", nodes = [] }) {
    if (!dialog) return;

    eyebrowEl.textContent = eyebrow;
    titleEl.textContent = title;
    metaEl.textContent = meta;
    contentEl.replaceChildren(...nodes);

    if (typeof dialog.showModal === "function") {
        dialog.showModal();
    } else {
        dialog.setAttribute("open", "");
    }
}

export function openCardModal(card) {
    const title = card.querySelector("h3")?.textContent.trim() || "Project detail";
    const domain = card.querySelector(".project-domain")?.textContent.trim() || "";
    const icon = card.querySelector(".project-icon")?.cloneNode(true);
    const status = card.querySelector(".status")?.cloneNode(true);
    const body = card.querySelector(".project-body")?.cloneNode(true);
    const tags = card.querySelector(".tag-list")?.cloneNode(true);
    const foot = card.querySelector(".card-foot")?.cloneNode(true);
    const nodes = [];

    if (tags) {
        tags.querySelectorAll(".tag-button").forEach((button) => {
            const staticTag = document.createElement("span");
            staticTag.className = "tag-static";
            staticTag.textContent = button.textContent;
            button.replaceWith(staticTag);
        });
    }
    if (foot) {
        foot.querySelectorAll(".details-btn").forEach((button) => button.remove());
        foot.querySelectorAll('a[href^="#"]').forEach((link) => {
            link.addEventListener("click", () => dialog.close());
        });
    }

    if (icon || status) {
        const row = document.createElement("div");
        row.className = "card-top";
        if (icon) row.appendChild(icon);
        if (status) row.appendChild(status);
        nodes.push(row);
    }
    if (body) nodes.push(body);
    if (tags) nodes.push(tags);
    if (foot) nodes.push(foot);

    openContentModal({ eyebrow: "Project detail", title, meta: domain, nodes });
}

export function initModalControls() {
    if (!dialog) return;

    dialog.querySelector("[data-close-modal]")?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });
}
