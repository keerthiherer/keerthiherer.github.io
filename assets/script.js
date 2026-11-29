(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var themeToggle = document.getElementById('themeToggle');
    var moonIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/></svg>';
    var sunIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

    function storedTheme() {
        try {
            return localStorage.getItem('theme');
        } catch (error) {
            return null;
        }
    }

    function saveTheme(value) {
        try {
            localStorage.setItem('theme', value);
        } catch (error) {
            return;
        }
    }

    function applyTheme(theme) {
        var isBench = theme === 'bench';
        if (isBench) {
            root.setAttribute('data-theme', 'bench');
        } else {
            root.removeAttribute('data-theme');
        }
        themeToggle.innerHTML = isBench ? moonIcon : sunIcon;
        themeToggle.setAttribute('aria-pressed', String(isBench));
        themeToggle.setAttribute('aria-label', isBench ? 'Switch to dark laboratory theme' : 'Switch to light bench theme');
    }

    applyTheme(storedTheme() === 'bench' ? 'bench' : 'dark');

    themeToggle.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'bench' ? 'dark' : 'bench';
        applyTheme(next);
        saveTheme(next);
    });

    var menuToggle = document.getElementById('menuToggle');
    var nav = document.getElementById('primaryNav');

    function setMenu(open) {
        nav.classList.toggle('is-open', open);
        document.body.classList.toggle('menu-open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }

    menuToggle.addEventListener('click', function () {
        setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
            setMenu(false);
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
            setMenu(false);
            menuToggle.focus();
        }
    });

    document.addEventListener('click', function (event) {
        if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
        if (nav.contains(event.target) || menuToggle.contains(event.target)) return;
        setMenu(false);
    });

    var progress = document.getElementById('scrollProgress');
    var header = document.getElementById('siteHeader');
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
    var sections = Array.prototype.slice.call(document.querySelectorAll('section[id]'));
    var ticking = false;

    function updateScrollState() {
        var doc = document.documentElement;
        var max = doc.scrollHeight - doc.clientHeight;
        var ratio = max > 0 ? doc.scrollTop / max : 0;
        progress.style.width = Math.min(100, Math.max(0, ratio * 100)) + '%';
        header.classList.toggle('is-scrolled', window.scrollY > 16);

        var currentId = '';
        sections.forEach(function (section) {
            if (window.scrollY >= section.offsetTop - 140) currentId = section.id;
        });
        navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === '#' + currentId);
        });
        ticking = false;
    }

    window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(updateScrollState);
    }, { passive: true });

    window.addEventListener('resize', updateScrollState);
    updateScrollState();

    var typedEl = document.getElementById('typed');
    var caret = document.querySelector('.caret');
    var phrases = [
        'Embedded systems & intelligent hardware',
        'Edge AI and TinyML development',
        'PCB and circuit design',
        'IoT systems and automation',
        'AI-assisted product engineering'
    ];

    if (reduceMotion) {
        typedEl.textContent = phrases[0];
        if (caret) caret.style.display = 'none';
    } else {
        var phraseIndex = 0;
        var charIndex = 0;
        var deleting = false;

        function typeStep() {
            var phrase = phrases[phraseIndex];
            if (!deleting) {
                charIndex += 1;
                typedEl.textContent = phrase.slice(0, charIndex);
                if (charIndex === phrase.length) {
                    deleting = true;
                    window.setTimeout(typeStep, 1800);
                    return;
                }
                window.setTimeout(typeStep, 42);
                return;
            }

            charIndex -= 1;
            typedEl.textContent = phrase.slice(0, charIndex);
            if (charIndex === 0) {
                deleting = false;
                phraseIndex = (phraseIndex + 1) % phrases.length;
                window.setTimeout(typeStep, 320);
                return;
            }
            window.setTimeout(typeStep, 24);
        }

        typedEl.textContent = phrases[0];
        charIndex = phrases[0].length;
        deleting = true;
        window.setTimeout(typeStep, 2200);
    }

    var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal:not(.in-view)'));
    if ('IntersectionObserver' in window && !reduceMotion) {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('in-view');
                revealObserver.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealItems.forEach(function (item) {
            revealObserver.observe(item);
        });
    } else {
        revealItems.forEach(function (item) {
            item.classList.add('in-view');
        });
    }

    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
    var projectCards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
    var filterStatus = document.getElementById('filterStatus');

    filterButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            var filter = button.getAttribute('data-filter');
            var shown = 0;

            filterButtons.forEach(function (item) {
                var active = item === button;
                item.classList.toggle('is-active', active);
                item.setAttribute('aria-pressed', String(active));
            });

            projectCards.forEach(function (card) {
                var visible = filter === 'all' || card.getAttribute('data-category') === filter;
                card.hidden = !visible;
                if (visible) shown += 1;
            });

            filterStatus.textContent = filter === 'all'
                ? 'Showing all ' + shown + ' projects'
                : 'Showing ' + shown + ' ' + (shown === 1 ? 'project' : 'projects') + ' in ' + button.textContent.trim();
        });
    });

    var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
    var tabPanels = Array.prototype.slice.call(document.querySelectorAll('.tab-panel'));

    function activateTab(button) {
        tabButtons.forEach(function (item) {
            var active = item === button;
            item.classList.toggle('is-active', active);
            item.setAttribute('aria-selected', String(active));
            item.setAttribute('tabindex', active ? '0' : '-1');
        });
        tabPanels.forEach(function (panel) {
            var active = panel.id === button.getAttribute('aria-controls');
            panel.classList.toggle('is-active', active);
            panel.hidden = !active;
        });
    }

    tabButtons.forEach(function (button, index) {
        button.addEventListener('click', function () {
            activateTab(button);
        });

        button.addEventListener('keydown', function (event) {
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
            event.preventDefault();
            var offset = event.key === 'ArrowRight' ? 1 : -1;
            var nextIndex = (index + offset + tabButtons.length) % tabButtons.length;
            tabButtons[nextIndex].focus();
            activateTab(tabButtons[nextIndex]);
        });
    });

    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
})();
