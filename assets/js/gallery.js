import { truncate } from "./data.js";

const grid = document.getElementById("galleryGrid");
const filters = document.getElementById("galleryFilters");
const status = document.getElementById("galleryStatus");
const lightbox = document.getElementById("lightboxDialog");
const lightboxImage = lightbox?.querySelector("[data-lightbox-image]");
const lightboxCaption = lightbox?.querySelector("[data-lightbox-caption]");

let allItems = [];
let visibleItems = [];
let activeFilter = "All";
let lightboxIndex = 0;

function createCard(item) {
    const card = document.createElement("article");
    card.className = "gallery-card reveal in-view";
    card.dataset.category = item.category;

    const button = document.createElement("button");
    button.className = "gallery-open";
    button.type = "button";
    button.setAttribute("aria-label", `Open image: ${item.title}`);

    const media = document.createElement("div");
    media.className = `gallery-media is-${item.aspect || "landscape"}`;
    const image = document.createElement("img");
    image.src = item.src;
    image.alt = item.alt || item.title;
    image.loading = "lazy";
    image.decoding = "async";
    media.appendChild(image);

    const caption = document.createElement("div");
    caption.className = "gallery-caption";
    const category = document.createElement("small");
    category.textContent = item.category;
    const title = document.createElement("strong");
    title.textContent = item.title;
    const description = document.createElement("span");
    description.textContent = item.description || "";
    caption.append(category, title, description);

    if (item.placeholder) {
        const flag = document.createElement("span");
        flag.className = "placeholder-flag";
        flag.textContent = "Illustrative placeholder";
        caption.appendChild(flag);
    }

    button.append(media, caption);
    button.addEventListener("click", () => openLightbox(visibleItems.indexOf(item)));
    card.appendChild(button);
    return card;
}

function render() {
    visibleItems = activeFilter === "All"
        ? allItems.slice()
        : allItems.filter((item) => item.category === activeFilter);

    grid.replaceChildren(...visibleItems.map(createCard));
    status.textContent = activeFilter === "All"
        ? `Showing all ${visibleItems.length} gallery entries`
        : `Showing ${visibleItems.length} ${visibleItems.length === 1 ? "entry" : "entries"} in ${activeFilter}`;
}

function setFilter(filter, button) {
    activeFilter = filter;
    filters.querySelectorAll("button").forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
    });
    render();
}

function showLightboxItem(index) {
    if (!visibleItems.length) return;
    lightboxIndex = (index + visibleItems.length) % visibleItems.length;
    const item = visibleItems[lightboxIndex];
    lightboxImage.src = item.src;
    lightboxImage.alt = item.alt || item.title;
    lightboxCaption.textContent = `${item.title} · ${item.category} · ${truncate(item.description, 150)}`;
}

function openLightbox(index) {
    if (!lightbox || index < 0) return;
    showLightboxItem(index);
    if (typeof lightbox.showModal === "function") {
        lightbox.showModal();
    } else {
        lightbox.setAttribute("open", "");
    }
}

export function renderEventGallery(items, category, limit = 3) {
    const container = document.getElementById("eventGallery");
    if (!container) return;

    const selected = items.filter((item) => item.category === category).slice(0, limit);
    const figures = selected.map((item) => {
        const figure = document.createElement("figure");
        figure.className = "event-shot reveal in-view";
        const image = document.createElement("img");
        image.src = item.src;
        image.alt = item.alt || item.title;
        image.loading = "lazy";
        image.decoding = "async";
        const caption = document.createElement("figcaption");
        caption.textContent = `${item.title} — ${item.description}`;
        figure.append(image, caption);
        return figure;
    });

    container.replaceChildren(...figures);
}

export function initGallery(data) {
    if (!grid || !filters || !status || !data) return;
    allItems = Array.isArray(data.items) ? data.items.slice() : [];
    const categories = ["All", ...(Array.isArray(data.categories) ? data.categories : [])];

    filters.replaceChildren(...categories.map((category, index) => {
        const button = document.createElement("button");
        button.className = `filter-btn${index === 0 ? " is-active" : ""}`;
        button.type = "button";
        button.dataset.filter = category;
        button.setAttribute("aria-pressed", String(index === 0));
        button.textContent = category;
        button.addEventListener("click", () => setFilter(category, button));
        return button;
    }));

    render();

    lightbox?.querySelector("[data-lightbox-close]")?.addEventListener("click", () => lightbox.close());
    lightbox?.querySelector("[data-lightbox-prev]")?.addEventListener("click", () => showLightboxItem(lightboxIndex - 1));
    lightbox?.querySelector("[data-lightbox-next]")?.addEventListener("click", () => showLightboxItem(lightboxIndex + 1));
    lightbox?.addEventListener("click", (event) => {
        if (event.target === lightbox) lightbox.close();
    });
    lightbox?.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") showLightboxItem(lightboxIndex - 1);
        if (event.key === "ArrowRight") showLightboxItem(lightboxIndex + 1);
    });
}
