import { openContentModal } from "./modal.js";

function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element && value) element.textContent = value;
}

function detailList(pairs) {
    const list = document.createElement("ul");
    list.className = "focus-list";
    pairs.forEach(([label, value]) => {
        if (!value) return;
        const row = document.createElement("li");
        const marker = document.createElement("span");
        marker.textContent = "·";
        const body = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = label;
        const small = document.createElement("small");
        small.textContent = value;
        body.append(strong, small);
        row.append(marker, body);
        list.appendChild(row);
    });
    return list;
}

export function initEvent(data) {
    const event = data?.singaporeIndiaHackathon;
    if (!event) return;

    setText("[data-event-eyebrow]", event.eyebrow);
    setText("[data-event-title]", event.title);
    setText("[data-event-result]", event.result);
    setText("[data-event-college]", event.college ? `Represented ${event.college}` : "");
    setText("[data-event-collaboration]", event.collaboration);
    setText("[data-event-challenge-note]", event.challenge || event.challengeNote);

    const meta = document.querySelector("[data-event-meta]");
    if (meta) {
        const rows = [
            ["Dates", event.dates],
            ["Venue", event.venue]
        ].map(([label, value]) => {
            const item = document.createElement("li");
            const small = document.createElement("small");
            small.textContent = label;
            const strong = document.createElement("strong");
            strong.textContent = value || "";
            item.append(small, strong);
            return item;
        });
        meta.replaceChildren(...rows);
    }

    const organisers = document.querySelector("[data-event-organisers]");
    if (organisers) {
        const values = [...(event.organisers || []), event.partner].filter(Boolean);
        organisers.replaceChildren(...values.map((value) => {
            const span = document.createElement("span");
            span.textContent = value;
            return span;
        }));
    }

    const button = document.getElementById("eventDetailsButton");
    if (button) button.hidden = false;
    button?.addEventListener("click", () => {
        const intro = document.createElement("p");
        intro.textContent = event.collaboration;

        const heading = document.createElement("h3");
        heading.textContent = "Event record";
        const details = detailList([
            ["Milestone", event.title],
            ["Result", event.result],
            ["Team", event.team],
            ["Institution", event.college],
            ["Dates", event.dates],
            ["Venue", event.venue],
            ["Organisers", (event.organisers || []).join(" · ")],
            ["Partner", event.partner]
        ]);

        const trackHeading = document.createElement("h3");
        trackHeading.textContent = "Innovation tracks and themes";
        const tracks = document.createElement("ul");
        tracks.className = "tag-list";
        (event.themes || []).forEach((theme) => {
            const item = document.createElement("li");
            item.textContent = theme;
            tracks.appendChild(item);
        });

        const note = document.createElement("p");
        note.textContent = event.challenge || event.challengeNote;

        const nodes = [intro, heading, details, trackHeading, tracks, note];
        if (event.sourceUrl) {
            const sourceLink = document.createElement("a");
            sourceLink.className = "btn btn-outline";
            sourceLink.href = event.sourceUrl;
            sourceLink.target = "_blank";
            sourceLink.rel = "noopener noreferrer";
            sourceLink.textContent = "Official source ↗";
            nodes.push(sourceLink);
        }

        const galleryLink = document.createElement("a");
        galleryLink.className = "btn btn-outline";
        galleryLink.href = "#gallery";
        galleryLink.textContent = "Open the gallery";
        galleryLink.addEventListener("click", () => document.getElementById("contentModal")?.close());
        nodes.push(galleryLink);

        openContentModal({
            eyebrow: "Global milestone",
            title: event.title,
            meta: `${event.result} · ${event.dates}`,
            nodes
        });
    });
}
