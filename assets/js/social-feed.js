import { formatDate, truncate } from "./data.js";

const grid = document.getElementById("socialGrid");
const status = document.getElementById("feedStatus");
const refreshButton = document.getElementById("feedRefresh");

function safeUrl(value, fallback = "#") {
    if (!value) return fallback;
    try {
        const url = new URL(value, window.location.href);
        return url.protocol === "https:" ? url.href : fallback;
    } catch {
        return fallback;
    }
}

function normalisePost(post, platform) {
    const caption = post.caption || post.commentary || post.text || post.message || "";
    const permalink = post.permalink || post.url || post.link || "";
    return {
        platform,
        title: truncate(caption, 54) || `${platform} update`,
        caption: truncate(caption, 210),
        image: post.image || post.media_url || post.thumbnail_url || post.thumbnail || "",
        timestamp: post.timestamp || post.createdAt || post.created_time || "",
        url: permalink
    };
}

function platformLabel(platform) {
    return platform === "Instagram" ? "Instagram" : "LinkedIn";
}

function createPostCard(post, profileUrl) {
    const card = document.createElement("article");
    card.className = "social-card reveal in-view";

    const thumb = document.createElement("div");
    thumb.className = "social-thumb";
    if (post.image) {
        const image = document.createElement("img");
        image.src = safeUrl(post.image, "");
        image.alt = `Media attached to a ${post.platform} post`;
        image.loading = "lazy";
        image.decoding = "async";
        image.addEventListener("error", () => {
            thumb.classList.add("is-empty");
            thumb.textContent = `${post.platform} post`;
        }, { once: true });
        thumb.appendChild(image);
    } else {
        thumb.classList.add("is-empty");
        thumb.textContent = `${post.platform} post`;
    }

    const body = document.createElement("div");
    body.className = "social-card-body";

    const platform = document.createElement("span");
    platform.className = "social-platform";
    platform.dataset.platform = post.platform;
    platform.textContent = platformLabel(post.platform);

    const title = document.createElement("h3");
    title.textContent = post.title;

    const caption = document.createElement("p");
    caption.textContent = post.caption || "Open the post to read the full update.";

    const date = document.createElement("span");
    date.className = "social-date";
    date.textContent = formatDate(post.timestamp);

    const link = document.createElement("a");
    link.className = "social-link";
    link.href = safeUrl(post.url, profileUrl || "#");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = post.url ? "View original post ↗" : "Open profile ↗";

    body.append(platform, title, caption, date, link);
    card.append(thumb, body);
    return card;
}

function createProfileCard(platform, url, reason) {
    const card = document.createElement("article");
    card.className = "social-card reveal in-view";

    const thumb = document.createElement("div");
    thumb.className = "social-thumb is-empty";
    thumb.textContent = `${platform} profile`;

    const body = document.createElement("div");
    body.className = "social-card-body";

    const label = document.createElement("span");
    label.className = "social-platform";
    label.dataset.platform = platform;
    label.textContent = platform;

    const title = document.createElement("h3");
    title.textContent = `${platform} profile`;

    const note = document.createElement("p");
    note.textContent = reason;

    const link = document.createElement("a");
    link.className = "social-link";
    link.href = safeUrl(url, "#");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Open profile ↗";

    body.append(label, title, note, link);
    card.append(thumb, body);
    return card;
}

function renderFallback(config, message, fallback) {
    const urls = config.profileUrls || {};
    const fallbackPosts = [
        ...(fallback?.instagram || []).map((post) => normalisePost(post, "Instagram")),
        ...(fallback?.linkedin || []).map((post) => normalisePost(post, "LinkedIn"))
    ];

    if (fallbackPosts.length) {
        grid.replaceChildren(...fallbackPosts.slice(0, config.maxPosts || 4).map((post) => createPostCard(post, urls[post.platform.toLowerCase()])));
        status.textContent = message;
        return;
    }

    grid.replaceChildren(
        createProfileCard("Instagram", urls.instagram, "No posts are bundled locally. Connect the Instagram Graph API adapter to show real updates."),
        createProfileCard("LinkedIn", urls.linkedin, "No posts are bundled locally. LinkedIn requires an approved API route or a verified manual post.")
    );
    status.textContent = message;
}

function collectPosts(payload) {
    const sources = payload?.sources || {};
    return [
        ...(sources.instagram?.posts || []).map((post) => normalisePost(post, "Instagram")),
        ...(sources.linkedin?.posts || []).map((post) => normalisePost(post, "LinkedIn"))
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function initSocialFeed(config) {
    if (!grid || !status || !config) return;

    let fallback = {};
    try {
        const response = await fetch(config.fallbackFile, { cache: "no-cache" });
        if (response.ok) fallback = await response.json();
    } catch {
        fallback = {};
    }

    if (!config.endpoint) {
        renderFallback(config, "Feed adapter not configured. Showing profile links only.", fallback);
        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.textContent = "Refresh unavailable";
        }
        return;
    }

    async function refreshFeed() {
        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.textContent = "Refreshing…";
        }
        status.textContent = "Refreshing updates…";

        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 8000);

        try {
            const response = await fetch(config.endpoint, { signal: controller.signal, cache: "no-cache" });
            if (!response.ok) throw new Error(`Feed endpoint returned ${response.status}`);
            const payload = await response.json();
            const posts = collectPosts(payload).slice(0, config.maxPosts || 4);

            if (!posts.length) {
                renderFallback(config, payload.warning || "Feed connected but no recent posts are available. Showing profile links only.", fallback);
                return;
            }

            grid.replaceChildren(...posts.map((post) => createPostCard(post, config.profileUrls?.[post.platform.toLowerCase()])));
            const base = payload.warning || (payload.stale ? "Showing cached posts while the live feed refreshes." : "Showing recent public posts through the configured server-side adapter.");
            status.textContent = `${base} Updated ${new Date().toLocaleTimeString()}.`;
        } catch (error) {
            renderFallback(config, `Live feed unavailable (${error.message}). Showing verified profile links only.`, fallback);
        } finally {
            window.clearTimeout(timeout);
            if (refreshButton) {
                refreshButton.disabled = false;
                refreshButton.textContent = "Refresh updates";
            }
        }
    }

    refreshButton?.addEventListener("click", () => refreshFeed());
    await refreshFeed();

    const intervalMs = Math.max(0, Number(config.refreshIntervalMs) || 900000);
    if (intervalMs > 0) {
        window.setInterval(() => {
            if (!document.hidden) refreshFeed();
        }, intervalMs);
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) refreshFeed();
        });
    }
}
