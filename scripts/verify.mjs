import { spawnSync } from "node:child_process";
import { readFile, access, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const failures = [];

function fail(message) {
    failures.push(message);
}

async function exists(relativePath) {
    try {
        await access(path.join(root, relativePath));
        return true;
    } catch {
        return false;
    }
}

async function checkJavaScriptFiles() {
    const directories = ["assets/js", "serverless", "scripts"];
    const files = ["assets/script.js"];
    for (const directory of directories) {
        const entries = await readdir(path.join(root, directory));
        entries.filter((name) => name.endsWith(".js") || name.endsWith(".mjs"))
            .forEach((name) => files.push(path.join(directory, name)));
    }
    for (const file of files) {
        const result = spawnSync(process.execPath, ["--check", path.join(root, file)], { encoding: "utf8" });
        if (result.status !== 0) fail(`${file}: ${result.stderr.trim() || "syntax check failed"}`);
    }
    return files.length;
}

async function checkAnchors(html) {
    const ids = Array.from(html.matchAll(/\sid=["']([^"']+)["']/g)).map((match) => match[1]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicates.length) fail(`Duplicate ids: ${[...new Set(duplicates)].join(", ")}`);

    const targets = Array.from(html.matchAll(/href="#([^"']+)"/g)).map((match) => match[1]);
    targets.forEach((target) => {
        if (!ids.includes(target)) fail(`Unresolved internal anchor: #${target}`);
    });
    return { ids: ids.length, targets: targets.length };
}

async function checkJson() {
    const names = await readdir(path.join(root, "assets/data"));
    const data = {};
    for (const name of names.filter((item) => item.endsWith(".json"))) {
        const file = path.join("assets/data", name);
        try {
            data[name] = JSON.parse(await readFile(path.join(root, file), "utf8"));
        } catch (error) {
            fail(`${file}: ${error.message}`);
        }
    }
    return data;
}

async function checkGallery(data) {
    const gallery = data["gallery.json"];
    if (!gallery || !Array.isArray(gallery.items)) {
        fail("gallery.json: missing items array");
        return;
    }
    const categories = new Set(gallery.categories || []);
    for (const item of gallery.items) {
        if (!categories.has(item.category)) fail(`gallery.json: unknown category ${item.category}`);
        if (!item.src || !(await exists(item.src))) fail(`gallery.json: missing image ${item.src}`);
    }
    if (gallery.items.length < 20) fail(`gallery.json: expected at least 20 items, got ${gallery.items.length}`);
    const realCount = gallery.items.filter((item) => item.placeholder === false).length;
    if (realCount < 8) fail(`gallery.json: expected at least 8 verified images, got ${realCount}`);
}

async function checkEvent(data) {
    const events = data["events.json"];
    const gallery = data["gallery.json"];
    const event = events?.singaporeIndiaHackathon;
    if (!event) {
        fail("events.json: missing singaporeIndiaHackathon object");
        return;
    }
    const category = event.galleryCategory;
    if (!gallery?.items?.some((item) => item.category === category)) {
        fail(`events.json: galleryCategory ${category} has no matching gallery items`);
    }
    if (!/runner-up/i.test(event.result || "")) fail("events.json: result must state runner-up");
    if (!event.team) fail("events.json: missing team");
    if (!event.sourceUrl) fail("events.json: missing sourceUrl");
}

async function checkCopy(sources) {
    const forbidden = [
        "Checking feed configuration",
        "Feed adapter not configured",
        "Live feed unavailable",
        "No posts are bundled",
        "Finalist from India",
        "finalist-from-India",
        "not been supplied",
        "intentionally omitted",
        "available on request"
    ];
    for (const [name, text] of sources) {
        const lower = text.toLowerCase();
        forbidden.forEach((phrase) => {
            if (lower.includes(phrase.toLowerCase())) fail(`${name}: contains stale copy "${phrase}"`);
        });
    }
}

async function checkFeatures(html) {
    const interactions = await readFile(path.join(root, "assets/js/interactions.js"), "utf8");
    if (!html.includes("data-achievement-step")) fail("index.html: missing achievement story steps");
    if (!interactions.includes("function initAchievementStory()")) fail("interactions.js: missing initAchievementStory definition");
    if (!interactions.includes("initAchievementStory();")) fail("interactions.js: initAchievementStory is not called");
}

async function main() {
    const html = await readFile(path.join(root, "index.html"), "utf8");
    const anchors = await checkAnchors(html);
    const jsCount = await checkJavaScriptFiles();
    const data = await checkJson();
    await checkGallery(data);
    await checkEvent(data);
    await checkFeatures(html);

    const copySources = [
        ["index.html", html],
        ["README.md", await readFile(path.join(root, "README.md"), "utf8")],
        ["assets/js/social-feed.js", await readFile(path.join(root, "assets/js/social-feed.js"), "utf8")]
    ];
    await checkCopy(copySources);

    const required = [
        "assets/style.css",
        "assets/script.js",
        "assets/data/gallery.json",
        "assets/data/events.json",
        "assets/data/social-feed.json",
        "serverless/social-feed.worker.js",
        "og-image.png",
        "EVIDENCE_TODO.md"
    ];
    for (const file of required) {
        if (!(await exists(file))) fail(`Missing required file: ${file}`);
    }

    if (failures.length) {
        console.error("Verification failed:");
        failures.forEach((message) => console.error(`- ${message}`));
        process.exit(1);
    }

    console.log(`Verification OK — ${anchors.ids} ids, ${anchors.targets} internal links, ${jsCount} JS files checked.`);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
