// Studio Quay Video Review Toàn Bộ Chức Năng NovaPop V4.0 Enterprise Ultimate
// Hỗ trợ 3 chế độ quay thực tế bằng MediaRecorder chuẩn trình duyệt:
// 1. auto_full: Quay toàn bộ Tab Web (3D + ERP/CRM/HRM/Dashboard/8 AI/Simulator/Promo) tự động 14 chặng + Phụ đề + Giọng AI / Micro.
// 2. auto_3d: Quay 1 chạm trực tiếp Canvas 3D Full HD 1920x1080 + Intro/Outro + Phụ đề + Nhạc nền Web Audio (không cần chọn Tab).
// 3. manual_full: Quay tự do toàn Tab Web + Micro để sinh viên tự bấm giới thiệu theo ý muốn.

export const VIDEO_REVIEW_CHAPTERS = [
  {
    id: "city_overview",
    scope: "both",
    duration: 10,
    badge: "CHẶNG 01 / 14 · TỔNG QUAN",
    title: "Thành phố Việt Nam 380×320m & Khu Công nghiệp Thông minh NovaPop",
    sub: "7 phân khu A–G (120×90m) đặt tại trung tâm Thành phố VN với Landmark 81, Bitexco, Hồ Sen Tháp Rùa, Chợ Bến Thành, Cầu Dây Văng & Tuyến Metro 3 toa.",
    voice:
      "Xin kính chào Thầy Lê Trung Hiếu và Thầy Nguyễn Thế Huy Hoàng. Nhóm 15 lớp Công nghệ thông tin 18 gạch 03, gồm Lê Hải Anh và Bùi Duy Khánh, xin giới thiệu Văn phòng A I 3D quản lý Công ty Cổ phần Nước giải khát NovaPop phiên bản 4.0. Mô hình gồm Khu công nghiệp thông minh 120 nhân 90 mét đặt giữa Thành phố Việt Nam thu nhỏ rộng 380 nhân 320 mét, có Tháp Landmark 81, Tháp Bitexco, Hồ Sen Tháp Rùa, Chợ Bến Thành, Cầu Dây Văng và tuyến Metro trên cao.",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.setNight?.(false);
      ctx.scene?.setRaining?.(false);
      ctx.scene?.setCityVisible?.(true);
      ctx.scene?.setRoofsHidden?.(false);
      ctx.scene?.setFloorFilter?.("all");
      ctx.scene?.view?.("cityAll");
    },
  },
  {
    id: "hq_tower",
    scope: "both",
    duration: 10,
    badge: "CHẶNG 02 / 14 · TRỤ SỞ 5 TẦNG",
    title: "Tháp Trụ sở Tập đoàn 5 Tầng, Chế độ Tách 5 Tầng & Trực thăng",
    sub: "Tách đồng bộ 5 tầng xuyên kính với 40 nhân sự Chiikawa/Hachiware/Usagi, thang máy kính di chuyển thật và trực thăng tuần tra 7 phân khu.",
    voice:
      "Khu A là Tháp Trụ sở Tập đoàn 5 tầng xuyên kính với chế độ tách 5 tầng trực quan, thang máy kính chạy liên tục, 40 nhân vật 3D có thuật toán tìm đường A sao tránh vật cản và trực thăng doanh nghiệp tuần tra toàn khu.",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.setRoofsHidden?.(false);
      ctx.scene?.setFloorFilter?.("split");
      ctx.scene?.setHeliPatrol?.(true);
      ctx.scene?.view?.("office");
    },
  },
  {
    id: "vip_meeting",
    scope: "both",
    duration: 11,
    badge: "CHẶNG 03 / 14 · HỘI TRƯỜNG VIP",
    title: "Phòng Họp Hội trường VIP 40 Chỗ — Sân khấu Diễn giả nâng cao",
    sub: "Tổng Giám đốc Lê Hải Anh chủ trì trên sân khấu VIP 2 bậc cao nổi bật hơn toàn bộ 39 nhân sự, màn hình LED cập nhật KPI ERP trực tiếp & 8 kịch bản họp.",
    voice:
      "Đây là Phòng Họp Hội trường V I P tầng 2 sức chứa 40 nhân sự với 8 kịch bản họp doanh nghiệp. Tổng Giám đốc Lê Hải Anh đứng trên sân khấu nâng cao 2 bậc, phía sau là màn hình LED hiển thị trực tiếp doanh thu và tồn kho từ hệ thống E R P.",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.setHeliPatrol?.(false);
      ctx.scene?.setFloorFilter?.("f2");
      ctx.scene?.setRoofsHidden?.(true);
      ctx.scene?.startMeeting?.("allHands", { instant: true });
      ctx.scene?.view?.("meeting");
    },
  },
  {
    id: "npc_emotions",
    scope: "both",
    duration: 11,
    badge: "CHẶNG 04 / 14 · CẢM XÚC & RA LỆNH NPC",
    title: "6 Kịch bản Cảm xúc 3D & Trung tâm Ra lệnh 40 NPC",
    sub: "40 nhân vật nhảy đồng diễn theo sóng, ăn mừng 360°, chạy KPI, chào Sếp vi hành; hỗ trợ ra lệnh 1 chạm, gõ tiếng Việt, Micro, Chỉ điểm 3D & Zalo /lenh.",
    voice:
      "Hệ thống tích hợp 6 kịch bản cảm xúc 3D sống động cho 40 nhân vật như tiệc nhảy sóng, thưởng nóng ăn mừng, chạy deadline, chào Sếp vi hành; cùng Trung tâm ra lệnh NPC hỗ trợ bấm 1 chạm, nói Micro, chỉ điểm trực tiếp trên sân 3D và nhắn lệnh từ xa qua Zalo Bot.",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.endMeeting?.();
      ctx.scene?.setFloorFilter?.("all");
      ctx.scene?.setRoofsHidden?.(true);
      ctx.scene?.setLabelsVisible?.(true);
      ctx.scene?.triggerEmotionScenario?.("wave_party");
      ctx.scene?.view?.("all");
    },
  },
  {
    id: "smart_factory",
    scope: "both",
    duration: 10,
    badge: "CHẶNG 05 / 14 · NHÀ MÁY & KHO BOM",
    title: "Nhà máy Thông minh 3 Dây chuyền, 2 Robot & Kho BOM Khu C/D",
    sub: "Dây chuyền chiết rót lon, đóng chai PET, đóng gói Robot tự động khấu trừ nguyên vật liệu BOM Khu C và cập nhật số lượng thùng thật trên kệ Kho D.",
    voice:
      "Khu B là Nhà máy sản xuất thông minh gồm 3 dây chuyền đóng lon, đóng chai và đóng gói với 2 cánh tay robot tự động. Khi có lệnh sản xuất, hệ thống tự động trừ định mức nguyên liệu B O M tại Kho C và cộng tồn kho hiển thị trực tiếp lên kệ Kho D.",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.clearEmotionScenario?.();
      ctx.scene?.setRoofsHidden?.(true);
      ctx.scene?.setManualLine?.(true);
      ctx.scene?.view?.("line");
    },
  },
  {
    id: "truck_delivery",
    scope: "both",
    duration: 12,
    badge: "CHẶNG 06 / 14 · XE TẢI GIAO HÀNG",
    title: "Điều phối Đơn hàng — Góc nhìn Xe tải Giao hàng 65C-150.26",
    sub: "Xe tải 65C-150.26 tự mở cửa thùng xếp đúng màu hương vị, bật đường dẫn GPS 3D phát sáng và chạy dọc đại lộ giao thẳng tới đúng cửa hàng Đại lý.",
    voice:
      "Khi xử lý đơn hàng, camera tự động bám theo xe tải giao hàng 65 C 150 26 cùng vệt đường dẫn G P S 3D phát sáng và kiện nước đúng màu hương vị, chạy qua cổng Logistics ra đại lộ giao thẳng tới đúng cửa hàng Đại lý.",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.setManualLine?.(false);
      ctx.scene?.setRoofsHidden?.(false);
      ctx.scene?.setFloorFilter?.("all");
      ctx.startSampleDelivery?.();
      ctx.scene?.followTruck?.();
    },
  },
  {
    id: "city_night_weather",
    scope: "both",
    duration: 10,
    badge: "CHẶNG 07 / 14 · 4 MÙA & ĐÊM NEON",
    title: "Thời tiết 4 Mùa Xuân–Hạ–Thu–Đông & Thành phố Việt Nam Ban Đêm",
    sub: "Toàn bộ Landmark 81, Cầu Dây Văng, Cầu Vòm Ánh Sáng, Tàu du lịch, Tàu Metro 3 toa và đèn đường đồng loạt lên đèn lung linh.",
    voice:
      "Mô hình hỗ trợ đầy đủ 4 mùa Xuân, Hạ, Thu, Đông, hiệu ứng mưa ướt mặt đường và chế độ Ban đêm lung linh với hệ thống đèn đường, Tháp Landmark 81, Cầu Dây Văng và tàu Metro sáng rực rỡ.",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.stopFollow?.();
      ctx.scene?.setNight?.(true);
      ctx.scene?.view?.("cityRiver");
    },
  },
  {
    id: "exec_dashboard",
    scope: "full",
    duration: 10,
    badge: "CHẶNG 08 / 14 · EXECUTIVE DASHBOARD",
    title: "Trung tâm Điều hành Executive Dashboard V4.0 (12 KPI & 4 Biểu đồ)",
    sub: "Toàn bộ doanh thu, chi phí, lợi nhuận, công nợ, hiệu suất và 4 biểu đồ được tính trực tiếp từ cơ sở dữ liệu SQLite 22 bảng, xuất CSV / Excel / PDF.",
    voice:
      "Chuyển sang khối phần mềm quản trị doanh nghiệp V 4.0. Trung tâm điều hành Executive Dashboard hiển thị 12 chỉ số K P I và 4 biểu đồ phân tích doanh thu, lợi nhuận, cơ cấu sản phẩm tính trực tiếp từ cơ sở dữ liệu S Q Lite 22 bảng, hỗ trợ xuất báo cáo C S V, Excel và P D F.",
    run: (ctx) => {
      ctx.scene?.setNight?.(false);
      ctx.navigate("dashboard");
    },
  },
  {
    id: "erp_15",
    scope: "full",
    duration: 10,
    badge: "CHẶNG 09 / 14 · ERP 15 PHÂN HỆ",
    title: "Phân hệ Quản trị Doanh nghiệp ERP (15 Chức năng SQLite)",
    sub: "Quản lý Sản phẩm, Đơn hàng, Đại lý, Nhà cung cấp, Nguyên vật liệu BOM, Kho chặn tồn âm, Hóa đơn, Công nợ, Chi phí và Bảo trì thiết bị.",
    voice:
      "Phân hệ E R P tích hợp 15 chức năng nghiệp vụ trên nền S Q Lite có ràng buộc khóa ngoại và giao dịch an toàn, tuyệt đối chặn tồn kho âm, chống ghi nhận doanh thu trùng lặp và lưu vết nhật ký thao tác.",
    run: (ctx) => {
      ctx.navigate("erp");
    },
  },
  {
    id: "crm_hrm",
    scope: "full",
    duration: 10,
    badge: "CHẶNG 10 / 14 · CRM & HRM 3D",
    title: "CRM Quy trình 8 Bước & HRM Đồng bộ Trạng thái Nhân sự 3D",
    sub: "Quản lý khách hàng tiềm năng, hạn mức công nợ, khiếu nại; HRM chấm công, tính bảng lương và đồng bộ trực tiếp nhân sự nghỉ phép lên mô hình 3D.",
    voice:
      "Phân hệ C R M quản lý vòng đời khách hàng 8 bước, hạn mức công nợ và phản hồi; đồng thời phân hệ H R M chấm công, tính bảng lương, phê duyệt nghỉ phép và đồng bộ trực tiếp trạng thái nhân sự lên văn phòng 3D.",
    run: (ctx) => {
      ctx.navigate("hrm");
    },
  },
  {
    id: "multi_ai_agents",
    scope: "full",
    duration: 10,
    badge: "CHẶNG 11 / 14 · 8 MULTI-AI AGENTS",
    title: "Đội ngũ 8 Trợ lý Multi-AI Agent Chuyên môn & Xác nhận An toàn",
    sub: "8 AI phụ trách CEO, Kinh doanh, Kế toán, Nhân sự, Kho, Sản xuất, Logistics và CSKH — phân tích dữ liệu thật và luôn yêu cầu xác nhận trước khi thay đổi.",
    voice:
      "Hệ thống sở hữu đội ngũ 8 trợ lý Multi A I Agent chuyên môn cho từng phòng ban từ Tổng Giám đốc đến Logistics và Chăm sóc khách hàng, tra cứu trực tiếp dữ liệu S Q Lite và luôn yêu cầu người dùng xác nhận trước khi tạo đơn hay thay đổi dữ liệu quan trọng.",
    run: (ctx) => {
      ctx.navigate("agents");
    },
  },
  {
    id: "business_simulator",
    scope: "full",
    duration: 9,
    badge: "CHẶNG 12 / 14 · BUSINESS SIMULATOR",
    title: "Business Simulator — Giả lập 8 Tình huống Kinh doanh & So sánh KPI",
    sub: "Giả lập đơn tăng đột biến, thiếu NVL, hỏng máy, chậm thanh toán với đề xuất AI và so sánh KPI trước–sau tách biệt hoàn toàn dữ liệu vận hành thật.",
    voice:
      "Công cụ Business Simulator cho phép giả lập 8 kịch bản biến động kinh doanh như đơn hàng tăng đột biến, thiếu nguyên liệu hay sự cố máy móc, đưa ra đề xuất xử lý của A I và so sánh K P I trước và sau tách biệt dữ liệu thật.",
    run: (ctx) => {
      ctx.navigate("simulator");
    },
  },
  {
    id: "promo_zalo_rbac",
    scope: "full",
    duration: 9,
    badge: "CHẶNG 13 / 14 · ZALO BOT & BẢO MẬT RBAC",
    title: "Giới thiệu Thương hiệu, Bot Nova AI (Zalo Bot API) & Phân quyền RBAC",
    sub: "Tích hợp chính thức Zalo Bot API (báo giá, tồn kho, đặt hàng xác nhận, ra lệnh NPC /lenh), đăng nhập mật khẩu băm scrypt và phân quyền 8 vai trò.",
    voice:
      "Dự án còn tích hợp trang giới thiệu thương hiệu NovaPop, kết nối chính thức Zalo Bot A P I mang tên Bot Nova A I để tra cứu tồn kho, báo giá, đặt hàng và điều khiển nhân vật từ xa, bảo vệ bằng mật khẩu băm scrypt và phân quyền R B A C 8 vai trò.",
    run: (ctx) => {
      ctx.navigate("promo");
    },
  },
  {
    id: "outro_finale",
    scope: "both",
    duration: 9,
    badge: "CHẶNG 14 / 14 · KẾT THÚC BÁO CÁO",
    title: "NovaPop V4.0 Enterprise Ultimate — Nhóm 15 · Lê Hải Anh & Bùi Duy Khánh",
    sub: "Xin chân thành cảm ơn Thầy Lê Trung Hiếu và Thầy Nguyễn Thế Huy Hoàng đã theo dõi báo cáo sản phẩm NovaPop V4.0!",
    voice:
      "Trên đây là toàn bộ các chức năng nổi bật của hệ thống Văn phòng A I 3D quản lý Công ty Cổ phần Nước giải khát NovaPop phiên bản 4.0 do Nhóm 15, Lê Hải Anh và Bùi Duy Khánh thực hiện. Nhóm 15 xin chân thành cảm ơn Thầy Lê Trung Hiếu và Thầy Nguyễn Thế Huy Hoàng đã lắng nghe và theo dõi!",
    run: (ctx) => {
      ctx.navigate("home");
      ctx.scene?.setNight?.(true);
      ctx.scene?.setCityVisible?.(true);
      ctx.scene?.setRoofsHidden?.(false);
      ctx.scene?.setFloorFilter?.("all");
      ctx.scene?.view?.("cityAll");
    },
  },
];

export function pickSupportedMimeType() {
  if (typeof MediaRecorder === "undefined") return { mimeType: "", ext: "webm" };
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
    } catch {}
  }
  return { mimeType: "", ext: "webm" };
}

function formatSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

// Tạo nhạc nền điện tử doanh nghiệp nhẹ nhàng bằng Web Audio API (100% cục bộ, không cần tải file MP3 ngoài!)
function createAmbientMusicTrack(audioCtx, destNode) {
  const master = audioCtx.createGain();
  master.gain.value = 0.085;
  master.connect(destNode);

  const chords = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 349.23], // Fmaj7
    [196.0, 246.94, 293.66, 392.0], // G6
  ];
  let step = 0;
  let stopped = false;
  let timer = null;

  function playChord() {
    if (stopped || audioCtx.state === "closed") return;
    const now = audioCtx.currentTime;
    const notes = chords[step % chords.length];
    step++;
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.24 : 0.14, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 3.5);
    });
    timer = setTimeout(playChord, 3200);
  }
  playChord();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    try {
      master.disconnect();
    } catch {}
  };
}

export function createVideoStudio(deps) {
  let state = {
    recording: false,
    paused: false,
    mode: "auto_full",
    pace: 1.0,
    withVoice: true,
    withMic: false,
    withMusic: true,
    chapters: [],
    chapterIndex: 0,
    chapterElapsed: 0,
    totalElapsed: 0,
    startedAt: 0,
    lastBlobUrl: null,
    lastExt: "webm",
    lastSizeBytes: 0,
    lastDurationSec: 0,
  };

  let recorder = null;
  let chunks = [];
  let activeStreams = [];
  let audioCtx = null;
  let stopMusicFn = null;
  let compCanvas = null;
  let compCtx = null;
  let compRaf = 0;
  let tickTimer = null;
  let lastTickMs = 0;

  function updateRecUi() {
    const bar = document.querySelector("#videoRecBar");
    const subBanner = document.querySelector("#videoSubBanner");
    const topBtn = document.querySelector("#btnRecordTop");
    if (topBtn) {
      topBtn.classList.toggle("recording", state.recording);
      const sp = topBtn.querySelector("span");
      if (sp) sp.textContent = state.recording ? `Đang quay ${formatSec(state.totalElapsed)}` : "Quay Video";
    }
    if (!bar) return;
    bar.hidden = !state.recording;
    if (!state.recording) {
      if (subBanner) subBanner.hidden = true;
      return;
    }

    const ch = state.chapters[state.chapterIndex];
    const timeEl = document.querySelector("#recTimer");
    const chapEl = document.querySelector("#recChapterInfo");
    const pauseBtn = document.querySelector("#btnRecPause");
    const nextBtn = document.querySelector("#btnRecNext");

    if (timeEl) timeEl.textContent = formatSec(state.totalElapsed);
    if (chapEl) {
      chapEl.textContent =
        state.mode === "manual_full"
          ? "Quay Tự Do · Nhấn Dừng để tải Video"
          : ch
            ? `Chặng ${state.chapterIndex + 1}/${state.chapters.length} · ${ch.title}`
            : "Đang hoàn tất...";
    }
    if (pauseBtn) pauseBtn.textContent = state.paused ? "▶ Tiếp tục" : "⏸ Tạm dừng";
    if (nextBtn) nextBtn.hidden = state.mode === "manual_full";

    // Phụ đề điện ảnh hiển thị gọn ở đáy màn hình trong chế độ Auto-Review (xuất hiện trực tiếp trong Video!)
    if (subBanner) {
      const showSub = state.recording && state.mode !== "manual_full" && !!ch;
      subBanner.hidden = !showSub;
      if (showSub) {
        const bEl = document.querySelector("#vidSubBadge");
        const tEl = document.querySelector("#vidSubTitle");
        const dEl = document.querySelector("#vidSubDesc");
        const pEl = document.querySelector("#vidSubFill");
        if (bEl) bEl.textContent = ch.badge;
        if (tEl) tEl.textContent = ch.title;
        if (dEl) dEl.textContent = ch.sub;
        if (pEl) {
          const pct = Math.min(100, ((state.chapterIndex + Math.min(1, state.chapterElapsed / Math.max(2, ch.duration * state.pace))) / Math.max(1, state.chapters.length)) * 100);
          pEl.style.width = `${pct}%`;
        }
      }
    }
  }

  function applyChapter(idx) {
    if (idx < 0 || idx >= state.chapters.length) return;
    state.chapterIndex = idx;
    state.chapterElapsed = 0;
    const ch = state.chapters[idx];
    try {
      ch.run(deps);
    } catch (e) {
      console.warn("Video chapter error:", e);
    }
    if (state.withVoice && ch.voice && deps.voice) {
      try {
        deps.voice.stop?.();
        deps.voice.setEnabled?.(true);
        deps.voice.speak(ch.voice);
      } catch {}
    }
    updateRecUi();
  }

  // Vẽ khung hình ghép 1920x1080 cho chế độ Quay 3D Thuần (1 chạm không cần chọn Tab!)
  function draw3DCompositorFrame() {
    if (!state.recording || state.mode !== "auto_3d" || !compCtx || !compCanvas) return;
    const src = deps.getCanvas?.();
    const W = compCanvas.width;
    const H = compCanvas.height;

    compCtx.fillStyle = "#0b1226";
    compCtx.fillRect(0, 0, W, H);

    if (src && src.width > 0 && src.height > 0) {
      // Scale cover giữ đúng tỷ lệ không bị méo hình
      const scale = Math.max(W / src.width, H / src.height);
      const dw = src.width * scale;
      const dh = src.height * scale;
      compCtx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }

    // Dải thương hiệu nhỏ góc trên trái
    compCtx.fillStyle = "rgba(15, 23, 42, 0.78)";
    compCtx.beginPath();
    compCtx.roundRect(36, 28, 430, 56, 28);
    compCtx.fill();
    compCtx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    compCtx.lineWidth = 2;
    compCtx.stroke();
    compCtx.fillStyle = "#00D9FF";
    compCtx.font = "800 22px Inter, Arial, sans-serif";
    compCtx.fillText("NOVAPOP V4.0", 62, 63);
    compCtx.fillStyle = "#F8FAFF";
    compCtx.font = "600 20px Inter, Arial, sans-serif";
    compCtx.fillText("· NHÓM 15 · LÊ HẢI ANH", 232, 63);

    // Thời gian góc trên phải
    compCtx.fillStyle = "rgba(15, 23, 42, 0.76)";
    compCtx.beginPath();
    compCtx.roundRect(W - 210, 28, 174, 52, 26);
    compCtx.fill();
    compCtx.fillStyle = "#EF4444";
    compCtx.beginPath();
    compCtx.arc(W - 178, 54, 8, 0, Math.PI * 2);
    compCtx.fill();
    compCtx.fillStyle = "#FFFFFF";
    compCtx.font = "700 22px Inter, monospace";
    compCtx.fillText(formatSec(state.totalElapsed), W - 156, 62);

    // Thanh phụ đề & tên chặng phía dưới
    const ch = state.chapters[state.chapterIndex];
    if (ch) {
      const boxH = 148;
      const boxY = H - boxH - 28;
      compCtx.fillStyle = "rgba(11, 18, 38, 0.86)";
      compCtx.beginPath();
      compCtx.roundRect(42, boxY, W - 84, boxH, 22);
      compCtx.fill();
      compCtx.strokeStyle = "rgba(112, 71, 235, 0.65)";
      compCtx.lineWidth = 2.5;
      compCtx.stroke();

      // Badge chặng
      compCtx.fillStyle = "#7047EB";
      compCtx.beginPath();
      compCtx.roundRect(68, boxY + 18, 330, 32, 16);
      compCtx.fill();
      compCtx.fillStyle = "#FFFFFF";
      compCtx.font = "800 17px Inter, Arial, sans-serif";
      compCtx.fillText(ch.badge, 86, boxY + 40);

      // Tiêu đề & phụ đề
      compCtx.fillStyle = "#FFFFFF";
      compCtx.font = "800 30px Inter, Arial, sans-serif";
      compCtx.fillText(ch.title, 68, boxY + 86, W - 140);
      compCtx.fillStyle = "#CBD5E1";
      compCtx.font = "500 22px Inter, Arial, sans-serif";
      compCtx.fillText(ch.sub, 68, boxY + 122, W - 140);

      // Thanh tiến độ ở đáy khung
      const pct = Math.min(1, (state.chapterIndex + Math.min(1, state.chapterElapsed / Math.max(2, ch.duration * state.pace))) / Math.max(1, state.chapters.length));
      compCtx.fillStyle = "rgba(255,255,255,0.14)";
      compCtx.fillRect(68, boxY + boxH - 10, W - 136, 5);
      const grd = compCtx.createLinearGradient(68, 0, W - 68, 0);
      grd.addColorStop(0, "#7047EB");
      grd.addColorStop(0.5, "#00D9FF");
      grd.addColorStop(1, "#FF4D9D");
      compCtx.fillStyle = grd;
      compCtx.fillRect(68, boxY + boxH - 10, (W - 136) * pct, 5);
    }

    compRaf = requestAnimationFrame(draw3DCompositorFrame);
  }

  function cleanupStreams() {
    if (compRaf) {
      cancelAnimationFrame(compRaf);
      compRaf = 0;
    }
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    if (stopMusicFn) {
      stopMusicFn();
      stopMusicFn = null;
    }
    for (const st of activeStreams) {
      try {
        st.getTracks().forEach((t) => t.stop());
      } catch {}
    }
    activeStreams = [];
    if (audioCtx) {
      try {
        audioCtx.close();
      } catch {}
      audioCtx = null;
    }
  }

  function openPreviewModal() {
    const sizeMb = (state.lastSizeBytes / (1024 * 1024)).toFixed(2);
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
    const filename = `NovaPop_V4_Review_San_Pham_${stamp}.${state.lastExt}`;
    const fmtLabel = state.lastExt.toUpperCase();

    deps.modal(
      "🎉 Đã quay xong Video Review Sản Phẩm!",
      `<div class="vidPreviewWrap">
        <div class="vidMetaRow">
          <span class="vidPill"><b>Định dạng:</b> ${fmtLabel} Full HD</span>
          <span class="vidPill"><b>Thời lượng:</b> ${formatSec(state.lastDurationSec)}</span>
          <span class="vidPill"><b>Dung lượng:</b> ${sizeMb} MB</span>
        </div>
        <video id="recordedPreviewVideo" class="vidPlayer" controls autoplay playsinline src="${state.lastBlobUrl}"></video>
        <p class="vidHint">Mẹo nộp bài: Nhấn <b>Tải Video Về Máy</b> để lưu tệp <code>${filename}</code>, sau đó gửi trực tiếp cho giảng viên, tải lên Google Drive/YouTube hoặc chèn thẳng vào PowerPoint.</p>
        <div class="row" style="justify-content:flex-end;gap:10px;flex-wrap:wrap">
          <button type="button" data-do="openVideoStudio">Quay bản mới</button>
          <a id="btnDownloadRecorded" class="primary vidDlBtn" href="${state.lastBlobUrl}" download="${filename}">⬇ Tải Video Về Máy (${sizeMb} MB)</a>
        </div>
      </div>`,
    );
  }

  async function startRecording(opts = {}) {
    if (state.recording) return;
    if (typeof MediaRecorder === "undefined") {
      deps.note("Trình duyệt hiện tại không hỗ trợ MediaRecorder. Vui lòng mở trên Chrome hoặc Edge bản mới.");
      return;
    }

    state.mode = opts.mode || "auto_full";
    state.pace = Number(opts.pace) || 1.0;
    state.withVoice = opts.withVoice !== false;
    state.withMic = !!opts.withMic;
    state.withMusic = opts.withMusic !== false;
    state.chapters =
      state.mode === "auto_3d"
        ? VIDEO_REVIEW_CHAPTERS.filter((c) => c.scope === "both")
        : state.mode === "auto_full"
          ? [...VIDEO_REVIEW_CHAPTERS]
          : [];

    const { mimeType, ext } = pickSupportedMimeType();
    state.lastExt = ext;
    chunks = [];

    let videoStream = null;
    try {
      if (state.mode === "auto_3d") {
        // Quay trực tiếp Canvas 3D ghép 1920x1080 — 1 chạm, KHÔNG cần hộp thoại chia sẻ màn hình!
        compCanvas = document.createElement("canvas");
        compCanvas.width = 1920;
        compCanvas.height = 1080;
        compCtx = compCanvas.getContext("2d");
        videoStream = compCanvas.captureStream(30);
        activeStreams.push(videoStream);
      } else {
        // Quay toàn bộ Tab Web (bao gồm cả 3D + Dashboard/ERP/CRM/HRM/8 AI/Simulator!)
        if (!navigator.mediaDevices?.getDisplayMedia) {
          deps.note("Trình duyệt không hỗ trợ ghi hình Tab. Hãy chuyển sang chế độ 'Quay Phim 3D Thuần (1 chạm)'.");
          return;
        }
        videoStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            displaySurface: "browser",
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30, max: 60 },
          },
          audio: true,
          preferCurrentTab: true,
          selfBrowserSurface: "include",
        });
        activeStreams.push(videoStream);
      }
    } catch (err) {
      cleanupStreams();
      deps.note("Đã hủy chọn màn hình quay Video.");
      return;
    }

    // Trộn âm thanh thông minh: Tab Audio + Micro (nếu bật) + Nhạc nền Web Audio (nếu bật)
    let mixedTracks = [...videoStream.getVideoTracks()];
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && (state.withMic || state.withMusic || videoStream.getAudioTracks().length > 0)) {
        audioCtx = new AudioCtx();
        const dest = audioCtx.createMediaStreamDestination();
        let hasAudio = false;

        if (videoStream.getAudioTracks().length > 0) {
          const tabSrc = audioCtx.createMediaStreamSource(new MediaStream(videoStream.getAudioTracks()));
          tabSrc.connect(dest);
          hasAudio = true;
        }
        if (state.withMic && navigator.mediaDevices?.getUserMedia) {
          try {
            const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            activeStreams.push(micStream);
            const micSrc = audioCtx.createMediaStreamSource(micStream);
            micSrc.connect(dest);
            hasAudio = true;
          } catch {
            deps.note("Không truy cập được Micro — vẫn tiếp tục quay Video bình thường.");
          }
        }
        if (state.withMusic) {
          stopMusicFn = createAmbientMusicTrack(audioCtx, dest);
          hasAudio = true;
        }
        if (hasAudio) {
          mixedTracks = [...mixedTracks, ...dest.stream.getAudioTracks()];
        }
      }
    } catch {}

    const finalStream = new MediaStream(mixedTracks);

    try {
      const recOpts = mimeType ? { mimeType, videoBitsPerSecond: 6_500_000 } : { videoBitsPerSecond: 6_500_000 };
      recorder = new MediaRecorder(finalStream, recOpts);
    } catch {
      recorder = new MediaRecorder(finalStream);
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      const wasDuration = state.totalElapsed;
      state.recording = false;
      state.paused = false;
      cleanupStreams();
      deps.voice?.stop?.();
      deps.scene?.clearEmotionScenario?.();
      deps.scene?.setManualLine?.(false);
      updateRecUi();

      if (!chunks.length) {
        deps.note("Chưa ghi nhận được dữ liệu Video.");
        return;
      }
      if (state.lastBlobUrl) URL.revokeObjectURL(state.lastBlobUrl);
      const blob = new Blob(chunks, { type: recorder?.mimeType || "video/webm" });
      state.lastBlobUrl = URL.createObjectURL(blob);
      state.lastSizeBytes = blob.size;
      state.lastDurationSec = wasDuration;
      openPreviewModal();
    };

    // Nếu người dùng bấm "Stop sharing" trên thanh trình duyệt Chrome -> tự dừng & xuất Video gọn gàng!
    const vTrack = videoStream.getVideoTracks()[0];
    if (vTrack) {
      vTrack.onended = () => {
        if (state.recording) stopRecording();
      };
    }

    deps.closeModal?.();
    state.recording = true;
    state.paused = false;
    state.chapterIndex = 0;
    state.chapterElapsed = 0;
    state.totalElapsed = 0;
    state.startedAt = performance.now();
    lastTickMs = performance.now();

    recorder.start(500);
    if (state.mode === "auto_3d") {
      compRaf = requestAnimationFrame(draw3DCompositorFrame);
    }
    if (state.mode !== "manual_full" && state.chapters.length > 0) {
      applyChapter(0);
    } else {
      updateRecUi();
    }

    tickTimer = setInterval(() => {
      if (!state.recording) return;
      const now = performance.now();
      const dt = Math.min(0.5, (now - lastTickMs) / 1000);
      lastTickMs = now;
      if (state.paused) return;

      state.totalElapsed += dt;
      if (state.mode !== "manual_full" && state.chapters.length > 0) {
        state.chapterElapsed += dt;
        const ch = state.chapters[state.chapterIndex];
        const targetDur = Math.max(4, (ch?.duration || 9) * state.pace);
        const voiceStillSpeaking = state.withVoice && deps.voice?.isSpeaking?.() && state.chapterElapsed < targetDur + 14;
        if (state.chapterElapsed >= targetDur && !voiceStillSpeaking) {
          if (state.chapterIndex >= state.chapters.length - 1) {
            stopRecording();
            return;
          }
          applyChapter(state.chapterIndex + 1);
        }
      }
      updateRecUi();
    }, 250);

    deps.note(
      state.mode === "manual_full"
        ? "🔴 Đang quay Video tự do! Hãy thao tác các chức năng muốn review rồi bấm 'Dừng & Lưu'."
        : `🔴 Đang tự động quay Video Review (${state.chapters.length} chặng Full HD)!`,
    );
  }

  function togglePause() {
    if (!state.recording || !recorder) return;
    if (state.paused) {
      state.paused = false;
      try {
        if (recorder.state === "paused") recorder.resume();
      } catch {}
    } else {
      state.paused = true;
      deps.voice?.stop?.();
      try {
        if (recorder.state === "recording") recorder.pause();
      } catch {}
    }
    updateRecUi();
  }

  function nextChapter() {
    if (!state.recording || state.mode === "manual_full") return;
    if (state.chapterIndex < state.chapters.length - 1) {
      applyChapter(state.chapterIndex + 1);
    } else {
      stopRecording();
    }
  }

  function stopRecording() {
    if (!state.recording) return;
    state.recording = false;
    try {
      if (recorder && recorder.state !== "inactive") recorder.stop();
      else cleanupStreams();
    } catch {
      cleanupStreams();
    }
    updateRecUi();
  }

  function openStudioModal() {
    if (state.recording) {
      deps.note("Đang quay Video! Hãy bấm 'Dừng & Lưu' trên thanh REC phía trên.");
      return;
    }
    const { ext } = pickSupportedMimeType();
    const totalFullSec = Math.round(VIDEO_REVIEW_CHAPTERS.reduce((a, c) => a + c.duration, 0));
    const total3dSec = Math.round(
      VIDEO_REVIEW_CHAPTERS.filter((c) => c.scope === "both").reduce((a, c) => a + c.duration, 0),
    );
    deps.modal(
      "🎬 Studio Quay Video Review Toàn Bộ Chức Năng",
      `<form id="videoStudioForm" class="vidStudioForm">
        <p class="vidIntro">Tự động quay phim màn hình <b>Full HD 1080p (.${ext.toUpperCase()})</b> giới thiệu đầy đủ sản phẩm <b>NovaPop V4.0</b> để nộp & báo cáo với giảng viên — không cần cài phần mềm ngoài!</p>

        <div class="vidModeList">
          <label class="vidModeCard">
            <input type="radio" name="vidMode" value="auto_full" checked>
            <div>
              <b>⭐ Tự động Review Đủ 14 Chặng (3D + ERP + CRM + HRM + 8 AI + Zalo)</b>
              <small>Quay trọn Tab trình duyệt (~${formatSec(totalFullSec)}): Tự chuyển lần lượt qua Thành phố VN, Tháp 5T, Phòng Họp VIP 40 NPC, 6 Cảm xúc, Nhà máy, Xe tải & Cabin POV, Dashboard, ERP 15 phân hệ, CRM/HRM, 8 AI Agent, Simulator & Quảng cáo! <i>(Khi Chrome hỏi chia sẻ, chọn đúng Tab "NovaPop V4.0" này)</i>.</small>
            </div>
          </label>
          <label class="vidModeCard">
            <input type="radio" name="vidMode" value="auto_3d">
            <div>
              <b>🎥 Quay Phim 3D Thuần 1 Chạm (Không cần hộp thoại chọn Tab)</b>
              <small>Xuất thẳng phim 3D Full HD 1920×1080 (~${formatSec(total3dSec)}) gồm 8 chặng 3D đỉnh nhất + khung tiêu đề, phụ đề tiếng Việt & nhạc nền nhẹ.</small>
            </div>
          </label>
          <label class="vidModeCard">
            <input type="radio" name="vidMode" value="manual_full">
            <div>
              <b>🎙️ Quay Tự Do Toàn Hệ Thống (Bạn tự bấm & nói thuyết minh)</b>
              <small>Ghi hình toàn bộ Tab Web + giọng Micro của bạn để bạn chủ động bấm giới thiệu bất kỳ tính năng nào theo tốc độ riêng.</small>
            </div>
          </label>
        </div>

        <div class="vidOptGrid">
          <label>Tốc độ chuyển chặng
            <select name="vidPace">
              <option value="0.72">Nhanh gọn (~1.5 – 2 phút)</option>
              <option value="1" selected>Tiêu chuẩn báo cáo (~2.5 phút)</option>
              <option value="1.35">Chi tiết kỹ lưỡng (~3.5 phút)</option>
            </select>
          </label>
          <div class="vidChecks">
            <label class="voiceCheck"><input type="checkbox" name="vidVoice" checked> Bật Giọng Nam AI tự thuyết minh từng chặng</label>
            <label class="voiceCheck"><input type="checkbox" name="vidMusic" checked> Ghép nhạc nền doanh nghiệp nhẹ nhàng</label>
            <label class="voiceCheck"><input type="checkbox" name="vidMic"> Thu thêm giọng nói từ Micro của bạn</label>
          </div>
        </div>

        <div class="vidChapterPreview">
          <b>Danh sách 14 chặng sẽ được review tự động:</b>
          <div class="vidChapTags">${VIDEO_REVIEW_CHAPTERS.map((c, i) => `<span>${i + 1}. ${c.title.split("—")[0].split("(")[0].trim()}</span>`).join("")}</div>
        </div>

        <div class="row" style="justify-content:flex-end;gap:10px">
          <button type="button" data-do="close">Để sau</button>
          <button type="submit" class="primary">🔴 Bắt đầu Quay Video Full HD</button>
        </div>
      </form>`,
    );

    const form = document.querySelector("#videoStudioForm");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        startRecording({
          mode: String(fd.get("vidMode") || "auto_full"),
          pace: Number(fd.get("vidPace") || 1),
          withVoice: fd.get("vidVoice") === "on",
          withMusic: fd.get("vidMusic") === "on",
          withMic: fd.get("vidMic") === "on",
        });
      });
    }
  }

  return {
    openStudioModal,
    startRecording,
    togglePause,
    nextChapter,
    stopRecording,
    isRecording: () => state.recording,
  };
}
