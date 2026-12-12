// ===== Extra visual effects =====
// Scroll progress, rotating roles, 3D tilt with spotlight, magnetic buttons,
// cursor spotlight, staggered reveals and back-to-top. Everything here is
// decorative: the page reads fine if this file fails to load.
(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // ---- Scroll progress bar + back to top ----
    function initScrollProgress() {
        const bar = document.querySelector('.scroll-progress');
        const backToTop = document.getElementById('back-to-top');
        let ticking = false;

        function update() {
            const doc = document.documentElement;
            const max = doc.scrollHeight - doc.clientHeight;
            const pct = max > 0 ? (doc.scrollTop / max) * 100 : 0;
            if (bar) bar.style.width = pct + '%';
            if (backToTop) backToTop.classList.toggle('visible', doc.scrollTop > 600);
            ticking = false;
        }

        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(update);
                ticking = true;
            }
        }, { passive: true });
        update();

        if (backToTop) {
            backToTop.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
            });
        }
    }

    // ---- Rotating roles under the name ----
    function initRoleRotator() {
        const el = document.getElementById('role-rotator');
        if (!el) return;
        let roles;
        try {
            roles = JSON.parse(el.getAttribute('data-roles'));
        } catch (e) {
            return;
        }
        if (!Array.isArray(roles) || roles.length < 2 || reduceMotion) return;

        let roleIndex = 0;
        let charIndex = roles[0].length;
        let deleting = true;

        function tick() {
            const word = roles[roleIndex];
            if (deleting) {
                charIndex--;
                el.textContent = word.slice(0, charIndex);
                if (charIndex <= 0) {
                    deleting = false;
                    roleIndex = (roleIndex + 1) % roles.length;
                }
                setTimeout(tick, 35);
            } else {
                const next = roles[roleIndex];
                charIndex++;
                el.textContent = next.slice(0, charIndex);
                if (charIndex >= next.length) {
                    deleting = true;
                    setTimeout(tick, 2200);
                } else {
                    setTimeout(tick, 70);
                }
            }
        }

        setTimeout(tick, 3200);
    }

    // ---- 3D tilt + spotlight on cards ----
    function initTilt() {
        if (!finePointer || reduceMotion) return;
        const cards = document.querySelectorAll(
            '.project-card, .competition-card, .certification-card, .contact-social-card, .tilt'
        );

        cards.forEach(card => {
            card.classList.add('fx-tilt');
            const max = card.classList.contains('project-card') ? 6 : 8;

            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width;
                const y = (e.clientY - rect.top) / rect.height;
                card.style.setProperty('--mx', (x * 100) + '%');
                card.style.setProperty('--my', (y * 100) + '%');
                card.style.setProperty('--rx', ((0.5 - y) * max) + 'deg');
                card.style.setProperty('--ry', ((x - 0.5) * max) + 'deg');
                card.classList.add('fx-hover');
            });

            card.addEventListener('mouseleave', () => {
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
                card.classList.remove('fx-hover');
            });
        });
    }

    // ---- Magnetic buttons ----
    function initMagnetic() {
        if (!finePointer || reduceMotion) return;
        document.querySelectorAll('.magnetic').forEach(el => {
            el.addEventListener('mousemove', (e) => {
                const rect = el.getBoundingClientRect();
                const dx = e.clientX - (rect.left + rect.width / 2);
                const dy = e.clientY - (rect.top + rect.height / 2);
                el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
            });
            el.addEventListener('mouseleave', () => {
                el.style.transform = '';
            });
        });
    }

    // ---- Soft spotlight that follows the cursor across the page ----
    function initSpotlight() {
        const spot = document.querySelector('.spotlight');
        if (!spot || !finePointer || reduceMotion) return;
        document.addEventListener('mousemove', (e) => {
            spot.style.setProperty('--sx', e.clientX + 'px');
            spot.style.setProperty('--sy', e.clientY + 'px');
            spot.classList.add('on');
        }, { passive: true });
        document.addEventListener('mouseleave', () => spot.classList.remove('on'));
    }

    // ---- Stagger reveal delays inside grids ----
    function initStagger() {
        const groups = ['.projects-grid', '.competitions-grid', '.timeline', '.certifications-grid', '.tech-icons'];
        groups.forEach(sel => {
            document.querySelectorAll(sel).forEach(group => {
                Array.from(group.children).forEach((child, i) => {
                    child.style.transitionDelay = Math.min(i * 70, 560) + 'ms';
                });
            });
        });
        // Clear the delay after the reveal so hover effects stay snappy.
        document.addEventListener('transitionend', (e) => {
            const t = e.target;
            if (t.classList && t.classList.contains('active') && t.style.transitionDelay) {
                t.style.transitionDelay = '';
            }
        });
    }

    // ---- Tech icons pop in when their group scrolls into view ----
    function initIconPop() {
        if (reduceMotion || !('IntersectionObserver' in window)) return;
        const groups = document.querySelectorAll('.tech-icons');
        const obs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('pop-in');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });
        groups.forEach(g => {
            g.classList.add('pop-ready');
            obs.observe(g);
        });
    }

    // ---- Safety net: never leave content hidden ----
    function revealFallback() {
        setTimeout(() => {
            document.querySelectorAll('.reveal:not(.active)').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('active');
            });
        }, 1500);
    }

    // ---- Duplicate marquee items so the loop is seamless ----
    function initMarquee() {
        const track = document.querySelector('.marquee-track');
        if (!track || track.dataset.cloned) return;
        Array.from(track.children).forEach(item => {
            const clone = item.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            track.appendChild(clone);
        });
        track.dataset.cloned = '1';
    }

    function initYear() {
        const y = document.getElementById('year');
        if (y) y.textContent = new Date().getFullYear();
    }

    document.addEventListener('DOMContentLoaded', () => {
        initScrollProgress();
        initRoleRotator();
        initTilt();
        initMagnetic();
        initSpotlight();
        initStagger();
        initIconPop();
        revealFallback();
        initMarquee();
        initYear();
    });
})();
