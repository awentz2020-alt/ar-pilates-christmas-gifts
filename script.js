(() => {
  "use strict";

  const STORAGE_KEY = "ar_pilates_christmas_gifts_v1";

  // Exact nine prizes requested by the user (1 to 9)
  const DEFAULT_PRIZES = [
    "課程兌換券$100",
    "送一堂團課",
    "課程兌換卷$200",
    "課程兌換卷$300",
    "一對一體驗$500",
    "銘謝惠顧",
    "課程兌換券$100",
    "課程兌換卷$200",
    "銘謝惠顧",
  ];

  // Exact pixel-mapped bounding boxes from assets/layout.json (relative to 1199 x 1312)
  const GIFT_SLOTS = [
    { id: 1, file: "assets/gift-1.png", leftPct: 8.1735, topPct: 31.7073, widthPct: 23.9366, heightPct: 19.5884 },
    { id: 2, file: "assets/gift-2.png", leftPct: 38.1985, topPct: 31.4787, widthPct: 24.6038, heightPct: 20.3506 },
    { id: 3, file: "assets/gift-3.png", leftPct: 68.1401, topPct: 31.9360, widthPct: 24.4370, heightPct: 19.9695 },
    { id: 4, file: "assets/gift-4.png", leftPct: 7.7565, topPct: 52.5915, widthPct: 24.1034, heightPct: 20.4268 },
    { id: 5, file: "assets/gift-5.png", leftPct: 38.2819, topPct: 53.8110, widthPct: 23.6030, heightPct: 19.2835 },
    { id: 6, file: "assets/gift-6.png", leftPct: 68.9741, topPct: 53.8872, widthPct: 24.4370, heightPct: 19.0549 },
    { id: 7, file: "assets/gift-7.png", leftPct: 7.8399, topPct: 75.1524, widthPct: 24.8540, heightPct: 21.0366 },
    { id: 8, file: "assets/gift-8.png", leftPct: 37.6981, topPct: 74.0091, widthPct: 25.0209, heightPct: 22.6372 },
    { id: 9, file: "assets/gift-9.png", leftPct: 67.6397, topPct: 75.2287, widthPct: 25.6047, heightPct: 20.9604 },
  ];

  const giftsLayer = document.getElementById("giftsLayer");
  const statusText = document.getElementById("statusText");
  const posterEl = document.getElementById("poster");
  const sparkleCanvas = document.getElementById("sparkleCanvas");
  const sparkleCtx = sparkleCanvas.getContext("2d");

  const resetModal = document.getElementById("resetModal");
  const openResetModalBtn = document.getElementById("openResetModalBtn");
  const confirmResetOrderBtn = document.getElementById("confirmResetOrderBtn");
  const confirmResetShuffleBtn = document.getElementById("confirmResetShuffleBtn");
  const cancelResetBtn = document.getElementById("cancelResetBtn");

  let state = loadState();
  let particles = [];
  let animFrameId = null;
  let audioCtx = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Array.isArray(parsed.prizes) &&
          parsed.prizes.length === 9 &&
          Array.isArray(parsed.opened) &&
          parsed.opened.length === 9
        ) {
          return {
            prizes: parsed.prizes.map(String),
            opened: parsed.opened.map(Boolean),
          };
        }
      }
    } catch (_) {
      // Ignore storage errors (e.g., private browsing restrictions)
    }
    return {
      prizes: [...DEFAULT_PRIZES],
      opened: new Array(9).fill(false),
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatPrizeHTML(prizeText) {
    const isConsolation = prizeText === "銘謝惠顧";
    const match = prizeText.match(/^(.+?)(\$\d+)$/);

    if (match) {
      const [, titlePart, amountPart] = match;
      return `
        <div class="prize-ornament" aria-hidden="true">✦ ✦ ✦</div>
        <div class="prize-label">
          <span>${escapeHTML(titlePart)}</span>
          <span class="prize-amount">${escapeHTML(amountPart)}</span>
        </div>
        <div class="prize-divider" aria-hidden="true"></div>
      `;
    }

    return `
      <div class="prize-ornament" aria-hidden="true">${isConsolation ? "❄" : "✦ ✦ ✦"}</div>
      <div class="prize-label">${escapeHTML(prizeText)}</div>
      <div class="prize-divider" aria-hidden="true"></div>
    `;
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function playChime(isConsolation) {
    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!audioCtx) {
        audioCtx = new AudioContextCtor();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;
      const notes = isConsolation ? [523.25, 440.0] : [587.33, 739.99, 880.0, 1174.66];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = isConsolation ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.065);

        gain.gain.setValueAtTime(0.0001, now + i * 0.065);
        gain.gain.exponentialRampToValueAtTime(isConsolation ? 0.06 : 0.085, now + i * 0.065 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + 0.42);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.45);
      });
    } catch (_) {
      // Audio is purely decorative
    }
  }

  function resizeSparkleCanvas() {
    const rect = posterEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sparkleCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    sparkleCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    sparkleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnSparkles(slot, isConsolation) {
    resizeSparkleCanvas();
    const rect = posterEl.getBoundingClientRect();
    const cx = ((slot.leftPct + slot.widthPct / 2) / 100) * rect.width;
    const cy = ((slot.topPct + slot.heightPct / 2) / 100) * rect.height;

    const palette = isConsolation
      ? ["#b9a999", "#d6c5b3", "#8b9884", "#f2e5d5"]
      : ["#d4a243", "#b83a2d", "#74896b", "#e8c574", "#c95848"];

    const count = isConsolation ? 18 : 34;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 1.6 + Math.random() * 4.4;
      particles.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 3 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: 0.018 + Math.random() * 0.015,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        isStar: Math.random() > 0.45,
      });
    }

    if (!animFrameId) {
      animFrameId = requestAnimationFrame(tickSparkles);
    }
  }

  function drawStar(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      const mid = angle + Math.PI / 4;
      ctx.lineTo(Math.cos(mid) * (r * 0.34), Math.sin(mid) * (r * 0.34));
    }
    ctx.closePath();
    ctx.fill();
  }

  function tickSparkles() {
    const rect = posterEl.getBoundingClientRect();
    sparkleCtx.clearRect(0, 0, rect.width, rect.height);

    particles = particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.09;
      p.vx *= 0.985;
      p.rotation += p.vRot;
      p.alpha -= p.decay;
      if (p.alpha <= 0) return false;

      sparkleCtx.save();
      sparkleCtx.globalAlpha = Math.max(0, p.alpha);
      sparkleCtx.translate(p.x, p.y);
      sparkleCtx.rotate(p.rotation);
      sparkleCtx.fillStyle = p.color;

      if (p.isStar) {
        drawStar(sparkleCtx, p.size * 1.15);
      } else {
        sparkleCtx.beginPath();
        sparkleCtx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        sparkleCtx.fill();
      }
      sparkleCtx.restore();
      return true;
    });

    if (particles.length > 0) {
      animFrameId = requestAnimationFrame(tickSparkles);
    } else {
      animFrameId = null;
      sparkleCtx.clearRect(0, 0, rect.width, rect.height);
    }
  }

  function updateStatus() {
    const openedCount = state.opened.filter(Boolean).length;
    statusText.textContent = `已開啟 ${openedCount} / 9`;
  }

  function handleGiftClick(index, slotEl, buttonEl) {
    if (state.opened[index]) return;

    state.opened[index] = true;
    saveState();

    const prizeText = state.prizes[index];
    const isConsolation = prizeText === "銘謝惠顧";

    buttonEl.disabled = true;
    buttonEl.setAttribute("aria-disabled", "true");
    buttonEl.tabIndex = -1;

    slotEl.classList.add("is-vanishing");
    slotEl.classList.add("is-opened");

    spawnSparkles(GIFT_SLOTS[index], isConsolation);
    playChime(isConsolation);
    updateStatus();

    // After vanish animation finishes, remove temporary animation class
    window.setTimeout(() => {
      slotEl.classList.remove("is-vanishing");
    }, 520);
  }

  function renderGifts() {
    giftsLayer.innerHTML = "";

    GIFT_SLOTS.forEach((slot, index) => {
      const prizeText = state.prizes[index];
      const isConsolation = prizeText === "銘謝惠顧";
      const isOpened = Boolean(state.opened[index]);

      const slotEl = document.createElement("div");
      slotEl.className = "gift-slot";
      slotEl.setAttribute("role", "listitem");
      slotEl.dataset.index = String(index);
      slotEl.style.left = `${slot.leftPct}%`;
      slotEl.style.top = `${slot.topPct}%`;
      slotEl.style.width = `${slot.widthPct}%`;
      slotEl.style.height = `${slot.heightPct}%`;

      if (isOpened) {
        slotEl.classList.add("is-opened", "is-restored");
      }

      const revealEl = document.createElement("div");
      revealEl.className = `prize-reveal${isConsolation ? " is-consolation" : ""}`;
      revealEl.setAttribute("aria-live", "polite");
      revealEl.innerHTML = formatPrizeHTML(prizeText);

      const buttonEl = document.createElement("button");
      buttonEl.type = "button";
      buttonEl.className = "gift-button";
      buttonEl.setAttribute("aria-label", `開啟第 ${slot.id} 個聖誕禮物盒`);
      if (isOpened) {
        buttonEl.disabled = true;
        buttonEl.setAttribute("aria-disabled", "true");
        buttonEl.tabIndex = -1;
      }

      const imgEl = document.createElement("img");
      imgEl.className = "gift-img";
      imgEl.src = slot.file;
      imgEl.alt = `聖誕禮物盒 ${slot.id}`;
      imgEl.draggable = false;

      buttonEl.appendChild(imgEl);
      buttonEl.addEventListener("click", () => handleGiftClick(index, slotEl, buttonEl));

      slotEl.appendChild(revealEl);
      slotEl.appendChild(buttonEl);
      giftsLayer.appendChild(slotEl);
    });

    updateStatus();
  }

  function openResetModal() {
    resetModal.hidden = false;
    confirmResetOrderBtn.focus();
  }

  function closeResetModal() {
    resetModal.hidden = true;
    openResetModalBtn.focus();
  }

  function resetGame(shuffle) {
    state = {
      prizes: shuffle ? shuffleArray(DEFAULT_PRIZES) : [...DEFAULT_PRIZES],
      opened: new Array(9).fill(false),
    };
    saveState();
    renderGifts();
    closeResetModal();
  }

  openResetModalBtn.addEventListener("click", openResetModal);
  cancelResetBtn.addEventListener("click", closeResetModal);
  confirmResetOrderBtn.addEventListener("click", () => resetGame(false));
  confirmResetShuffleBtn.addEventListener("click", () => resetGame(true));

  resetModal.addEventListener("click", (e) => {
    if (e.target === resetModal) {
      closeResetModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !resetModal.hidden) {
      closeResetModal();
    }
  });

  window.addEventListener("resize", resizeSparkleCanvas);

  renderGifts();
  resizeSparkleCanvas();
})();
