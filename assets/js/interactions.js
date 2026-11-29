import { openCardModal } from "./modal.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

function isLowPower() {
    return navigator.connection?.saveData === true || window.innerWidth < 640;
}

const moonIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/></svg>';
const sunIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

const highlightPresets = {
    tinyforge: {
        detail: "Hardware-aware TinyML tooling: device constraints, dataset work and edge deployment planning.",
        wave: "M0 75H70L84 44L98 106L112 75H230L244 54L258 96L272 75H410L424 32L438 118L452 75H600L614 58L628 92L642 75H780L794 46L808 104L822 75H1000"
    },
    melouz: {
        detail: "Melouz: smart wired audio R&D combining hybrid drivers, hardware EQ, DAC electronics and on-device intelligence research.",
        wave: "M0 75H60L74 62L88 88L102 75H180L194 40L208 110L222 75H320L334 55L348 95L362 75H470L484 28L498 122L512 75H640L654 50L668 100L682 75H800L814 42L828 108L842 75H1000"
    },
    breathguard: {
        detail: "BreathGuard: multimodal screening prototype built around sensor integration, data fusion and AI-assisted analysis.",
        wave: "M0 75H90L104 70L118 80L132 75H240L254 36L268 114L282 75L296 58L310 92L324 75H460L474 48L488 102L502 75H650L664 25L678 125L692 75H820L834 60L848 90L862 75H1000"
    }
};

function initTheme() {
    const root = document.documentElement;
    const toggle = document.getElementById("themeToggle");
    if (!toggle) return;

    const stored = (() => {
        try { return localStorage.getItem("theme"); } catch { return null; }
    })();

    function apply(theme) {
        const isBench = theme === "bench";
        if (isBench) root.setAttribute("data-theme", "bench");
        else root.removeAttribute("data-theme");
        toggle.innerHTML = isBench ? moonIcon : sunIcon;
        toggle.setAttribute("aria-pressed", String(isBench));
        toggle.setAttribute("aria-label", isBench ? "Switch to dark laboratory theme" : "Switch to light bench theme");
        const themeColor = document.getElementById("themeColor");
        if (themeColor) themeColor.content = isBench ? "#eaf2f5" : "#070d14";
    }

    apply(stored === "bench" ? "bench" : "dark");
    toggle.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "bench" ? "dark" : "bench";
        apply(next);
        try { localStorage.setItem("theme", next); } catch { return; }
    });
}

function initNavigation() {
    const toggle = document.getElementById("menuToggle");
    const nav = document.getElementById("primaryNav");
    if (!toggle || !nav) return;

    function setMenu(open) {
        nav.classList.toggle("is-open", open);
        document.body.classList.toggle("menu-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    }

    toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
            setMenu(false);
            toggle.focus();
        }
    });
    document.addEventListener("click", (event) => {
        if (toggle.getAttribute("aria-expanded") !== "true") return;
        if (nav.contains(event.target) || toggle.contains(event.target)) return;
        setMenu(false);
    });
    window.addEventListener("resize", () => {
        if (window.innerWidth > 1180 && toggle.getAttribute("aria-expanded") === "true") setMenu(false);
    });
}

function initScrollState() {
    const progress = document.getElementById("scrollProgress");
    const header = document.getElementById("siteHeader");
    const navLinks = Array.from(document.querySelectorAll(".nav a"));
    const sections = Array.from(document.querySelectorAll("section[id]"));
    const scopeFrame = document.querySelector(".scope-frame");
    const skyline = document.querySelector(".skyline-layer");
    let ticking = false;

    function update() {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        const ratio = max > 0 ? doc.scrollTop / max : 0;
        if (progress) progress.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
        header?.classList.toggle("is-scrolled", window.scrollY > 16);

        let currentId = "";
        sections.forEach((section) => {
            if (window.scrollY >= section.offsetTop - 140) currentId = section.id;
        });
        navLinks.forEach((link) => {
            const active = link.getAttribute("href") === `#${currentId}`;
            link.classList.toggle("is-active", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });

        if (!reduceMotion && !isLowPower()) {
            const shift = Math.min(window.scrollY, 900) * -0.035;
            if (scopeFrame) scopeFrame.style.setProperty("--scroll-shift", `${shift}px`);
            if (skyline) skyline.style.setProperty("--skyline-shift", `${Math.min(window.scrollY, 900) * 0.012}px`);
        } else {
            if (scopeFrame) scopeFrame.style.removeProperty("--scroll-shift");
            if (skyline) skyline.style.removeProperty("--skyline-shift");
        }
        ticking = false;
    }

    window.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
}

function initTypedRole() {
    const typed = document.getElementById("typed");
    const caret = document.querySelector(".caret");
    if (!typed) return;

    const phrases = [
        "Embedded systems & intelligent hardware",
        "Edge AI and TinyML development",
        "PCB and circuit design",
        "IoT systems and automation",
        "AI-assisted product engineering"
    ];

    if (reduceMotion) {
        typed.textContent = phrases[0];
        if (caret) caret.style.display = "none";
        return;
    }

    let phraseIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function step() {
        const phrase = phrases[phraseIndex];
        if (!deleting) {
            charIndex += 1;
            typed.textContent = phrase.slice(0, charIndex);
            if (charIndex === phrase.length) {
                deleting = true;
                window.setTimeout(step, 1800);
                return;
            }
            window.setTimeout(step, 42);
            return;
        }
        charIndex -= 1;
        typed.textContent = phrase.slice(0, charIndex);
        if (charIndex === 0) {
            deleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length;
            window.setTimeout(step, 320);
            return;
        }
        window.setTimeout(step, 24);
    }

    typed.textContent = phrases[0];
    charIndex = phrases[0].length;
    deleting = true;
    window.setTimeout(step, 2200);
}

function initReveal() {
    const items = Array.from(document.querySelectorAll(".reveal:not(.in-view)"));
    if (!("IntersectionObserver" in window) || reduceMotion) {
        items.forEach((item) => item.classList.add("in-view"));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach((item) => observer.observe(item));
}

function initAchievementStory() {
    const steps = Array.from(document.querySelectorAll("[data-achievement-step]"));
    if (!steps.length) return;

    const label = document.querySelector("[data-achievement-stage-label]");
    const title = document.querySelector("[data-achievement-stage-title]");
    const detail = document.querySelector("[data-achievement-stage-detail]");
    const progress = document.querySelector("[data-achievement-progress] span");
    let activeIndex = -1;

    function activate(index) {
        if (index === activeIndex) return;
        activeIndex = index;
        const step = steps[index];
        steps.forEach((item, itemIndex) => item.classList.toggle("is-active", itemIndex === index));
        if (label) label.textContent = step.dataset.label || "";
        if (title) title.textContent = step.dataset.title || "";
        if (detail) detail.textContent = step.dataset.detail || "";
        if (progress) progress.style.width = `${((index + 1) / steps.length) * 100}%`;
    }

    if (window.matchMedia("(max-width: 900px)").matches || !("IntersectionObserver" in window)) {
        steps.forEach((step) => step.classList.add("is-active"));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) activate(steps.indexOf(visible[0].target));
    }, { rootMargin: "-30% 0px -45% 0px", threshold: [0.1, 0.35, 0.6] });

    steps.forEach((step) => observer.observe(step));
    activate(0);
}

function initProjectFilters() {
    const buttons = Array.from(document.querySelectorAll('.filter-bar[aria-label="Filter projects by category"] .filter-btn'));
    const cards = Array.from(document.querySelectorAll(".project-card"));
    const status = document.getElementById("filterStatus");
    if (!buttons.length || !cards.length) return;
    if (status) status.textContent = `Showing all ${cards.length} projects`;

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            const filter = button.dataset.filter;
            let shown = 0;
            buttons.forEach((item) => {
                const active = item === button;
                item.classList.toggle("is-active", active);
                item.setAttribute("aria-pressed", String(active));
            });
            cards.forEach((card) => {
                const visible = filter === "all" || card.dataset.category === filter;
                card.hidden = !visible;
                if (visible) shown += 1;
            });
            if (status) {
                status.textContent = filter === "all"
                    ? `Showing all ${shown} projects`
                    : `Showing ${shown} ${shown === 1 ? "project" : "projects"} in ${button.textContent.trim()}`;
            }
        });
    });
}

function initTabs() {
    const buttons = Array.from(document.querySelectorAll(".tab-btn"));
    const panels = Array.from(document.querySelectorAll(".tab-panel"));
    if (!buttons.length) return;

    function activate(button) {
        buttons.forEach((item) => {
            const active = item === button;
            item.classList.toggle("is-active", active);
            item.setAttribute("aria-selected", String(active));
            item.setAttribute("tabindex", active ? "0" : "-1");
        });
        panels.forEach((panel) => {
            const active = panel.id === button.getAttribute("aria-controls");
            panel.classList.toggle("is-active", active);
            panel.hidden = !active;
        });
    }

    buttons.forEach((button, index) => {
        button.addEventListener("click", () => activate(button));
        button.addEventListener("keydown", (event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            const offset = event.key === "ArrowRight" ? 1 : -1;
            const next = (index + offset + buttons.length) % buttons.length;
            buttons[next].focus();
            activate(buttons[next]);
        });
    });
}

function initHeroHighlights() {
    const buttons = Array.from(document.querySelectorAll("[data-highlight]"));
    const readout = document.getElementById("heroFocusDetail");
    if (!buttons.length || !readout) return;

    const waves = Array.from(document.querySelectorAll(".waveform, .scope-wave"));
    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            const preset = highlightPresets[button.dataset.highlight];
            if (!preset) return;
            buttons.forEach((item) => {
                const active = item === button;
                item.classList.toggle("is-active", active);
                item.setAttribute("aria-pressed", String(active));
            });
            readout.textContent = preset.detail;
            waves.forEach((wave) => wave.setAttribute("d", preset.wave));
        });
    });
}

function initProjectModals() {
    document.querySelectorAll(".project-card").forEach((card) => {
        const foot = card.querySelector(".card-foot");
        if (!foot || foot.querySelector(".details-btn")) return;
        const button = document.createElement("button");
        button.className = "details-btn";
        button.type = "button";
        button.textContent = "Details ↗";
        button.setAttribute("aria-label", `Open details for ${card.querySelector("h3")?.textContent.trim() || "project"}`);
        button.addEventListener("click", () => openCardModal(card));
        const id = foot.querySelector(".card-id");
        if (id) foot.insertBefore(button, id);
        else foot.appendChild(button);
    });
}

function initProjectInteractions() {
    document.querySelectorAll(".project-card").forEach((card) => {
        card.querySelectorAll(".tag-list li").forEach((tag) => {
            if (tag.querySelector(".tag-button")) return;
            const label = tag.textContent.trim();
            const button = document.createElement("button");
            button.type = "button";
            button.className = "tag-button";
            button.textContent = label;
            button.setAttribute("aria-pressed", "false");
            tag.textContent = "";
            tag.classList.add("has-tag-button");
            tag.appendChild(button);

            button.addEventListener("click", () => {
                const active = button.getAttribute("aria-pressed") === "true";
                button.setAttribute("aria-pressed", String(!active));
                button.classList.toggle("is-active", !active);
            });
        });

        if (!finePointer || reduceMotion || isLowPower()) return;

        card.addEventListener("pointermove", (event) => {
            if (event.pointerType !== "mouse") return;
            const rect = card.getBoundingClientRect();
            const px = (event.clientX - rect.left) / rect.width - 0.5;
            const py = (event.clientY - rect.top) / rect.height - 0.5;
            card.style.setProperty("--rx", `${(-py * 5).toFixed(2)}deg`);
            card.style.setProperty("--ry", `${(px * 5).toFixed(2)}deg`);
            card.style.setProperty("--tx", `${(px * 4).toFixed(2)}px`);
            card.style.setProperty("--ty", `${(py * 4).toFixed(2)}px`);
        });
        card.addEventListener("pointerleave", () => {
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
            card.style.setProperty("--tx", "0px");
            card.style.setProperty("--ty", "0px");
        });
    });
}

function initTimeline() {
    const details = Array.from(document.querySelectorAll(".timeline details"));
    details.forEach((item) => {
        item.addEventListener("toggle", () => {
            if (!item.open) return;
            details.forEach((other) => {
                if (other !== item) other.open = false;
            });
        });
    });
}

function initOscilloscope() {
    if (reduceMotion || isLowPower()) return;
    const panel = document.querySelector(".scope-panel");
    const wave = document.querySelector(".scope-wave");
    if (!panel || !wave) return;

    let visible = false;
    let last = 0;
    let phase = 0;

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
        }, { threshold: 0.08 });
        observer.observe(panel);
    } else {
        visible = true;
    }

    function frame(time) {
        if (visible && time - last > 34) {
            phase += 0.06;
            let path = "M0 75";
            for (let x = 0; x <= 1000; x += 40) {
                const envelope = 0.7 + Math.sin((x / 1000) * Math.PI * 2 + phase * 0.4) * 0.3;
                const y = 75 + Math.sin((x / 1000) * Math.PI * 8 + phase) * 28 * envelope;
                path += `L${x} ${y.toFixed(1)}`;
            }
            wave.setAttribute("d", path);
            last = time;
        }
        window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
}

function initPointerEffects() {
    if (!finePointer || reduceMotion || isLowPower()) return;

    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);

    let pointerX = 0;
    let pointerY = 0;
    let ticking = false;

    document.addEventListener("mousemove", (event) => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        glow.classList.add("is-visible");
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
            glow.style.transform = `translate3d(${pointerX - 210}px, ${pointerY - 210}px, 0)`;
            ticking = false;
        });

        const target = event.target.closest(".btn, .highlight-btn, .gallery-open, .footer-top");
        if (!target) return;
        const rect = target.getBoundingClientRect();
        const mx = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
        const my = ((event.clientY - rect.top) / rect.height - 0.5) * 8;
        target.style.setProperty("--mx", `${mx.toFixed(2)}px`);
        target.style.setProperty("--my", `${my.toFixed(2)}px`);
    }, { passive: true });

    document.addEventListener("mouseout", (event) => {
        const target = event.target.closest(".btn, .highlight-btn, .gallery-open, .footer-top");
        if (!target) return;
        target.style.setProperty("--mx", "0px");
        target.style.setProperty("--my", "0px");
    });

    document.addEventListener("mouseleave", () => glow.classList.remove("is-visible"));
}

function initFooter() {
    const year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());

    document.getElementById("backToTop")?.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
}

export function initCoreInteractions() {
    initTheme();
    initNavigation();
    initScrollState();
    initTypedRole();
    initReveal();
    initAchievementStory();
    initProjectFilters();
    initTabs();
    initHeroHighlights();
    initProjectInteractions();
    initProjectModals();
    initTimeline();
    initOscilloscope();
    initPointerEffects();
    initFooter();
}
