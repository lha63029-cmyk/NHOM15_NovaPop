// Hệ thống Giọng lồng tiếng AI Tiếng Việt 100% cục bộ (Web Speech API + Web Audio Chime nhẹ).
// - Mặc định ưu tiên GIỌNG NAM AI Tiếng Việt chuẩn MC (Microsoft NamMinh Neural trên Edge, Microsoft An trên Windows).
// - Tự điều chỉnh cao độ (pitch) trầm ấm sang trọng khi máy chỉ có giọng Google Tiếng Việt; hỗ trợ chọn Tone Nam MC / Nam Doanh nhân / Nam Trẻ / Nữ Cute.
// - Chuẩn hóa tiền tệ, ký hiệu, từ viết tắt ERP sang ngôn ngữ nói tự nhiên trước khi đọc.

const VOICE_STORAGE_KEY = "novapop-voice-v3";

export const VOICE_TONES = {
  maleMc: { label: "Nam MC Chuẩn · Trầm ấm (Mặc định)", pitch: 0.94, rate: 1.04 },
  maleDeep: { label: "Nam Doanh nhân · Uy lực (TGĐ)", pitch: 0.84, rate: 0.98 },
  maleYouth: { label: "Nam Trẻ trung · Năng động", pitch: 1.02, rate: 1.08 },
  femaleCute: { label: "Nữ dễ thương · Cute", pitch: 1.24, rate: 1.08 },
};

function isLikelyMaleVoice(voice) {
  if (!voice) return false;
  const name = String(voice.name || "").toLowerCase();
  return (
    name.includes("namminh") ||
    name.includes("microsoft an") ||
    /\ban\b/.test(name) ||
    name.includes("david") ||
    name.includes("mark") ||
    name.includes("male")
  );
}

function isLikelyFemaleVoice(voice) {
  if (!voice) return false;
  const name = String(voice.name || "").toLowerCase();
  return (
    name.includes("hoaimy") ||
    name.includes("google") ||
    name.includes("linh") ||
    name.includes("mai") ||
    name.includes("lan") ||
    name.includes("ngoc") ||
    name.includes("female")
  );
}

// Chuyển số tiền VNĐ sang lời đọc tiếng Việt tự nhiên (vd: 22440000 -> "22 triệu 440 nghìn đồng")
export function formatMoneySpeech(amount) {
  const n = Math.round(Math.abs(Number(amount) || 0));
  if (n >= 1_000_000_000) {
    const ty = Math.floor(n / 1_000_000_000);
    const trieu = Math.floor((n % 1_000_000_000) / 1_000_000);
    return trieu > 0 ? `${ty} tỷ ${trieu} triệu đồng` : `${ty} tỷ đồng`;
  }
  if (n >= 1_000_000) {
    const trieu = Math.floor(n / 1_000_000);
    const nghin = Math.floor((n % 1_000_000) / 1_000);
    return nghin > 0 ? `${trieu} triệu ${nghin} nghìn đồng` : `${trieu} triệu đồng`;
  }
  if (n >= 1_000) {
    return `${Math.floor(n / 1_000)} nghìn đồng`;
  }
  return `${n} đồng`;
}

// Làm sạch & chuẩn hóa văn bản ERP tiếng Việt để AI đọc trôi chảy như MC thật
export function cleanSpeechText(raw) {
  let s = String(raw || "");
  // Đổi các chuỗi tiền tệ có dấu chấm + ₫ (vd: "22.440.000 ₫") sang cách đọc triệu/nghìn đồng
  s = s.replace(/(\d{1,3}(?:\.\d{3})+)\s*₫/g, (_, numStr) => {
    const val = Number(numStr.replaceAll(".", ""));
    return Number.isFinite(val) ? formatMoneySpeech(val) : numStr + " đồng";
  });
  s = s
    .replace(/₫/g, " đồng")
    .replace(/(\d+)\s*×\s*(\d+)\s*m\b/gi, "$1 nhân $2 mét")
    .replace(/(\d+(?:\.\d+)?)\s*m²/gi, "$1 mét vuông")
    .replace(/(\d+(?:\.\d+)?)\s*m2\b/gi, "$1 mét vuông")
    .replace(/\bNP-(\d+)\b/gi, "N P $1")
    .replace(/(?<![\p{L}\p{N}])TGĐ(?![\p{L}\p{N}])/gu, "Tổng Giám đốc")
    .replace(/(?<![\p{L}\p{N}])PGĐ(?![\p{L}\p{N}])/gu, "Phó Giám đốc")
    .replace(/\bCSKH\b/g, "Chăm sóc khách hàng")
    .replace(/\bNVL\b/g, "nguyên vật liệu")
    .replace(/\bNCC\b/g, "nhà cung cấp")
    .replace(/\bBOM\b/g, "định mức nguyên liệu")
    .replace(/\bKPI\b/g, "chỉ số hiệu suất")
    .replace(/\bERP\b/g, "quản trị doanh nghiệp")
    .replace(/\bQC\b/g, "kiểm định chất lượng")
    .replace(/\bR&D\b/gi, "nghiên cứu phát triển")
    .replace(/\s+&\s+/g, " và ")
    .replace(/\bIT\b/g, "công nghệ thông tin")
    .replace(/\bEV\b/g, "xe điện")
    .replace(/\bSX\b/g, "sản xuất")
    .replace(/\bTP\b/g, "thành phẩm")
    .replace(/\bn8n\b/gi, "n 8 n")
    .replace(/\bNPC\b/g, "nhân vật")
    .replace(/CO₂/g, "C O 2")
    .replace(/↔/g, " và ")
    .replace(/[•▶⚡✓✔✕←→↑↓]/g, " ")
    .replace(/\s*·\s*/g, ", ")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\n+/g, ". ")
    .replace(/\s{2,}/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();
  return s;
}

// Chấm điểm giọng đọc ưu tiên tuyệt đối GIỌNG NAM Tiếng Việt chuẩn MC trên Edge & Chrome Windows
export function rankVietnameseVoice(voice) {
  if (!voice) return -1;
  const lang = String(voice.lang || "").toLowerCase();
  const name = String(voice.name || "").toLowerCase();
  const isVi = lang.startsWith("vi") || name.includes("vietnam") || name.includes("tiếng việt") || name.includes("hoaimy") || name.includes("namminh");
  if (!isVi) return 0;
  let score = 100;
  if (name.includes("natural") || name.includes("neural") || name.includes("online")) score += 60;
  if (name.includes("namminh")) score += 95; // Giọng NAM AI chuẩn MC chuyên nghiệp nhất trên Edge
  else if (name.includes("microsoft an") || /\ban\b/.test(name)) score += 65; // Giọng NAM Tiếng Việt chuẩn Windows
  else if (isLikelyMaleVoice(voice)) score += 50;
  else if (name.includes("google")) score += 35; // Google Tiếng Việt (tự hạ pitch xuống tone nam nếu cần)
  else if (name.includes("hoaimy")) score += 20;
  if (voice.localService && isLikelyMaleVoice(voice)) score += 4;
  return score;
}

// Chia văn bản dài thành từng câu ngắn <= 210 ký tự để tránh lỗi Chrome tự ngắt sau 15 giây
export function splitSpeechChunks(text, maxLen = 210) {
  const clean = cleanSpeechText(text);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const parts = clean.split(/(?<=[.!?])\s+/);
  const chunks = [];
  let buf = "";
  for (const p of parts) {
    if (!p) continue;
    if ((buf + " " + p).trim().length <= maxLen) {
      buf = (buf ? buf + " " : "") + p;
    } else {
      if (buf) chunks.push(buf);
      if (p.length <= maxLen) {
        buf = p;
      } else {
        const sub = p.split(/,\s+/);
        let sbuf = "";
        for (const sp of sub) {
          if ((sbuf + ", " + sp).length <= maxLen) {
            sbuf = sbuf ? sbuf + ", " + sp : sp;
          } else {
            if (sbuf) chunks.push(sbuf);
            sbuf = sp;
          }
        }
        buf = sbuf;
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function createVoiceEngine({ onStateChange = null } = {}) {
  const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
  let audioCtx = null;

  let cfg = {
    enabled: true,
    tone: "maleMc",
    rate: VOICE_TONES.maleMc.rate,
    pitch: VOICE_TONES.maleMc.pitch,
    voiceURI: "",
    chime: true,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(VOICE_STORAGE_KEY));
    if (saved && typeof saved === "object") {
      const toneKey = VOICE_TONES[saved.tone] ? saved.tone : "maleMc";
      cfg = {
        enabled: saved.enabled !== false,
        tone: toneKey,
        rate: Math.min(1.4, Math.max(0.75, Number(saved.rate) || VOICE_TONES[toneKey].rate)),
        pitch: Math.min(1.6, Math.max(0.65, Number(saved.pitch) || VOICE_TONES[toneKey].pitch)),
        voiceURI: String(saved.voiceURI || ""),
        chime: saved.chime !== false,
      };
    }
  } catch {}

  let voices = [];
  let speaking = false;
  let speakSeq = 0;
  let pendingTimer = null;
  let currentLabel = "";

  function saveCfg() {
    try {
      localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(cfg));
    } catch {}
  }

  function emitState() {
    if (typeof onStateChange === "function") {
      onStateChange({
        enabled: cfg.enabled,
        speaking,
        text: currentLabel,
        supported: !!synth,
        hasVietnamese: voices.some((v) => rankVietnameseVoice(v) >= 50),
      });
    }
  }

  function refreshVoices() {
    if (!synth) return [];
    const raw = synth.getVoices() || [];
    voices = [...raw].sort((a, b) => rankVietnameseVoice(b) - rankVietnameseVoice(a));
    emitState();
    return voices;
  }

  if (synth) {
    refreshVoices();
    try {
      synth.addEventListener?.("voiceschanged", refreshVoices);
    } catch {
      synth.onvoiceschanged = refreshVoices;
    }
  }

  function resolveVoice() {
    if (!voices.length) refreshVoices();
    if (cfg.voiceURI) {
      const exact = voices.find((v) => v.voiceURI === cfg.voiceURI);
      if (exact) return exact;
    }
    return voices.find((v) => rankVietnameseVoice(v) >= 50) || voices[0] || null;
  }

  // Âm báo chuông nhẹ êm tai (Web Audio API 100% cục bộ, không tải file mp3)
  function playChime(kind = "soft") {
    if (!cfg.enabled || !cfg.chime || typeof window === "undefined") return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const notes =
        kind === "meeting"
          ? [523.25, 659.25, 783.99]
          : kind === "success"
            ? [587.33, 880.0]
            : [659.25];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.036, now + idx * 0.085 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.24);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.26);
      });
    } catch {}
  }

  function stop() {
    speakSeq++;
    clearTimeout(pendingTimer);
    pendingTimer = null;
    if (synth) {
      try {
        synth.cancel();
      } catch {}
    }
    if (speaking) {
      speaking = false;
      currentLabel = "";
      emitState();
    }
  }

  function speak(text, { force = false, chime = "", onEnd = null } = {}) {
    if (!synth || (!cfg.enabled && !force)) return false;
    const chunks = splitSpeechChunks(text);
    if (!chunks.length) return false;

    const mySeq = ++speakSeq;
    clearTimeout(pendingTimer);
    try {
      synth.cancel();
    } catch {}

    if (chime) playChime(chime);
    currentLabel = chunks[0];

    const runChunk = (idx) => {
      if (mySeq !== speakSeq) return;
      if (idx >= chunks.length) {
        speaking = false;
        currentLabel = "";
        emitState();
        if (typeof onEnd === "function") onEnd();
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      const chosen = resolveVoice();
      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang || "vi-VN";
      } else {
        utter.lang = "vi-VN";
      }
      utter.rate = cfg.rate;
      // Điều chỉnh cao độ thông minh:
      // - Khi đang ở tone Nam (male*) mà máy chỉ có giọng nữ (vd Google Tiếng Việt), tự hạ pitch xuống tone nam trầm ấm!
      // - Khi người dùng chọn tone Nữ (femaleCute) mà máy chỉ có giọng nam, tự nâng pitch lên tone nữ!
      const wantsFemale = cfg.tone === "femaleCute";
      let adjPitch = cfg.pitch;
      if (!wantsFemale && chosen && isLikelyFemaleVoice(chosen) && !isLikelyMaleVoice(chosen)) {
        adjPitch -= 0.16;
      } else if (wantsFemale && chosen && isLikelyMaleVoice(chosen)) {
        adjPitch += 0.34;
      }
      utter.pitch = Math.min(1.8, Math.max(0.65, adjPitch));
      utter.volume = 1.0;

      utter.onstart = () => {
        if (mySeq !== speakSeq) return;
        speaking = true;
        currentLabel = chunks[idx];
        emitState();
      };
      utter.onend = () => {
        if (mySeq !== speakSeq) return;
        runChunk(idx + 1);
      };
      utter.onerror = () => {
        if (mySeq !== speakSeq) return;
        speaking = false;
        currentLabel = "";
        emitState();
      };

      try {
        synth.speak(utter);
      } catch {
        speaking = false;
        emitState();
      }
    };

    // Trễ 30ms sau synth.cancel() để tránh lỗi Chrome/Edge nuốt lời đọc mới cùng tick!
    pendingTimer = setTimeout(() => {
      if (mySeq !== speakSeq) return;
      speaking = true;
      emitState();
      runChunk(0);
    }, 30);

    return true;
  }

  function setEnabled(on) {
    cfg.enabled = !!on;
    saveCfg();
    if (!cfg.enabled) stop();
    else emitState();
  }

  function setRate(r) {
    cfg.rate = Math.min(1.4, Math.max(0.75, Number(r) || 1.04));
    saveCfg();
  }

  function setTone(toneKey) {
    const preset = VOICE_TONES[toneKey] || VOICE_TONES.maleMc;
    cfg.tone = VOICE_TONES[toneKey] ? toneKey : "maleMc";
    cfg.pitch = preset.pitch;
    cfg.rate = preset.rate;
    saveCfg();
  }

  function setPitch(p) {
    cfg.pitch = Math.min(1.6, Math.max(0.65, Number(p) || 0.94));
    saveCfg();
  }

  function setVoiceURI(uri) {
    cfg.voiceURI = String(uri || "");
    saveCfg();
  }

  function setChime(on) {
    cfg.chime = !!on;
    saveCfg();
  }

  return {
    speak,
    stop,
    playChime,
    setEnabled,
    isEnabled: () => cfg.enabled,
    isSpeaking: () => speaking,
    isSupported: () => !!synth,
    setTone,
    getTone: () => cfg.tone,
    setPitch,
    getPitch: () => cfg.pitch,
    setRate,
    getRate: () => cfg.rate,
    setVoiceURI,
    getVoiceURI: () => cfg.voiceURI,
    setChime,
    isChime: () => cfg.chime,
    getVoices: () => {
      if (!voices.length) refreshVoices();
      return voices;
    },
    getActiveVoiceName: () => resolveVoice()?.name || "Giọng Nam AI Tiếng Việt",
  };
}
