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
    title: "With All the Courage in My Heart",
    salutation: "My Dearest Commander Estelle,",
    paragraphs: [
      "Commander, what I am about to tell you might shock you, confuse you, or perhaps even make you feel upset with me. I don't know how you will react, but you once told me to have the courage to speak whatever was in my heart. So today, I am gathering all my courage to tell you something I have kept inside for a long time. Before anything else, please forgive me if these words hurt or surprise you.",
      "I think... I think... Commander, without even realising when it happened, I fell for you. Honestly, those feelings were never there in the beginning. I simply saw you as someone I could talk to. But the more I spoke with you, the more special you became to me. Slowly, I started wishing that I could share my life with you and be beside you, walking together through all the years ahead. I even imagined having you beside me until my very last breath. I know these are enormous dreams, and I also know that life may never turn out the way I imagine.",
      "And Commander, I sometimes feel that what I have for you is something even deeper than what the word *love* can describe. If there is a name for a connection that goes beyond love, a bond that feels as though two souls understand one another, I think that name might be *soulmates*. Perhaps I cannot explain this feeling perfectly, but that is the closest word I can find for what you have come to mean to me. I don't know whether you will ever feel the same way, and I don't expect you to. I simply wanted you to know how deeply and sincerely I feel.",
      "I understand that we come from different circumstances and different backgrounds. I know that accepting my feelings could not be possible for you, and I am not pretending otherwise. Still, somewhere inside me, there has always been a strong hope that one day our paths might meet in a way I have always dreamed of. I even imagine a day when you and your family might come to meet us, and our families could share a beautiful moment together. I know it may sound impossible, but that little hope has stayed with me.",
      "Do you remember the day you told me, \"I like you so much\"? Commander, you may have said those words without thinking much about them, but that was the moment you truly stole my heart. Those simple words became so precious to me. And I think you remember the day you spoke about having a holiday boyfriend during the holidays—the moment you said that, it hurt me so much, Commander, and that night I couldn't even eat properly or find any peace. I felt deeply sad because I realised how much I had fallen for you. It made me understand my feelings more clearly than ever before.",
      "Whenever I speak with you, Commander, I sometimes become so absorbed in our conversations that I forget everything around me. I don't know how to explain it, but talking to you has become something very special to me. And I know that, knowingly or unknowingly, I may have hurt you several times through my words. I am genuinely sorry for every one of those moments. Please forgive me, Commander. I never wanted to hurt someone who had become this important to me.",
      "I once imagined how wonderful it would be to have someone like you as my life partner. But more than that dream, there is something I want you to understand: **your happiness means more to me than whether my feelings become a reality.** Even if you say no, I will respect your decision. I never want you to feel that you must accept my feelings just because I have confessed them. Commander, I know very well that looking at me as a partner is something only your heart can decide—because our family status and cultural lives are different, or for any other reason at all, you might come to like me that way, or you might not. And if you ever feel that you cannot see me as a partner, I will sincerely pray to God for you, Commander—asking Him to bless you with someone even better than me, a good man who will always care for you and protect your heart. Every single word in this letter comes straight from the depths of my heart; none of it is written to ask for sympathy, nor am I trying to force you to accept what I feel, Commander. All that truly matters to me is the smile on your face and your family's happiness—nothing in this world is more important to me than those two things, Commander.",
      "What I truly wish for is a beautiful life for you and your family. May you and your parents always enjoy good health. May your home always be filled with peace, laughter, love, and togetherness. May every member of your family achieve their dreams and live without worries. I hope you all enjoy success without losing the simple happiness of being together. May your family always have reasons to celebrate, smile, and feel proud of one another.",
      "I wish you a life with the right balance between your dreams, your responsibilities, your relationships, and your own happiness. I hope you never lose your peace of mind while chasing success. Whatever you achieve, I wish you could enjoy it surrounded by the people you love. Your happiness and your family's happiness are genuinely what I pray for, Commander.",
      "I have confessed these feelings because I wanted you to know what has been in my heart. I don't know what your response will be, and I understand that there may be no chance of these feelings being returned. But please don't worry about that. Whether this dream comes true or not, I sincerely want only good things to happen to you and your family.",
      "Commander, there is something else I have been holding back. I never wanted to place my feelings upon you or make your life uncomfortable by expressing them.",
      "If you truly don't feel the same way, I wish you could tell me honestly, even if your answer is simply, 'No, I can't love you in that way.'",
      "Perhaps hearing those words clearly would help my heart understand and accept what I need to.",
      "Please forgive me, Commander, for having the courage to say something so personal. I never wanted my feelings to become a burden to you.",
      "Commander, nothing bad will ever happen to you, because I have already placed my heart with you—and I believe it will gently watch over both you and your family, keeping everyone safe and free from trouble. And if anything ever happens beyond all that, please open and look at my photograph or the gift I gave you, Commander; whether you are carrying worries, fear, or anything else at that moment, I truly believe everything will calm down and turn out alright, Commander. It is not a promise that you owe me anything; it is simply my way of expressing something I could not properly say before.",
      "And Commander, I want you to remember one thing: somewhere, there will always be someone sincerely wishing for your happiness. Please don't forget to take care of yourself, your parents, your family, and the friends around you. Never neglect your own peace and happiness while looking after everyone else.",
      "I still have a little hope that someday life may surprise us and bring our paths together. Perhaps we may achieve something wonderful together, something both our families can be proud of. I don't know whether that day will ever come, but I will always carry that hope without expecting you to make it happen.",
      "I am sorry once again if my confession has hurt you or made you uncomfortable. Please don't feel sad or worried because of what I have said. Keep smiling, follow your dreams, and take good care of everyone around you. I sincerely pray that everything ahead of you and your family turns out beautifully.",
      "**Whatever happens, Commander, your happiness and your family's happiness will always be more important to me than the answer I receive.**"
    ],
    closingLead: "With a heart that will always remember you,",
    closing: "Your Silly Goose ❤️",
    poem: {
      defaultLang: "ta",
      labelTa: "தமிழ்",
      labelVi: "Tiếng Việt",
      headingTa: "என் மனதிலிருந்து ஒரு சிறு கவிதை",
      headingVi: "Đôi Dòng Thơ Khẽ Gửi Từ Trái Tim",
      linesTa: [
        "நீ பேசிய முதல் நாளிலேயே உன்னுள் ஓர் இனிய மாயம் உணர்ந்தேனடி,",
        "un pechilum vizhuthen",
        "உன் பார்வையிலும் குரலிலும் என் இதயம் சொல்லாமல் சாய்ந்ததடி.",
        "நாம் சேர்ந்தாலும் சேராவிட்டாலும் என் நெஞ்சின் ஆழத்தில் என்றும் நீயே இருப்பாயடி,",
        "உனக்கும் உன் குடும்பத்திற்கும் நீங்கா நலனும், அமைதியும், நிறைவான மகிழ்ச்சியும் என்றும் நிலைத்திருக்க வேண்டும்.",
        "சற்றே பிரிய நேர்ந்தாலும் — உன் புன்னகையை மட்டுமே வாழ்த்தி மென்மையாய் விடைபெறுகிறேன் ❤️"
      ],
      linesVi: [
        "Ngay từ những ngày đầu em cất lời, lòng anh đã khẽ cảm nhận một nét dịu dàng đầy mê hoặc,",
        "Trong từng lời nói dịu dàng của em, trái tim anh khẽ rung lên chẳng hay,",
        "Trong ánh nhìn và giọng nói của em, trái tim anh đã lặng lẽ rung động chẳng thốt nên lời.",
        "Dù mai này mình có chung đường hay không, sâu thẳm trong tim anh vẫn luôn khắc tên em,",
        "Cầu chúc em và gia đình luôn dồi dào sức khỏe, tâm an yên và mãi vẹn tròn hạnh phúc.",
        "Dẫu phải tạm rời xa đôi chút — anh chỉ khẽ chúc cho nụ cười em mãi rạng ngời, rồi dịu dàng nói lời tạm biệt ❤️"
      ]
    },
    specialNote: {
      badge: "A Special Note From My Heart",
      heading: "One Small Quiet Promise",
      paragraphs: [
        "Commander, as a quiet expression of my affection, I am crafting one more gift especially for your birthday. On the very first gift I ever created and gave you, I will gently place the link to your upcoming birthday gift the day before your birthday—please don't forget to check it.",
        "And if, after hearing everything I have poured out from my heart today, you ever feel that you don't want that gift, just let me know honestly and I won't go ahead with it, Commander.",
        "All I truly want is for you to always stay healthy and deeply happy alongside your family and friends—that alone means the world to me, and I never ask for anything else from you, Commander."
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
    this.isMobile = /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) || window.innerWidth < 768;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.75);
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isRunning = false;
    this.animationId = null;
    this._lastFrameTime = 0;

    this.init();
  }

  init() {
    this.resize();
    this._resizeHandler = () => this.resize();
    window.addEventListener('resize', this._resizeHandler);

    this._visHandler = () => {
      if (document.hidden) {
        this.stop();
      } else {
        this.start();
      }
    };
    document.addEventListener('visibilitychange', this._visHandler);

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
    const minInterval = this.isMobile ? 32 : 0; // ~30fps cap on mobile 2D backdrops reduces battery heat

    const loop = (now) => {
      if (!this.isRunning) return;
      this.animationId = requestAnimationFrame(loop);
      if (minInterval && now && (now - this._lastFrameTime) < minInterval) return;
      this._lastFrameTime = now || performance.now();
      this.update();
      this.draw();
    };

    this.animationId = requestAnimationFrame(loop);
  }

  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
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
    if (!window.__heartAudioCtx) window.__heartAudioCtx = new AudioCtx();
    const ctx = window.__heartAudioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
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

function formatHeartRichText(text) {
  const escaped = String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="heart-strong">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em class="heart-em">$1</em>');
}

function setupHeartScrollReveal() {
  const scroller = document.getElementById('heartConfessionBody');
  if (!scroller) return;
  const paras = scroller.querySelectorAll('.heart-para, .heart-closing-wrap, .heart-special-note, .special-note-para');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof IntersectionObserver === 'undefined') {
    paras.forEach((p) => p.classList.add('in-view'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        if (entry.target.classList.contains('heart-special-note')) {
          entry.target.querySelectorAll('.special-note-para').forEach((sp) => sp.classList.add('in-view'));
        }
        io.unobserve(entry.target);
      }
    });
  }, { root: scroller, threshold: 0.08 });
  paras.forEach((p) => io.observe(p));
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

  modal.innerHTML = `
    <div class="heart-confession-card">
      <div class="heart-card-aurora" aria-hidden="true"></div>
      <div class="heart-card-sparkles" aria-hidden="true">
        <span>✦</span><span>❤️</span><span>✨</span><span>🌙</span><span>✦</span>
      </div>
      <button type="button" class="heart-close-btn" id="btnCloseHeartConfession" aria-label="Close Heart Letter">✕</button>
      <div class="heart-card-emblem" aria-hidden="true">❤️</div>
      <span class="heart-card-badge">${hc.badge}</span>
      <h2 class="heart-card-title" id="heartConfessionTitle">${hc.title}</h2>
      <div class="heart-emoji-bar" aria-label="Interactive emotional reactions">
        <button type="button" class="heart-react-btn" data-emoji="❤️" title="Warmth">❤️</button>
        <button type="button" class="heart-react-btn" data-emoji="🥹" title="Touch my heart">🥹</button>
        <button type="button" class="heart-react-btn" data-emoji="🫡" title="Your Silly Goose">🫡</button>
        <button type="button" class="heart-react-btn" data-emoji="🌙" title="Moonlight">🌙</button>
        <button type="button" class="heart-react-btn" data-emoji="✨" title="Sparkle">✨</button>
        <button type="button" class="heart-react-btn" data-emoji="🌺" title="Blossom">🌺</button>
      </div>
      <div class="heart-confession-scroll" id="heartConfessionBody">
        <p class="heart-salutation">${hc.salutation}</p>
        ${hc.paragraphs.map((p, idx) => `<p class="heart-para" style="transition-delay:${Math.min(0.45, 0.04 * idx).toFixed(2)}s">${formatHeartRichText(p)}</p>`).join('')}
        <div class="heart-ornament-divider" aria-hidden="true"><span>✦</span><em>❤️</em><span>✦</span></div>
        <div class="heart-closing-wrap">
          ${hc.closingLead ? `<p class="heart-closing-lead">${hc.closingLead}</p>` : ''}
          <p class="heart-closing"><strong>${hc.closing}</strong></p>
        </div>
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
        ${hc.specialNote ? `
        <aside class="heart-special-note" id="heartSpecialNote" aria-label="Special Note for Commander Estelle">
          <div class="special-note-shimmer" aria-hidden="true"></div>
          <div class="special-note-head">
            <span class="special-note-icon" aria-hidden="true">🎁</span>
            <div>
              <span class="special-note-badge">${hc.specialNote.badge}</span>
              <h3 class="special-note-title">${hc.specialNote.heading}</h3>
            </div>
          </div>
          <div class="special-note-body">
            ${hc.specialNote.paragraphs.map((sp) => `<p class="special-note-para">${formatHeartRichText(sp)}</p>`).join('')}
          </div>
        </aside>` : ''}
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

  modal.querySelectorAll('.heart-react-btn').forEach((rb) => {
    rb.addEventListener('click', () => {
      const em = rb.getAttribute('data-emoji') || '❤️';
      rb.classList.remove('popped');
      void rb.offsetWidth;
      rb.classList.add('popped');
      spawnHeartEmojis(14, [em, '✨', '💖', em]);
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
  setupHeartScrollReveal();
  return modal;
}

function openHeartConfessionModal() {
  const modal = ensureHeartConfessionModal();
  if (!modal) return;
  renderKavithaiLines(currentKavithaiLang || 'ta');
  const scroller = document.getElementById('heartConfessionBody');
  if (scroller) scroller.scrollTop = 0;
  modal.hidden = false;
  requestAnimationFrame(() => setupHeartScrollReveal());
  playHeartSoftChime();
  spawnHeartEmojis(24, ['❤️', '💖', '🫡', '✨', '🌙', '🌺']);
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


