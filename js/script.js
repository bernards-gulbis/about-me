/* ==========================================================================
   Bernards Gulbis - Portfolio Website
   Dark/light toggle, hamburger menu, scroll animations, active nav
   ========================================================================== */

(function () {
    'use strict';

    /* --- Dark/Light Mode Toggle --- */

    const themeToggle = document.getElementById('themeToggle');
    const htmlElement = document.documentElement;
    const THEME_KEY = 'bg-portfolio-theme';

    function setTheme(theme) {
        htmlElement.setAttribute('data-theme', theme);
        themeToggle.setAttribute('aria-label',
            theme === 'dark' ? themeToggle.dataset.labelDark : themeToggle.dataset.labelLight
        );
    }

    // The inline head script already resolved the theme. Reuse that value
    // rather than reading optional browser storage again.
    setTheme(htmlElement.getAttribute('data-theme'));

    themeToggle.addEventListener('click', function () {
        const newTheme = htmlElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        htmlElement.classList.add('transitioning');
        setTheme(newTheme);
        setTimeout(function () { htmlElement.classList.remove('transitioning'); }, 350);
        try {
            localStorage.setItem(THEME_KEY, newTheme);
        } catch (error) {
            // The toggle still works when the browser disallows persistence.
        }
    });

    /* --- Hamburger Menu (Mobile) --- */

    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('navLinks');

    const navLinksAll = navLinks.querySelectorAll('.nav__link');

    function setHamburgerExpanded(expanded) {
        hamburger.setAttribute('aria-expanded', expanded);
        hamburger.setAttribute('aria-label',
            expanded ? hamburger.dataset.labelClose : hamburger.dataset.labelOpen
        );
    }

    function closeMenu() {
        navLinks.classList.remove('open');
        setHamburgerExpanded(false);
    }

    hamburger.addEventListener('click', function () {
        const isExpanded = hamburger.getAttribute('aria-expanded') === 'true';
        setHamburgerExpanded(!isExpanded);
        navLinks.classList.toggle('open');
        if (!isExpanded && navLinksAll.length) {
            navLinksAll[0].focus();
        }
    });

    // Close mobile menu when a nav link is clicked
    navLinksAll.forEach(function (link) {
        link.addEventListener('click', closeMenu);
    });

    // Close mobile menu when we cross into desktop. Breakpoint mirrors the
    // `@media (max-width: 900px)` rule in css/style.css.
    const desktopQuery = window.matchMedia('(min-width: 901px)');
    const onDesktopCross = function (e) {
        if (e.matches) {
            const hamburgerHadFocus = document.activeElement === hamburger;
            closeMenu();
            // The desktop layout hides this button. Keep keyboard focus on
            // a visible navigation link instead of the hidden control.
            if (hamburgerHadFocus && navLinksAll.length) {
                navLinksAll[0].focus();
            }
        }
    };
    // `addEventListener` on MediaQueryList is Safari 14+; fall back to the
    // legacy `addListener` so Safari 13 doesn't throw and abort the IIFE.
    if (desktopQuery.addEventListener) {
        desktopQuery.addEventListener('change', onDesktopCross);
    } else {
        desktopQuery.addListener(onDesktopCross);
    }

    // Close mobile menu on Escape key
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && navLinks.classList.contains('open')) {
            closeMenu();
            hamburger.focus();
        }
    });

    /* --- Scroll Reveal (Intersection Observer) --- */

    // Content is visible by default. Only enable hiding after every target
    // has been registered, and leave navigation independent of animation.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        typeof IntersectionObserver === 'function') {
        let revealObserver;
        try {
            const revealElements = document.querySelectorAll('.reveal, .stagger');
            revealObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        revealObserver.unobserve(entry.target);
                    }
                });
            }, {
                // Reveal on first intersection, even when a group is taller
                // than the viewport at high zoom or on a small screen.
                threshold: 0,
                rootMargin: '0px 0px -50px 0px'
            });

            revealElements.forEach(function (el) {
                revealObserver.observe(el);
            });
            htmlElement.classList.add('reveal-enabled');
        } catch (error) {
            htmlElement.classList.remove('reveal-enabled');
            if (revealObserver) {
                try {
                    revealObserver.disconnect();
                } catch (cleanupError) {
                    // Failed animation cleanup must not disable navigation.
                }
            }
        }
    }

    /* --- Active Nav Link Highlighting --- */

    const nav = document.getElementById('nav');

    // This is a disclosure menu, so Tab can leave it without being trapped.
    // Close it once focus leaves the header so it cannot cover the next link.
    nav.addEventListener('focusout', function (event) {
        if (!nav.contains(event.relatedTarget)) {
            closeMenu();
        }
    });

    // Match the CSS scroll-padding-top so the probe line lines up with where
    // anchor links actually park each section.
    let scrollPaddingTop =
        parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) ||
        nav.offsetHeight;

    // Only track sections that have a corresponding nav link
    const navHrefs = {};
    navLinksAll.forEach(function (link) {
        navHrefs[link.getAttribute('href').substring(1)] = true;
    });
    const trackedSections = [];
    document.querySelectorAll('section[id]').forEach(function (section) {
        if (navHrefs[section.getAttribute('id')]) {
            trackedSections.push(section);
        }
    });

    let lastActiveId = '';

    function updateActiveNav() {
        const scrollPos = window.scrollY + scrollPaddingTop + 1;
        let currentId = '';

        trackedSections.forEach(function (section) {
            if (section.offsetTop <= scrollPos) {
                currentId = section.getAttribute('id');
            }
        });

        // A content-height final section may not reach the header probe before
        // scrolling ends. Keep its visible navigation state accurate at the end.
        const lastSection = trackedSections[trackedSections.length - 1];
        const atPageEnd = window.scrollY > 0 &&
            window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        if (lastSection && atPageEnd && lastSection.getBoundingClientRect().top < window.innerHeight) {
            currentId = lastSection.getAttribute('id');
        }

        if (currentId === lastActiveId) return;
        lastActiveId = currentId;

        navLinksAll.forEach(function (link) {
            const isCurrent = link.getAttribute('href') === '#' + currentId;
            link.classList.toggle('active', isCurrent);
            if (isCurrent) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    // Text resizing and translated labels can make the header wrap. Keep
    // anchor destinations and the active-section probe below its actual edge.
    function updateNavigationLayout() {
        scrollPaddingTop = Math.ceil(nav.getBoundingClientRect().height) + 12;
        htmlElement.style.setProperty('--nav-offset', scrollPaddingTop + 'px');
        updateActiveNav();
    }

    let ticking = false;
    window.addEventListener('scroll', function () {
        if (!ticking) {
            requestAnimationFrame(function () { updateActiveNav(); ticking = false; });
            ticking = true;
        }
    }, { passive: true });
    // Keep navigation links usable and controls hidden until all navigation
    // and theme handlers are ready. CSS supplies the layout without scripts.
    htmlElement.classList.add('nav-enhanced');
    updateNavigationLayout();
    window.addEventListener('resize', updateNavigationLayout, { passive: true });
    if (typeof ResizeObserver === 'function') {
        const navResizeObserver = new ResizeObserver(updateNavigationLayout);
        navResizeObserver.observe(nav);
    }

})();
