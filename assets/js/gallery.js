const grid = document.getElementById("galleryGrid");
const filters = document.getElementById("galleryFilters");
const status = document.getElementById("galleryStatus");

let allItems = [];
let visibleItems = [];
let activeFilter = "All";

function createCard(item) {
    const card = document.createElement("article");
    card.className = "gallery-card reveal in-view";
    card.dataset.category = item.category;

    const media = document.createElement("div");
    media.className = "gallery-media image-slot";
    if (item.src) media.dataset.imageSrc = item.src;
    const label = document.createElement("span");
    label.className = "image-slot-label";
    label.textContent = "Image slot";
    media.appendChild(label);

    const caption = document.createElement("div");
    caption.className = "gallery-caption";
    const category = document.createElement("small");
    category.textContent = item.category;
    const title = document.createElement("strong");
    title.textContent = item.title;
    const description = document.createElement("span");
    description.textContent = item.description || "";
    caption.append(category, title, description);

    card.append(media, caption);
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
}
