// Show the cached thumbnail immediately. A late download must not replace a newer slide.
function createPhotoViewer(canvas, heightFraction) {
    let pending = null;

    function cancel() {
        if (pending) {
            pending.onload = pending.onerror = null;
            pending.removeAttribute('src');
            pending = null;
        }
    }

    function draw(image, boxWidth, boxHeight) {
        const lbCanvas = canvas;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        lbCanvas.width = Math.max(1, Math.round(boxWidth * ratio));
        lbCanvas.height = Math.max(1, Math.round(boxHeight * ratio));
        lbCanvas.style.width = boxWidth + 'px';
        lbCanvas.style.height = boxHeight + 'px';
        const ctx = lbCanvas.getContext('2d');
        ctx.drawImage(image, 0, 0, lbCanvas.width, lbCanvas.height);

        // --- Watermark ---
        const fontSize = Math.max(16, Math.round(lbCanvas.width * 0.035));
        ctx.save();
        ctx.globalAlpha = 0.30;
        ctx.fillStyle   = '#ffffff';
        ctx.font        = `600 ${fontSize}px Montserrat, sans-serif`;
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur  = 4;
        ctx.textAlign   = 'center';
        ctx.textBaseline = 'middle';

        // Repeat diagonally
        ctx.translate(lbCanvas.width / 2, lbCanvas.height / 2);
        ctx.rotate(-30 * Math.PI / 180);
        const text   = '© lazarusturnkey.com';
        const stepX  = lbCanvas.width  * 0.55;
        const stepY  = lbCanvas.height * 0.28;
        for (let y = -lbCanvas.height; y < lbCanvas.height; y += stepY) {
            for (let x = -lbCanvas.width; x < lbCanvas.width; x += stepX) {
                ctx.fillText(text, x, y);
            }
        }
        ctx.restore();
    }

    function show(thumb) {
        cancel();
        const full = thumb.dataset.full || thumb.currentSrc || thumb.src;
        const width = Number(thumb.getAttribute('width')) || thumb.naturalWidth;
        const height = Number(thumb.getAttribute('height')) || thumb.naturalHeight;
        const scale = Math.min(window.innerWidth * 0.9 / width, window.innerHeight * heightFraction / height);
        const boxWidth = Math.round(width * scale);
        const boxHeight = Math.round(height * scale);
        canvas.setAttribute('aria-label', thumb.alt);
        if (thumb.complete && thumb.naturalWidth) {
            draw(thumb, boxWidth, boxHeight);
            if (thumb.currentSrc === new URL(full, document.baseURI).href) return;
        } else {
            canvas.width = 1;
            canvas.height = 1;
        }
        const image = new Image();
        pending = image;
        image.onload = () => {
            if (image !== pending) return;
            pending = null;
            draw(image, boxWidth, boxHeight);
        };
        image.onerror = () => {
            if (image === pending) pending = null;
        };
        image.src = full;
    }

    return { show, cancel };
}

// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {

    // 1. Mobile Hamburger Menu Toggle
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (hamburger) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
    }

    // Close mobile menu when a link is clicked
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (hamburger && hamburger.classList.contains('active')) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            }
        });
    });

    // 2. Sticky Navbar & Scroll Styling
    const navbar = document.querySelector('.navbar');

    function updateNavbar() {
        if (!navbar) return;
        
        const isHomePage = window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/');
        
        if (window.scrollY > 50 || !isHomePage) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }

    if (navbar) {
        window.addEventListener('scroll', updateNavbar);
        updateNavbar(); // Initial check
    }

    // 3. Smooth Scrolling for Anchor Links (safeguard for older browsers)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            // Only prevent default if the target is actually on the CURRENT page
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                targetElement.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // 4. Basic Contact Form Validation/Handling
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('form-status');

    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Sending...';
            submitBtn.disabled = true;

            const data = new FormData(contactForm);

            try {
                const response = await fetch(contactForm.action, {
                    method: 'POST',
                    body: data,
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                if (response.ok) {
                    formStatus.textContent = 'Thank you for your message. We will get back to you shortly!';
                    formStatus.className = 'form-status success';
                    contactForm.reset();

                    // Google Ads conversion tracking snippet
                    if (typeof gtag === 'function') {
                        gtag('event', 'conversion', {'send_to': 'AW-18018065080/ZMV1CO-b0P8cELi1149D'});
                    }
                } else {
                    const errorData = await response.json();
                    if (Object.hasOwn(errorData, 'errors')) {
                        formStatus.textContent = errorData.errors.map(error => error.message).join(', ');
                    } else {
                        formStatus.textContent = 'Oops! There was a problem submitting your form.';
                    }
                    formStatus.className = 'form-status error';
                }
            } catch (error) {
                formStatus.textContent = 'Oops! There was a problem submitting your form.';
                formStatus.className = 'form-status error';
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;

                // Clear message after 5 seconds
                setTimeout(() => {
                    formStatus.textContent = '';
                    formStatus.className = 'form-status';
                }, 5000);
            }
        });
    }

    // 5. Update Current Year in Footer
    const currentYearSpan = document.getElementById('currentYear');
    if (currentYearSpan) {
        currentYearSpan.textContent = new Date().getFullYear();
    }

    // 6. Scroll Reveal Animation
    const revealElements = document.querySelectorAll('.reveal');
    
    if (revealElements.length > 0 && 'IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry, index) => {
                if (entry.isIntersecting) {
                    // Stagger the reveal with a slight delay per element
                    setTimeout(() => {
                        entry.target.classList.add('revealed');
                    }, index * 100);
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.15,
            rootMargin: '0px 0px -40px 0px'
        });

        revealElements.forEach(el => revealObserver.observe(el));
    } else {
        // Fallback: just show everything
        revealElements.forEach(el => el.classList.add('revealed'));
    }

    // 7. Lightbox for Galleries — canvas watermark
    if (!document.getElementById('lightbox')) {
        const lightbox = document.createElement('div');
        lightbox.id = 'lightbox';
        lightbox.className = 'lightbox';
        document.body.appendChild(lightbox);

        // Close button
        const lbClose = document.createElement('button');
        lbClose.className = 'lightbox-close';
        lbClose.innerHTML = '&times;';
        lbClose.setAttribute('aria-label', 'Close');
        lightbox.appendChild(lbClose);

        // Use a canvas instead of <img> so we can paint the watermark
        const lbCanvas = document.createElement('canvas');
        lbCanvas.className = 'lightbox-canvas';
        lightbox.appendChild(lbCanvas);

        const viewer = createPhotoViewer(lbCanvas, 0.90);

        const galleryImages = document.querySelectorAll('.service-gallery img, .project-gallery img, .project-img, .photo-gallery img, .about-image-wrapper img');
        galleryImages.forEach(img => {
            img.style.cursor = 'pointer';
            img.addEventListener('click', () => {
                lightbox.classList.add('active');
                viewer.show(img);
            });
        });

        function closeLightbox() { viewer.cancel(); lightbox.classList.remove('active'); }
        lbClose.addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });
        lightbox.addEventListener('click', closeLightbox);
        lbCanvas.addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });
    }

    // 8. Cookie Consent & Google Analytics
    const measurementId = 'G-10SZRQJE24';
    
    function loadGoogleAnalytics() {
        const script1 = document.createElement('script');
        script1.async = true;
        script1.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
        document.head.appendChild(script1);

        const script2 = document.createElement('script');
        script2.innerHTML = `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${measurementId}');
        `;
        document.head.appendChild(script2);
    }

    // Check localStorage
    if (localStorage.getItem('cookieConsent') === 'accepted') {
        loadGoogleAnalytics();
    } else if (!localStorage.getItem('cookieConsent')) {
        // Build the banner
        const banner = document.createElement('div');
        banner.className = 'cookie-banner';
        banner.innerHTML = `
            <div class="cookie-content container">
                <p>We use cookies and Google Analytics to monitor traffic and improve your experience on our site. Do you accept these tracking cookies?</p>
                <div class="cookie-buttons">
                    <button id="btn-accept-cookies" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.85rem;">Accept</button>
                    <button id="btn-decline-cookies" class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.85rem; border-color: var(--color-primary); color: var(--color-primary);">Decline</button>
                </div>
            </div>
        `;
        document.body.appendChild(banner);

        document.getElementById('btn-accept-cookies').addEventListener('click', () => {
            localStorage.setItem('cookieConsent', 'accepted');
            banner.classList.add('hidden');
            loadGoogleAnalytics();
        });

        document.getElementById('btn-decline-cookies').addEventListener('click', () => {
            localStorage.setItem('cookieConsent', 'declined');
            banner.classList.add('hidden');
        });
    }
    // 9. FAQ Accordion Logic
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const questionBtn = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        if (questionBtn && answer) {
            questionBtn.addEventListener('click', () => {
                const isOpen = item.classList.contains('active');
                
                // Close all
                faqItems.forEach(otherItem => {
                    otherItem.classList.remove('active');
                    const otherAnswer = otherItem.querySelector('.faq-answer');
                    if(otherAnswer) otherAnswer.style.maxHeight = null;
                });
                
                // Toggle current
                if (!isOpen) {
                    item.classList.add('active');
                    answer.style.maxHeight = answer.scrollHeight + 50 + "px";
                }
            });
        }
    });

    // 10. Dynamic Watermark injection for service galleries
    const serviceImages = document.querySelectorAll('.service-gallery img, .project-gallery img');
    serviceImages.forEach(img => {
        if (!img.parentElement.classList.contains('service-watermark-wrapper')) {
            const wrapper = document.createElement('div');
            wrapper.className = 'service-watermark-wrapper';
            img.parentNode.insertBefore(wrapper, img);
            wrapper.appendChild(img);
        }
    });

    // 11. WhatsApp Conversion Tracking
    const whatsappBtns = document.querySelectorAll('.whatsapp-button');
    whatsappBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof gtag === 'function') {
                gtag('event', 'conversion', {
                    'send_to': 'AW-18018065080/tqp3CO3W0f8cELi1149D',
                    'value': 1.0,
                    'currency': 'EUR'
                });
            }
        });
    });

    // 12. Phone Link Conversion Tracking
    const phoneLinks = document.querySelectorAll('a[href^="tel:"]');
    phoneLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (typeof gtag === 'function') {
                gtag('event', 'conversion', {
                    'send_to': 'AW-18018065080/wlwXCIyd1f8cELi1149D',
                    'value': 1.0,
                    'currency': 'EUR'
                });
            }
        });
    });

    // 13. Email Link Conversion Tracking
    const emailLinks = document.querySelectorAll('a[href^="mailto:"]');
    emailLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (typeof gtag === 'function') {
                gtag('event', 'conversion', {
                    'send_to': 'AW-18018065080/Vj6DCO3w3f8cELi1149D',
                    'value': 1.0,
                    'currency': 'EUR'
                });
            }
        });
    });

});
