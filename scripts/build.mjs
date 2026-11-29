import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");

const rootFiles = [
    "index.html",
    "robots.txt",
    "sitemap.xml",
    "profile.jpeg",
    "favicon.ico",
    "placeholder.svg",
    "googlee154c5595e7e00af.html"
];

async function main() {
    await rm(dist, { recursive: true, force: true });
    await mkdir(dist, { recursive: true });

    for (const file of rootFiles) {
        await cp(path.join(root, file), path.join(dist, file));
    }

    await cp(path.join(root, "assets"), path.join(dist, "assets"), { recursive: true });

    console.log("Build OK — static site written to dist/ (paths remain root-relative for GitHub Pages).");
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
