// ===== FLOATING PARTICLES BACKGROUND =====
(function initParticles() {
    const canvas = document.getElementById('particles-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#4A90D9', '#7cc0f0', '#9B59B6', '#FFD93D', '#FF6B6B', '#6BCB77'];

    class Particle {
        constructor() {
            this.reset();
            this.y = Math.random() * canvas.height;
        }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = canvas.height + 20;
            this.size = 4 + Math.random() * 8;
            this.speed = 0.3 + Math.random() * 0.6;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.opacity = 0.12 + Math.random() * 0.2;
            this.sway = Math.random() * 1.5 - 0.75;
            this.swaySpeed = 0.01 + Math.random() * 0.015;
            this.angle = Math.random() * Math.PI * 2;
            this.shape = Math.floor(Math.random() * 3); // 0=circle, 1=heart, 2=star
        }
        update() {
            this.y -= this.speed;
            this.angle += this.swaySpeed;
            this.x += Math.sin(this.angle) * this.sway;
            if (this.y < -20) this.reset();
        }
        drawHeart(x, y, s) {
            ctx.beginPath();
            ctx.moveTo(x, y + s * 0.3);
            ctx.bezierCurveTo(x - s, y - s * 0.5, x - s * 0.5, y - s, x, y - s * 0.5);
            ctx.bezierCurveTo(x + s * 0.5, y - s, x + s, y - s * 0.5, x, y + s * 0.3);
            ctx.fill();
        }
        drawStar(x, y, s) {
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
                const px = x + Math.cos(a) * s;
                const py = y + Math.sin(a) * s;
                i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.closePath(); ctx.fill();
        }
        draw() {
            ctx.globalAlpha = this.opacity;
            ctx.fillStyle = this.color;
            if (this.shape === 0) {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
                ctx.fill();
            } else if (this.shape === 1) {
                this.drawHeart(this.x, this.y, this.size);
            } else {
                this.drawStar(this.x, this.y, this.size);
            }
        }
    }

    for (let i = 0; i < 18; i++) particles.push(new Particle());

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => { p.update(); p.draw(); });
        ctx.globalAlpha = 1;
        requestAnimationFrame(animate);
    }
    animate();

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
})();

// ===== TYPEWRITER EFFECT =====
function typeWriter(element, text, speed = 60, callback) {
    let i = 0;
    element.textContent = '';
    function type() {
        if (i < text.length) {
            element.textContent += text.charAt(i);
            i++;
            setTimeout(type, speed);
        } else if (callback) {
            setTimeout(callback, 400);
        }
    }
    type();
}

// ===== SCREEN MANAGEMENT =====
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    setTimeout(() => {
        document.getElementById(screenId).classList.add('active');
    }, 500);
}

// ===== SCREEN 1: LOADING =====
(function initLoading() {
    const progressBar = document.getElementById('progress-bar');
    let progress = 0;

    const timer = setInterval(() => {
        progress += Math.random() * 15;
        if (progress >= 100) {
            clearInterval(timer);

            const tapBtn = document.getElementById('tap-to-continue');
            tapBtn.classList.add('visible');

            // Try to start music on any early interaction
            const startMusic = () => {
                const bgMusic = document.getElementById('bg-music');
                if (bgMusic && bgMusic.paused) {
                    bgMusic.currentTime = 100; // Start at 1:40
                    bgMusic.play().catch(e => console.error("Audio block:", e));
                }
                document.removeEventListener('click', startMusic);
                document.removeEventListener('touchstart', startMusic);
            };
            document.addEventListener('click', startMusic);
            document.addEventListener('touchstart', startMusic, {passive: true});

            function goNext() {
                startMusic(); // Ensure it starts if they only clicked this button
                showScreen('screen-fingerprint');
            }
            tapBtn.addEventListener('click', goNext);
        } else {
            progressBar.style.width = progress + '%';
        }
    }, 400);
})();

// ===== SCREEN 2: FINGERPRINT SCANNER =====
(function initFingerprint() {
    const area = document.getElementById('fingerprint-area');
    const progressContainer = document.getElementById('fp-progress-container');
    const progressBar = document.getElementById('fp-progress-bar');
    const status = document.getElementById('fp-status');

    let pressing = false;
    let progress = 0;
    const holdDuration = 2000;
    let startTime = 0;

    function startPress(e) {
        e.preventDefault();
        if (area.classList.contains('success')) return;
        pressing = true;
        startTime = Date.now() - (progress / 100) * holdDuration;
        area.classList.add('pressing');
        progressContainer.classList.add('visible');
        status.textContent = 'กำลังสแกน... 🔍';
        if (navigator.vibrate) navigator.vibrate(50);

        function update() {
            if (!pressing) return;
            const elapsed = Date.now() - startTime;
            progress = Math.min((elapsed / holdDuration) * 100, 100);
            progressBar.style.width = progress + '%';

            if (progress >= 100) {
                pressing = false;
                area.classList.remove('pressing');
                area.classList.add('success');
                status.textContent = 'ยืนยันตัวตนสำเร็จ ✓';
                status.classList.add('success');
                if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
                setTimeout(() => showScreen('screen-reasons'), 1200);
                return;
            }
            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }

    function endPress(e) {
        e.preventDefault();
        if (!pressing) return;
        pressing = false;
        area.classList.remove('pressing');
        if (progress < 100) {
            status.textContent = '';
            const fadeInterval = setInterval(() => {
                progress = Math.max(progress - 2, 0);
                progressBar.style.width = progress + '%';
                if (progress <= 0) {
                    clearInterval(fadeInterval);
                    progressContainer.classList.remove('visible');
                }
            }, 30);
        }
    }

    area.addEventListener('touchstart', startPress, { passive: false });
    area.addEventListener('touchend', endPress, { passive: false });
    area.addEventListener('touchcancel', endPress, { passive: false });
    area.addEventListener('mousedown', startPress);
    area.addEventListener('mouseup', endPress);
    area.addEventListener('mouseleave', endPress);
})();

// ===== SCREEN 2.5: REASONS SLIDESHOW =====
(function initReasons() {
    const reasonsData = [
        { text: 'ตั้งแต่มีเธอเข้ามาในชีวิต โลกของเค้าก็เปลี่ยนไป กลายเป็นโลกที่มีความหมายกว่าเดิมมากๆ', gif: 'olivia_wave.gif' },
        { text: 'เค้าชอบเวลาที่เราได้คุยกัน ได้หัวเราะด้วยกัน ทุกช่วงเวลาเหล่านั้นมันเยียวยาเค้าได้เสมอเลยนะ', gif: 'olivia_cute.gif' },
        { text: 'ขอบคุณนะที่คอยเป็นความสบายใจ คอยรับฟังและอยู่เคียงข้างกันมาตลอด', gif: 'olivia_cute.gif' },
        { text: 'บางครั้งเค้าอาจจะไม่ค่อยพูด หรือทำอะไรซึ้งๆ ไม่เก่ง แต่เค้าอยากให้เธอรู้ไว้นะ', gif: 'olivia_bored.gif' },
        { text: 'ว่าเธอคือคนที่เค้าอยากตื่นมาเจอทุกวัน และไม่อยากเสียไปไหนเลยจริงๆ 💙', gif: 'olivia_design.gif' }
    ];

    const slideshow = document.getElementById('reason-slideshow');
    const dotsContainer = document.getElementById('reason-dots');
    const nextBtn = document.getElementById('reason-next-btn');

    // Generate slides and dots dynamically
    reasonsData.forEach((r, i) => {
        // Slide
        const slide = document.createElement('div');
        slide.className = `reason-slide ${i === 0 ? 'active' : ''}`;
        slide.innerHTML = `
            <div class="reason-gif">
                <img src="${r.gif}" alt="Olivia">
            </div>
            <div class="reason-text-box">
                <span class="reason-number">0${i + 1}</span>
                <p class="reason-text" id="reason-text-${i}"></p>
            </div>
        `;
        slideshow.appendChild(slide);

        // Dot
        const dot = document.createElement('span');
        dot.className = `dot ${i === 0 ? 'active' : ''}`;
        dotsContainer.appendChild(dot);
    });

    const slides = document.querySelectorAll('.reason-slide');
    const dots = document.querySelectorAll('.dot');
    let currentSlide = 0;
    let isReasonsActive = false;

    function showSlide(index) {
        slides.forEach((s, i) => {
            s.classList.remove('active', 'exit');
            if (i < index) s.classList.add('exit');
        });
        slides[index].classList.add('active');
        dots.forEach((d, i) => d.classList.toggle('active', i === index));

        // Typewriter for reason text
        const textEl = document.getElementById(`reason-text-${index}`);
        typeWriter(textEl, reasonsData[index].text, 40);

        // Change button text on last slide
        if (index === reasonsData.length - 1) {
            nextBtn.textContent = 'ให้คำตอบเค้าหน่อยนะ 💙';
        } else {
            nextBtn.textContent = 'ถัดไป →';
        }
    }

    nextBtn.addEventListener('click', () => {
        currentSlide++;
        if (currentSlide >= reasonsData.length) {
            isReasonsActive = false;
            showScreen('screen-message');
            setTimeout(initQuestionScreen, 1200);
            return;
        }
        showSlide(currentSlide);
    });

    // Observe when reasons screen becomes active
    const observer = new MutationObserver(() => {
        const screen = document.getElementById('screen-reasons');
        if (screen.classList.contains('active') && !isReasonsActive) {
            isReasonsActive = true;
            currentSlide = 0;
            showSlide(0);
        }
    });
    observer.observe(document.getElementById('screen-reasons'), {
        attributes: true, attributeFilter: ['class']
    });
})();

// ===== SCREEN 3: QUESTION with typewriter =====
function initQuestionScreen() {
    const titleEl = document.getElementById('msg-title');
    const subtitleEl = document.getElementById('msg-subtitle');
    const buttonsEl = document.getElementById('msg-buttons');

    typeWriter(titleEl, 'เป็นแฟนกับเค้าได้ไหม? 💙', 70, () => {
        typeWriter(subtitleEl, 'เค้าสัญญาว่าจะดูแลเธอให้ดีที่สุดเท่าที่จะทำได้เลยนะ', 40, () => {
            buttonsEl.classList.add('visible');
        });
    });
}

// ===== CONFETTI EFFECT =====
function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces = [];
    const colors = ['#4A90D9', '#7cc0f0', '#FFD93D', '#FF6B6B', '#6BCB77', '#9B59B6', '#FF9F43'];

    class C {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = -20;
            this.w = 8 + Math.random() * 6;
            this.h = 4 + Math.random() * 4;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.vx = (Math.random() - 0.5) * 4;
            this.vy = 2 + Math.random() * 3;
            this.rot = Math.random() * 360;
            this.rs = (Math.random() - 0.5) * 10;
            this.op = 1;
            this.shape = Math.random() > 0.5 ? 'r' : 'c';
        }
        update() { this.x += this.vx; this.y += this.vy; this.vy += 0.05; this.rot += this.rs; this.op -= 0.003; }
        draw() {
            ctx.save(); ctx.translate(this.x, this.y);
            ctx.rotate((this.rot * Math.PI) / 180);
            ctx.globalAlpha = Math.max(this.op, 0);
            ctx.fillStyle = this.color;
            if (this.shape === 'r') ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
            else { ctx.beginPath(); ctx.arc(0, 0, this.w / 2, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
        }
    }

    // Heart-shaped confetti
    class Heart {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = -20;
            this.size = 8 + Math.random() * 10;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.vx = (Math.random() - 0.5) * 3;
            this.vy = 1.5 + Math.random() * 2;
            this.rot = Math.random() * 360;
            this.rs = (Math.random() - 0.5) * 6;
            this.op = 1;
        }
        update() { this.x += this.vx; this.y += this.vy; this.vy += 0.03; this.rot += this.rs; this.op -= 0.004; }
        draw() {
            ctx.save(); ctx.translate(this.x, this.y);
            ctx.rotate((this.rot * Math.PI) / 180);
            ctx.globalAlpha = Math.max(this.op, 0);
            ctx.fillStyle = this.color;
            ctx.beginPath();
            const s = this.size / 2;
            ctx.moveTo(0, s * 0.3);
            ctx.bezierCurveTo(-s, -s * 0.5, -s * 0.5, -s, 0, -s * 0.5);
            ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.5, 0, s * 0.3);
            ctx.fill(); ctx.restore();
        }
    }

    function wave() {
        for (let i = 0; i < 20; i++) pieces.push(new C());
        for (let i = 0; i < 6; i++) pieces.push(new Heart());
    }
    wave(); setTimeout(wave, 300); setTimeout(wave, 600); setTimeout(wave, 1000);

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = pieces.length - 1; i >= 0; i--) {
            pieces[i].update(); pieces[i].draw();
            if (pieces[i].op <= 0 || pieces[i].y > canvas.height + 20) pieces.splice(i, 1);
        }
        if (pieces.length > 0) requestAnimationFrame(animate);
    }
    animate();
}

// ===== HEARTS BURST from center =====
function launchHeartsBurst() {
    const container = document.getElementById('hearts-burst');
    const hearts = ['💙', '🩵', '💗', '✨', '⭐', '💫'];
    for (let i = 0; i < 20; i++) {
        const heart = document.createElement('span');
        heart.className = 'burst-heart';
        heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
        const angle = (Math.PI * 2 * i) / 20;
        const distance = 80 + Math.random() * 120;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;
        heart.style.left = '50%';
        heart.style.top = '40%';
        heart.style.setProperty('--tx', tx + 'px');
        heart.style.setProperty('--ty', ty + 'px');
        heart.style.animation = `burst-fly 1.5s ease-out ${i * 0.05}s forwards`;
        heart.style.fontSize = (0.8 + Math.random() * 1) + 'rem';
        container.appendChild(heart);
        setTimeout(() => heart.remove(), 2000);
    }
}

// Fix burst-fly to use custom properties
const burstStyle = document.createElement('style');
burstStyle.textContent = `
    @keyframes burst-fly {
        0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
        50% { opacity: 1; }
        100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1); opacity: 0; }
    }
`;
document.head.appendChild(burstStyle);

// ===== PHOTO GALLERY for success screen =====
const couplePhotos = [
    '62BFF72C-3A32-4E64-B765-2352680B736A.JPG',
    '16100718-D48D-40E9-A155-A68C5C92021B.JPG',
    'IMG_1693.jpg',
    'IMG_1747.JPG'
];

function createPhotoGallery() {
    const container = document.querySelector('.success-container');
    const galleryDiv = document.createElement('div');
    galleryDiv.className = 'photo-gallery';
    galleryDiv.innerHTML = `
        <div class="gallery-title">ช่วงเวลาของเรา 💙</div>
        <div class="gallery-track" id="gallery-track">
            ${couplePhotos.map((p, i) => `
                <div class="gallery-photo" style="--i:${i}">
                    <img src="${p}" alt="เราคู่กัน" loading="lazy">
                </div>
            `).join('')}
        </div>
    `;
    // Insert before promise
    const promise = container.querySelector('.success-promise');
    container.insertBefore(galleryDiv, promise);

    // Auto scroll gallery smoothly
    let scrollPos = 0;
    const track = galleryDiv.querySelector('#gallery-track');
    let scrollReq;
    
    function autoScroll() {
        scrollPos += 0.4; // Smooth, slow speed
        if (scrollPos >= track.scrollWidth - track.clientWidth) {
            scrollPos = 0; // Seamless reset
        }
        track.scrollLeft = scrollPos;
        scrollReq = requestAnimationFrame(autoScroll);
    }

    // Start auto-scroll if content overflows
    setTimeout(() => {
        if (track.scrollWidth > track.clientWidth) {
            autoScroll();
        }
    }, 1000);
}

// Gallery CSS
const galleryStyle = document.createElement('style');
galleryStyle.textContent = `
    .photo-gallery {
        margin: 1rem 0;
        opacity: 0;
        transform: translateY(15px);
        transition: opacity 0.8s ease, transform 0.8s ease;
    }
    .photo-gallery.visible {
        opacity: 1;
        transform: translateY(0);
    }
    .gallery-title {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--blue-500);
        margin-bottom: 0.8rem;
    }
    .gallery-track {
        display: flex;
        gap: 10px;
        overflow-x: auto;
        scroll-behavior: auto;
        padding: 4px;
        -ms-overflow-style: none;
        scrollbar-width: none;
    }
    .gallery-track::-webkit-scrollbar { display: none; }
    .gallery-photo {
        flex-shrink: 0;
        width: 130px;
        height: 160px;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 4px 15px rgba(74,144,217,0.2);
        border: 2px solid rgba(74,144,217,0.15);
        animation: photo-appear 0.6s ease calc(var(--i) * 0.15s) both;
    }
    @keyframes photo-appear {
        from { opacity: 0; transform: scale(0.9) translateY(10px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .gallery-photo img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.5s ease;
    }
    .gallery-photo:hover img {
        transform: scale(1.1);
    }
`;
document.head.appendChild(galleryStyle);

// ===== BUTTON HANDLERS =====
document.getElementById('btn-yes').addEventListener('click', () => {
    // Switch to Oggy remix
    const bgMusic = document.getElementById('bg-music');
    const successMusic = document.getElementById('success-music');
    if (bgMusic) {
        // Fade out current music
        let vol = bgMusic.volume;
        const fadeOut = setInterval(() => {
            vol -= 0.1;
            if (vol <= 0) {
                clearInterval(fadeOut);
                bgMusic.pause();
                bgMusic.volume = 1;
            } else {
                bgMusic.volume = vol;
            }
        }, 50);
    }
    if (successMusic) {
        successMusic.currentTime = 0;
        successMusic.play().catch(e => console.error("Audio:", e));
    }

    showScreen('screen-success');

    // Type success title
    setTimeout(() => {
        const titleEl = document.getElementById('success-title');
        typeWriter(titleEl, 'เย้! เราเป็นแฟนกันแล้วนะ 🎉', 60, () => {
            // Type success messages
            const text1 = document.getElementById('success-text-1');
            const text2 = document.getElementById('success-text-2');
            typeWriter(text1, 'ขอบคุณที่กดเลือกเค้า ตั้งแต่วินาทีนี้ไป ขอให้ทุกวันของเค้า เต็มไปด้วยรอยยิ้ม ความน่ารัก', 30, () => {
                typeWriter(text2, 'และความสบายใจแบบนี้ตลอดเลยนะ เค้าอาจไม่ได้เก่งที่สุด แต่สัญญาว่าจะตั้งใจรักและดูแลเธอให้ดีที่สุดเลย 💙', 30, () => {
                    // Show date
                    const dateEl = document.getElementById('success-date');
                    const dateValue = document.getElementById('date-value');
                    const now = new Date();
                    const thaiMonths = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
                    dateValue.textContent = `${now.getDate()} ${thaiMonths[now.getMonth()]} ${now.getFullYear() + 543}`;
                    dateEl.classList.add('visible');

                    // Show gallery
                    setTimeout(() => {
                        createPhotoGallery();
                        setTimeout(() => {
                            const gallery = document.querySelector('.photo-gallery');
                            if (gallery) gallery.classList.add('visible');
                        }, 100);
                    }, 400);

                    // Show promise
                    setTimeout(() => {
                        document.querySelector('.success-promise').classList.add('visible');
                    }, 800);
                });
            });
        });
    }, 800);

    // Effects
    setTimeout(() => launchHeartsBurst(), 600);
    setTimeout(() => launchConfetti(), 500);
    setTimeout(() => launchConfetti(), 2500);
    setTimeout(() => launchConfetti(), 4500);
    setTimeout(() => launchHeartsBurst(), 3000);
});

// NO button
let noCount = 0;
const noTexts = ['จริงเหรอ? 🥺', 'คิดใหม่สิ~ 💙', 'กดเป็นเถอะนะ 🩵', 'ไม่มีทางเลือกอื่นแล้ว 💗', '...กดเป็นเถอะ...'];

document.getElementById('btn-no').addEventListener('click', () => {
    noCount++;
    const btnYes = document.getElementById('btn-yes');
    const btnNo = document.getElementById('btn-no');
    const msgCard = document.querySelector('.msg-card');

    // Screen shake effect
    msgCard.classList.remove('card-shake');
    void msgCard.offsetWidth;
    msgCard.classList.add('card-shake');

    // Shake no button
    btnNo.classList.remove('shake');
    void btnNo.offsetWidth;
    btnNo.classList.add('shake');

    // Grow yes
    const scale = 1 + noCount * 0.12;
    const pad = 14 + noCount * 3;
    const fs = 1.2 + noCount * 0.08;
    btnYes.style.transform = `scale(${scale})`;
    btnYes.style.padding = `${pad}px ${pad * 2.5}px`;
    btnYes.style.fontSize = `${fs}rem`;
    btnYes.style.zIndex = '10';

    // Make No button run away after 2nd press
    if (noCount >= 2 && noCount < 5) {
        const rx = (Math.random() - 0.5) * 120;
        const ry = (Math.random() - 0.5) * 60;
        btnNo.style.transform = `translate(${rx}px, ${ry}px) scale(${Math.max(1 - noCount * 0.1, 0.5)})`;
        btnNo.style.opacity = Math.max(1 - noCount * 0.15, 0.3);
        btnNo.style.transition = 'all 0.4s cubic-bezier(0.68,-0.55,0.27,1.55)';
    }

    if (noCount <= noTexts.length) btnNo.textContent = noTexts[noCount - 1];

    // Swap to bored Olivia
    const msgImg = document.querySelector('.msg-character-img');
    if (msgImg && noCount === 1) msgImg.src = 'olivia_bored.gif';

    if (noCount >= 5) {
        btnNo.style.display = 'none';
        btnYes.style.transform = 'scale(1.2)';
        btnYes.style.width = '100%';
        btnYes.style.maxWidth = '280px';
        btnYes.style.padding = '18px 50px';
        btnYes.style.fontSize = '1.4rem';
        if (msgImg) msgImg.src = 'olivia_cute.gif';
    }
});

// ===== TOUCH/MOUSE TRAIL EFFECT =====
(function initTouchTrail() {
    const trailContainer = document.createElement('div');
    trailContainer.id = 'touch-trail';
    trailContainer.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:99;overflow:hidden;';
    document.body.appendChild(trailContainer);

    const trailColors = ['#4A90D9', '#7cc0f0', '#9B59B6', '#FFD93D', '#FF6B6B', '#6BCB77'];
    const trailShapes = ['♥', '★', '●', '✦', '◆'];

    function createTrailParticle(x, y) {
        const el = document.createElement('span');
        el.textContent = trailShapes[Math.floor(Math.random() * trailShapes.length)];
        el.style.cssText = `
            position:absolute;left:${x}px;top:${y}px;
            font-size:${8 + Math.random() * 12}px;
            color:${trailColors[Math.floor(Math.random() * trailColors.length)]};
            pointer-events:none;opacity:0.8;
            transition:all 0.8s ease-out;
            transform:scale(1);
        `;
        trailContainer.appendChild(el);

        requestAnimationFrame(() => {
            el.style.opacity = '0';
            el.style.transform = `translate(${(Math.random()-0.5)*40}px, ${-30 - Math.random()*30}px) scale(0.3) rotate(${Math.random()*180}deg)`;
        });
        setTimeout(() => el.remove(), 800);
    }

    let lastTrailTime = 0;
    function onMove(e) {
        const now = Date.now();
        if (now - lastTrailTime < 50) return; // throttle
        lastTrailTime = now;
        const x = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
        const y = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
        if (x && y) createTrailParticle(x, y);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('touchmove', onMove, { passive: true });
})();

// ===== 3D TILT EFFECT ON CARDS =====
(function initTilt() {
    function addTilt(card) {
        if (!card) return;
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.transform = `perspective(800px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(800px) rotateY(0) rotateX(0)';
            card.style.transition = 'transform 0.5s ease';
        });
        card.addEventListener('mouseenter', () => {
            card.style.transition = 'transform 0.1s ease';
        });
    }
    // Apply to all glass cards and fp-card-loading
    document.querySelectorAll('.glass-card, .fp-card-loading').forEach(addTilt);
})();

// ===== LIVE TOGETHER COUNTER =====
let togetherStartTime = null;

function startTogetherCounter() {
    togetherStartTime = Date.now();
    const counterEl = document.createElement('div');
    counterEl.id = 'together-counter';
    counterEl.innerHTML = `
        <div class="counter-label">เราเป็นแฟนกันมาแล้ว</div>
        <div class="counter-value" id="counter-value">0 วินาที</div>
    `;
    const promise = document.querySelector('.success-promise');
    if (promise) promise.parentNode.insertBefore(counterEl, promise);

    function updateCounter() {
        if (!togetherStartTime) return;
        const elapsed = Math.floor((Date.now() - togetherStartTime) / 1000);
        const el = document.getElementById('counter-value');
        if (!el) return;

        if (elapsed < 60) {
            el.textContent = `${elapsed} วินาที`;
        } else if (elapsed < 3600) {
            const m = Math.floor(elapsed / 60);
            const s = elapsed % 60;
            el.textContent = `${m} นาที ${s} วินาที`;
        } else {
            const h = Math.floor(elapsed / 3600);
            const m = Math.floor((elapsed % 3600) / 60);
            const s = elapsed % 60;
            el.textContent = `${h} ชั่วโมง ${m} นาที ${s} วินาที`;
        }
        requestAnimationFrame(updateCounter);
    }
    requestAnimationFrame(updateCounter);
}

// ===== INJECT EXTRA CSS =====
const extraStyle = document.createElement('style');
extraStyle.textContent = `
    .card-shake {
        animation: card-shake-anim 0.4s ease;
    }
    @keyframes card-shake-anim {
        0%, 100% { transform: translateX(0); }
        15% { transform: translateX(-6px) rotate(-0.5deg); }
        30% { transform: translateX(6px) rotate(0.5deg); }
        45% { transform: translateX(-4px); }
        60% { transform: translateX(4px); }
        75% { transform: translateX(-2px); }
    }
    #together-counter {
        padding: 0.6rem;
        border-radius: 12px;
        margin-top: 0.8rem;
        background: linear-gradient(135deg, rgba(107,203,119,0.08), rgba(74,144,217,0.08));
        border: 1px solid rgba(107,203,119,0.15);
        opacity: 0;
        transform: translateY(10px);
        animation: fadeUp 0.8s ease 0.3s forwards;
    }
    @keyframes fadeUp {
        to { opacity: 1; transform: translateY(0); }
    }
    .counter-label {
        font-size: 0.7rem;
        color: var(--text-muted);
        font-weight: 400;
        margin-bottom: 2px;
    }
    .counter-value {
        font-size: 1.05rem;
        font-weight: 700;
        background: linear-gradient(135deg, #6BCB77, #4A90D9);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        font-variant-numeric: tabular-nums;
    }
`;
document.head.appendChild(extraStyle);

// Hook counter into success screen
const origYesHandler = document.getElementById('btn-yes');
origYesHandler.addEventListener('click', () => {
    setTimeout(startTogetherCounter, 4000);
}, { once: true });

// ===== WINDOW RESIZE =====
window.addEventListener('resize', () => {
    const c = document.getElementById('confetti-canvas');
    if (c) { c.width = window.innerWidth; c.height = window.innerHeight; }
});
