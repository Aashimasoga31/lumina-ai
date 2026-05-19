document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. Custom Interactive Cursor ---
    const cursorDot = document.querySelector('.cursor-dot');
    const cursorOutline = document.querySelector('.cursor-outline');
    const hoverTargets = document.querySelectorAll('.hover-target, a, button, input');

    if (window.matchMedia("(pointer: fine)").matches) {
        window.addEventListener('mousemove', (e) => {
            const posX = e.clientX;
            const posY = e.clientY;
            
            cursorDot.style.left = `${posX}px`;
            cursorDot.style.top = `${posY}px`;
            
            cursorOutline.animate({
                left: `${posX}px`,
                top: `${posY}px`
            }, { duration: 500, fill: "forwards" });
        });

        hoverTargets.forEach(target => {
            target.addEventListener('mouseenter', () => {
                document.body.classList.add('cursor-hovering');
            });
            target.addEventListener('mouseleave', () => {
                document.body.classList.remove('cursor-hovering');
            });
        });
    } else {
        cursorDot.style.display = 'none';
        cursorOutline.style.display = 'none';
    }

    // --- 2. Scroll Reveal & Navbar Effect ---
    const navbar = document.querySelector('.navbar');
    const revealElements = document.querySelectorAll('.reveal');
    let countersAnimated = false;

    const observerOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                
                if (entry.target.querySelector('.counter') && !countersAnimated) {
                    animateCounters();
                    countersAnimated = true;
                }
            }
        });
    }, observerOptions);

    revealElements.forEach(el => observer.observe(el));

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // --- 2.5 Mobile Menu Toggle ---
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', () => {
            navLinks.classList.toggle('show');
        });
        
        // Close menu when clicking a link
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('show');
            });
        });
    }

    // --- 3. Number Counter Animation ---
    function animateCounters() {
        const counters = document.querySelectorAll('.counter');
        const speed = 200;

        counters.forEach(counter => {
            const updateCount = () => {
                const target = +counter.getAttribute('data-target');
                const count = +counter.innerText;
                const inc = target / speed;

                if (count < target) {
                    let nextVal = count + inc;
                    counter.innerText = target % 1 !== 0 ? nextVal.toFixed(2) : Math.ceil(nextVal);
                    setTimeout(updateCount, 10);
                } else {
                    counter.innerText = target;
                }
            };
            updateCount();
        });
    }

    // --- 4. REAL-TIME API Chat Interface ---
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const chatMessages = document.getElementById('chatMessages');

    // Typewriter effect for AI responses
    function typeWriterEffect(element, text, speed = 15) {
        let i = 0;
        element.innerHTML = '';
        return new Promise(resolve => {
            function type() {
                if (i < text.length) {
                    element.innerHTML += text.charAt(i);
                    i++;
                    chatMessages.scrollTop = chatMessages.scrollHeight;
                    setTimeout(type, speed);
                } else {
                    resolve();
                }
            }
            type();
        });
    }

    function addMessage(text, isUser = false) {
        return new Promise(async resolve => {
            const msgDiv = document.createElement('div');
            msgDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
            
            if (isUser) {
                msgDiv.innerHTML = `<div class="msg-content">${escapeHTML(text)}</div>`;
                chatMessages.appendChild(msgDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;
                resolve();
            } else {
                msgDiv.innerHTML = `
                    <div class="avatar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
                    <div class="msg-content typing-content"></div>
                `;
                chatMessages.appendChild(msgDiv);
                const contentDiv = msgDiv.querySelector('.typing-content');
                await typeWriterEffect(contentDiv, text);
                resolve();
            }
        });
    }

    async function handleSend(forcedText = null) {
        const text = forcedText || chatInput.value.trim();
        if (!text) return;
        
        chatInput.value = '';
        chatInput.disabled = true;
        sendBtn.disabled = true;
        
        // Render User Message
        await addMessage(text, true);
        
        // Show Loading Indicator
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'message ai-message';
        loadingDiv.innerHTML = `<div class="avatar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div><div class="msg-content"><span class="pulse-dot" style="display:inline-block; margin-right:8px; background:white;"></span> Thinking...</div>`;
        chatMessages.appendChild(loadingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            // Context prompt to keep the AI in character and responses short
            const systemContext = " (Reply in 1 or 2 short sentences. You are Lumina, a helpful, advanced AI assistant.)";
            const fullPrompt = text + systemContext;
            
            // Using Pollinations AI Free Text API
            const response = await fetch('https://text.pollinations.ai/' + encodeURIComponent(fullPrompt));
            
            if (!response.ok) throw new Error('API Error');
            
            const aiText = await response.text();
            
            // Remove loading and show real response
            loadingDiv.remove();
            await addMessage(aiText, false);

        } catch (error) {
            console.error("Chat API Error:", error);
            loadingDiv.remove();
            await addMessage("My neural link is currently unstable. Please try again later.", false);
        }

        chatInput.disabled = false;
        sendBtn.disabled = false;
        if(!forcedText) chatInput.focus();
    }

    sendBtn.addEventListener('click', () => handleSend());
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSend();
    });

    // --- 5. Pricing Toggle ---
    const toggle = document.getElementById('pricingToggle');
    const amounts = document.querySelectorAll('.amount');
    
    toggle.addEventListener('change', (e) => {
        const isYearly = e.target.checked;
        document.getElementById('monthlyLabel').classList.toggle('active', !isYearly);
        document.getElementById('yearlyLabel').classList.toggle('active', isYearly);

        amounts.forEach(amountSpan => {
            amountSpan.style.opacity = '0';
            setTimeout(() => {
                let targetVal = isYearly ? amountSpan.getAttribute('data-yearly') : amountSpan.getAttribute('data-monthly');
                
                let currentVal = parseInt(amountSpan.innerText);
                let endVal = parseInt(targetVal);
                let duration = 300;
                let startTime = null;

                function animateNum(currentTime) {
                    if (!startTime) startTime = currentTime;
                    let progress = Math.min((currentTime - startTime) / duration, 1);
                    amountSpan.innerText = Math.floor(progress * (endVal - currentVal) + currentVal);
                    if (progress < 1) {
                        requestAnimationFrame(animateNum);
                    } else {
                        amountSpan.innerText = targetVal;
                        amountSpan.style.opacity = '1';
                    }
                }
                requestAnimationFrame(animateNum);
            }, 150);
        });
    });

    // --- 6. Testimonials Carousel ---
    const track = document.getElementById('testimonialTrack');
    const cards = Array.from(track.children);
    const nextButton = document.getElementById('btnNext');
    const prevButton = document.getElementById('btnPrev');
    const dotsNav = document.getElementById('carouselDots');
    
    let currentIndex = 0;

    cards.forEach((_, idx) => {
        const dot = document.createElement('div');
        dot.classList.add('dot-indicator');
        if(idx === 0) dot.classList.add('active');
        dot.addEventListener('click', () => moveToSlide(idx));
        dotsNav.appendChild(dot);
    });
    
    const dots = Array.from(dotsNav.children);

    function moveToSlide(index) {
        track.style.transform = `translateX(-${index * 100}%)`;
        cards.forEach(c => c.classList.remove('active'));
        dots.forEach(d => d.classList.remove('active'));
        
        cards[index].classList.add('active');
        dots[index].classList.add('active');
        currentIndex = index;
    }

    nextButton.addEventListener('click', () => {
        currentIndex = (currentIndex === cards.length - 1) ? 0 : currentIndex + 1;
        moveToSlide(currentIndex);
    });

    prevButton.addEventListener('click', () => {
        currentIndex = (currentIndex === 0) ? cards.length - 1 : currentIndex - 1;
        moveToSlide(currentIndex);
    });

    moveToSlide(0);

    // --- 7. Form Submission ---
    document.getElementById('subscribeForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = document.getElementById('submitBtn');
        const msg = document.getElementById('formMessage');
        
        btn.innerHTML = '<span class="pulse-dot" style="display:inline-block; margin-right:8px; background:white;"></span> Processing...';
        btn.disabled = true;
        
        setTimeout(() => {
            msg.textContent = 'API Keys generated! Check your email.';
            msg.style.color = '#27c93f';
            msg.style.marginTop = '1rem';
            btn.innerHTML = 'Account Created';
        }, 1500);
    });

    // --- 8. Product Tour Guide (Driver.js) ---
    const driverObj = window.driver.js.driver({
        showProgress: true,
        animate: true,
        steps: [
            { element: '.chat-card', popover: { title: 'Neural Engine Interface', description: 'This is where you interact directly with our AI. It processes commands in real-time. Try typing "Hello" later!', side: "left", align: 'start' }},
            { element: '.features', popover: { title: 'Advanced Architecture', description: 'Our platform is built for zero latency and quantum-level security. We handle the heavy lifting.', side: "bottom", align: 'center' }},
            { element: '.dashboard-card', popover: { title: 'Live Analytics', description: 'Monitor your API usage, requests, and uptime live. Watch these numbers tick up as you scroll!', side: "left", align: 'start' }},
            { element: '.pricing-section', popover: { title: 'Transparent Pricing', description: 'Choose the plan that fits you best. Click the toggle above to see our Yearly discounts.', side: "top", align: 'center' }}
        ]
    });

    const startTourBtn = document.getElementById('startTourBtn');
    const navTourBtn = document.getElementById('navTourBtn');

    if (startTourBtn) {
        startTourBtn.addEventListener('click', (e) => {
            e.preventDefault();
            driverObj.drive();
        });
    }

    if (navTourBtn) {
        navTourBtn.addEventListener('click', (e) => {
            e.preventDefault();
            driverObj.drive();
            // Close mobile menu if open
            const navLinks = document.getElementById('navLinks');
            if(navLinks) navLinks.classList.remove('show');
        });
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, tag => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'}[tag]));
    }
});
