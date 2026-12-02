/* ==========================================================================
   CODEBREAK // GAME ENGINE & TERMINAL UI CONTROLLER
   Reference implementation: backend.c (Caesar +1 shift, 10-message pool,
   exact strcmp verification, +10 points / 0 points).
   ========================================================================== */

(function () {
  "use strict";

  // Exact message database from backend.c
  const MESSAGE_POOL = [
    "Attack at dawn",
    "Meet at base",
    "Mission starts now",
    "Move to the north",
    "Enemy approaching",
    "Hold your position",
    "Retreat immediately",
    "Secure the area",
    "Wait for orders",
    "Mission completed",
  ];

  const MISSION_DURATION_SECONDS = 60;
  const POINTS_PER_DECRYPTION = 10;

  // --------------------------------------------------------------------------
  // State
  // --------------------------------------------------------------------------
  const state = {
    codeName: "",
    score: 0,
    txCount: 0,
    lastMessageIndex: -1,
    originalMessage: "",
    encryptedMessage: "",
    remainingSeconds: MISSION_DURATION_SECONDS,
    timerId: null,
    missionActive: false,
    soundEnabled: true,
    audioCtx: null,
    scrambleIntervals: [],
    lastFocusedElement: null,
  };

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const views = {
    landing: document.getElementById("view-landing"),
    ident: document.getElementById("view-ident"),
    mission: document.getElementById("view-mission"),
    result: document.getElementById("view-result"),
  };

  const els = {
    // Header & Landing
    btnBrandHome: document.getElementById("btn-brand-home"),
    headerOperator: document.getElementById("header-operator"),
    headerScore: document.getElementById("header-score"),
    btnSoundToggle: document.getElementById("btn-sound-toggle"),
    soundLabel: document.getElementById("sound-label"),
    landingOperatorStatus: document.getElementById("landing-operator-status"),
    landingTicker: document.getElementById("landing-ticker"),
    btnStartMission: document.getElementById("btn-start-mission"),
    btnHowToPlay: document.getElementById("btn-how-to-play"),

    // Ident view
    identForm: document.getElementById("ident-form"),
    inputCodename: document.getElementById("input-codename"),
    identError: document.getElementById("ident-error"),
    btnIdentBack: document.getElementById("btn-ident-back"),

    // Mission view
    missionTxId: document.getElementById("mission-tx-id"),
    missionOperator: document.getElementById("mission-operator"),
    missionScore: document.getElementById("mission-score"),
    timerBlock: document.getElementById("timer-block"),
    missionTimer: document.getElementById("mission-timer"),
    timerFill: document.getElementById("timer-fill"),
    missionWelcomeLine: document.getElementById("mission-welcome-line"),
    btnToggleCipherRef: document.getElementById("btn-toggle-cipher-ref"),
    cipherRefDrawer: document.getElementById("cipher-ref-drawer"),
    cipherRefGrid: document.getElementById("cipher-ref-grid"),
    interceptLength: document.getElementById("intercept-length"),
    cipherMatrix: document.getElementById("cipher-matrix"),
    rawEncryptedText: document.getElementById("raw-encrypted-text"),
    decryptForm: document.getElementById("decrypt-form"),
    inputDecrypted: document.getElementById("input-decrypted"),
    decryptCharCounter: document.getElementById("decrypt-char-counter"),
    btnMissionAbort: document.getElementById("btn-mission-abort"),

    // Result view
    resultBanner: document.getElementById("result-banner"),
    resultBadge: document.getElementById("result-badge"),
    resultTxId: document.getElementById("result-tx-id"),
    resultHeading: document.getElementById("result-heading"),
    resultSub: document.getElementById("result-sub"),
    resultPoints: document.getElementById("result-points"),
    resultTotalScore: document.getElementById("result-total-score"),
    resultTimeUsed: document.getElementById("result-time-used"),
    auditEncrypted: document.getElementById("audit-encrypted"),
    auditUserInput: document.getElementById("audit-user-input"),
    auditOriginal: document.getElementById("audit-original"),
    auditDiffWrap: document.getElementById("audit-diff-wrap"),
    auditDiffGrid: document.getElementById("audit-diff-grid"),
    auditDiffDetail: document.getElementById("audit-diff-detail"),
    btnNextMission: document.getElementById("btn-next-mission"),
    btnChangeOperator: document.getElementById("btn-change-operator"),
    btnReturnHome: document.getElementById("btn-return-home"),

    // Modals & Footer
    modalHowto: document.getElementById("modal-howto"),
    modalRef: document.getElementById("modal-ref"),
    btnOpenHowtoFooter: document.getElementById("btn-open-howto-footer"),
    btnOpenRef: document.getElementById("btn-open-ref"),
    btnHowtoStart: document.getElementById("btn-howto-start"),
    howtoAlphabetStrip: document.getElementById("howto-alphabet-strip"),
    inspectorReadout: document.getElementById("inspector-readout"),
  };

  // --------------------------------------------------------------------------
  // Caesar +1 Encryption (Exact Match to backend.c)
  // --------------------------------------------------------------------------
  function encryptCaesarPlusOne(plaintext) {
    let result = "";
    for (let i = 0; i < plaintext.length; i++) {
      const code = plaintext.charCodeAt(i);
      if (code >= 65 && code <= 89) {
        // 'A'..'Y' -> +1
        result += String.fromCharCode(code + 1);
      } else if (code === 90) {
        // 'Z' -> 'A'
        result += "A";
      } else if (code >= 97 && code <= 121) {
        // 'a'..'y' -> +1
        result += String.fromCharCode(code + 1);
      } else if (code === 122) {
        // 'z' -> 'a'
        result += "a";
      } else {
        // Spaces and non-alphabetic characters unchanged
        result += plaintext[i];
      }
    }
    return result;
  }

  function shiftBackwardOne(letter) {
    const code = letter.charCodeAt(0);
    if (code === 65) return "Z";
    if (code >= 66 && code <= 90) return String.fromCharCode(code - 1);
    if (code === 97) return "z";
    if (code >= 98 && code <= 122) return String.fromCharCode(code - 1);
    return letter;
  }

  function selectRandomMessage() {
    let idx = Math.floor(Math.random() * MESSAGE_POOL.length);
    // Avoid immediate back-to-back repeat across consecutive transmissions
    if (MESSAGE_POOL.length > 1 && idx === state.lastMessageIndex) {
      idx = (idx + 1 + Math.floor(Math.random() * (MESSAGE_POOL.length - 1))) % MESSAGE_POOL.length;
    }
    state.lastMessageIndex = idx;
    return MESSAGE_POOL[idx];
  }

  // --------------------------------------------------------------------------
  // Minimal Synthesized Tactical Audio (Optional & Muteable)
  // --------------------------------------------------------------------------
  function playTone(freq, durationMs, type = "square", gainLevel = 0.025, delayMs = 0) {
    if (!state.soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!state.audioCtx) {
        state.audioCtx = new AudioContextClass();
      }
      if (state.audioCtx.state === "suspended") {
        state.audioCtx.resume();
      }
      const now = state.audioCtx.currentTime + delayMs / 1000;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start(now);
      osc.stop(now + durationMs / 1000);
    } catch (_) {
      // Audio failure is silently ignored
    }
  }

  function playClick() {
    playTone(720, 28, "triangle", 0.02);
  }

  function playSuccess() {
    playTone(523.25, 90, "triangle", 0.035, 0);
    playTone(659.25, 90, "triangle", 0.035, 85);
    playTone(783.99, 160, "triangle", 0.04, 170);
  }

  function playFail() {
    playTone(220, 140, "sawtooth", 0.025, 0);
    playTone(164.81, 220, "sawtooth", 0.025, 130);
  }

  function playTickWarning() {
    playTone(880, 35, "sine", 0.015);
  }

  // --------------------------------------------------------------------------
  // View & HUD Management
  // --------------------------------------------------------------------------
  function switchView(targetName) {
    Object.keys(views).forEach((key) => {
      const el = views[key];
      if (!el) return;
      if (key === targetName) {
        el.hidden = false;
        // Re-trigger subtle entrance animation
        el.style.animation = "none";
        void el.offsetWidth;
        el.style.animation = "";
      } else {
        el.hidden = true;
      }
    });
  }

  function formatSeconds(sec) {
    const safe = Math.max(0, Math.floor(sec));
    const m = String(Math.floor(safe / 60)).padStart(2, "0");
    const s = String(safe % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function formatScore(points) {
    return `${String(points).padStart(2, "0")} PTS`;
  }

  function updateGlobalHud() {
    const opDisplay = state.codeName ? state.codeName : "UNASSIGNED";
    els.headerOperator.textContent = opDisplay;
    els.landingOperatorStatus.textContent = opDisplay;
    els.headerScore.textContent = formatScore(state.score);
  }

  // --------------------------------------------------------------------------
  // Timer Engine
  // --------------------------------------------------------------------------
  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function renderTimer() {
    els.missionTimer.textContent = formatSeconds(state.remainingSeconds);
    const pct = Math.max(0, (state.remainingSeconds / MISSION_DURATION_SECONDS) * 100);
    els.timerFill.style.width = `${pct}%`;

    const isWarning = state.remainingSeconds <= 15 && state.remainingSeconds > 5;
    const isCritical = state.remainingSeconds <= 5;

    els.timerBlock.classList.toggle("is-warning", isWarning);
    els.timerBlock.classList.toggle("is-critical", isCritical);
    els.timerFill.classList.toggle("is-warning", isWarning);
    els.timerFill.classList.toggle("is-critical", isCritical);
  }

  function startTimer() {
    stopTimer();
    state.remainingSeconds = MISSION_DURATION_SECONDS;
    renderTimer();

    state.timerId = setInterval(() => {
      if (!state.missionActive) return;
      state.remainingSeconds -= 1;
      renderTimer();

      if (state.remainingSeconds <= 5 && state.remainingSeconds > 0) {
        playTickWarning();
      }

      if (state.remainingSeconds <= 0) {
        stopTimer();
        completeMission(null, true);
      }
    }, 1000);
  }

  // --------------------------------------------------------------------------
  // Encrypted Character Matrix Render (with brief lock-in effect)
  // --------------------------------------------------------------------------
  function clearScrambleIntervals() {
    state.scrambleIntervals.forEach((id) => clearInterval(id));
    state.scrambleIntervals = [];
  }

  function renderCipherMatrix(encryptedStr) {
    clearScrambleIntervals();
    els.cipherMatrix.innerHTML = "";
    els.rawEncryptedText.textContent = encryptedStr;
    els.interceptLength.textContent = `${String(encryptedStr.length).padStart(2, "0")} CHARS`;

    const cells = [];
    for (let i = 0; i < encryptedStr.length; i++) {
      const ch = encryptedStr[i];
      const cell = document.createElement("div");
      cell.className = ch === " " ? "cipher-cell is-space" : "cipher-cell";

      const charSpan = document.createElement("span");
      charSpan.className = "cipher-char";
      charSpan.textContent = ch === " " ? "␣" : ch;

      const idxSpan = document.createElement("span");
      idxSpan.className = "cipher-idx";
      idxSpan.textContent = String(i + 1).padStart(2, "0");

      cell.appendChild(charSpan);
      cell.appendChild(idxSpan);
      els.cipherMatrix.appendChild(cell);
      cells.push({ charSpan, target: ch });
    }

    // Brief terminal signal lock-in effect (skipped if user prefers reduced motion)
    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    cells.forEach((item, index) => {
      if (item.target === " ") return;
      let step = 0;
      const maxSteps = 4 + (index % 4);
      const iv = setInterval(() => {
        step += 1;
        if (step >= maxSteps) {
          item.charSpan.textContent = item.target;
          clearInterval(iv);
        } else {
          item.charSpan.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
        }
      }, 35);
      state.scrambleIntervals.push(iv);
    });
  }

  // --------------------------------------------------------------------------
  // Mission Flow
  // --------------------------------------------------------------------------
  function openIdentScreen() {
    stopTimer();
    state.missionActive = false;
    els.identError.textContent = "";
    els.inputCodename.value = state.codeName;
    switchView("ident");
    setTimeout(() => els.inputCodename.focus(), 50);
  }

  function startNewMission() {
    state.txCount += 1;
    state.originalMessage = selectRandomMessage();
    state.encryptedMessage = encryptCaesarPlusOne(state.originalMessage);
    state.missionActive = true;

    const txLabel = `TX-${String(state.txCount).padStart(2, "0")}`;
    els.missionTxId.textContent = txLabel;
    els.missionOperator.textContent = state.codeName;
    els.missionScore.textContent = formatScore(state.score);
    els.missionWelcomeLine.textContent = `Welcome to the field, ${state.codeName}!`;

    els.inputDecrypted.value = "";
    updateCharCounter();
    renderCipherMatrix(state.encryptedMessage);

    switchView("mission");
    startTimer();
    setTimeout(() => els.inputDecrypted.focus(), 60);
  }

  function updateCharCounter() {
    const current = els.inputDecrypted.value.length;
    const expected = state.originalMessage.length;
    els.decryptCharCounter.textContent = `${current} / ${expected} CHARS`;
  }

  function completeMission(submittedInput, timedOut) {
    if (!state.missionActive) return;
    state.missionActive = false;
    stopTimer();

    const userAnswer = timedOut ? "" : submittedInput;
    // Exact string comparison matching strcmp(decrypted_code, original_code) == 0 in backend.c
    const isSuccess = !timedOut && userAnswer === state.originalMessage;
    const roundPoints = isSuccess ? POINTS_PER_DECRYPTION : 0;
    state.score += roundPoints;

    const elapsedSeconds = MISSION_DURATION_SECONDS - Math.max(0, state.remainingSeconds);

    updateGlobalHud();

    // Update result banner & metrics
    const txLabel = `TX-${String(state.txCount).padStart(2, "0")}`;
    els.resultTxId.textContent = txLabel;
    els.resultBanner.classList.toggle("is-fail", !isSuccess);

    if (isSuccess) {
      els.resultBadge.textContent = "VERIFICATION COMPLETE";
      els.resultHeading.textContent = "DECRYPTION SUCCESSFUL!";
      els.resultSub.textContent = `The code is: ${state.originalMessage}`;
      els.resultPoints.textContent = "+10 POINTS";
      els.resultPoints.className = "metric-value accent-green";
      playSuccess();
    } else if (timedOut) {
      els.resultBadge.textContent = "SIGNAL LOST // TIMEOUT";
      els.resultHeading.textContent = "DECRYPTION FAILED!";
      els.resultSub.textContent = `Mission expired before decryption was submitted. Correct message: ${state.originalMessage}`;
      els.resultPoints.textContent = "0 POINTS";
      els.resultPoints.className = "metric-value accent-fail";
      playFail();
    } else {
      els.resultBadge.textContent = "VERIFICATION MISMATCH";
      els.resultHeading.textContent = "DECRYPTION FAILED!";
      els.resultSub.textContent = `Submitted text did not match the directive. Correct message: ${state.originalMessage}`;
      els.resultPoints.textContent = "0 POINTS";
      els.resultPoints.className = "metric-value accent-fail";
      playFail();
    }

    els.resultTotalScore.textContent = formatScore(state.score);
    els.resultTimeUsed.textContent = formatSeconds(elapsedSeconds);

    els.auditEncrypted.textContent = state.encryptedMessage;
    els.auditUserInput.textContent = timedOut ? "[NO INPUT — EXPIRED]" : userAnswer || "[EMPTY]";
    els.auditUserInput.className = isSuccess ? "audit-val accent-green" : "audit-val accent-fail";
    els.auditOriginal.textContent = state.originalMessage;

    renderAuditDiff(userAnswer, state.originalMessage, timedOut);

    switchView("result");
  }

  function renderAuditDiff(userAnswer, original, timedOut) {
    els.auditDiffGrid.innerHTML = "";
    els.auditDiffDetail.textContent = "";
    const maxLen = Math.max(original.length, timedOut ? 0 : userAnswer.length);

    const showCellDetail = (btn, pos, exp, got, matched) => {
      const expDisplay = exp === " " ? "[SPACE]" : (exp || "[NONE]");
      const gotDisplay = got === " " ? "[SPACE]" : (got || "[NONE]");
      els.auditDiffDetail.textContent = `POS ${String(pos).padStart(2, "0")} // EXPECTED '${expDisplay}' · GOT '${gotDisplay}' · ${matched ? "MATCH" : "MISMATCH"}`;
      els.auditDiffGrid.querySelectorAll(".diff-cell").forEach((c) => c.classList.remove("is-selected"));
      btn.classList.add("is-selected");
    };

    for (let i = 0; i < maxLen; i++) {
      const expectedChar = original[i] ?? "";
      const gotChar = timedOut ? "" : (userAnswer[i] ?? "");
      const matched = !timedOut && expectedChar === gotChar && expectedChar !== "";

      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = `diff-cell ${matched ? "is-match" : "is-mismatch"}`;
      const shown = gotChar === " " ? "␣" : gotChar || "·";
      cell.textContent = shown;
      const label = `Position ${i + 1}: expected ${expectedChar === " " ? "space" : (expectedChar || "none")}, got ${gotChar === " " ? "space" : (gotChar || "none")}`;
      cell.setAttribute("aria-label", label);
      cell.title = label;

      cell.addEventListener("mouseenter", () => showCellDetail(cell, i + 1, expectedChar, gotChar, matched));
      cell.addEventListener("focus", () => showCellDetail(cell, i + 1, expectedChar, gotChar, matched));
      cell.addEventListener("click", () => {
        playClick();
        showCellDetail(cell, i + 1, expectedChar, gotChar, matched);
      });

      els.auditDiffGrid.appendChild(cell);
    }
  }

  // --------------------------------------------------------------------------
  // Reference Strip & Interactive Inspector Setup
  // --------------------------------------------------------------------------
  function buildCipherReference() {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    els.cipherRefGrid.innerHTML = "";
    els.howtoAlphabetStrip.innerHTML = "";

    for (let i = 0; i < alphabet.length; i++) {
      const orig = alphabet[i];
      const enc = encryptCaesarPlusOne(orig);

      // In-mission reference pair
      const pair = document.createElement("div");
      pair.className = "ref-pair";
      pair.innerHTML = `<span class="ref-enc">${enc}</span><span class="ref-orig">${orig}</span>`;
      pair.title = `Encrypted ${enc} -> Original ${orig}`;
      els.cipherRefGrid.appendChild(pair);

      // How-To-Play interactive inspector button (encrypted letter -> original)
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "alpha-btn";
      btn.textContent = enc;
      if (enc === "B") btn.classList.add("is-active");

      const updateInspector = () => {
        const decoded = shiftBackwardOne(enc);
        els.inspectorReadout.textContent = `ENCRYPTED '${enc}' → ORIGINAL '${decoded}'`;
        els.howtoAlphabetStrip.querySelectorAll(".alpha-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
      };

      btn.addEventListener("mouseenter", updateInspector);
      btn.addEventListener("focus", updateInspector);
      btn.addEventListener("click", () => {
        playClick();
        updateInspector();
      });

      els.howtoAlphabetStrip.appendChild(btn);
    }
  }

  // --------------------------------------------------------------------------
  // Modals
  // --------------------------------------------------------------------------
  function openModal(modalEl) {
    if (!modalEl) return;
    state.lastFocusedElement = document.activeElement;
    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = modalEl.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    if (els.modalHowto.hidden && els.modalRef.hidden) {
      document.body.style.overflow = "";
    }
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
      state.lastFocusedElement = null;
    }
  }

  function closeAllModals() {
    closeModal(els.modalHowto);
    closeModal(els.modalRef);
  }

  // --------------------------------------------------------------------------
  // Event Listeners
  // --------------------------------------------------------------------------
  function bindEvents() {
    // Landing & Brand Home
    els.btnBrandHome.addEventListener("click", () => {
      playClick();
      stopTimer();
      state.missionActive = false;
      switchView("landing");
    });

    els.btnStartMission.addEventListener("click", () => {
      playClick();
      if (state.codeName) {
        startNewMission();
      } else {
        openIdentScreen();
      }
    });

    els.btnHowToPlay.addEventListener("click", () => {
      playClick();
      openModal(els.modalHowto);
    });

    els.btnOpenHowtoFooter.addEventListener("click", () => {
      playClick();
      openModal(els.modalHowto);
    });

    els.btnOpenRef.addEventListener("click", () => {
      playClick();
      openModal(els.modalRef);
    });

    els.btnHowtoStart.addEventListener("click", () => {
      playClick();
      closeModal(els.modalHowto);
      if (state.codeName) {
        startNewMission();
      } else {
        openIdentScreen();
      }
    });

    // Sound Toggle
    els.btnSoundToggle.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      els.btnSoundToggle.setAttribute("aria-pressed", String(state.soundEnabled));
      els.soundLabel.textContent = state.soundEnabled ? "AUDIO: ON" : "AUDIO: OFF";
      if (state.soundEnabled) playClick();
    });

    // Operator Ident Form
    els.identForm.addEventListener("submit", (e) => {
      e.preventDefault();
      // backend.c uses scanf("%49s", code_name), reading a single non-empty token up to 49 chars
      const raw = els.inputCodename.value.trim();
      if (!raw) {
        els.identError.textContent = "ERROR: OPERATOR CODE NAME REQUIRED.";
        playFail();
        els.inputCodename.focus();
        return;
      }
      playClick();
      state.codeName = raw.slice(0, 49);
      updateGlobalHud();
      startNewMission();
    });

    els.btnIdentBack.addEventListener("click", () => {
      playClick();
      switchView("landing");
    });

    // Cipher Reference Drawer Toggle
    els.btnToggleCipherRef.addEventListener("click", () => {
      playClick();
      const willOpen = els.cipherRefDrawer.hidden;
      els.cipherRefDrawer.hidden = !willOpen;
      els.btnToggleCipherRef.setAttribute("aria-expanded", String(willOpen));
      els.btnToggleCipherRef.textContent = willOpen ? "[ - ] HIDE CIPHER REFERENCE" : "[ + ] CIPHER REFERENCE TABLE";
    });

    // Decryption Form
    els.inputDecrypted.addEventListener("input", updateCharCounter);

    els.decryptForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!state.missionActive) return;
      completeMission(els.inputDecrypted.value, false);
    });

    els.btnMissionAbort.addEventListener("click", () => {
      playClick();
      stopTimer();
      clearScrambleIntervals();
      state.missionActive = false;
      switchView("landing");
    });

    // Result Screen Actions
    els.btnNextMission.addEventListener("click", () => {
      playClick();
      startNewMission();
    });

    els.btnChangeOperator.addEventListener("click", () => {
      playClick();
      state.score = 0;
      state.txCount = 0;
      state.codeName = "";
      updateGlobalHud();
      openIdentScreen();
    });

    els.btnReturnHome.addEventListener("click", () => {
      playClick();
      switchView("landing");
    });

    // Modal close buttons & backdrop clicks
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playClick();
        const id = btn.getAttribute("data-close-modal");
        closeModal(document.getElementById(id));
      });
    });

    [els.modalHowto, els.modalRef].forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          closeModal(backdrop);
        }
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
      }
    });
  }

  // --------------------------------------------------------------------------
  // Subtle Landing Telemetry Ticker
  // --------------------------------------------------------------------------
  function startLandingTicker() {
    const statuses = [
      "READY FOR INTERCEPT",
      "POOL: 10 DIRECTIVES",
      "CHANNEL: ENCRYPTED",
      "AWAITING CODE NAME",
    ];
    let idx = 0;
    setInterval(() => {
      if (views.landing.hidden) return;
      idx = (idx + 1) % statuses.length;
      els.landingTicker.textContent = statuses[idx];
    }, 3200);
  }

  // --------------------------------------------------------------------------
  // Init
  // --------------------------------------------------------------------------
  function init() {
    buildCipherReference();
    updateGlobalHud();
    bindEvents();
    startLandingTicker();
  }

  init();
})();

