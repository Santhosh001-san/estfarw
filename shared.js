/**
 * ==========================================================================
 * ESTELLE "COMMANDER" FAREWELL TRIBUTE - SHARED SCRIPT
 * Configuration, Canvas Starfield, Typewriter & Interactions
 * ==========================================================================
 */

// ==========================================================================
// 1. EDITABLE CONFIGURATION OBJECT
// Customize names, memories, and letter contents here without editing HTML!
// ==========================================================================
const SITE_CONFIG = {
  recipient: {
    name: "Estelle",
    callsign: "Commander",
    subtitle: "For Estelle, My Commander 🌙"
  },

  // Farewell Letter Content (Displayed on letter.html and downloaded on goodbye.html)
  letter: {
    salutation: "To Estelle, my Commander 🌙",
    paragraphs: [
      "Hey, Commander…",
      "I don't really know how to put everything into words, but I wanted to make this little corner of the internet just for you.",
      "Maybe one day, we'll stop talking here. Maybe this little part of our daily lives will become a memory. And maybe things won't always be the way they are now.",
      "But I don't want this goodbye to feel like all those moments meant nothing.",
      "You became someone special to me in a way I never really planned. The conversations, the little moments, the smiles, and even the ordinary days — they all became a part of a memory I'll carry with me.",
      "You know, Commander, unlike anyone else, you were always just completely, unapologetically yourself. That's honestly why I like you so much. Somewhere along the way, without me even noticing when it started, your presence stopped feeling ordinary to me. Maybe some feelings are quieter than grand declarations, yet deeper than anything I ever expected to carry—and just the warmth of your voice and the peace I feel talking with you stay with me long after our conversations end. What I do know is this: all the stories you told me, the stories I shared with you, and all your silly, wonderful jokes… Commander, I'm going to miss all of that so, so, so much.",
      "If this is the end of this chapter, I hope you know that I'm genuinely glad our paths crossed.",
      "Every single day I spent talking with you will always stay alive in my heart. I really hope you won't forget me, Commander.",
      "Please take good care of your health, and most importantly, take good care of your family and everyone around you. All the good things you are setting out to do will definitely happen for the best, so no matter what anyone says, please don't let it worry you. Just take good care of yourself and the people with you—everything good will happen.",
      "Also Commander, right after your college wraps up, you have that surgery coming up. Please eat well and nourish yourself with good, healthy food beforehand. I know surgeries can be painful and hurt, so I'll be praying to God with all my heart for you to stay strong and unafraid throughout it. I know how scary that operation room can feel... 😢 but I truly believe you will face it bravely, just like you always do. During that time, even if I'm far away and don't know what's happening moment by moment, my heart and thoughts will be right there with you, hoping and praying that everything goes smoothly and turns out completely fine.",
      "And more than that... one day, please come visit my home, Commander. If possible, bring your family along too! It might not be as big or grand as your home, but I think you'll truly like it. I'll take you around and show you all the wonderful places I know, and if I ever come over there, you have to promise to show me around too, okay?",
      "You don't owe me anything, Commander. No promises, no explanations, no pressure. I just wanted you to leave this little place knowing that you mattered.",
      "And wherever life takes you next, I hope you find happiness, peace, beautiful people, and a thousand little reasons to smile.",
      "Thank you for being my Estelle. Thank you for being my Commander.",
      "Maybe this is goodbye to a place, not to the memories it gave us.",
      "Take care of yourself, okay?",
      "Please guard your health gently, Commander—rest when your days grow heavy, nourish yourself well, and never neglect the quiet strength your body needs. Cherish the family who love you endlessly and hold close the true friends who bring light into every corner of your life. You deserve every bit of safety, warmth, and quiet joy this world can offer, surrounded by hearts that genuinely treasure your smile. Even from afar, I will always wish for every morning to find you healthier, brighter, and deeply cared for by everyone fortunate enough to walk beside you."
    ],
    closing: "— Yours lovingly, your silly goose, parting from you only for a little while ❤️"
  },

  heartConfession: {
    badge: "Kept Inside My Heart ❤️",
    title: "What My Heart Finally Needed To Tell You",
    salutation: "Commander Estelle,",
    paragraphs: [
      "Please forgive me first, Commander Estelle—because what I am about to tell you might come as a surprise, or maybe even make you feel a little sad or unsettled. I honestly don't know how you'll see me after reading this, yet I still want to be completely honest with you.",
      "In the beginning, I never looked at you with feelings like this, Commander; I truly saw you only as a friend. Something quietly shifted only recently—around two weeks ago, I think. Remember the day you said 'I like you so much,' and then spoke about having a 'holiday bf'? Hearing that hurt me more deeply than I ever expected, Commander. That entire night I couldn't eat properly or sleep, and my mind kept returning to those words until morning. Even now I still don't know how I managed to smile and lightly reply 'ohhhhh nice, Commander,' when honestly my heart still aches a little thinking about it.",
      "What I have been trying to say is… I think 🫣👉👈 I think 🫣👉👈 I fell for you, Commander.",
      "For a long time I told myself I should never say this aloud. But recently I watched a movie where a guy keeps his feelings hidden inside forever and watches a beautiful life slip past him—and I knew I didn't want to carry that silence for the rest of my life. Even more than that, you once told me to always speak whatever is in my heart without fear in front of you, Commander. So I gathered every ounce of courage to tell you the truth.",
      "I know how unexpected this must feel, and I'm even scared I might lose some of the respect you have for me. In my heart, I already half-expect you to tell me gently that something like this could never work between us. Even so, please believe this one truth: even if you cannot accept my feelings, I will still stay genuinely happy for you. You already know my constant wish—that you and your family always remain happy. To me, real feelings mean wanting you to succeed in life matters far more than whether my own feelings ever succeed.",
      "This isn't ordinary infatuation or casual fondness, Commander. Words honestly fall short of describing what grew inside me, except maybe one word people use rarely—it felt like discovering a 'soul mate.' Everything I ever felt before in life was fleeting infatuation, but what I feel for you reaches beyond anything I know how to name. Above all else, I want to see you soar and succeed in your business life and everything you build. Perhaps if my feelings succeeded, it could even bring complications for you through differences in status or culture—and even knowing the outcome might simply be failure for me, your smile and your family's happiness will always matter most.",
      "Still, deep down I quietly carry a small hope that fate might one day bring you searching for me—to stay right beside you—before I even reach where you are. Just as I believe in destiny in every other way, a quiet part of me hopes we were meant to be life partners, though only time knows what is written. For now, I also don't know how much time I'll have to talk like before, because I have competitive exams ahead that need my full focus—and that is part of why I'm stepping away. You always used to say 'I'll go, I'll go,' yet somehow it became me leaving first, Commander.",
      "And if destiny doesn't place us side by side, I will pray to God every single day that you find someone even better, kinder, and more wonderful than me—and always keep your family in my prayers too. You never need to worry about a single thing; my heart is already right there with you, wishing you safe and protected. If days ever feel overwhelming, please look at the small gift I sent or the photograph of myself I placed beside this journey—I hope it brings you a moment without stress.",
      "There is still so much left I wish I could say to you, expecting nothing at all in return except every good thing for you and your loved ones. Never worry, Commander—just remember there is one soul out here who will always hold you dear. Please forgive me if any of these words hurt your heart. Everything will turn out well, Commander. 💙"
    ],
    closing: "— Always quietly wishing for your smile, Your silly goose ❤️",
    poem: {
      defaultLang: "ta",
      labelTa: "தமிழ்",
      labelVi: "Tiếng Việt",
      headingTa: "என் மனதிலிருந்து ஒரு சிறு கவிதை",
      headingVi: "Đôi Dòng Thơ Khẽ Gửi Từ Trái Tim",
      linesTa: [
        "நீ என்னிடம் பேசத் தொடங்கிய நாளிலிருந்தே உன்னுள் ஏதோ ஓர் இனிய மாயம் இருப்பதை என் ஆறாம் அறிவு உணர்ந்தது;",
        "உன் அன்பான பார்வையிலும், மனம் திறந்து பேசும் இனிமையிலும், இறைவன் உன்னைப் படைத்த நேர்த்தியிலும் என் இதயம் மெதுவாய்த் தொலைந்து போகிறது;",
        "உன் குடும்பத்தை நீ நேசிக்கும் ஆழமும் என் மேல் காட்டிய மென்மையான பாசமும் உன்னை இன்னும் நெருக்கமாய் என் நெஞ்சில் பதித்ததடி;",
        "நாம் சேர்ந்தாலும் சேராவிட்டாலும், உனக்கும் உன் குடும்பத்திற்கும் நல்ல ஆரோக்கியமும், நிறைவான சமநிலையான வாழ்க்கையும், இதயத்திலும் இல்லத்திலும் அமைதியும், வாழ்நாள் முழுவதும் நீங்காத மகிழ்ச்சியும் அழகான தருணங்களும் நிலைத்திருக்க தினமும் வேண்டுவேன்;",
        "இத்தனை நாட்கள் இதமாய்ப் பேசிய பின் இப்படிச் சற்றே பிரிய நேர்ந்தாலும் — விரைவில் எல்லாம் அழகாய் நலமாகும் என்ற நம்பிக்கையோடு மென்மையாய் விடைபெறுகிறேன்."
      ],
      linesVi: [
        "Ngay từ ngày em bắt đầu trò chuyện cùng anh, giác quan thứ sáu đã khẽ cảm nhận nơi em một nét dịu dàng đầy mê hoặc;",
        "Trong ánh nhìn dịu dàng, nét ngọt ngào khi em chân thành sẻ chia và vẻ thanh tú Thượng Đế ban tặng, trái tim anh khẽ rung động mãi không thôi;",
        "Chính tình yêu thương sâu sắc em dành cho gia đình cùng sự dịu dàng em trao anh đã khắc hình bóng em thật gần trong tim anh;",
        "Dù mai này mình có chung đường hay không, anh vẫn luôn cầu chúc em và gia đình dồi dào sức khỏe, một cuộc sống viên mãn hài hòa, bình yên trong tim và mái ấm, cùng niềm hạnh phúc bền lâu với thật nhiều khoảnh khắc tươi đẹp suốt cuộc đời;",
        "Sau bao ngày chuyện trò êm đềm chẳng ngờ có lúc tạm chia xa — anh khẽ nói lời tạm biệt cùng niềm tin dịu ngọt rằng mọi điều tốt đẹp nhất rồi sẽ sớm mỉm cười với em."
      ]
    }
  },

  // Memory Cards (Displayed below the letter on letter.html)
  memories: [
    {
      id: "little-things",
      title: "The Little Things",
      tag: "Small Bright Sparks",
      icon: "✨",
      text: "The unexpected laughs, random check-ins, and shared thoughts that turned ordinary days into something genuinely warmer and brighter."
    },
    {
      id: "moments-worth-keeping",
      title: "Moments Worth Keeping",
      tag: "Unforgettable",
      icon: "🌌",
      text: "Honest conversations, mutual support, and having someone who truly understood without needing a million explanations."
    },
    {
      id: "chapter-remembered",
      title: "A Chapter I'll Remember",
      tag: "Lasting Impression",
      icon: "📖",
      text: "Walking away with nothing but gratitude and fondness for having crossed paths with you and cheered for you, Commander."
    }
  ],

  // Sequential Goodbye Messages (goodbye.html)
  goodbyeSequence: [
    "Some chapters end...",
    "Some memories stay...",
    "And some people will always have a special place in our story."
  ],

  finalFarewell: "Take care, Commander. Wherever life takes you, I hope it gives you countless reasons to smile. 💙",

  // Surprise for Commander (goodbye.html)
  surprise: {
    buttonLabel: "Surprise, Commander 🎁",
    badge: "A Little Secret",
    title: "A Little Surprise For You, Commander 🌙",
    lines: [
      "Commander, you've never actually seen what I look like, right? 🌙",
      "There's a little button down below... go ahead and take a peek if you're curious.",
      "Fair warning though haha: I'm definitely not some handsome prince or model—just a very ordinary, average guy. But well... here I am. 🙂"
    ],
    photoSrc: "assets/my-photo.jpg",
    fallbackPhotoSrc: "assets/placeholder-avatar.svg",
    photoCaption: "No matter how you look, you will always be beautiful to me, Commander. That's why you never need to send me your photo—just having my picture with you is more than enough. Whether you choose to keep it safe or not is entirely up to you. 💙\n\nAlso, I completely forgot to tell you one funny thing, Commander… this is honestly the single only decent photo I had of myself! 😅 All my other pictures look terrible haha. Even this one was taken back when I finished my internship, on the graduation day celebration held at that company. Aside from this, the only good photos I have are from when I was a little kid—I really don't have any other nice photos, Commander, sorry! 😔🫡"
  }
};

// Make config globally accessible
window.SITE_CONFIG = SITE_CONFIG;

// ==========================================================================
// 2. CANVAS STARFIELD ENGINE
// Supports ambient twinkling (Pages 1 & 2) and upward drift (Page 3)
// Respects prefers-reduced-motion
// ==========================================================================
class Starfield {
  constructor(canvasId, options = {}) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.mode = options.mode || 'ambient'; // 'ambient' or 'upward'
    this.stars = [];
    this.shootingStars = [];
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isRunning = false;
    this.animationId = null;

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Listen for changes in reduced motion preference
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
      if (this.reducedMotion) {
        this.shootingStars = [];
      }
    });

    this.createStars();
    this.start();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Recreate stars on significant size changes
    if (this.stars.length === 0 || Math.abs(this.stars.length - this.getStarCount()) > 50) {
      this.createStars();
    }
  }

  getStarCount() {
    const area = this.width * this.height;
    // Scale density based on screen size
    if (this.mode === 'upward') {
      return Math.floor(Math.min(220, Math.max(90, area / 5500)));
    }
    return Math.floor(Math.min(260, Math.max(100, area / 4800)));
  }

  createStars() {
    const count = this.getStarCount();
    this.stars = [];

    for (let i = 0; i < count; i++) {
      const isUpward = this.mode === 'upward';
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: Math.random() * 1.6 + 0.4,
        baseAlpha: Math.random() * 0.7 + 0.2,
        alpha: Math.random() * 0.7 + 0.2,
        twinkleSpeed: (Math.random() * 0.02 + 0.005) * (Math.random() > 0.5 ? 1 : -1),
        // For upward drift (goodbye.html)
        speedY: isUpward ? -(Math.random() * 0.45 + 0.15) : (Math.random() * 0.08 - 0.04),
        speedX: isUpward ? (Math.random() * 0.1 - 0.05) : (Math.random() * 0.08 - 0.04),
        color: this.getRandomStarColor()
      });
    }
  }

  getRandomStarColor() {
    const colors = [
      'rgba(240, 244, 255, ',   // Silver White
      'rgba(196, 181, 253, ',   // Soft Lavender
      'rgba(167, 139, 250, ',   // Radiant Purple
      'rgba(147, 197, 253, ',   // Pale Starlight Blue
      'rgba(255, 255, 255, '    // Pure Diamond White
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  spawnShootingStar() {
    if (this.reducedMotion || this.shootingStars.length > 1) return;

    // Shooting stars appear across the upper atmosphere
    const startX = Math.random() * (this.width * 0.85);
    const startY = Math.random() * (this.height * 0.45);
    const length = Math.random() * 90 + 70;
    const speed = Math.random() * 8 + 6;
    const angle = (Math.PI / 4) + (Math.random() * 0.2 - 0.1); // ~45 degrees

    this.shootingStars.push({
      x: startX,
      y: startY,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      length: length,
      life: 0,
      maxLife: 45 + Math.random() * 20,
      opacity: 1
    });
  }

  update() {
    // Star updates
    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];

      if (!this.reducedMotion) {
        // Twinkle
        star.alpha += star.twinkleSpeed;
        if (star.alpha >= 1 || star.alpha <= star.baseAlpha * 0.3) {
          star.twinkleSpeed = -star.twinkleSpeed;
        }

        // Drift motion
        star.y += star.speedY;
        star.x += star.speedX;

        // Wrap around boundaries
        if (this.mode === 'upward') {
          if (star.y < -5) {
            star.y = this.height + 5;
            star.x = Math.random() * this.width;
          }
        } else {
          if (star.y < -5) star.y = this.height + 5;
          if (star.y > this.height + 5) star.y = -5;
          if (star.x < -5) star.x = this.width + 5;
          if (star.x > this.width + 5) star.x = -5;
        }
      }
    }

    // Shooting stars update (Pages 1 & 2 mainly)
    if (!this.reducedMotion && this.mode !== 'upward') {
      // Small random chance to spawn a meteor
      if (Math.random() < 0.008) {
        this.spawnShootingStar();
      }

      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const meteor = this.shootingStars[i];
        meteor.x += meteor.dx;
        meteor.y += meteor.dy;
        meteor.life++;

        if (meteor.life > meteor.maxLife * 0.6) {
          meteor.opacity = 1 - (meteor.life - meteor.maxLife * 0.6) / (meteor.maxLife * 0.4);
        }

        if (meteor.life >= meteor.maxLife) {
          this.shootingStars.splice(i, 1);
        }
      }
    }
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw regular twinkling stars
    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];
      const alpha = Math.max(0.1, Math.min(1, star.alpha));

      this.ctx.beginPath();
      this.ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = `${star.color}${alpha})`;
      this.ctx.fill();

      // Soft glow for larger stars
      if (star.radius > 1.2) {
        this.ctx.beginPath();
        this.ctx.arc(star.x, star.y, star.radius * 2.2, 0, Math.PI * 2);
        this.ctx.fillStyle = `${star.color}${alpha * 0.25})`;
        this.ctx.fill();
      }
    }

    // Draw shooting stars
    for (let i = 0; i < this.shootingStars.length; i++) {
      const meteor = this.shootingStars[i];
      const tailX = meteor.x - (meteor.dx / Math.hypot(meteor.dx, meteor.dy)) * meteor.length;
      const tailY = meteor.y - (meteor.dy / Math.hypot(meteor.dx, meteor.dy)) * meteor.length;

      const gradient = this.ctx.createLinearGradient(tailX, tailY, meteor.x, meteor.y);
      gradient.addColorStop(0, 'rgba(167, 139, 250, 0)');
      gradient.addColorStop(0.7, `rgba(196, 181, 253, ${0.4 * meteor.opacity})`);
      gradient.addColorStop(1, `rgba(255, 255, 255, ${meteor.opacity})`);

      this.ctx.beginPath();
      this.ctx.moveTo(tailX, tailY);
      this.ctx.lineTo(meteor.x, meteor.y);
      this.ctx.strokeStyle = gradient;
      this.ctx.lineWidth = 1.8;
      this.ctx.stroke();

      // Meteor head glow
      this.ctx.beginPath();
      this.ctx.arc(meteor.x, meteor.y, 2, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 255, 255, ${meteor.opacity})`;
      this.ctx.fill();
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;

    const loop = () => {
      this.update();
      this.draw();
      this.animationId = requestAnimationFrame(loop);
    };

    loop();
  }

  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }
}

// ==========================================================================
// 3. TYPEWRITER EFFECT ENGINE (letter.html)
// ==========================================================================
class LetterTypewriter {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.paragraphs = options.paragraphs || SITE_CONFIG.letter.paragraphs;
    this.closing = options.closing || SITE_CONFIG.letter.closing;
    this.speed = options.speed || 18; // ms per character
    this.isComplete = false;
    this.currentParaIndex = 0;
    this.currentCharIndex = 0;
    this.timeoutId = null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.cursor = document.createElement('span');
    this.cursor.className = 'typewriter-cursor';
    this.cursor.setAttribute('aria-hidden', 'true');

    this.readAllBtn = document.getElementById(options.readAllBtnId || 'btnReadAll');
    this.statusText = document.getElementById(options.statusTextId || 'letterStatusText');

    this.init();
  }

  init() {
    if (this.readAllBtn) {
      this.readAllBtn.addEventListener('click', () => this.revealAll());
    }

    if (this.reducedMotion) {
      this.revealAll();
    } else {
      this.startTyping();
    }
  }

  startTyping() {
    this.container.innerHTML = '';
    this.currentParaEl = document.createElement('p');
    this.container.appendChild(this.currentParaEl);
    this.currentParaEl.appendChild(this.cursor);

    if (this.statusText) {
      this.statusText.textContent = "Commander's letter is unfolding…";
    }

    this.typeNextChar();
  }

  typeNextChar() {
    if (this.isComplete) return;

    const currentParagraph = this.paragraphs[this.currentParaIndex];

    if (this.currentCharIndex < currentParagraph.length) {
      const char = currentParagraph[this.currentCharIndex];
      // Insert character before cursor
      const textNode = document.createTextNode(char);
      this.currentParaEl.insertBefore(textNode, this.cursor);
      this.currentCharIndex++;

      // Natural pause on punctuation
      let delay = this.speed;
      if (['.', '!', '?'].includes(char)) delay += 120;
      else if ([',', '…', ';'].includes(char)) delay += 60;

      this.timeoutId = setTimeout(() => this.typeNextChar(), delay);
    } else {
      // Completed current paragraph, move to next
      this.currentParaIndex++;
      this.currentCharIndex = 0;

      if (this.currentParaIndex < this.paragraphs.length) {
        this.currentParaEl = document.createElement('p');
        this.container.appendChild(this.currentParaEl);
        this.currentParaEl.appendChild(this.cursor);
        this.timeoutId = setTimeout(() => this.typeNextChar(), 180);
      } else {
        // All paragraphs finished
        this.finishTyping();
      }
    }
  }

  finishTyping() {
    this.isComplete = true;
    if (this.cursor && this.cursor.parentNode) {
      this.cursor.parentNode.removeChild(this.cursor);
    }

    // Append signature
    if (this.closing) {
      const sigEl = document.createElement('div');
      sigEl.className = 'letter-signature';
      sigEl.textContent = this.closing;
      this.container.appendChild(sigEl);
    }

    if (typeof window.mountBigHeartTrigger === 'function') {
      window.mountBigHeartTrigger(this.container);
    }

    if (this.statusText) {
      this.statusText.textContent = 'Letter completely revealed 💌';
    }

    if (this.readAllBtn) {
      this.readAllBtn.innerHTML = '<span>All Read ✨</span>';
      this.readAllBtn.disabled = true;
      this.readAllBtn.style.opacity = '0.7';
      this.readAllBtn.style.cursor = 'default';
    }
  }

  revealAll() {
    if (this.isComplete) return;
    this.isComplete = true;

    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }

    // Build complete formatted letter
    let html = '';
    this.paragraphs.forEach(para => {
      html += `<p>${para}</p>`;
    });
    if (this.closing) {
      html += `<div class="letter-signature">${this.closing}</div>`;
    }

    this.container.innerHTML = html;

    if (typeof window.mountBigHeartTrigger === 'function') {
      window.mountBigHeartTrigger(this.container);
    }

    if (this.statusText) {
      this.statusText.textContent = 'Letter completely revealed 💌';
    }

    if (this.readAllBtn) {
      this.readAllBtn.innerHTML = '<span>All Read ✨</span>';
      this.readAllBtn.disabled = true;
      this.readAllBtn.style.opacity = '0.7';
      this.readAllBtn.style.cursor = 'default';
    }
  }
}

// ==========================================================================
// 4. MEMORY CARDS RENDERER (letter.html)
// Reads from SITE_CONFIG.memories so users can easily edit
// ==========================================================================
function renderMemoryCards(containerId = 'memoryCardsGrid') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const cards = SITE_CONFIG.memories || [];
  container.innerHTML = '';

  cards.forEach(card => {
    const cardEl = document.createElement('article');
    cardEl.className = 'memory-card';
    cardEl.innerHTML = `
      <div class="memory-card-icon" aria-hidden="true">${card.icon || '✨'}</div>
      <div class="memory-card-header">
        <span class="memory-card-tag">${card.tag || 'Memory'}</span>
        <h3>${card.title}</h3>
      </div>
      <p class="memory-card-text">${card.text}</p>
    `;
    container.appendChild(cardEl);
  });
}

// ==========================================================================
// 5. SEQUENTIAL MESSAGE REVEAL (goodbye.html)
// Reveals cosmic farewell messages one by one
// ==========================================================================
function initGoodbyeSequence() {
  const quotes = document.querySelectorAll('.quote-line');
  const finalCard = document.getElementById('finalFarewellCard');
  const actionsGroup = document.getElementById('goodbyeActions');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion) {
    // Show all immediately without waiting
    quotes.forEach(q => q.classList.add('visible'));
    if (finalCard) finalCard.classList.add('visible');
    if (actionsGroup) actionsGroup.classList.add('visible');
    return;
  }

  // Sequential gentle fade-in
  let delay = 600;
  quotes.forEach((quote, index) => {
    setTimeout(() => {
      quote.classList.add('visible');
    }, delay);
    delay += 1400; // 1.4s between each line
  });

  // Reveal final heartfelt card
  setTimeout(() => {
    if (finalCard) finalCard.classList.add('visible');
  }, delay + 400);

  // Reveal action buttons
  setTimeout(() => {
    if (actionsGroup) actionsGroup.classList.add('visible');
  }, delay + 1200);
}

// ==========================================================================
// 6. KEEPSAKE LETTER DOWNLOAD HELPER (goodbye.html)
// Client-side text file generation & download
// ==========================================================================
function downloadFarewellLetter() {
  const letter = SITE_CONFIG.letter;
  const divider = "=======================================================\n";
  
  let content = "";
  content += "FAREWELL LETTER FOR ESTELLE (COMMANDER)\n";
  content += "A Quiet Corner of the Stars\n";
  content += divider + "\n";
  content += `${letter.salutation}\n\n`;

  letter.paragraphs.forEach(para => {
    content += `${para}\n\n`;
  });

  content += `${letter.closing}\n\n`;
  content += divider;
  content += "Some chapters end. The memories remain. 💙\n";

  // Create text blob and download
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Letter-For-Commander-Estelle.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("Letter saved to your device. 💙");
}

// ==========================================================================
// 7. TOAST NOTIFICATION UTILITY
// ==========================================================================
function showToast(message) {
  let toast = document.getElementById('toastNotification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toastNotification';
    toast.className = 'toast-container';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }

  toast.innerHTML = `<span aria-hidden="true">🌌</span> <span>${message}</span>`;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3800);
}

// ==========================================================================
// 8. SURPRISE MODAL & PHOTO REVEAL ENGINE (goodbye.html)
// ==========================================================================
let previousSurpriseFocus = null;

function openSurpriseModal() {
  const modal = document.getElementById('surpriseModal');
  if (!modal) return;

  previousSurpriseFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  // Small delay for smooth CSS transition
  requestAnimationFrame(() => {
    modal.classList.add('open');
    const closeButton = modal.querySelector('.modal-close');
    if (closeButton instanceof HTMLElement) closeButton.focus();
  });

  // Focus trap / keyboard handler
  initSurpriseModalListeners();
}

function closeSurpriseModal() {
  const modal = document.getElementById('surpriseModal');
  if (!modal) return;

  const lightbox = document.getElementById('photoLightbox');
  if (lightbox && lightbox.classList.contains('open')) {
    lightbox.classList.remove('open');
    lightbox.style.display = 'none';
  }

  modal.classList.remove('open');
  document.body.style.overflow = '';

  setTimeout(() => {
    modal.style.display = 'none';
    if (previousSurpriseFocus && document.contains(previousSurpriseFocus)) {
      previousSurpriseFocus.focus();
    }
    previousSurpriseFocus = null;
  }, 350);
}

function toggleSurprisePhoto() {
  const container = document.getElementById('surprisePhotoContainer');
  const btn = document.getElementById('btnRevealPhoto');
  const btnIcon = document.getElementById('revealBtnIcon');
  const btnText = document.getElementById('revealBtnText');
  const hint = document.getElementById('surpriseHint');
  if (!container || !btn) return;

  const isHidden = container.style.display === 'none' || getComputedStyle(container).display === 'none';

  if (isHidden) {
    // Reveal photo
    container.style.display = 'flex';
    if (btnIcon) btnIcon.textContent = '👁️';
    if (btnText) btnText.textContent = 'Hide Photo';
    if (hint) hint.textContent = '✨ Photo unlocked! You can view or hide this anytime.';
    btn.classList.add('btn-secondary');
    btn.classList.remove('btn-primary');

    showToast('Photo unlocked for Commander! ✨');
    try {
      localStorage.setItem('commander_surprise_unlocked', 'true');
    } catch (e) {}
  } else {
    // Hide photo
    container.style.display = 'none';
    if (btnIcon) btnIcon.textContent = '📷';
    if (btnText) btnText.textContent = 'View Photo Again';
    if (hint) hint.textContent = 'Photo is currently hidden · Click anytime to take another look.';
    btn.classList.remove('btn-secondary');
    btn.classList.add('btn-primary');
  }
}

function restoreSurprisePhoto() {
  const container = document.getElementById('surprisePhotoContainer');
  const btn = document.getElementById('btnRevealPhoto');
  const btnIcon = document.getElementById('revealBtnIcon');
  const btnText = document.getElementById('revealBtnText');
  const hint = document.getElementById('surpriseHint');
  if (!container || !btn) return;

  try {
    if (localStorage.getItem('commander_surprise_unlocked') !== 'true') return;
  } catch (e) {
    return;
  }

  container.style.display = 'flex';
  if (btnIcon) btnIcon.textContent = '👁️';
  if (btnText) btnText.textContent = 'Hide Photo';
  if (hint) hint.textContent = '✨ Photo unlocked! You can view or hide this anytime.';
  btn.classList.add('btn-secondary');
  btn.classList.remove('btn-primary');
}

function openPhotoNewTab() {
  openLightbox();
}

function handlePhotoError(img) {
  if (!img) return;
  const sources = [
    'WhatsApp%20Image%202026-10-20%20at%2011.54.49%20AM.jpeg',
    'WhatsApp Image 2026-10-20 at 11.54.49 AM.jpeg',
    'my-photo.jpg',
    'assets/my-photo.jpg',
    'assets/placeholder-avatar.svg'
  ];

  let currentSrc = img.getAttribute('src') || '';
  let currentIndex = -1;
  for (let i = 0; i < sources.length; i++) {
    if (currentSrc === sources[i] || currentSrc.endsWith(sources[i])) {
      currentIndex = i;
      break;
    }
  }

  let nextIndex = currentIndex + 1;
  if (nextIndex < sources.length) {
    img.src = sources[nextIndex];
    img.setAttribute('src', sources[nextIndex]);
  }
}

function openLightbox() {
  const lightbox = document.getElementById('photoLightbox');
  const mainImg = document.getElementById('commanderSurpriseImg');
  const lightboxImg = document.getElementById('lightboxPhotoImg');
  const lightboxDownload = document.getElementById('lightboxDownloadLink');
  const downloadLink = document.getElementById('downloadPhotoLink');

  if (mainImg) {
    const activeSrc = mainImg.currentSrc || mainImg.src;
    if (activeSrc) {
      if (lightboxImg) lightboxImg.src = activeSrc;
      if (lightboxDownload) lightboxDownload.href = activeSrc;
      if (downloadLink) downloadLink.href = activeSrc;
    }
  }

  if (!lightbox) return;

  lightbox.style.display = 'flex';
  requestAnimationFrame(() => {
    lightbox.classList.add('open');
  });
}

function closeLightbox() {
  const lightbox = document.getElementById('photoLightbox');
  if (!lightbox) return;

  lightbox.classList.remove('open');
  setTimeout(() => {
    lightbox.style.display = 'none';
    const modal = document.getElementById('surpriseModal');
    if (!modal || !modal.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }, 300);
}

let surpriseListenersInitialized = false;
function initSurpriseModalListeners() {
  if (surpriseListenersInitialized) return;
  surpriseListenersInitialized = true;

  const modal = document.getElementById('surpriseModal');
  const lightbox = document.getElementById('photoLightbox');

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeSurpriseModal();
      }
    });
  }

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) {
        closeLightbox();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('open')) {
        closeLightbox();
      } else if (modal && modal.classList.contains('open')) {
        closeSurpriseModal();
      }
    }
  });
}

function toggleReflectionsDock() {
  const container = document.getElementById('goodbyeContainer');
  const text = document.getElementById('toggleText');
  const icon = document.getElementById('toggleIcon');
  if (!container) return;

  const isHidden = container.classList.contains('minimized');
  if (isHidden) {
    container.classList.remove('minimized');
    if (text) text.textContent = 'Hide Reflections';
    if (icon) icon.textContent = '👁️';
  } else {
    container.classList.add('minimized');
    if (text) text.textContent = 'Show Commander\'s Reflections';
    if (icon) icon.textContent = '💬';
  }
}

// ==========================================================================
// 9. BIG RED HEART CONFESSION & TAMIL / VIETNAMESE KAVITHAI ENGINE
// ==========================================================================
let currentKavithaiLang = 'ta';
let heartEscBound = false;

function playHeartSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [392.0, 493.88, 587.33, 783.99];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.05, now + i * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.9);
    });
  } catch (e) {}
}

function spawnHeartEmojis(count = 14, customList = null) {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const emojis = customList || ['❤️', '💖', '🫣', '👉👈', '✨', '🌙', '🌺', '🥺', '💗'];
  let layer = document.getElementById('heartEmojiStage');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'heartEmojiStage';
    layer.className = 'heart-emoji-stage';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  const spawnCount = reduced ? Math.min(4, count) : count;
  for (let i = 0; i < spawnCount; i++) {
    const el = document.createElement('span');
    el.className = 'floating-heart-emoji';
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    const onLeft = (i % 2 === 0);
    el.style.left = onLeft ? `${2 + Math.random() * 14}%` : `${84 + Math.random() * 13}%`;
    el.style.animationDelay = `${(Math.random() * 0.45).toFixed(2)}s`;
    el.style.animationDuration = `${(2.6 + Math.random() * 1.9).toFixed(2)}s`;
    el.style.fontSize = `${(1.1 + Math.random() * 0.9).toFixed(2)}rem`;
    layer.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 4800);
  }
}

function renderKavithaiLines(lang = 'ta') {
  const cfg = SITE_CONFIG.heartConfession && SITE_CONFIG.heartConfession.poem;
  const listEl = document.getElementById('kavithaiLines');
  const titleEl = document.getElementById('kavithaiHeading');
  const btnTa = document.getElementById('btnPoemTa');
  const btnVi = document.getElementById('btnPoemVi');
  const boxEl = document.getElementById('kavithaiShowcase');
  if (!cfg || !listEl) return;

  currentKavithaiLang = (lang === 'vi') ? 'vi' : 'ta';
  const lines = currentKavithaiLang === 'vi' ? cfg.linesVi : cfg.linesTa;
  if (titleEl) {
    titleEl.textContent = currentKavithaiLang === 'vi' ? cfg.headingVi : cfg.headingTa;
  }
  if (btnTa && btnVi) {
    btnTa.classList.toggle('active', currentKavithaiLang === 'ta');
    btnVi.classList.toggle('active', currentKavithaiLang === 'vi');
    btnTa.setAttribute('aria-pressed', currentKavithaiLang === 'ta' ? 'true' : 'false');
    btnVi.setAttribute('aria-pressed', currentKavithaiLang === 'vi' ? 'true' : 'false');
  }
  if (boxEl) {
    boxEl.classList.remove('kavithai-switching');
    void boxEl.offsetWidth;
    boxEl.classList.add('kavithai-switching');
  }

  listEl.innerHTML = '';
  lines.forEach((line, idx) => {
    const p = document.createElement('p');
    p.className = 'kavithai-line';
    p.style.animationDelay = `${(idx * 0.14).toFixed(2)}s`;
    p.textContent = line;
    listEl.appendChild(p);
  });
}

function switchKavithaiLanguage(lang) {
  renderKavithaiLines(lang);
  spawnHeartEmojis(8, lang === 'vi' ? ['🌺', '✨', '❤️', '🌙'] : ['🪷', '✨', '❤️', '💖']);
}

function toggleHeartPhotoReveal() {
  const wrap = document.getElementById('heartAttachedPhotoWrap');
  const btn = document.getElementById('btnToggleHeartPhoto');
  if (!wrap || !btn) return;
  const willShow = wrap.hidden;
  wrap.hidden = !willShow;
  btn.textContent = willShow ? 'Hide Attached Photograph 🙈' : 'Look at My Attached Photograph 💙';
  if (willShow) {
    spawnHeartEmojis(10, ['💙', '🫣', '✨', '📸']);
  }
}

function ensureHeartConfessionModal() {
  let modal = document.getElementById('heartConfessionOverlay');
  if (modal) return modal;

  const hc = SITE_CONFIG.heartConfession;
  if (!hc) return null;

  modal = document.createElement('div');
  modal.id = 'heartConfessionOverlay';
  modal.className = 'universe-modal heart-confession-backdrop';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'heartConfessionTitle');

  const photoSrc = (SITE_CONFIG.surprise && SITE_CONFIG.surprise.photoSrc) || 'assets/my-photo.jpg';

  modal.innerHTML = `
    <div class="heart-confession-card">
      <button type="button" class="heart-close-btn" id="btnCloseHeartConfession" aria-label="Close Heart Letter">✕</button>
      <div class="heart-card-emblem" aria-hidden="true">❤️</div>
      <span class="heart-card-badge">${hc.badge}</span>
      <h2 class="heart-card-title" id="heartConfessionTitle">${hc.title}</h2>
      <div class="heart-emoji-bar" aria-label="Interactive emotional reactions">
        <button type="button" class="heart-react-btn" data-emoji="❤️" title="Warmth">❤️</button>
        <button type="button" class="heart-react-btn" data-emoji="🫣" title="Shy confession">🫣</button>
        <button type="button" class="heart-react-btn" data-emoji="🥺" title="Soft feeling">🥺</button>
        <button type="button" class="heart-react-btn" data-emoji="🌙" title="Moonlight">🌙</button>
        <button type="button" class="heart-react-btn" data-emoji="✨" title="Sparkle">✨</button>
        <button type="button" class="heart-react-btn" data-emoji="🌺" title="Blossom">🌺</button>
      </div>
      <div class="heart-confession-scroll" id="heartConfessionBody">
        <p class="heart-salutation">${hc.salutation}</p>
        ${hc.paragraphs.map((p, idx) => `<p class="heart-para" style="animation-delay:${(0.06 * idx).toFixed(2)}s">${p}</p>`).join('')}
        <div class="heart-attach-photo-box">
          <button type="button" class="heart-photo-btn" id="btnToggleHeartPhoto">Look at My Attached Photograph 💙</button>
          <div class="heart-attached-photo-wrap" id="heartAttachedPhotoWrap" hidden>
            <img src="${photoSrc}" alt="Attached keepsake photograph" onerror="if(window.handlePhotoError)window.handlePhotoError(this)">
            <p class="heart-attached-caption">For whenever days feel stressful — a quiet smile kept just for you. 💙</p>
          </div>
        </div>
        <div class="heart-closing">${hc.closing}</div>
        <section class="kavithai-showcase" id="kavithaiShowcase" aria-label="Highlighted Poem">
          <div class="kavithai-top-bar">
            <div class="kavithai-title-wrap">
              <span class="kavithai-sparkles" aria-hidden="true">🪷 ✨</span>
              <h3 class="kavithai-heading" id="kavithaiHeading">${hc.poem.headingTa}</h3>
            </div>
            <div class="kavithai-lang-switch" role="group" aria-label="Poem language selector">
              <button type="button" class="kavithai-lang-btn active" id="btnPoemTa" aria-pressed="true">${hc.poem.labelTa}</button>
              <button type="button" class="kavithai-lang-btn" id="btnPoemVi" aria-pressed="false">${hc.poem.labelVi}</button>
            </div>
          </div>
          <div class="kavithai-lines" id="kavithaiLines"></div>
        </section>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const closeBtn = document.getElementById('btnCloseHeartConfession');
  if (closeBtn) closeBtn.addEventListener('click', closeHeartConfessionModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeHeartConfessionModal();
  });

  const btnTa = document.getElementById('btnPoemTa');
  const btnVi = document.getElementById('btnPoemVi');
  if (btnTa) btnTa.addEventListener('click', () => switchKavithaiLanguage('ta'));
  if (btnVi) btnVi.addEventListener('click', () => switchKavithaiLanguage('vi'));

  const btnPhoto = document.getElementById('btnToggleHeartPhoto');
  if (btnPhoto) btnPhoto.addEventListener('click', toggleHeartPhotoReveal);

  modal.querySelectorAll('.heart-react-btn').forEach((rb) => {
    rb.addEventListener('click', () => {
      const em = rb.getAttribute('data-emoji') || '❤️';
      rb.classList.remove('popped');
      void rb.offsetWidth;
      rb.classList.add('popped');
      spawnHeartEmojis(12, [em, '✨', '💖', em]);
    });
  });

  if (!heartEscBound) {
    heartEscBound = true;
    document.addEventListener('keydown', (e) => {
      const m = document.getElementById('heartConfessionOverlay');
      if (e.key === 'Escape' && m && !m.hidden) closeHeartConfessionModal();
    });
  }

  renderKavithaiLines('ta');
  return modal;
}

function openHeartConfessionModal() {
  const modal = ensureHeartConfessionModal();
  if (!modal) return;
  renderKavithaiLines(currentKavithaiLang || 'ta');
  modal.hidden = false;
  playHeartSoftChime();
  spawnHeartEmojis(22);
}

function closeHeartConfessionModal() {
  const modal = document.getElementById('heartConfessionOverlay');
  if (modal) modal.hidden = true;
}

function mountBigHeartTrigger(containerEl) {
  if (!containerEl) return;
  const existing = containerEl.querySelector('.big-heart-portal-wrap');
  if (existing) existing.remove();

  const wrap = document.createElement('div');
  wrap.className = 'big-heart-portal-wrap';
  wrap.innerHTML = `
    <p class="big-heart-whisper">One last quiet piece of my heart rests below…</p>
    <button type="button" class="big-red-heart-btn" id="btnBigHeartReveal" aria-label="Open the secret heart letter and poem">
      <span class="big-heart-ring" aria-hidden="true"></span>
      <span class="big-heart-glyph" aria-hidden="true">❤️</span>
    </button>
    <span class="big-heart-hint">Click the heart ❤️</span>
  `;
  containerEl.appendChild(wrap);

  const btn = wrap.querySelector('#btnBigHeartReveal');
  if (btn) {
    btn.addEventListener('click', openHeartConfessionModal);
  }
}

// Global exposure for event handlers
window.toggleReflectionsDock = toggleReflectionsDock;
window.downloadFarewellLetter = downloadFarewellLetter;
window.showToast = showToast;
window.renderMemoryCards = renderMemoryCards;
window.initGoodbyeSequence = initGoodbyeSequence;
window.LetterTypewriter = LetterTypewriter;
window.Starfield = Starfield;
window.openSurpriseModal = openSurpriseModal;
window.closeSurpriseModal = closeSurpriseModal;
window.toggleSurprisePhoto = toggleSurprisePhoto;
window.restoreSurprisePhoto = restoreSurprisePhoto;
window.openPhotoNewTab = openPhotoNewTab;
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;
window.handlePhotoError = handlePhotoError;
window.openHeartConfessionModal = openHeartConfessionModal;
window.closeHeartConfessionModal = closeHeartConfessionModal;
window.switchKavithaiLanguage = switchKavithaiLanguage;
window.mountBigHeartTrigger = mountBigHeartTrigger;
window.spawnHeartEmojis = spawnHeartEmojis;


