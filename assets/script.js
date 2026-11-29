import { initCoreInteractions } from "./js/interactions.js";
import { initModalControls } from "./js/modal.js";
import { loadJSON } from "./js/data.js";
import { initGallery } from "./js/gallery.js";
import { initSocialFeed } from "./js/social-feed.js";

const defaults = {
    gallery: { categories: [], items: [] },
    social: {
        endpoint: "",
        maxPosts: 4,
        fallbackFile: "assets/data/social-fallback.json",
        profileUrls: {
            instagram: "https://www.instagram.com/keerthibalan.g/",
            linkedin: "https://www.linkedin.com/in/keerthibalan-g-646772263/"
        }
    }
};

initModalControls();
initCoreInteractions();

async function load(path, fallback) {
    try {
        return await loadJSON(path);
    } catch (error) {
        console.warn(error.message);
        return fallback;
    }
}

async function start() {
    const [gallery, social] = await Promise.all([
        load("assets/data/gallery.json", defaults.gallery),
        load("assets/data/social-feed.json", defaults.social)
    ]);

    initGallery(gallery);
    await initSocialFeed(social);
}

start();
