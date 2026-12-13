/**
 * STATION 1 PUZZLES & CONSTELLATION GEOMETRY (station1_puzzles.js)
 * Connects directly to existing modals in goodbye.html & window.SITE_CONFIG in shared.js:
 *  - buildEstelleConstellationGeometry(): 3D glowing star strokes spelling MY COMMANDER ESTELLE
 *  - Main Treasure Box (#chestCipherModal -> #letterRevealOverlay): 4-Tumbler Truth Lock -> Verbatim Original Letter
 *  - Small Treasure Box (#photoPuzzleOverlay -> #photoRevealStage): Crisp Canvas-sliced 3x3 Swap Tile Puzzle -> Original Photo + Caption
 */
(function () {
  'use strict';

  const ESTELLE_STROKES = {
    M: [[[0, 0], [0, 1]], [[0, 1], [0.37, 0.44]], [[0.37, 0.44], [0.74, 1]], [[0.74, 1], [0.74, 0]]],
    Y: [[[0, 1], [0.37, 0.48]], [[0.74, 1], [0.37, 0.48]], [[0.37, 0.48], [0.37, 0]]],
    C: [[[0.68, 0.88], [0.36, 1]], [[0.36, 1], [0.06, 0.72]], [[0.06, 0.72], [0.06, 0.28]], [[0.06, 0.28], [0.36, 0]], [[0.36, 0], [0.68, 0.12]]],
    O: [[[0.36, 1], [0.06, 0.72]], [[0.06, 0.72], [0.06, 0.28]], [[0.06, 0.28], [0.36, 0]], [[0.36, 0], [0.68, 0.28]], [[0.68, 0.28], [0.68, 0.72]], [[0.68, 0.72], [0.36, 1]]],
    A: [[[0, 0], [0.37, 1]], [[0.37, 1], [0.74, 0]], [[0.14, 0.36], [0.60, 0.36]]],
    N: [[[0.04, 0], [0.04, 1]], [[0.04, 1], [0.70, 0]], [[0.70, 0], [0.70, 1]]],
    D: [[[0.06, 0], [0.06, 1]], [[0.06, 1], [0.48, 0.92]], [[0.48, 0.92], [0.68, 0.62]], [[0.68, 0.62], [0.68, 0.38]], [[0.68, 0.38], [0.48, 0.08]], [[0.48, 0.08], [0.06, 0]]],
    R: [[[0.06, 0], [0.06, 1]], [[0.06, 1], [0.54, 0.98]], [[0.54, 0.98], [0.66, 0.76]], [[0.66, 0.76], [0.54, 0.52]], [[0.54, 0.52], [0.06, 0.52]], [[0.34, 0.52], [0.68, 0]]],
    E: [[[0, 0], [0, 1]], [[0, 1], [0.68, 1]], [[0, 0.5], [0.54, 0.5]], [[0, 0], [0.68, 0]]],
    S: [[[0.65, 0.92], [0.16, 1]], [[0.16, 1], [0.02, 0.66]], [[0.02, 0.66], [0.62, 0.38]], [[0.62, 0.38], [0.55, 0.04]], [[0.55, 0.04], [0, 0.08]]],
    T: [[[0, 1], [0.74, 1]], [[0.37, 1], [0.37, 0]]],
    L: [[[0.06, 1], [0.06, 0]], [[0.06, 0], [0.68, 0]]]
  };

  function buildEstelleConstellationGeometry(scale = 2.6, spacing = 2.65) {
    const rows = [
      { text: 'MY COMMANDER', sc: scale * 0.76, sp: spacing * 0.72, yOff: scale * 1.48 },
      { text: 'ESTELLE',      sc: scale * 1.00, sp: spacing * 1.00, yOff: 0 }
    ];
    const starVertices = [];
    const lineVertices = [];

    for (const row of rows) {
      const totalW = (row.text.length - 1) * row.sp + 0.74 * row.sc;
      const xStart = -totalW * 0.5;
      for (let i = 0; i < row.text.length; i++) {
        const ch = row.text[i];
        if (ch === ' ') continue;
        const ox = xStart + i * row.sp;
        const strokes = ESTELLE_STROKES[ch] || [];
        const seen = new Set();
        for (const seg of strokes) {
          const [[x1, y1], [x2, y2]] = seg;
          const wx1 = ox + x1 * row.sc, wy1 = row.yOff + y1 * row.sc;
          const wx2 = ox + x2 * row.sc, wy2 = row.yOff + y2 * row.sc;
          lineVertices.push(wx1, wy1, 0, wx2, wy2, 0);
          for (const [vx, vy] of [[wx1, wy1], [wx2, wy2]]) {
            const key = `${vx.toFixed(2)},${vy.toFixed(2)}`;
            if (!seen.has(key)) { seen.add(key); starVertices.push(vx, vy, 0); }
          }
        }
      }
    }
    return { starVertices, lineVertices };
  }

  // 4 Ancient Underwater Tumbler Seals for the Main Treasure Box
  const CIPHER_GLYPHS = [
    { glyph: '🌙', word: 'Moon' },
    { glyph: '✨', word: 'Star' },
    { glyph: '💙', word: 'Heart' },
    { glyph: '🌊', word: 'Tide' }
  ];
  // Clue engraved on #cipherClues: Quiet moments glow (✨) · Stars need no sky (🌙) · Kindness brightens worlds (💙) · Memory stays (🌊)
  const CIPHER_TARGET = [1, 0, 2, 3];

  class StationTreasurePuzzles {
    constructor(station) {
      this.station = station;
      this.mainSolved = false;
      this.smallSolved = false;

      // 4 Tumblers start unaligned so Estelle must solve them interactively
      this.tumblerState = [0, 2, 1, 0];

      // 3x3 Photo Puzzle state
      this.tileOrder = [4, 0, 7, 2, 8, 1, 6, 3, 5];
      this.selectedSlot = null;
      this.loadedImg = null;
      this.loadedUrl = null;
      this._downloadRevealTimer = null;
      this._hasRevealedOnce = false;

      this.bindModalControls();
      this.preloadOriginalPhoto();
    }

    preloadOriginalPhoto() {
      const cfg = window.SITE_CONFIG && window.SITE_CONFIG.surprise;
      const list = [
        (cfg && cfg.photoSrc) || 'assets/my-photo.jpg',
        'my-photo.jpg',
        'WhatsApp%20Image%202026-10-20%20at%2011.54.49%20AM.jpeg'
      ];
      let i = 0;
      const tryNext = () => {
        if (i >= list.length) return;
        const img = new Image();
        img.onload = () => {
          this.loadedImg = img;
          this.loadedUrl = list[i];
          const previewEl = document.getElementById('photoPuzzlePreviewImg');
          if (previewEl) previewEl.src = this.loadedUrl;
          const overlay = document.getElementById('photoPuzzleOverlay');
          if (overlay && !overlay.hidden && !this.smallSolved) this.renderPhotoGrid();
        };
        img.onerror = () => { i++; tryNext(); };
        img.src = list[i];
      };
      tryNext();
    }

    bindModalControls() {
      const bindClose = (btnId, modalId) => {
        const b = document.getElementById(btnId);
        if (b) b.addEventListener('click', () => {
          const m = document.getElementById(modalId);
          if (m) m.hidden = true;
        });
      };
      bindClose('btnCloseCipher', 'chestCipherModal');
      bindClose('btnCloseParchment', 'letterRevealOverlay');
      bindClose('btnReturnToSanctuary', 'letterRevealOverlay');
      bindClose('btnClosePhotoPuzzle', 'photoPuzzleOverlay');

      const saveBtn = document.getElementById('btnSaveParchment');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          if (typeof window.downloadFarewellLetter === 'function') window.downloadFarewellLetter();
        });
      }

      const dlPhotoBtn = document.getElementById('btnDownloadOriginalPhoto');
      if (dlPhotoBtn) {
        dlPhotoBtn.addEventListener('click', () => this.downloadOriginalPhoto());
      }
    }

    // ------------------------------------------------------------------------
    // MAIN TREASURE BOX: 4-TUMBLER CIPHER -> ORIGINAL ANTIQUE PARCHMENT LETTER
    // ------------------------------------------------------------------------
    openMainChestInteraction() {
      if (this.mainSolved) {
        this.showParchmentLetter();
        return;
      }
      this.renderCipherTumblers();
      const modal = document.getElementById('chestCipherModal');
      if (modal) modal.hidden = false;
    }

    renderCipherTumblers() {
      const wrap = document.getElementById('cipherTumblers');
      if (!wrap) return;
      wrap.innerHTML = '';

      const slotNames = ['Moment', 'Sky', 'World', 'Memory'];
      for (let i = 0; i < 4; i++) {
        const gIdx = this.tumblerState[i];
        const sym = CIPHER_GLYPHS[gIdx];
        const aligned = gIdx === CIPHER_TARGET[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cipher-tumbler-btn' + (aligned ? ' aligned' : '');
        btn.setAttribute('data-tumbler', String(i));
        btn.innerHTML = `
          <span class="tumbler-slot">${slotNames[i]}</span>
          <span class="tumbler-glyph">${sym.glyph}</span>
          <span class="tumbler-word">${sym.word}</span>
        `;
        btn.addEventListener('click', () => this.stepTumbler(i));
        wrap.appendChild(btn);
      }
    }

    stepTumbler(idx) {
      if (this.mainSolved || idx < 0 || idx > 3) return;
      this.tumblerState[idx] = (this.tumblerState[idx] + 1) % CIPHER_GLYPHS.length;
      this.station.playStoneTurnSound(210 + idx * 45);
      this.renderCipherTumblers();

      const solved = this.tumblerState.every((v, i) => v === CIPHER_TARGET[i]);
      if (solved) {
        this.mainSolved = true;
        this.station.onMainTreasureSolved();
        setTimeout(() => {
          const modal = document.getElementById('chestCipherModal');
          if (modal) modal.hidden = true;
          this.showParchmentLetter();
        }, 550);
      }
    }

    showParchmentLetter() {
      const overlay = document.getElementById('letterRevealOverlay');
      const sal = document.getElementById('parchmentSalutation');
      const body = document.getElementById('parchmentBody');
      const sig = document.getElementById('parchmentSignature');
      if (!overlay || !body) return;

      const letterCfg = window.SITE_CONFIG && window.SITE_CONFIG.letter;
      if (letterCfg) {
        if (sal) sal.textContent = letterCfg.salutation;
        if (sig) sig.textContent = letterCfg.closing;
        body.innerHTML = '';
        for (const para of letterCfg.paragraphs) {
          const p = document.createElement('p');
          p.textContent = para;
          body.appendChild(p);
        }
      }
      const heartSlot = document.getElementById('parchmentHeartSlot');
      if (heartSlot && typeof window.mountBigHeartTrigger === 'function') {
        window.mountBigHeartTrigger(heartSlot);
      }
      overlay.hidden = false;
    }

    // ------------------------------------------------------------------------
    // SMALL TREASURE BOX: CANVAS-SLICED 3x3 SWAP PHOTO PUZZLE -> PHOTO REVEAL
    // ------------------------------------------------------------------------
    openSmallChestInteraction() {
      const overlay = document.getElementById('photoPuzzleOverlay');
      if (!overlay) return;
      overlay.hidden = false;

      if (this.smallSolved) {
        this.showFinalPhotoReveal();
      } else {
        this.selectedSlot = null;
        this.renderPhotoGrid();
      }
    }

    renderPhotoGrid() {
      const workspace = document.getElementById('photoPuzzleWorkspace');
      const grid = document.getElementById('photoPuzzleGrid');
      const stage = document.getElementById('photoRevealStage');
      const sub = document.getElementById('photoPuzzleSub');
      const previewEl = document.getElementById('photoPuzzlePreviewImg');
      const dlBtn = document.getElementById('btnDownloadOriginalPhoto');
      if (!grid) return;
      if (workspace) workspace.hidden = false;
      grid.hidden = false;
      if (stage) stage.hidden = true;
      if (dlBtn) dlBtn.hidden = true;

      const sur = window.SITE_CONFIG && window.SITE_CONFIG.surprise;
      if (previewEl) {
        const refSrc = this.loadedUrl || (sur && sur.photoSrc) || 'assets/my-photo.jpg';
        if (previewEl.getAttribute('src') !== refSrc) previewEl.src = refSrc;
        if (typeof window.handlePhotoError === 'function') {
          previewEl.onerror = () => window.handlePhotoError(previewEl);
        }
      }

      const matched = this.tileOrder.filter((v, i) => v === i).length;
      if (sub) {
        sub.textContent = `Select two portrait shards to swap them into place (${matched} / 9 aligned).`;
      }

      grid.innerHTML = '';
      const img = this.loadedImg;
      const srcW = img ? (img.naturalWidth || img.width) : 300;
      const srcH = img ? (img.naturalHeight || img.height) : 400;
      if (img && srcW > 0 && srcH > 0) {
        grid.style.aspectRatio = `${srcW} / ${srcH}`;
      }

      for (let slot = 0; slot < 9; slot++) {
        const pieceId = this.tileOrder[slot];
        const col = pieceId % 3;
        const row = Math.floor(pieceId / 3);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'photo-tile-btn' + (this.selectedSlot === slot ? ' selected' : '') + (pieceId === slot ? ' matched' : '');
        btn.setAttribute('aria-label', `Photo puzzle tile ${slot + 1}`);

        const cvs = document.createElement('canvas');
        cvs.width = 140;
        cvs.height = Math.round(140 * (srcH / srcW));
        const ctx = cvs.getContext('2d');
        if (img) {
          const tileW = srcW / 3, tileH = srcH / 3;
          ctx.drawImage(img, col * tileW, row * tileH, tileW, tileH, 0, 0, cvs.width, cvs.height);
        } else {
          ctx.fillStyle = '#13283d';
          ctx.fillRect(0, 0, cvs.width, cvs.height);
          ctx.fillStyle = '#fde68a';
          ctx.font = '600 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`#${pieceId + 1}`, cvs.width * 0.5, cvs.height * 0.55);
        }
        btn.appendChild(cvs);
        btn.addEventListener('click', () => this.onTileTap(slot));
        grid.appendChild(btn);
      }
    }

    onTileTap(slot) {
      if (this.smallSolved) return;
      if (this.selectedSlot === null) {
        this.selectedSlot = slot;
        this.renderPhotoGrid();
        return;
      }
      if (this.selectedSlot === slot) {
        this.selectedSlot = null;
        this.renderPhotoGrid();
        return;
      }
      const a = this.selectedSlot;
      const tmp = this.tileOrder[a];
      this.tileOrder[a] = this.tileOrder[slot];
      this.tileOrder[slot] = tmp;
      this.selectedSlot = null;
      this.station.playStoneTurnSound(340);

      if (this.tileOrder.every((v, i) => v === i)) {
        this.smallSolved = true;
        this.station.onSmallTreasureSolved();
        this.showFinalPhotoReveal();
      } else {
        this.renderPhotoGrid();
      }
    }

    solvePhotoPuzzleDirect() {
      this.tileOrder = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      this.smallSolved = true;
      this.station.onSmallTreasureSolved();
      this.showFinalPhotoReveal();
    }

    showFinalPhotoReveal() {
      const workspace = document.getElementById('photoPuzzleWorkspace');
      const grid = document.getElementById('photoPuzzleGrid');
      const stage = document.getElementById('photoRevealStage');
      const sub = document.getElementById('photoPuzzleSub');
      const img = document.getElementById('revealedOriginalPhoto');
      const cap = document.getElementById('photoRevealCaption');
      const dlBtn = document.getElementById('btnDownloadOriginalPhoto');
      if (workspace) workspace.hidden = true;
      if (grid) grid.hidden = true;
      if (stage) stage.hidden = false;
      if (sub) sub.textContent = 'Memory restored — preserved just as it was taken.';

      const sur = window.SITE_CONFIG && window.SITE_CONFIG.surprise;
      if (img) {
        img.src = this.loadedUrl || (sur && sur.photoSrc) || 'assets/my-photo.jpg';
        if (typeof window.handlePhotoError === 'function') {
          img.onerror = () => window.handlePhotoError(img);
        }
      }
      if (cap && sur && sur.photoCaption) {
        cap.textContent = sur.photoCaption;
      }

      if (this._downloadRevealTimer) {
        clearTimeout(this._downloadRevealTimer);
        this._downloadRevealTimer = null;
      }
      if (dlBtn) {
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (this._hasRevealedOnce || reduced) {
          dlBtn.hidden = false;
        } else {
          dlBtn.hidden = true;
          this._downloadRevealTimer = setTimeout(() => {
            this._hasRevealedOnce = true;
            dlBtn.hidden = false;
            this._downloadRevealTimer = null;
          }, 900);
        }
      }
    }

    async downloadOriginalPhoto() {
      const sur = window.SITE_CONFIG && window.SITE_CONFIG.surprise;
      const imgEl = document.getElementById('revealedOriginalPhoto');
      const rawUrl = (imgEl && (imgEl.getAttribute('src') || imgEl.src)) || this.loadedUrl || (sur && sur.photoSrc) || 'assets/my-photo.jpg';
      const cleanPath = rawUrl.split('?')[0].split('#')[0];
      const extMatch = cleanPath.match(/\.(jpe?g|png|webp)$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const filename = `Estelle-Memory.${ext === 'jpeg' ? 'jpg' : ext}`;

      const triggerDownload = (href) => {
        const a = document.createElement('a');
        a.href = href;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };

      try {
        const res = await fetch(rawUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error('Fetch failed');
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        triggerDownload(blobUrl);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      } catch (e) {
        triggerDownload(rawUrl);
      }

      if (typeof window.showToast === 'function') {
        window.showToast('Original memory downloaded. 💙');
      }
    }
  }

  window.buildEstelleConstellationGeometry = buildEstelleConstellationGeometry;
  window.StationTreasurePuzzles = StationTreasurePuzzles;
})();
