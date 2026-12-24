import { icons } from "./icons";
import {
  products,
  rawMaterials,
  ensureExtended,
  restockRaw,
  logIntegration,
  stages,
  duration,
  lowStock,
  total,
  number,
  money,
  active,
  nextOrder,
  done,
  revenue,
  debtTotal,
  collectionRate,
  inventoryValue,
  bomCapacity,
  restockAllLowRaw,
  batchSyncDelivered,
  validateBackup,
  shortage,
  day,
  clock,
  seed,
  addOrder,
  addClient,
  cancel,
  start,
  advance,
  ask,
  normalize,
} from "./model";
import {
  createScene,
  CREW_DATA,
  CAMERA_VIEWS,
  MEETING_MODES,
  ASSIGNABLE_TASKS,
  EMOTION_SCENARIOS,
  SEASONS,
} from "./scene";
import { createVoiceEngine, formatMoneySpeech, rankVietnameseVoice, VOICE_TONES } from "./voice";
import { createEnterpriseV4 } from "./v4_enterprise";
import {
  NPC_COMMAND_PRESETS,
  NPC_GROUPS,
  resolveGroupActorIds,
  parseNaturalNpcCommand,
} from "./npc_command_parser";
import { renderPromoShowcase, TVC_VOICE_SCRIPT } from "./promo_showcase";
import { createVideoStudio } from "./video_studio";

const $ = (query) => document.querySelector(query);
const icon = (name, size = 18) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.Box}</svg>`;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
const tag = (text, kind = "") =>
  `<span class="tag ${kind}"><b></b>${esc(text)}</span>`;
const dot = (i) =>
  `<span class="dot" style="--dot:${products[i].color}"></span>`;
const btn = (text, act, ic = "", cl = "secondary") =>
  `<button type="button" class="${cl}" data-do="${act}">${ic ? icon(ic, 17) : ""}${text}</button>`;
const item = (a, b) =>
  `<div class="line divide"><span>${a}</span><b>${b}</b></div>`;
const table = (cols, rows) =>
  `<div class="scroll"><table><thead><tr>${cols.map((c) => "<th>" + c + "</th>").join("")}</tr></thead><tbody>${rows.join("") || `<tr><td class="empty" colspan="${cols.length}">Chưa có dữ liệu phù hợp.</td></tr>`}</tbody></table></div>`;
const tr = (...x) =>
  "<tr>" + x.map((v) => "<td>" + v + "</td>").join("") + "</tr>";
const options = (list, index = -1) =>
  list
    .map(
      (t, i) =>
        `<option value="${i}" ${index === i ? "selected" : ""}>${esc(t)}</option>`,
    )
    .join("");

const storage = "novapop-15-v1";
const dlg = $("#dlg");
let s;
let scene = null;
let speed = 1;
let page = "home";
let zone = "all";
let isNight = false;
let season = "summer";
let isRaining = false;
let autoSeason = false;
let hudClean = false;
let quality = "ultra";
let projection = "perspective";
let camState = { view: "all", projection: "perspective", tour: false, follow: null };
let pres = { active: false, index: 0, paused: false, finished: false, mini: false, elapsed: 0, paceMode: "5m", subtitle: "", saved: null };
const PACE_FACTORS = { "3m": 0.62, "5m": 1.0, "10m": 1.78 };
let appDarkUi = false;
let sidebarCollapsed = window.innerWidth <= 1480;
let heatmapOn = false;
let pendingTwinSync = null;
const moodUi = { open: false, activeKey: null };
let cmdUi = {
  open: false,
  pointMode: false,
  listening: false,
  lastCmdId: 0,
  localHistory: [],
  speechRec: null,
};
let meetUi = {
  active: false,
  mode: "allHands",
  arrived: 0,
  total: 40,
  announcedFull: false,
  turn: 0,
  speakerLabel: "",
  lineText: "",
  dialogueSeq: 0,
  dialogueTimer: null,
  saved: null,
};
let lastSaved = 0;

// Kịch bản 17 phân cảnh Tự động Trình bày TOÀN BỘ CHỨC NĂNG ĐỒ ÁN (3D + 5 Tầng + Họp 40/40 + Trực thăng + 5 Trang ERP + Sơ đồ Hội nhập + AI Nova + Đêm Neon)
const PRESENTATION_SLIDES = [
  {
    page: "home",
    view: "all",
    duration: 9.0,
    roofs: false,
    floor: "all",
    night: false,
    season: "summer",
    rain: false,
    title: "01. Giới thiệu Đề tài & Toàn cảnh Khu Công nghiệp NovaPop (10.800 m²)",
    desc: "Nhóm 15 (Lê Hải Anh & Bùi Duy Khánh · CNTT 18-03) — Văn phòng AI 3D quản lý Công ty Cổ phần Nước giải khát NovaPop V3.0 gồm 7 phân khu độc lập & 40 nhân sự 3D.",
    voice: () =>
      "Kính chào quý thầy cô và các bạn. Sau đây là phần tự động trình bày toàn bộ chức năng đề tài Văn phòng A I 3 D quản lý Công ty Cổ phần Nước giải khát NovaPop phiên bản 3.0 của Nhóm 15 gồm Lê Hải Anh và Bùi Duy Khánh. Trên màn hình là toàn cảnh Khu công nghiệp thông minh rộng 120 nhân 90 mét, gồm 7 phân khu độc lập, 40 nhân sự 3 D và hệ thống quản trị E R P chạy hoàn toàn cục bộ.",
  },
  {
    page: "home",
    view: "gate",
    duration: 8.0,
    roofs: false,
    floor: "all",
    night: false,
    season: "summer",
    rain: false,
    title: "02. Khu G · Cổng chính, Quảng trường Thương hiệu & Bãi xe EV",
    desc: "Tách luồng hoàn toàn Cổng chính Hành chính khỏi Cổng Logistics xe tải; nổi bật với mô hình lon NovaPop khổng lồ xoay 3D, đài phun nước, cột cờ & trạm sạc xe điện.",
    voice: () =>
      "Phân cảnh 2, Khu G Cổng chính và Quảng trường trung tâm. Hệ thống tách biệt hoàn toàn luồng khách và nhân viên với luồng xe tải chở hàng. Nổi bật là mô hình lon nước NovaPop khổng lồ xoay 3 D, đài phun nước, cột cờ Việt Nam và bãi đỗ xe tích hợp trạm sạc xe điện năng lượng mặt trời.",
  },
  {
    page: "home",
    view: "office",
    duration: 9.0,
    roofs: true,
    floor: "split",
    night: false,
    season: "summer",
    rain: false,
    title: "03. Khu A · Tháp Trụ sở 5 Tầng & Chế độ Tách trọn 5 Tầng (Exploded View)",
    desc: "Bung đồng bộ cả 5 tầng thẳng đứng cùng toàn bộ nội thất và nhân sự: Tầng 1 Lễ tân & Showroom, Tầng 2 Ban Giám đốc & AI, Tầng 3 Studio Media, Tầng 4 B2B, Tầng 5 HĐQT.",
    voice: () =>
      "Phân cảnh 3, Khu A Tháp Trụ sở Tập đoàn 5 tầng với tính năng Tách trọn 5 tầng thẳng đứng. Thầy cô có thể quan sát đồng thời tất cả các phòng ban từ Tầng 1 Sảnh lễ tân và Showroom, Tầng 2 Ban Giám đốc và Trung tâm A I, cho tới Tầng 3 Studio Media, Tầng 4 Chuỗi cung ứng và Tầng 5 Hội đồng Quản trị.",
  },
  {
    page: "home",
    view: "officeF5",
    duration: 8.5,
    roofs: false,
    floor: "f5",
    night: false,
    season: "summer",
    rain: false,
    title: "04. Cận cảnh Nội thất Tầng 3–5, Thang máy kính & Phòng HĐQT",
    desc: "Cắt mái từng tầng T1–T5 soi cận cảnh bàn lãnh đạo gỗ óc chó 3 màn hình cong, ghế công thái học, Dashboard trực tiếp, Sky Lounge & 8 nhân sự tầng cao.",
    voice: () =>
      "Phân cảnh 4, chế độ cắt tầng soi cận cảnh nội thất Tầng 5 và các tầng trên. Tại đây có phòng Phó Chủ tịch Hội đồng Quản trị Bùi Duy Khánh trang bị bàn gỗ óc chó 3 màn hình cong, màn hình Dashboard cập nhật trực tiếp từ E R P, khu Sky Lounge tiếp khách V I P và thang máy kính chạy lên xuống liên tục từ tầng 1 đến tầng 5.",
  },
  {
    page: "home",
    view: "meeting",
    duration: 9.5,
    roofs: true,
    floor: "f2",
    night: false,
    season: "summer",
    rain: false,
    liveMeeting: true,
    title: "05. Phòng Họp Ban Điều Hành 40/40 & 8 Kịch bản Họp Thông minh",
    desc: "Triệu tập trực tiếp toàn bộ 40 nhân sự vào Phòng Họp Tầng 2 do TGĐ Lê Hải Anh chủ trì; tích hợp 8 kịch bản họp, hội thoại 3 lượt, máy chiếu live & nút thực thi Nghị quyết.",
    voice: () =>
      "Phân cảnh 5, tính năng Phòng Họp Ban Điều Hành thông minh. Toàn bộ 40 nhân sự đang có mặt tại Phòng Họp Tầng 2 do Tổng Giám đốc Lê Hải Anh chủ trì, có đèn định vị người đang phát biểu và máy chiếu đồng bộ dữ liệu E R P trực tiếp. Hệ thống hỗ trợ 8 kịch bản họp doanh nghiệp, phát biểu 3 lượt, vỗ tay chúc mừng và xuất biên bản vào Trợ lý A I.",
  },
  {
    page: "home",
    view: "line",
    duration: 9.0,
    roofs: true,
    floor: "all",
    night: false,
    season: "summer",
    rain: false,
    manualLine: true,
    ensureOrder: true,
    title: "06. Khu B & C · Nhà máy 3 Dây chuyền Tự động, 2 Robot & Kho BOM",
    desc: "Tự động kích hoạt đơn hàng thực tế: 3 dây chuyền (Đóng lon, Chai PET, Đóng thùng) & 2 cánh tay Robot 3 khớp hoạt động, tự động trừ định mức nguyên liệu BOM tại Kho Khu C.",
    voice: () =>
      "Phân cảnh 6, Khu B Nhà máy Sản xuất Thông minh kết nối cầu kính với Khu C Kho Nguyên vật liệu. Khi đơn hàng thiếu tồn kho, nhà máy tự lập lệnh sản xuất đúng phần thiếu trên 3 dây chuyền đóng lon, chai nhựa, đóng thùng cùng 2 cánh tay Robot 3 khớp, đồng thời tự động trừ định mức nguyên liệu B O M tại Kho C.",
  },
  {
    page: "home",
    view: "warehouse",
    duration: 8.5,
    roofs: true,
    floor: "all",
    night: false,
    season: "summer",
    rain: false,
    title: "07. Khu D · Kho Thành phẩm 4 Tầng (Kệ A01–D02) & 2 Xe nâng Điện",
    desc: "Số lượng thùng hàng 3D trên kệ biến đổi chính xác theo tồn kho thực của 4 hương vị NovaPop (Nova Cola, Cam Nắng, Chanh Bạc Hà, Dâu Hồng); 2 xe nâng xếp hàng ra Dock.",
    voice: (st) =>
      `Phân cảnh 7, Khu D Kho Thành phẩm 4 tầng. Tổng tồn kho hiện tại là ${st.stock.reduce((a, b) => a + b, 0)} thùng thuộc 4 hương vị Nova Cola, Cam Nắng, Chanh Bạc Hà và Dâu Hồng. Số thùng hiển thị trên các dãy kệ 3 D khớp chính xác với sổ tồn kho và được 2 xe nâng điện chuyển ra cửa Dock xuất hàng.`,
  },
  {
    page: "home",
    view: "logistics",
    duration: 8.5,
    roofs: false,
    floor: "all",
    night: false,
    season: "summer",
    rain: false,
    liveTruck: true,
    title: "08. Khu E · Trung tâm Logistics & Camera Bám theo Xe tải Giao hàng",
    desc: "Camera bám trực tiếp theo xe tải 65C-150.26 qua bùng binh & Cổng Logistics riêng ra đại lộ giao hàng đúng cửa hàng Đại lý mặt tiền.",
    voice: () =>
      "Phân cảnh 8, Khu E Trung tâm Vận chuyển Logistics. Camera đang bám trực tiếp theo xe tải giao hàng NovaPop 65 C 150 26. Đội 4 xe tải nhận hàng tại Dock xuất xưởng, di chuyển qua bùng binh và cổng xe tải riêng ra đại lộ giao tận cửa 4 đại lý đối tác.",
  },
  {
    page: "home",
    view: "amenity",
    duration: 8.5,
    roofs: false,
    floor: "all",
    night: false,
    season: "autumn",
    rain: true,
    title: "09. Khu F · 40 Nhân sự A*, Bong bóng Trạng thái & Thời tiết 4 Mùa + Mưa",
    desc: "40 nhân sự tìm đường A* tránh vật cản có bong bóng trạng thái trên đầu, tự bung ô khi trời mưa trong khung cảnh 4 mùa Xuân – Hạ – Thu – Đông tại Công viên & Căn tin.",
    voice: () =>
      "Phân cảnh 9, Khu F Công viên và Căn tin nhân viên trong thời tiết Mùa Thu kèm mưa rào. Toàn bộ 40 nhân sự 3 D di chuyển bằng thuật toán tìm đường A sao tránh vật cản, hiển thị bong bóng trạng thái công việc trên đầu và tự động bung ô che mưa khi ở ngoài trời.",
  },
  {
    page: "home",
    view: "office",
    duration: 9.5,
    roofs: false,
    floor: "all",
    night: false,
    season: "summer",
    rain: false,
    liveHeli: true,
    title: "10. Trực thăng Doanh nghiệp NovaPop Cất cánh Bay tuần tra 7 Phân khu",
    desc: "Trực thăng trên bãi đáp chữ H đỉnh Tháp 5 tầng tăng tốc cánh quạt, cất cánh bay vòng giám sát toàn bộ khuôn viên 10.800 m² kèm camera theo dõi trên không.",
    voice: () =>
      "Phân cảnh 10, chế độ bay tuần tra bằng Trực thăng doanh nghiệp NovaPop. Chiếc trực thăng trên bãi đáp chữ H đỉnh Tháp 5 tầng đang cất cánh bay giám sát toàn bộ 7 phân khu từ trên cao, giúp quan sát quy hoạch tổng thể một cách trực quan và sinh động.",
  },
  {
    page: "orders",
    duration: 8.5,
    title: "11. Phân hệ ERP · Quản lý Đơn hàng & Phiếu Xuất kho Hóa đơn VAT",
    desc: "Quản lý trọn vòng đời 6 bước đơn hàng, tìm kiếm lọc trạng thái, chặn xuất âm kho, hỗ trợ in Phiếu xuất kho VAT PDF và xuất dữ liệu CSV.",
    voice: (st) =>
      `Chuyển sang phần hệ thống quản trị E R P. Phân cảnh 11 là trang Quản lý Đơn hàng. Hiện hệ thống đang quản lý ${st.orders.filter((o) => o.stage !== 7).length} đơn hàng hiệu lực, trong đó ${done(st).length} đơn đã giao thành công. Mỗi đơn đều theo sát 6 bước từ tiếp nhận kinh doanh đến giao hàng và hỗ trợ in phiếu xuất kho hóa đơn V A T.`,
  },
  {
    page: "factory",
    duration: 8.5,
    title: "12. Phân hệ ERP · Kho vận MRP / BOM Khu C & Kế hoạch Sản xuất",
    desc: "Phân tích năng lực nguyên liệu BOM thời gian thực, cảnh báo nguyên liệu dưới định mức, nhập tự động 1 chạm và ghi nhật ký biến động thành phẩm + nguyên liệu.",
    voice: (st) => {
      const cap = bomCapacity(st);
      return `Phân cảnh 12 là trang Kho vận và Sản xuất theo chuẩn M R P và định mức B O M. Nguyên liệu tồn kho tại Khu C hiện đủ sản xuất tối đa ${cap.maxCases} thùng, tự động chỉ ra vật tư điểm nghẽn là ${cap.bottleneck.name}, hỗ trợ nhập bù tự động và lưu đầy đủ nhật ký xuất nhập kho.`;
    },
  },
  {
    page: "staff",
    duration: 8.0,
    title: "13. Phân hệ ERP · Quản trị 40 Nhân sự 3D & Hiệu suất KPI",
    desc: "Theo dõi hồ sơ, chức vụ, chỉ số KPI trực quan của toàn bộ 40 nhân sự trải khắp 7 khu & 5 tầng Tháp Trụ sở; hỗ trợ Tìm 3D và Giao việc trực tiếp bằng A*.",
    voice: () =>
      "Phân cảnh 13 là trang Quản trị Nhân sự và hiệu suất K P I của 40 cán bộ nhân viên. Người quản lý có thể tìm kiếm theo phòng ban, xem chỉ số K P I trực quan, bấm Định vị 3 D để camera tự động theo dõi nhân viên đó hoặc giao nhiệm vụ di chuyển ngay lập tức.",
  },
  {
    page: "clients",
    duration: 8.0,
    title: "14. Phân hệ ERP · Hệ thống Đại lý Phân phối & Công nợ Phải thu",
    desc: "Quản lý hồ sơ đại lý, xếp hạng đối tác VIP, theo dõi doanh thu – công nợ theo từng đơn, xác nhận thu tiền 1 chạm và kết nối trực tiếp cửa hàng trên đại lộ 3D.",
    voice: (st) =>
      `Phân cảnh 14 là trang Quản lý Đại lý và Công nợ. Hệ thống đang kết nối ${st.clients.length} đại lý phân phối với tổng công nợ còn phải thu là ${formatMoneySpeech(debtTotal(st))}, tỷ lệ thu hồi vốn đạt ${collectionRate(st)} phần trăm và cho phép thu tiền hoặc tạo đơn mới chỉ bằng một cú nhấn.`,
  },
  {
    page: "reports",
    duration: 8.5,
    title: "15. Phân hệ ERP · Báo cáo Quản trị BI & Đối soát Webhook n8n",
    desc: "Biểu đồ doanh thu 4 hương vị, biểu đồ tròn Donut tỷ trọng đại lý, sao lưu/khôi phục JSON và cổng đối soát tự động ERP ↔ n8n cục bộ cổng 5678.",
    voice: (st) =>
      `Phân cảnh 15 là trang Báo cáo Quản trị B I và Hội nhập N 8 N. Tổng doanh thu lũy kế đạt ${formatMoneySpeech(revenue(st))}, được trực quan hóa theo 4 hương vị và biểu đồ tròn tỷ trọng đại lý, kèm nhật ký đối soát chứng từ tự động sang Webhook N 8 N.`,
  },
  {
    page: "home",
    view: "all",
    duration: 10.0,
    roofs: false,
    floor: "all",
    night: false,
    season: "summer",
    rain: false,
    showcase: "architecture",
    title: "16. Sơ đồ Kiến trúc Hội nhập ERP ↔ 3D ↔ AI ↔ n8n & Workflow mẫu",
    desc: "Hiển thị luồng dữ liệu chạy động nối 6 phân hệ doanh nghiệp, đồng bộ với Digital Twin 3D, Trợ lý AI Nova và tệp novapop_n8n_workflow.json sẵn sàng Import.",
    voice: () =>
      "Phân cảnh 16, Sơ đồ Kiến trúc Hội nhập Hệ thống. Toàn bộ 6 phân hệ từ Kinh doanh, Kiểm kho, Định mức B O M, Sản xuất, Logistics đến Kế toán đều liên thông theo luồng dữ liệu một chiều chuẩn sạch, không cộng trùng doanh thu, đồng bộ thời gian thực với mô hình 3 D và đi kèm sẵn tệp workflow N 8 N hoàn chỉnh.",
  },
  {
    page: "home",
    view: "all",
    duration: 10.5,
    roofs: false,
    floor: "all",
    night: true,
    season: "summer",
    rain: false,
    showcase: "assistant",
    title: "17. Trợ lý AI Nova, Ban đêm Neon 4K & Cảm ơn Hội đồng!",
    desc: "Trợ lý AI Nova tự phân tích Báo cáo CEO tức thì trên nền toàn cảnh Ban đêm Neon 4K. Xin trân trọng cảm ơn quý Thầy Cô đã theo dõi bài trình bày của Nhóm 15!",
    voice: (st) =>
      `Phân cảnh cuối cùng. Trợ lý A I Điều hành Nova đang tự động tổng hợp báo cáo C E O theo thời gian thực với doanh thu ${formatMoneySpeech(revenue(st))} và năng lực kho hiện hành, trên khung cảnh Ban đêm Neon 4 K rực rỡ. Phần tự động trình bày toàn bộ chức năng NovaPop V3.0 của Nhóm 15, Lê Hải Anh và Bùi Duy Khánh xin được khép lại. Em xin trân trọng cảm ơn quý thầy cô và sẵn sàng trả lời các câu hỏi ạ!`,
  },
];
let cachedHTML = "";
let messages = [];
let timer;

function syncVoiceButtons(vs = null) {
  const enabled = vs ? vs.enabled : voice.isEnabled();
  const speaking = vs ? vs.speaking : voice.isSpeaking();
  const topBtn = $("#btnVoiceTop");
  if (topBtn) {
    topBtn.classList.toggle("on", enabled);
    topBtn.classList.toggle("speaking", enabled && speaking);
    const ic = topBtn.querySelector("svg");
    if (ic) ic.outerHTML = icon(enabled ? "Volume2" : "VolumeX", 18);
    const lbl = $("#voiceTopText");
    if (lbl) lbl.textContent = !enabled ? "Tắt tiếng" : speaking ? "Đang đọc" : "Giọng Nam AI";
  }
  const presBtn = $("#btnPresVoice");
  if (presBtn) {
    presBtn.classList.toggle("on", enabled);
    presBtn.innerHTML = icon(enabled ? "Volume2" : "VolumeX", 16);
    presBtn.title = enabled ? "Đang bật MC AI (nhấn để tắt)" : "Đang tắt MC AI (nhấn để bật)";
  }
}

const voice = createVoiceEngine({ onStateChange: syncVoiceButtons });

// Lời thuyết minh tự nhiên theo từng khu vực 3D khi bấm Menu khu vực hoặc Minimap
const ZONE_VOICE_SCRIPTS = {
  all: "Đang hiển thị toàn cảnh Khu công nghiệp thông minh NovaPop rộng 120 nhân 90 mét gồm 7 phân khu độc lập.",
  firstPerson: "Đang bật góc nhìn thứ nhất F P V ở tầm mắt người đi bộ tại Quảng trường trung tâm NovaPop.",
  topDown: "Đang bật góc nhìn từ trên cao Top Down quan sát trọn quy hoạch mặt bằng 7 phân khu công nghiệp.",
  gate: "Khu G, Cổng chính NovaPop và Quảng trường trung tâm với mô hình lon khổng lồ xoay 3D, đài phun nước và cột cờ Việt Nam.",
  office: "Khu A, Tháp Trụ sở Tập đoàn NovaPop 5 tầng giật cấp xuyên kính với 8 nhân sự làm việc tại tầng 3 đến tầng 5, sân vườn treo và bãi đáp trực thăng doanh nghiệp trên nóc.",
  officeF1: "Nội thất tầng 1 Tháp Trụ sở gồm Sảnh lễ tân, Showroom 4 hương vị nước giải khát, Phòng Kinh doanh và Chăm sóc khách hàng.",
  officeF2: "Nội thất tầng 2 Tháp Trụ sở gồm Phòng Tổng Giám đốc Lê Hải Anh, Phòng Họp 40 chỗ, Tài chính Kế toán, Nhân sự, Marketing và Trung tâm Điều hành AI.",
  officeF3: "Nội thất tầng 3 Tháp Trụ sở gồm Studio Media quay quảng cáo 4 hương vị NovaPop, đèn Softbox, máy quay điện ảnh và Trung tâm phân tích Dữ liệu B I.",
  officeF4: "Nội thất tầng 4 Tháp Trụ sở gồm Phòng Chuỗi cung ứng Quốc tế, Phòng Pháp chế, khu bàn tròn tiếp đối tác B 2 B và quầy cà phê Espresso.",
  officeF5: "Nội thất tầng 5 Tháp Trụ sở gồm Phòng Phó Chủ tịch Hội đồng Quản trị Bùi Duy Khánh với 3 màn hình cong, màn hình Dashboard trực tiếp và khu Sky Lounge tiếp khách V I P.",
  officeTower: "Nội thất 3 tầng trên Tháp Trụ sở 5 tầng xuyên kính gồm Studio Media quay quảng cáo và Trung tâm Dữ liệu tầng 3, Chuỗi cung ứng quốc tế tầng 4, và Phòng Phó Chủ tịch Hội đồng Quản trị Bùi Duy Khánh cùng Sky Lounge tầng 5.",
  meeting: "Phòng Họp Ban Điều Hành tầng 2 với sức chứa 40 nhân sự, máy chiếu dữ liệu ERP trực tiếp và bục phát biểu Tổng Giám đốc.",
  line: "Khu B, Nhà máy Sản xuất Thông minh gồm 3 dây chuyền đóng lon, đóng chai PET, đóng thùng cùng 2 cánh tay Robot tự động, phòng R&D và kiểm định QC.",
  rawWarehouse: "Khu C, Kho Nguyên vật liệu kết nối cầu kính sang Nhà máy, tự động khấu trừ định mức nguyên liệu BOM khi sản xuất.",
  warehouse: "Khu D, Kho Thành phẩm gồm 4 dãy kệ 4 tầng đồng bộ theo tồn kho thực tế và 2 xe nâng điện luân chuyển pallet.",
  logistics: "Khu E, Trung tâm Vận chuyển Logistics với 3 cửa Dock xuất hàng, bùng binh quay đầu và đội 4 xe tải giao tới 4 đại lý mặt tiền.",
  amenity: "Khu F, Khu Sinh hoạt nhân viên gồm Công viên cây xanh, bàn cà phê ngoài trời và tòa nhà Căn tin Pavilion thẳng hàng với Trụ sở chính.",
  parking: "Khu G, Bãi đỗ xe ô tô tích hợp trạm sạc xe điện năng lượng mặt trời và bãi đỗ xe máy có mái che cho nhân viên.",
  cityAll: "Toàn cảnh Thành phố Việt Nam thu nhỏ rộng 380 nhân 320 mét bao quanh Khu công nghiệp NovaPop, với Tháp Landmark 81, Tháp Bitexco, Hồ Sen Tháp Rùa, Chợ Bến Thành, Cầu Dây Văng, Tuyến Metro trên cao và Cánh đồng điện gió.",
  cityLandmark: "Quận Tài chính phía Đông với Tháp Landmark 81 biểu tượng Việt Nam, Tháp Bitexco có sân đỗ trực thăng và cụm cao ốc văn phòng hiện đại.",
  cityLake: "Quận Văn hóa phía Tây với Hồ Sen Hoàn Kiếm, Đảo Tháp Rùa 3 tầng mái đao, Cầu Thê Húc sơn đỏ, Phố Cổ và Chợ Bến Thành.",
  cityRiver: "Dòng sông Việt Nam thơ mộng với Cầu Dây Văng Nhật Tân, Cầu Vòm Ánh Sáng, tàu du lịch, xà lan chở hàng và Phố Đại lý chính thức của NovaPop.",
  cityMetro: "Tuyến Đường sắt Đô thị Metro trên cao có đoàn tàu 3 toa chạy thật qua Ga Metro NovaPop, kết nối Bệnh viện Đa khoa, Mega Mall và Cánh đồng Điện gió.",
};

function announcePage(to) {
  ensureExtended(s);
  const openOrders = s.orders.filter((o) => o.stage < 6).length;
  const doneOrders = done(s).length;
  const totalStock = s.stock.reduce((a, b) => a + b, 0);
  const cap = bomCapacity(s);
  const scripts = {
    home: "Chuyển về giao diện Văn phòng AI 3D quản lý Công ty Cổ phần Nước giải khát NovaPop.",
    orders: `Mở trang Quản lý Đơn hàng. Hiện có ${openOrders} đơn hàng đang chờ hoặc đang điều phối, và ${doneOrders} đơn đã giao thành công.`,
    factory: `Mở trang Kho hàng và Sản xuất. Tổng tồn kho thành phẩm đạt ${totalStock} thùng, năng lực nguyên liệu khu C có thể sản xuất tối đa ${cap.maxCases} thùng.`,
    staff: "Mở trang Quản lý Nhân sự và hiệu suất K P I của 40 cán bộ nhân viên đang làm việc tại 7 phân khu và 5 tầng Tháp Trụ sở NovaPop.",
    clients: `Mở trang Quản lý Đại lý và Công nợ. Hiện có ${s.clients.length} đại lý đối tác, tổng công nợ còn phải thu là ${formatMoneySpeech(debtTotal(s))}.`,
    reports: `Mở trang Báo cáo tài chính và Hội nhập N 8 N. Tổng doanh thu lũy kế đạt ${formatMoneySpeech(revenue(s))}, tỷ lệ thu hồi công nợ đạt ${collectionRate(s)} phần trăm.`,
    dashboard: "Mở Trung tâm Điều hành Executive Dashboard phiên bản 4.0 với 12 chỉ số K P I và 4 biểu đồ tính trực tiếp từ cơ sở dữ liệu S Q Lite.",
    erp: "Mở phân hệ Quản trị Doanh nghiệp E R P 15 chức năng trên nền S Q Lite.",
    crm: "Mở phân hệ Quản lý Khách hàng C R M gồm quy trình 8 bước, hạn mức công nợ và quản lý khiếu nại.",
    hrm: "Mở phân hệ Quản trị Nhân sự H R M đồng bộ trực tiếp trạng thái nghỉ phép với 40 nhân vật 3 D.",
    agents: "Mở Trung tâm 8 Trợ lý Multi A I Agent chuyên môn cho từng phòng ban.",
    integrations: "Mở Trung tâm Hội nhập phần mềm và tự động hóa 5 quy trình N 8 N.",
    simulator: "Mở công cụ Business Simulator mô phỏng 8 tình huống kinh doanh tách biệt hoàn toàn dữ liệu vận hành.",
    promo: "Chào mừng đến với trang Quảng cáo và Giới thiệu thương hiệu Văn phòng A I 3 D quản lý Công ty Cổ phần Nước giải khát NovaPop phiên bản 4.0.",
  };
  if (scripts[to]) voice.speak(scripts[to]);
}

try {
  s = JSON.parse(localStorage.getItem(storage));
  if (s?.version !== 1 || !Array.isArray(s?.orders)) s = null;
} catch {}
s ??= seed();
ensureExtended(s);

function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(s));
  } catch {
    $("#storage").textContent = "Chỉ lưu trong phiên này";
  }
}

function note(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 3200);
}

function modal(title, html, { wide = false, floating = false } = {}) {
  if (dlg.open) dlg.close();
  dlg.classList.toggle("wideDlg", !!wide);
  dlg.classList.toggle("presFloatingDlg", !!floating);
  dlg.innerHTML = `<div class="line"><h2 id="modaltitle">${title}</h2><button data-do="close" class="closer" aria-label="Đóng">${icon("X", 21)}</button></div>${html}`;
  dlg.setAttribute("aria-labelledby", "modaltitle");
  if (floating) dlg.show();
  else dlg.showModal();
  dlg.scrollTop = 0;
}

function submit(fn) {
  $("#dlg form").onsubmit = (e) => {
    e.preventDefault();
    try {
      fn(new FormData(e.target));
    } catch (error) {
      $("#dlg .alert").textContent = error.message;
    }
  };
}

function refresh() {
  save();
  if (page === "home") home();
  else other();
}

const pages = [
  { group: "Giới thiệu & 3D", items: [
    ["home", "Digital Twin 3D", "Box"],
    ["promo", "Quảng cáo & Giới thiệu", "Sparkles"],
    ["dashboard", "Executive Dashboard", "LayoutDashboard"],
    ["agents", "8 Multi-AI Agents", "Bot"],
    ["simulator", "Business Simulator", "Gauge"],
  ]},
  { group: "ERP · CRM · HRM", items: [
    ["erp", "ERP 15 Phân hệ", "Database"],
    ["orders", "Đơn hàng", "ShoppingBag"],
    ["factory", "Kho & sản xuất", "Warehouse"],
    ["crm", "CRM Khách hàng", "Headset"],
    ["hrm", "HRM Nhân sự", "Users"],
    ["staff", "Nhân sự 3D & KPI", "UserRound"],
    ["clients", "Đại lý (V3)", "Store"],
    ["reports", "Báo cáo BI", "ChartNoAxesCombined"],
  ]},
];

const zones = [
  ["all", "Toàn cảnh"],
  ["office", "Hành chính"],
  ["line", "Nhà máy"],
  ["warehouse", "Kho vận"],
];

const campusKeys = new Set([
  "firstPerson",
  "topDown",
  "gate",
  "office",
  "officeF1",
  "officeF2",
  "officeF3",
  "officeF4",
  "officeF5",
  "officeTower",
  "meeting",
  "line",
  "rawWarehouse",
  "warehouse",
  "logistics",
  "amenity",
  "parking",
  "cityAll",
  "cityLandmark",
  "cityLake",
  "cityRiver",
  "cityMetro",
]);

document
  .querySelectorAll("[data-i]")
  .forEach((i) => (i.outerHTML = icon(i.dataset.i)));

function applyAppTheme() {
  document.body.classList.toggle("dark-ui", appDarkUi);
  const b = $("#btnAppTheme");
  if (b) {
    b.innerHTML = icon(appDarkUi ? "Sun" : "Moon", 18);
    b.title = appDarkUi ? "Chuyển sang Giao diện Sáng (Light Mode)" : "Chuyển sang Giao diện Tối (Dark Mode)";
  }
}

function applySidebarState() {
  document.body.classList.toggle("sidebar-collapsed", sidebarCollapsed);
  setTimeout(() => scene?.resize(), 200);
}

try {
  appDarkUi = localStorage.getItem("novapop_ui_dark") === "1";
  const savedSide = localStorage.getItem("novapop_sidebar_collapsed");
  if (savedSide != null) sidebarCollapsed = savedSide === "1";
} catch {}
applyAppTheme();
applySidebarState();

function renderNav() {
  ensureExtended(s);
  const openOrders = s.orders.filter((o) => o.stage < 6).length;
  const lowAlerts =
    s.stock.filter((v) => v < lowStock).length +
    rawMaterials.filter((m, i) => (s.rawStock?.[i] ?? 0) < m.low).length;
  $("#nav").innerHTML = pages
    .map(
      (grp) =>
        `<div class="navGroupLbl">${grp.group}</div>` +
        grp.items
          .map(([k, label, ic]) => {
            const badge =
              k === "orders" && openOrders > 0
                ? `<span class="navBadge">${openOrders}</span>`
                : k === "factory" && lowAlerts > 0
                  ? `<span class="navBadge warn" title="${lowAlerts} mặt hàng/nguyên liệu sắp hết">${lowAlerts}</span>`
                  : "";
            return `<button class="${k === page ? "sel" : ""}" data-page="${k}" title="${label}">${icon(ic, 17)}<span class="navLbl">${label}</span>${badge}</button>`;
          })
          .join(""),
    )
    .join("");
}

function navigate(to, announce = false) {
  if (to === "integrations") to = "dashboard";
  page = to;
  renderNav();
  $("#home").hidden = page !== "home";
  $("#other").hidden = page === "home";
  window.scrollTo(0, 0);
  if (page === "home") {
    home();
    scene?.resize();
  } else other();
  if (announce) announcePage(to);
}

function syncSceneButtons() {
  const campusSel = $("#campusSelect");
  if (campusSel) {
    campusSel.value = campusKeys.has(zone) ? zone : "";
  }
  const btnProj = $("#btnProj");
  if (btnProj) {
    const isPersp = projection === "perspective";
    btnProj.classList.toggle("sel", isPersp);
    const pt = $("#projText");
    if (pt) pt.textContent = isPersp ? "3D Thật" : "Sa bàn";
  }
  const btnRoof = $("#btnRoof");
  if (btnRoof && scene) {
    const hidden = scene.areRoofsHidden();
    btnRoof.classList.toggle("sel", hidden);
    const rt = $("#roofText");
    if (rt) rt.textContent = hidden ? "Đóng mái" : "Mở mái";
  }
  const btnSplit = $("#btnSplit");
  if (btnSplit && scene) {
    btnSplit.classList.toggle("sel", scene.getFloorFilter() === "split");
  }
  const btnLabels = $("#btnLabels");
  if (btnLabels && scene) {
    btnLabels.classList.toggle("sel", scene.areLabelsVisible());
  }
  const btnCity = $("#btnCity");
  if (btnCity && scene?.isCityVisible) {
    btnCity.classList.toggle("sel", scene.isCityVisible());
  }
  const btnHeat = $("#btnHeatmap");
  if (btnHeat) btnHeat.classList.toggle("sel", heatmapOn);
  const btnHud = $("#btnHud");
  if (btnHud) btnHud.classList.toggle("sel", hudClean);
  const btnHudQuick = $("#btnHudQuick");
  if (btnHudQuick) btnHudQuick.classList.toggle("sel", hudClean);
  if (hudClean) closeToolsPopover();
  const btnMeeting = $("#btnMeeting");
  if (btnMeeting) {
    btnMeeting.classList.toggle("sel", meetUi.active);
    const mt = $("#meetingText");
    if (mt) {
      mt.textContent = meetUi.active
        ? `Họp ${meetUi.arrived}/${meetUi.total}`
        : "Họp 40";
    }
  }
  const btnCmdNpc = $("#btnCmdNpc");
  if (btnCmdNpc) btnCmdNpc.classList.toggle("sel", cmdUi.open);
  const btnMood = $("#btnMood");
  if (btnMood) btnMood.classList.toggle("sel", moodUi.open || !!moodUi.activeKey);
  const btnPointCmd = $("#btnPointCmd");
  if (btnPointCmd) btnPointCmd.classList.toggle("active", cmdUi.pointMode);
  const btnCmdMic = $("#btnCmdMic");
  if (btnCmdMic) {
    btnCmdMic.classList.toggle("listening", cmdUi.listening);
    const mt = $("#cmdMicText");
    if (mt) mt.textContent = cmdUi.listening ? "Đang nghe..." : "Nói lệnh";
  }
  const btnTour = $("#btnTour");
  if (btnTour) {
    const activeTour = pres.active || !!camState.tour;
    btnTour.classList.toggle("sel", activeTour);
    const tt = $("#tourText");
    if (tt) tt.textContent = pres.active ? "Đang trình bày" : "Tự trình bày";
  }
  const btnPresTop = $("#btnPresentTop");
  if (btnPresTop) btnPresTop.classList.toggle("active", pres.active);
  document.body.classList.toggle("presenting", pres.active);
  const btnTruck = $("#btnTruck");
  if (btnTruck) btnTruck.classList.toggle("sel", camState.follow?.type === "truck");
  const btnHeli = $("#btnHeli");
  if (btnHeli && scene) {
    btnHeli.classList.toggle("sel", scene.isHeliPatrolling() || camState.follow?.type === "heli");
  }
  const floorDock = $("#floorDock");
  if (floorDock && scene) {
    const curFl = scene.getFloorFilter();
    floorDock.querySelectorAll("button[data-fl]").forEach((b) => {
      b.classList.toggle("sel", b.dataset.fl === curFl);
    });
  }

  const btnTheme = $("#btnTheme");
  if (btnTheme) {
    btnTheme.classList.toggle("sel", isNight);
    btnTheme.innerHTML = `${icon(isNight ? "Sun" : "Moon", 16)}<span id="themeText">${isNight ? "Ngày" : "Đêm"}</span>`;
  }
  const stageEl = $("#stage");
  if (stageEl) {
    stageEl.classList.toggle("night", isNight);
    stageEl.classList.toggle("rainy", isRaining);
    stageEl.classList.toggle("hud-clean", hudClean);
    stageEl.classList.toggle("presenting", pres.active);
    stageEl.classList.toggle("meeting-open", meetUi.active && !pres.active);
    stageEl.classList.toggle("cmd-open", cmdUi.open && !meetUi.active && !pres.active);
    stageEl.classList.toggle("mood-open", moodUi.open && !cmdUi.open && !meetUi.active && !pres.active);
    stageEl.classList.toggle("point-mode", cmdUi.pointMode);
    stageEl.classList.remove("season-spring", "season-summer", "season-autumn", "season-winter");
    stageEl.classList.add("season-" + season);
  }

  const seasonBar = $("#seasonBar");
  if (seasonBar) {
    seasonBar.innerHTML =
      [
        ["spring", "Xuân"],
        ["summer", "Hạ"],
        ["autumn", "Thu"],
        ["winter", "Đông"],
      ]
        .map(
          ([k, lbl]) =>
            `<button data-do="season:${k}" class="${season === k ? "sel" : ""}" title="${SEASONS[k].desc}">${lbl}</button>`,
        )
        .join("") +
      `<button data-do="rain" class="${isRaining ? "sel" : ""}" title="Bật / Tắt mưa rào">${icon("CloudRain", 15)}<span>Mưa</span></button>` +
      `<button data-do="autoSeason" class="${autoSeason ? "sel" : ""}" title="Tự động chuyển luân phiên 4 mùa">${icon("RefreshCw", 14)}</button>`;
  }

  const followBar = $("#followBar");
  const followText = $("#followText");
  if (followBar && followText) {
    if (pres.active) {
      followBar.hidden = true;
    } else if (camState.follow) {
      followBar.hidden = false;
      followText.textContent =
        camState.follow.type === "truck"
          ? formatTruckFollowText()
          : "Đang theo dõi: " + camState.follow.label;
    } else if (camState.tour) {
      followBar.hidden = false;
      const lbl = CAMERA_VIEWS[camState.view]?.label || "Toàn cảnh";
      followText.textContent = "Tham quan tự động · " + lbl;
    } else {
      followBar.hidden = true;
    }
  }
}

let lastTruckHudMs = 0;

function formatTruckFollowText() {
  const ord = active(s);
  const tel = scene?.getTruckTelemetry?.(ord) || { plate: "65C-150.26", speedKmh: 0, progressPct: 0, returning: false };
  if (ord) {
    const clientName = s.clients[ord.client]?.name || "Đại lý";
    const prodName = products[ord.sku]?.name || "NovaPop";
    if (ord.stage === 5) {
      return `🚛 Xe tải giao hàng ${tel.plate} · #${ord.id} → ${clientName} (${ord.qty} th ${prodName}) · ${tel.speedKmh} km/h · ${tel.progressPct}%`;
    }
    if (ord.stage === 4) {
      return `🚛 Xe tải giao hàng ${tel.plate} · Đang xếp ${ord.qty} th ${prodName} lên thùng xe cho ${clientName}`;
    }
    const stageLbl = ["", "Nhận đơn", "Kiểm kho", "Đang sản xuất"][ord.stage] || "Chuẩn bị";
    return `🚛 Xe tải giao hàng ${tel.plate} · Chờ bốc #${ord.id} (${stageLbl}) → ${clientName}`;
  }
  if (tel.returning) {
    return `🚛 Xe tải giao hàng ${tel.plate} · Đang quay về Kho Thành phẩm · ${tel.speedKmh} km/h`;
  }
  return `🚛 Xe tải giao hàng ${tel.plate} · Đỗ sẵn sàng tại Dock 01 · Khu E Logistics`;
}

function openTruckDeliveryView(speakMsg = false) {
  navigate("home");
  if (scene) {
    scene.setRoofsHidden(false);
    scene.setFloorFilter("all");
    scene.followTruck("chase");
  }
  syncSceneButtons();
  if (speakMsg) {
    const ord = active(s);
    const dest = ord ? s.clients[ord.client]?.name : "đại lý";
    voice.speak(`Đang chuyển sang góc nhìn bám theo xe tải giao hàng NovaPop 65 C 150 26 giao đơn tới ${dest}.`);
  }
}

function renderPresentationDeck() {
  const deck = $("#presentDeck");
  if (!deck) return;
  deck.hidden = !pres.active;
  const dotsWrap = $("#presDots");
  if (dotsWrap && dotsWrap.children.length !== PRESENTATION_SLIDES.length) {
    dotsWrap.innerHTML = PRESENTATION_SLIDES.map(
      (sl, i) =>
        `<button type="button" class="presDot" data-do="presentJump:${i}" title="${esc(sl.title)}">${i + 1}</button>`,
    ).join("");
  }
  if (!pres.active) {
    syncSceneButtons();
    return;
  }
  const slide = PRESENTATION_SLIDES[pres.index];
  deck.classList.toggle("mini", pres.mini);
  const badge = $("#presBadge");
  if (badge) {
    const statusTag = pres.finished ? " · HOÀN TẤT" : pres.paused ? " · TẠM DỪNG" : "";
    badge.textContent = `${String(pres.index + 1).padStart(2, "0")} / ${PRESENTATION_SLIDES.length}${statusTag}`;
  }
  const titleEl = $("#presTitle");
  if (titleEl) titleEl.textContent = slide.title;
  const descEl = $("#presDesc");
  if (descEl) descEl.textContent = "— " + slide.desc;
  const subEl = $("#presSubtitle");
  if (subEl) subEl.textContent = pres.subtitle ? `Phụ đề: ${pres.subtitle}` : "";
  deck.querySelectorAll("[data-pace]").forEach((b) => b.classList.toggle("sel", b.dataset.pace === pres.paceMode));
  const scaledDur = slide.duration * (PACE_FACTORS[pres.paceMode] || 1);
  const barEl = $("#presBar");
  if (barEl) barEl.style.width = Math.min(100, (pres.elapsed / scaledDur) * 100) + "%";
  if (dotsWrap) {
    Array.from(dotsWrap.children).forEach((b, i) => b.classList.toggle("sel", i === pres.index));
  }
  const pauseBtn = $("#btnPresPause");
  if (pauseBtn) {
    pauseBtn.innerHTML = `${icon(pres.paused ? "Play" : "Pause", 15)}<span>${pres.finished ? "Chiếu lại" : pres.paused ? "Tiếp tục" : "Dừng"}</span>`;
  }
  const nextTxt = $("#presNextText");
  if (nextTxt) {
    nextTxt.textContent = pres.index >= PRESENTATION_SLIDES.length - 1 ? "Từ đầu" : "Tiếp";
  }
  syncSceneButtons();
}

function applyPresentationSlide(idx) {
  const n = PRESENTATION_SLIDES.length;
  pres.index = ((idx % n) + n) % n;
  pres.elapsed = 0;
  pres.finished = false;
  const slide = PRESENTATION_SLIDES[pres.index];

  // Đóng mọi hộp thoại nổi của phân cảnh trước
  if (dlg.open) {
    dlg.close();
    dlg.classList.remove("presFloatingDlg", "wideDlg");
  }

  // Chuyển đúng trang đích (3D hoặc 1 trong 5 trang ERP!) mà không gọi giọng điều hướng mặc định
  const targetPage = slide.page || "home";
  if (page !== targetPage) navigate(targetPage, false);

  if (scene) {
    scene.setTour(false);
    scene.stopFollow();
    if (!slide.liveMeeting && scene.getMeetingStatus?.().active) {
      scene.endMeeting();
    }
    if (!slide.liveHeli && scene.isHeliPatrolling?.()) {
      scene.setHeliPatrol(false);
    }

    if (targetPage === "home") {
      const targetView = slide.view || "all";
      zone = targetView;
      scene.view(targetView);
      scene.setRoofsHidden(!!slide.roofs);
      scene.setFloorFilter(slide.floor || "all");
      scene.setManualLine(!!slide.manualLine);
      isNight = !!slide.night;
      scene.setNight(isNight);
      isRaining = !!slide.rain;
      scene.setRaining(isRaining);
      season = slide.season || "summer";
      autoSeason = false;
      scene.setAutoSeason(false);
      scene.setSeason(season);

      // Các phân cảnh trình diễn hành động trực tiếp trên 3D!
      if (slide.liveMeeting) {
        scene.startMeeting("allHands", { instant: true });
        scene.setMeetingSpeaker(7);
      }
      if (slide.ensureOrder) {
        const running = active(s);
        if (!running) {
          const waiting = s.orders.find((x) => x.stage === 0);
          if (waiting) {
            start(s, waiting);
            s.paused = false;
            refresh();
          }
        } else if (s.paused) {
          s.paused = false;
          refresh();
        }
      }
      if (slide.liveTruck) {
        scene.followTruck();
      }
      if (slide.liveHeli) {
        scene.setRoofsHidden(false);
        scene.setFloorFilter("all");
        scene.followHeli();
      }
    }
  }

  // Mở hộp thoại Sơ đồ Kiến trúc Hội nhập hoặc Trợ lý AI Nova nổi phía trên thanh trình bày!
  if (slide.showcase === "architecture") {
    openArchitectureModal({ floating: true });
  } else if (slide.showcase === "assistant") {
    assistant({ floating: true, autoAsk: "Báo cáo tổng quan CEO", silentReply: true });
  }

  controls();
  const script =
    typeof slide.voice === "function"
      ? slide.voice(s)
      : `Phân cảnh ${pres.index + 1}. ${slide.title.replace(/^\d+\.\s*/, "")}. ${slide.desc}`;
  pres.subtitle = script;
  renderPresentationDeck();
  voice.speak(script, { chime: pres.index === 0 ? "soft" : pres.index === n - 1 ? "success" : "" });
}

function startPresentation() {
  if (meetUi.active) closeMeeting(false);
  if (dlg.open) dlg.close();
  if (page !== "home") navigate("home", false);
  pres.saved = {
    isNight,
    season,
    isRaining,
    autoSeason,
    roofs: scene?.areRoofsHidden() ?? false,
    floor: scene?.getFloorFilter() ?? "all",
    manualLine: scene?.isManualLine() ?? false,
  };
  hudClean = false;
  pres.active = true;
  pres.paused = false;
  pres.finished = false;
  applyPresentationSlide(0);
  note("Bắt đầu Tự trình bày toàn bộ 17 chức năng đồ án · Phím ← / → lật cảnh, Space dừng");
}

function stopPresentation(restore = true) {
  if (!pres.active) return;
  voice.stop();
  pres.active = false;
  pres.paused = false;
  pres.finished = false;
  pres.elapsed = 0;
  if (dlg.open && dlg.classList.contains("presFloatingDlg")) {
    dlg.close();
    dlg.classList.remove("presFloatingDlg", "wideDlg");
  }
  if (scene) {
    if (scene.getMeetingStatus?.().active) scene.endMeeting();
    if (scene.isHeliPatrolling?.()) scene.setHeliPatrol(false);
    scene.stopFollow();
  }
  if (restore) {
    if (page !== "home") navigate("home", false);
    if (pres.saved && scene) {
      isNight = !!pres.saved.isNight;
      isRaining = !!pres.saved.isRaining;
      season = pres.saved.season || "summer";
      autoSeason = !!pres.saved.autoSeason;
      scene.setManualLine(!!pres.saved.manualLine);
      scene.setNight(isNight);
      scene.setRaining(isRaining);
      scene.setAutoSeason(autoSeason);
      scene.setSeason(season);
      zone = "all";
      scene.view("all");
      scene.setRoofsHidden(false);
      scene.setFloorFilter("all");
    }
  } else if (scene) {
    scene.setManualLine(false);
  }
  renderPresentationDeck();
  controls();
}

// === CHẾ ĐỘ PHÒNG HỌP BAN ĐIỀU HÀNH: 8 KỊCH BẢN DOANH NGHIỆP, HỘI THOẠI 3 LƯỢT & NGHỊ QUYẾT 1 CHẠM ===
function stopMeetingDialogue() {
  meetUi.dialogueSeq++;
  clearTimeout(meetUi.dialogueTimer);
  meetUi.dialogueTimer = null;
  meetUi.turn = 0;
  meetUi.speakerLabel = "";
  meetUi.lineText = "";
}

function buildMeetingTurns(mode) {
  ensureExtended(s);
  const cfg = MEETING_MODES[mode] || MEETING_MODES.allHands;
  const rep = CREW_DATA.find((c) => c.id === cfg.reporterId) || CREW_DATA[2];
  const revSpeech = formatMoneySpeech(revenue(s));
  const debtSpeech = formatMoneySpeech(debtTotal(s));
  const coll = collectionRate(s);
  const totalStock = s.stock.reduce((a, b) => a + b, 0);
  const cap = bomCapacity(s);
  const curOrd = active(s);
  const waiting = s.orders.find((x) => x.stage === 0);
  const sold = done(s);
  const syncedSet = new Set((s.syncLogs || []).filter((l) => l.ok).map((l) => l.orderId));
  const unsynced = sold.filter((o) => !syncedSet.has(o.id)).length;
  const lowRaw = rawMaterials
    .map((m, i) => ({ name: m.name, qty: s.rawStock?.[i] ?? 0, low: m.low }))
    .filter((x) => x.qty < x.low);

  // Tìm đại lý doanh thu cao nhất
  const dealerSums = s.clients.map((c, idx) => ({
    name: c.name,
    val: sold.filter((o) => o.client === idx).reduce((acc, o) => acc + total(o), 0),
  }));
  const topDealer = [...dealerSums].sort((a, b) => b.val - a.val)[0] || { name: "Minh Phát", val: 0 };

  // Hương vị chủ lực theo mùa đang bật
  const seasonHero = {
    spring: { flavor: "Dâu Hồng", sku: 3 },
    summer: { flavor: "Cam Nắng", sku: 1 },
    autumn: { flavor: "Nova Cola", sku: 0 },
    winter: { flavor: "Chanh Bạc Hà", sku: 2 },
  }[season] || { flavor: "Cam Nắng", sku: 1 };

  const turnByMode = {
    allHands: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Chào mừng toàn thể ${meetUi.total} cán bộ nhân viên NovaPop. Tổng Giám đốc Lê Hải Anh khai mạc cuộc họp giao ban toàn công ty. Doanh thu lũy kế hiện đạt ${revSpeech} với ${sold.length} đơn hàng đã giao thành công.`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Báo cáo Tổng Giám đốc, tôi là ${rep.name}. Hiện tổng tồn kho thành phẩm đạt ${totalStock} thùng, năng lực nguyên liệu khu C sản xuất tối đa ${cap.maxCases} thùng. ${curOrd ? `Đơn ${curOrd.id} đang được điều phối đúng tiến độ.` : waiting ? `Đơn chờ ${waiting.id} đã sẵn sàng xuất xưởng.` : "Tất cả 7 phân khu đang sẵn sàng tiếp nhận đơn mới."}`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: "Rất tốt! Tôi phê duyệt kế hoạch vận hành đồng bộ 7 phân khu, ưu tiên sản xuất đúng định mức và giao nhanh cho 4 đại lý mặt tiền. Chúc toàn công ty hoàn thành xuất sắc chỉ tiêu!",
      },
    ],
    executive: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Khai mạc họp Ban Điều hành gồm ${meetUi.total} trưởng bộ phận. Trong lúc nhà máy và xe tải vẫn vận hành bình thường, chúng ta cùng đánh giá chiến lược doanh thu ${revSpeech} và mở rộng thị phần quý tới.`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Báo cáo Tổng Giám đốc Lê Hải Anh, tôi là ${rep.role} ${rep.name}. Hiện tỷ lệ thu hồi công nợ đạt ${coll} phần trăm, tồn kho đạt ${totalStock} thùng. Điểm nghẽn nguyên liệu khu C đang nằm ở ${cap.bottleneck?.name || "mức an toàn"}.`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: "Thống nhất mở rộng sản lượng 3 dây chuyền và tối ưu chi phí vận tải. Ban lãnh đạo có thể mở ngay Báo cáo B I để xem biểu đồ phân bổ doanh thu chi tiết!",
      },
    ],
    urgentErp: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Triệu tập họp khẩn toàn công ty về đơn hàng và định mức nguyên liệu khu C. Yêu cầu các bộ phận rà soát ngay điểm nghẽn để không bao giờ để xuất âm kho hoặc trễ hẹn giao hàng.`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Báo cáo khẩn Tổng Giám đốc, tôi là ${rep.name}. Hiện năng lực nguyên liệu khu C tối đa là ${cap.maxCases} thùng, điểm nghẽn lớn nhất là ${cap.bottleneck?.name || "vỏ lon"}. ${lowRaw.length ? `Cảnh báo đang thiếu ${lowRaw.map((x) => x.name).join(", ")}.` : "Các nhóm nguyên liệu chính vẫn đang trên ngưỡng an toàn."}`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: "Tôi ký lệnh khẩn nhập bù nguyên liệu khu C ngay lập tức và ưu tiên dây chuyền sản xuất cho đơn đang chờ. Mời bấm nút Nhập bù định mức ngay trên thanh họp để thực thi!",
      },
    ],
    production: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Khai mạc họp chuyên đề Sản xuất, định mức khu C và kiểm định chất lượng cùng ${meetUi.total} kỹ sư nhà máy và thủ kho. Mục tiêu của chúng ta là công suất tối đa và 100 phần trăm đạt chuẩn an toàn.`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Báo cáo Tổng Giám đốc Lê Hải Anh, tôi là ${rep.name} phụ trách kiểm định chất lượng. Cả 3 dây chuyền đóng lon, chai nhựa và 2 cánh tay Robot đang sẵn sàng, kho thành phẩm khu D hiện lưu trữ ${totalStock} thùng đạt chuẩn.`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: "Đánh giá cao đội ngũ kỹ sư và thủ kho! Tôi ra lệnh chạy thử kiểm tra 3 dây chuyền và 2 Robot tại Khu B ngay bây giờ để xác nhận độ ổn định trước ca sản xuất mới.",
      },
    ],
    salesMarketing: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Chào mừng khối Kinh doanh, Chăm sóc khách hàng và Marketing. Hiện công ty đang trong bối cảnh ${SEASONS[season].name}, chúng ta cần chốt chiến dịch đẩy mạnh doanh số 4 hương vị NovaPop.`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Báo cáo Tổng Giám đốc, tôi là ${rep.name}. Trong ${SEASONS[season].name}, dòng sản phẩm ${seasonHero.flavor} có sức hút rất cao, hiện tồn kho ${s.stock[seasonHero.sku]} thùng. Đề xuất tung ngay gói khuyến mãi 36 thùng cho đại lý dẫn đầu ${topDealer.name}.`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: `Duyệt phương án đẩy mạnh vị ${seasonHero.flavor} cho ${SEASONS[season].name}! Mời bộ phận Kinh doanh bấm nút Tạo đơn khuyến mãi để kích hoạt ngay chiến dịch.`,
      },
    ],
    financeN8n: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Khai mạc họp Tài chính, Công nợ và Hội nhập tự động N 8 N cùng khối Kế toán và Công nghệ thông tin. Chúng ta cần đảm bảo dòng tiền minh bạch và không bao giờ ghi nhận doanh thu hai lần.`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Báo cáo Tổng Giám đốc Lê Hải Anh, tôi là Kế toán trưởng ${rep.name}. Tổng doanh thu đạt ${revSpeech}, tỷ lệ thu hồi công nợ là ${coll} phần trăm, còn phải thu ${debtSpeech}. Hiện có ${unsynced} đơn đã giao chờ đối soát sang cổng N 8 N.`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: "Yêu cầu phòng Kế toán và công nghệ thông tin bấm nút Đối soát nhanh N 8 N để đồng bộ 100 phần trăm chứng từ và xuất báo cáo tài chính chuẩn xác!",
      },
    ],
    hrKpi: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Chào mừng ${meetUi.total} trưởng bộ phận và đại diện khối dịch vụ dự họp Nhân sự và Phúc lợi. Con người là tài sản quý nhất giúp 7 phân khu NovaPop vận hành trơn tru.`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Báo cáo Tổng Giám đốc, tôi là Trưởng phòng Nhân sự ${rep.name}. Toàn công ty có 40 nhân sự đạt điểm hiệu suất trung bình trên 95 phần trăm, dẫn đầu là khối Điều hành AI, Kế toán và Tháp Trụ sở 5 tầng. Căn tin Khu F và trạm sạc xe điện hoạt động rất tốt.`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: "Tôi phê duyệt gói thưởng hiệu suất quý cho toàn thể 40 nhân viên và tiếp tục duy trì phúc lợi khu sinh hoạt công viên. Xin cảm ơn sự cống hiến của tất cả anh chị em!",
      },
    ],
    customerSummit: [
      {
        speakerId: 7,
        label: "Lượt 1/3 · TGĐ Lê Hải Anh",
        text: `Nhiệt liệt chào mừng quý đối tác và đại diện 4 đại lý chiến lược Minh Phát, Hồng Hà, An Nhiên và Tây Đô đến tham dự Hội nghị Khách hàng tại Tháp Trụ sở 5 tầng NovaPop!`,
      },
      {
        speakerId: rep.id,
        label: `Lượt 2/3 · ${rep.role} ${rep.name}`,
        text: `Kính thưa Tổng Giám đốc và quý đại lý, tôi là ${rep.name}. Tổng doanh số kênh phân phối đã đạt ${revSpeech}, nổi bật là đại lý ${topDealer.name} với doanh số ${formatMoneySpeech(topDealer.val)}. Đội 4 xe tải Khu E cam kết giao đúng cửa hàng nhanh chóng.`,
      },
      {
        speakerId: 7,
        label: "Lượt 3/3 · TGĐ Lê Hải Anh chốt Nghị quyết",
        text: "Công ty Cổ phần Nước giải khát NovaPop cam kết đồng hành lâu dài cùng quý đại lý với chất lượng sản phẩm hàng đầu và quy trình giao vận minh bạch. Xin trân trọng cảm ơn!",
      },
    ],
  };

  return turnByMode[cfg.id] || turnByMode.allHands;
}

function startMeetingDialogue(mode = meetUi.mode) {
  if (!meetUi.active) return;
  stopMeetingDialogue();
  const seq = meetUi.dialogueSeq;
  const turns = buildMeetingTurns(mode);

  const playTurn = (idx) => {
    if (!meetUi.active || seq !== meetUi.dialogueSeq) return;
    if (idx >= turns.length) {
      // Kết thúc lượt 3 -> Cả phòng họp vỗ tay nhún nhảy chúc mừng Nghị quyết!
      scene?.setMeetingSpeaker(7);
      scene?.triggerMeetingApplause(4.2);
      voice.playChime("success");
      meetUi.speakerLabel = "Hoàn tất 3 lượt · Cả phòng vỗ tay!";
      renderMeetingDeck();
      return;
    }
    const t = turns[idx];
    meetUi.turn = idx + 1;
    meetUi.speakerLabel = t.label;
    meetUi.lineText = t.text;
    scene?.setMeetingSpeaker(t.speakerId);
    renderMeetingDeck();

    if (voice.isEnabled() && voice.isSupported()) {
      voice.speak(t.text, {
        chime: idx === 0 ? "success" : "",
        onEnd: () => {
          if (!meetUi.active || seq !== meetUi.dialogueSeq) return;
          meetUi.dialogueTimer = setTimeout(() => playTurn(idx + 1), 650);
        },
      });
    } else {
      // Nếu tắt loa, vẫn tự chạy lần lượt 3 lượt phát biểu kèm vòng sáng 3D mỗi 4.5 giây!
      meetUi.dialogueTimer = setTimeout(() => playTurn(idx + 1), 4500);
    }
  };

  playTurn(0);
}

function renderMeetingDeck() {
  const deck = $("#meetingDeck");
  if (!deck) return;
  deck.hidden = !meetUi.active;
  if (!meetUi.active) {
    syncSceneButtons();
    return;
  }
  const cfg = MEETING_MODES[meetUi.mode] || MEETING_MODES.allHands;
  const pct = Math.min(100, Math.round((meetUi.arrived / Math.max(1, meetUi.total)) * 100));
  const full = meetUi.total > 0 && meetUi.arrived >= meetUi.total;
  const bar = $("#meetBar");
  if (bar) bar.style.width = pct + "%";
  const badge = $("#meetBadge");
  if (badge) badge.classList.toggle("ready", full);
  const cnt = $("#meetCount");
  if (cnt) cnt.textContent = full ? `Đủ mặt: ${meetUi.arrived}/${meetUi.total}` : `Đang tập hợp: ${meetUi.arrived}/${meetUi.total}`;
  const spPill = $("#meetSpeakerPill");
  if (spPill) {
    spPill.hidden = !meetUi.speakerLabel;
    spPill.textContent = meetUi.speakerLabel;
  }
  const titleEl = $("#meetTitle");
  if (titleEl) titleEl.textContent = cfg.title;
  const descEl = $("#meetDesc");
  if (descEl) {
    descEl.textContent = meetUi.lineText
      ? "— " + meetUi.lineText
      : "— Chủ trì: TGĐ Lê Hải Anh · " + cfg.sub;
  }
  const sel = $("#meetSelect");
  if (sel && sel.value !== meetUi.mode) sel.value = meetUi.mode;
  const gatherBtn = $("#btnMeetGather");
  if (gatherBtn) gatherBtn.disabled = full;
  const actBtn = $("#btnMeetAction");
  if (actBtn) {
    actBtn.dataset.do = cfg.actionCode || "presDemoOrder";
    const actTxt = $("#meetActionText");
    if (actTxt) actTxt.textContent = cfg.actionLabel || "Thực thi";
  }
  syncSceneButtons();
}

function openMeeting(mode = "allHands", { instant = false } = {}) {
  if (pres.active) stopPresentation(false);
  if (dlg.open) dlg.close();
  if (page !== "home") navigate("home");
  stopMeetingDialogue();
  if (!meetUi.active) {
    meetUi.saved = {
      roofs: scene?.areRoofsHidden() ?? false,
      floor: scene?.getFloorFilter() ?? "all",
    };
  }
  const cfg = MEETING_MODES[mode] || MEETING_MODES.allHands;
  hudClean = false;
  meetUi.active = true;
  meetUi.mode = cfg.id;
  meetUi.announcedFull = false;
  if (scene) {
    scene.setTour(false);
    scene.stopFollow();
    zone = "meeting";
    scene.view("meeting");
    const st = scene.startMeeting(cfg.id, { instant });
    meetUi.arrived = st.arrivedCount;
    meetUi.total = st.totalCount;
    meetUi.announcedFull = st.allArrived;
  } else {
    meetUi.arrived = 0;
    meetUi.total = cfg.ids.length;
  }
  controls();
  renderMeetingDeck();

  if (instant || meetUi.announcedFull) {
    startMeetingDialogue(cfg.id);
  } else {
    const paText =
      meetUi.total >= 30
        ? `Thông báo toàn công ty NovaPop. Mời toàn bộ ${meetUi.total} cán bộ nhân viên di chuyển về Phòng Họp Ban Điều Hành tầng 2 để tham dự ${cfg.title}.`
        : `Thông báo cuộc họp chuyên đề. Mời ${meetUi.total} nhân sự được triệu tập di chuyển về Phòng Họp tầng 2 để tham dự ${cfg.title}.`;
    voice.speak(paText, { chime: "meeting" });
  }
  note(
    instant
      ? `Đã tập hợp đủ ${meetUi.total}/${meetUi.total} nhân sự — bắt đầu hội thoại 3 lượt!`
      : `Đã triệu tập ${cfg.short} về Phòng Họp Tầng 2 — đang điểm danh!`,
  );
}

function closeMeeting(restore = true) {
  if (!meetUi.active) return;
  stopMeetingDialogue();
  meetUi.active = false;
  meetUi.announcedFull = false;
  if (scene) {
    scene.endMeeting();
    if (restore) {
      scene.setFloorFilter("all");
      scene.setRoofsHidden(false);
      zone = "all";
      scene.view("all");
    }
  }
  renderMeetingDeck();
  controls();
  if (restore) {
    voice.speak("Cuộc họp kết thúc. Cảm ơn toàn thể cán bộ nhân viên, mời mọi người quay về bộ phận tiếp tục công việc.");
    note("Đã kết thúc cuộc họp — nhân sự đang quay về đúng bộ phận làm việc");
  }
}

function exportMeetingMinutes() {
  ensureExtended(s);
  const cfg = MEETING_MODES[meetUi.mode] || MEETING_MODES.allHands;
  const turns = buildMeetingTurns(cfg.id);
  const lines = [
    `BIÊN BẢN NGHỊ QUYẾT: ${cfg.title}`,
    `• Thời gian: ${clock(Date.now())} (${day(Date.now())}) · Phòng Họp Ban Điều Hành (Tầng 2 Khu A)`,
    `• Chủ trì: Tổng Giám đốc Lê Hải Anh · Quân số có mặt: ${meetUi.arrived}/${meetUi.total} nhân sự`,
    ...turns.map((t) => `• ${t.label}: ${t.text}`),
    `• Nghị quyết hành động 1 chạm: ${cfg.actionLabel}`,
  ];

  messages.push({
    q: `Xuất biên bản ${cfg.short}`,
    text: lines.join("\n"),
    action: { label: cfg.actionLabel, act: cfg.actionCode || "page:reports" },
  });
  if (messages.length > 15) messages.shift();
  assistant();
  voice.speak(`Đã xuất biên bản nghị quyết ${cfg.title} vào Trợ lý AI Nova.`);
  note("Đã tự động xuất Biên bản Nghị quyết vào Trợ lý AI Nova!");
}

function controls() {
  $("#zones").innerHTML = zones
    .map(
      ([k, label]) =>
        `<button data-do="zone:${k}" class="${zone === k && !camState.follow ? "sel" : ""}">${k === "all" ? icon("Layers", 15) : ""}${label}</button>`,
    )
    .join("");
  $("#playbar").innerHTML =
    `<button data-do="pause" title="${s.paused ? "Tiếp tục" : "Tạm dừng"}">${icon(s.paused ? "Play" : "Pause", 16)}</button>` +
    [1, 2, 4, 8, 16]
      .map(
        (v) =>
          `<button data-do="speed:${v}" class="${speed === v ? "sel" : ""}">${v}×</button>`,
      )
      .join("");
  syncSceneButtons();
}

function metrics() {
  ensureExtended(s);
  const doneCnt = done(s).length;
  const openCnt = s.orders.filter((o) => o.stage < 6).length;
  const cap = bomCapacity(s);
  const coll = collectionRate(s);
  const cards = [
    [
      "orders",
      "Đơn hàng",
      number(s.orders.filter((o) => o.stage !== 7).length),
      "ShoppingBag",
      "#7047EB",
      "#efeaff",
      "",
      `${doneCnt} giao · ${openCnt} chờ`,
      "linear-gradient(90deg,#7047EB,#a855f7)",
    ],
    [
      "factory",
      "Tồn kho Khu D",
      number(s.stock.reduce((a, b) => a + b, 0)),
      "Boxes",
      "#0284c7",
      "#e0f4ff",
      "thùng",
      `BOM: ${number(cap.maxCases)} th`,
      "linear-gradient(90deg,#0284c7,#00D9FF)",
    ],
    [
      "factory",
      "Đã sản xuất",
      number(s.orders.reduce((a, o) => a + o.made, 0)),
      "Factory",
      "#059669",
      "#dcf8ee",
      "thùng",
      "3 dây chuyền",
      "linear-gradient(90deg,#059669,#34d399)",
    ],
    [
      "reports",
      "Doanh thu",
      money(revenue(s)),
      "ChartNoAxesCombined",
      "#e11d74",
      "#ffe6f2",
      "",
      `Thu ${coll}%`,
      "linear-gradient(90deg,#FF4D9D,#7047EB)",
    ],
  ];
  $("#metrics").innerHTML = cards
    .map(
      ([to, a, b, ic, c, bg, unit, meta, accent]) =>
        `<button class="stat" data-page="${to}" style="--accent:${accent}"><span class="glyph" style="--shade:${c};--tint:${bg}">${icon(ic, 23)}</span><span><div class="statTop"><label>${a}</label><span class="statMeta">${meta}</span></div><strong style="${b.length > 14 ? "font-size:clamp(13px,1.15vw,21px)" : ""}">${b} ${unit ? "<small>" + unit + "</small>" : ""}</strong></span></button>`,
    )
    .join("");
}

const status = (o) =>
  tag(
    stages[o.stage],
    o.stage === 6
      ? "green"
      : o.stage === 0
        ? "amber"
        : o.stage === 7
          ? ""
          : "violet",
  );
const statusInfo = (o) =>
  s.paused && active(s) === o ? tag("Tạm dừng", "amber") : status(o);

function ops() {
  const o = nextOrder(s) || done(s).at(-1);
  const root = $("#ops");
  if (!o) {
    cachedHTML = "";
    root.innerHTML = `<h2>Điều phối đơn hàng</h2><div class="empty">${icon("PackageOpen", 36)}Chưa có đơn hàng.</div>${btn("Tạo đơn hàng", "create", "Plus", "primary")}`;
    return;
  }
  const now = o.stage;
  const need = o.need ?? shortage(s, o);
  const skips = now > 2 && need === 0;
  const extra = [
    null,
    "Kinh doanh xác nhận đại lý và số lượng thùng.",
    `Kho có ${number(s.stock[o.sku])} thùng. ${need ? "Lập lệnh sản xuất thêm " + number(need) + " thùng." : "Đủ hàng để xuất ngay."}`,
    `Dây chuyền đang đóng lon ${number(need)} thùng ${products[o.sku].name}.`,
    `Xe nâng và thủ kho đang xếp ${o.qty} thùng lên xe tải.`,
    "Xe tải NovaPop đang giao đến " + esc(s.clients[o.client].location) + ".",
    "Kế toán đã cập nhật doanh thu và công nợ.",
  ];
  const steps = [
    ["ClipboardList", "Nhận đơn", "gotoInterior:officeF1"],
    ["PackageOpen", "Kiểm tra kho", "gotoInterior:warehouse"],
    ["Factory", "Sản xuất", "gotoInterior:line"],
    ["PackageCheck", "Xuất kho", "gotoInterior:warehouse"],
    ["Truck", "Giao hàng", "followTruck"],
  ];
  const hints = [
    "",
    number(o.qty) + " thùng",
    need ? "Thiếu " + number(need) : "Đủ hàng",
    skips || !need ? "Bỏ qua" : "+" + number(need) + " thùng",
    number(o.qty) + " thùng",
    now === 6 ? "Đã giao" : "",
  ];
  const html = `<div class="line"><h2>Điều phối đơn hàng</h2>${statusInfo(o)}</div>
 <div class="orderInfo"><div class="line"><span class="code">#${o.id}</span><div class="row" style="gap:8px">${now === 6 ? `<button data-do="invoice:${o.id}">In phiếu</button>` : ""}<button data-do="detail:${o.id}">Chi tiết ${icon("ChevronRight", 14)}</button></div></div>
 <b>Đại lý ${esc(s.clients[o.client].name)}</b><small>${dot(o.sku)}${products[o.sku].name} · ${number(o.qty)} thùng</small></div>
 <div class="steps">${steps
   .map(([ic, text, act], index) => {
     const k = index + 1;
     const finished = k < now;
     const cur = k === now || (!now && k === 1);
     return `<button type="button" data-do="${act}" class="step stepBtn ${finished ? "finished" : cur ? "current" : ""}" title="Nhấn để di chuyển camera 3D tới khu vực ${text}"><i>${icon(finished ? (k === 3 && skips ? "Minus" : "Check") : ic, 16)}</i><span>${text}</span><span class="hint">${hints[k]}</span></button>`;
   })
   .join("")}</div>
 <div class="actionNote">${now ? extra[now] : "Đơn tiếp theo · " + money(total(o))}</div>
 ${now > 0 && now < 6 ? '<div class="progress"><div id="bar"></div></div>' : ""}
 ${now === 0 ? btn("Bắt đầu xử lý", "start:" + o.id, "Play", "primary") : now === 6 ? btn("Tạo đơn mới", "create", "Plus", "primary") : btn(s.paused ? "Tiếp tục xử lý" : "Tạm dừng xử lý", "pause", s.paused ? "Play" : "Pause", "primary")}
 <div class="opsTruckRow">
  <button type="button" data-do="followTruck" title="Chuyển camera 3D bám theo xe tải giao hàng 65C-150.26">${icon("Truck", 14)}<span>Xem xe tải giao hàng</span></button>
 </div>`;
  if (html !== cachedHTML) {
    root.innerHTML = html;
    cachedHTML = html;
  }
  renderNav();
  $("#tip").textContent =
    now < 3 && need
      ? `Cần bổ sung ${number(need)} thùng ${products[o.sku].name}`
      : "Hỏi báo cáo CEO, tồn kho hoặc tạo đơn";
}

function home() {
  metrics();
  controls();
  ops();
}

function pageHeader(titleText, desc, style = "") {
  return `<div class="pageHead"><div><h1>${titleText}</h1><p>${desc}</p></div>${style}</div>`;
}

const videoStudio = createVideoStudio({
  navigate: (to) => navigate(to, false),
  get scene() {
    return scene;
  },
  voice,
  modal,
  closeModal: () => {
    if (dlg.open) dlg.close();
  },
  note,
  getCanvas: () => $("#office"),
  startSampleDelivery: () => {
    let cur = active(s);
    if (!cur) {
      const nxt = nextOrder(s) || addOrder(s, 0, 0, 20);
      if (nxt.stage === 0) start(s, nxt);
      cur = active(s);
    }
    if (cur) {
      s.paused = false;
      speed = Math.max(speed, 2);
      refresh();
    }
  },
});

let query = "";
let flt = "all";
let staffZone = "all";
let staffQuery = "";
let clientQuery = "";

function orderRows() {
  const filtered = s.orders
    .slice()
    .reverse()
    .filter(
      (o) =>
        normalize(
          o.id + " " + products[o.sku].name + " " + s.clients[o.client].name,
        ).includes(normalize(query)) &&
        (flt === "all" || (flt === "open" ? o.stage < 6 : o.stage === +flt)),
    );
  const rowsEl = $("#rows");
  if (!rowsEl) return;
  rowsEl.innerHTML = table(
    [
      "Đơn hàng",
      "Đại lý",
      "Sản phẩm",
      "Thùng",
      "Thành tiền",
      "Trạng thái",
      "Thao tác",
    ],
    filtered.map((o) =>
      tr(
        btn(o.id, "detail:" + o.id, "", "link") +
          "<br><small>" +
          day(o.created) +
          "</small>",
        esc(s.clients[o.client].name),
        dot(o.sku) + products[o.sku].name,
        number(o.qty),
        "<b>" + money(total(o)) + "</b>",
        statusInfo(o) + (o.stage === 6 ? " " + (o.paid ? tag("Đã thu", "green") : tag("Công nợ", "amber")) : ""),
        `<div class="row" style="gap:12px">${
          o.stage === 0 && !active(s)
            ? btn("Xử lý", "start:" + o.id, "Play", "link")
            : btn("Chi tiết", "detail:" + o.id, "ChevronRight", "link")
        }${o.stage === 6 ? btn("In phiếu", "invoice:" + o.id, "FileText", "link") : ""}</div>`,
      ),
    ),
  );
}

function renderStaffRows() {
  const cur = active(s);
  const speciesOrder = ["Chiikawa", "Hachiware", "Usagi"];
  const list = CREW_DATA.map((c) => {
    const live = scene?.getActorInfo(c.id, s, cur);
    return {
      id: c.id,
      name: c.name,
      role: c.role,
      dept: c.dept,
      room: c.room,
      species: speciesOrder[c.id % 3],
      status: live?.status || "Đang trực tại vị trí",
      kpi: live?.kpi ?? c.kpiBase,
      busy: live?.busy ?? false,
    };
  });
  const qNorm = normalize(staffQuery);
  const shown = list.filter(
    (x) =>
      (staffZone === "all" || x.dept.toLowerCase().includes(staffZone.toLowerCase())) &&
      (!qNorm || normalize(x.name + " " + x.role + " " + x.dept + " " + x.species).includes(qNorm)),
  );
  const el = $("#staffRows");
  if (!el) return;
  el.innerHTML = table(
    ["Nhân sự", "Mô hình 3D", "Chức vụ", "Khu vực", "Trạng thái", "KPI", "Tương tác 3D"],
    shown.map((p) =>
      tr(
        "<b>" + esc(p.name) + "</b>",
        tag(p.species, p.species === "Chiikawa" ? "pink" : p.species === "Hachiware" ? "blue" : "amber"),
        esc(p.role),
        tag(p.dept, "violet"),
        esc(p.status),
        `<div class="kpiInline"><b>${p.kpi}%</b><span class="miniBar"><i style="width:${p.kpi}%;background:${p.kpi >= 95 ? "#10B981" : "#7047EB"}"></i></span></div>`,
        `<div class="row">${btn("Tìm 3D", "locateStaff:" + p.id, "Eye", "link")}${btn("Giao việc", "inspectStaff:" + p.id, "Navigation", "link")}</div>`,
      ),
    ),
  );
}

function renderClientRows(sold) {
  const qNorm = normalize(clientQuery);
  const el = $("#clientRows");
  if (!el) return;
  const shown = s.clients
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => !qNorm || normalize(c.name + " " + c.location).includes(qNorm));
  el.innerHTML = table(
    ["Tên đại lý", "Hạng đối tác", "Địa chỉ giao", "Đơn đã giao", "Doanh thu", "Công nợ", "Thao tác"],
    shown.map(({ c, i }) => {
      const orders = sold.filter((o) => o.client === i);
      const sum = orders.reduce((t, o) => t + total(o), 0);
      const debt = orders.reduce((t, o) => (o.paid ? t : t + total(o)), 0);
      const tier = sum >= 8000000 ? tag("Đối tác VIP", "violet") : sum >= 3000000 ? tag("Thân thiết", "green") : tag("Đối tác mới", "blue");
      return tr(
        "<b>" + esc(c.name) + "</b>",
        tier,
        esc(c.location),
        orders.length + " đơn",
        "<b>" + money(sum) + "</b>",
        debt > 0 ? tag(money(debt), "amber") : tag("0 ₫", "green"),
        `<div class="row" style="gap:10px">${btn("Đặt hàng", "create:" + i, "Plus", "link")}${i < 4 ? btn("Xem 3D", "goto:gate", "Store", "link") : ""}</div>`,
      );
    }),
  );
}

function buildDonutSvg(items, totalVal) {
  const palette = ["#7047EB", "#00B4D8", "#FF4D9D", "#10B981", "#F59E0B", "#6366F1"];
  const r = 62;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const slices = items
    .filter((it) => it.val > 0)
    .map((it, idx) => {
      const pct = totalVal ? it.val / totalVal : 0;
      const len = pct * circ;
      const dash = `${len.toFixed(2)} ${(circ - len).toFixed(2)}`;
      const seg = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${palette[idx % palette.length]}" stroke-width="24" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 80 80)"/>`;
      offset += len;
      return { ...it, color: palette[idx % palette.length], pct: Math.round(pct * 100), seg };
    });
  return `<div class="donutWrap">
    <svg class="donutSvg" viewBox="0 0 160 160" aria-label="Biểu đồ tỷ trọng doanh thu theo đại lý">
      <circle cx="80" cy="80" r="${r}" fill="none" stroke="#e4ebfa" stroke-width="24"/>
      ${slices.map((x) => x.seg).join("")}
      <text x="80" y="75" text-anchor="middle" class="donutNum">${slices.length}</text>
      <text x="80" y="93" text-anchor="middle" class="donutSub">Đại lý</text>
    </svg>
    <div class="donutLegend">
      ${slices
        .map(
          (x) =>
            `<div class="legendItem"><span class="dot" style="--dot:${x.color}"></span><span>${esc(x.name)}</span><b>${x.pct}% · ${money(x.val)}</b></div>`,
        )
        .join("") || '<small class="sub">Chưa có doanh thu phát sinh.</small>'}
    </div>
  </div>`;
}

const title = (txt, extra = "") =>
  `<div class="sheetHead"><h2>${txt}</h2>${extra}</div>`;
const simpleCard = (lbl, value, more = "") =>
  `<div class="stat"><label>${lbl}</label><strong>${value}</strong>${more}</div>`;

function other() {
  renderNav();
  const target = $("#other");
  const sold = done(s);
  if (page === "promo") {
    renderPromoShowcase(target, { s, v4Bootstrap: v4.state.bootstrap, icon });
    return;
  }
  if (page === "dashboard") {
    v4.renderDashboard(target).catch((e) => note(e.message));
    return;
  }
  if (page === "erp") {
    v4.renderErp(target).catch((e) => note(e.message));
    return;
  }
  if (page === "crm") {
    v4.renderCrm(target).catch((e) => note(e.message));
    return;
  }
  if (page === "hrm") {
    v4.renderHrm(target).catch((e) => note(e.message));
    return;
  }
  if (page === "agents") {
    v4.renderAgents(target).catch((e) => note(e.message));
    return;
  }
  if (page === "simulator") {
    v4.renderSimulator(target).catch((e) => note(e.message));
    return;
  }
  if (page === "orders") {
    const validOrders = s.orders.filter((o) => o.stage !== 7);
    const openCount = s.orders.filter((o) => o.stage < 6).length;
    if (!$("#rows")) {
      target.innerHTML =
        pageHeader(
          "Quản lý Đơn hàng",
          "Theo dõi vòng đời đơn từ tiếp nhận kinh doanh, kiểm kho, sản xuất đến giao hàng và xuất hóa đơn.",
          `<div class="row">${btn("Tạo đơn mới", "create", "Plus", "primary")}${btn("Xuất CSV", "csv", "Download")}</div>`,
        ) +
        `<div class="grid" id="orderStats"></div>` +
        `<section class="sheet"><div class="sheetHead"><div class="filters"><input type="search" id="search" aria-label="Tìm đơn hàng" placeholder="Tìm mã đơn, đại lý hoặc sản phẩm…" value="${esc(query)}"><select id="filter" aria-label="Lọc trạng thái"><option value="all">Tất cả trạng thái</option><option value="open">Chưa hoàn tất</option><option value="0">Đang chờ</option><option value="6">Đã giao</option><option value="7">Đã hủy</option></select></div>${btn("Trợ lý AI Nova", "assistant", "Sparkles", "link")}</div><div id="rows"></div></section>`;
      $("#filter").value = flt;
      $("#filter").onchange = (e) => {
        flt = e.target.value;
        orderRows();
      };
      $("#search").oninput = (e) => {
        query = e.target.value;
        orderRows();
      };
    }
    const os = $("#orderStats");
    if (os) {
      os.innerHTML =
        simpleCard("Tổng đơn hiệu lực", number(validOrders.length) + " <small>đơn</small>", tag("Không tính đơn hủy", "violet")) +
        simpleCard("Đang chờ / xử lý", number(openCount) + " <small>đơn</small>", active(s) ? tag("Đang chạy " + active(s).id, "blue") : tag("Sẵn sàng nhận lệnh", "green")) +
        simpleCard("Đã giao thành công", number(sold.length) + " <small>đơn</small>", tag("Tỷ lệ thu " + collectionRate(s) + "%", "green")) +
        simpleCard("Doanh thu lũy kế", money(revenue(s)), `<small>Công nợ: ${money(debtTotal(s))}</small>`);
    }
    orderRows();
    return;
  }
  if (page === "factory") {
    ensureExtended(s);
    const o = active(s);
    const cap = bomCapacity(s);
    const lowRawCount = rawMaterials.filter((m, i) => s.rawStock[i] < m.low).length;
    const jobs = s.orders
      .filter((v) => v.stage !== 7 && (v.stage < 5 || v.made > 0))
      .reverse();
    target.innerHTML =
      pageHeader(
        "Kho vận & Sản xuất (MRP / BOM)",
        "Quản lý tồn kho thành phẩm Khu D (thùng 24 lon/chai), định mức nguyên vật liệu Khu C và kế hoạch 3 dây chuyền.",
        `<div class="row">${lowRawCount ? btn(`Nhập tự động (${lowRawCount} NVL yếu)`, "autoRestockRaw", "Zap", "primary") : ""}${btn("Nhập nguyên liệu", "restockRaw", "PackagePlus", lowRawCount ? "secondary" : "primary")}${btn("Xem Nhà máy 3D", "gotoInterior:line", "Factory")}</div>`,
      ) +
      `<div class="mrpBanner">
        <div><b>Phân tích Năng lực MRP / BOM Khu C:</b> Tồn kho nguyên vật liệu hiện đủ sản xuất tối đa <strong>${number(cap.maxCases)} thùng</strong> (vật tư giới hạn: <b>${cap.bottleneck.name}</b>) · Tổng giá trị tồn kho Thành phẩm Khu D: <strong>${money(inventoryValue(s))}</strong>.</div>
        ${lowRawCount ? tag(`Cảnh báo ${lowRawCount} NVL dưới định mức`, "amber") : tag("Nguyên liệu an toàn", "green")}
      </div>` +
      '<div class="grid">' +
      products
        .map((p, i) => {
          const pct = Math.min(100, Math.round((s.stock[i] / 80) * 100));
          return simpleCard(
            dot(i) + " " + p.name,
            number(s.stock[i]) + " <small>thùng</small>",
            `<div class="bar" style="width:100%;height:7px;margin:6px 0"><div style="width:${pct}%;background:${p.color}"></div></div><small>${p.code} · ${money(p.price)}/thùng</small>${s.stock[i] < lowStock ? tag("Sắp hết", "amber") : tag("Sẵn hàng", "green")}`,
          );
        })
        .join("") +
      '</div><section class="sheet">' +
      title(
        "Kho Nguyên vật liệu (Khu C) & Định mức BOM",
        `<div class="row">${btn("Xem Khu C 3D", "gotoInterior:rawWarehouse", "Warehouse", "link")}${btn("Nhập thêm NVL", "restockRaw", "Plus", "secondary")}</div>`,
      ) +
      table(
        ["Mã", "Nguyên vật liệu", "Định mức / thùng", "Tồn kho Khu C", "Mức dự trữ", "Trạng thái", "Thao tác"],
        rawMaterials.map((m, i) => {
          const fill = Math.min(100, Math.round((s.rawStock[i] / (m.low * 3)) * 100));
          return tr(
            `<b>${m.code}</b>`,
            `<span class="dot" style="--dot:${m.color}"></span>${m.name}`,
            `${m.perCase} ${m.unit}`,
            `<b>${number(s.rawStock[i])}</b> ${m.unit}`,
            `<span class="miniBar" style="width:78px"><i style="width:${fill}%;background:${s.rawStock[i] < m.low ? "#f59e0b" : "#10B981"}"></i></span>`,
            s.rawStock[i] < m.low ? tag("Cần nhập thêm", "amber") : tag("Đủ sản xuất", "green"),
            btn("+ Nhập", "restockRaw:" + i, "PackagePlus", "link"),
          );
        }),
      ) +
      '</section><section class="sheet">' +
      title(
        "Kế hoạch sản xuất (3 Dây chuyền & 2 Robot 3 khớp)",
        o?.stage === 3
          ? tag("Đang sản xuất " + o.id, "violet")
          : tag("Dây chuyền sẵn sàng", "green"),
      ) +
      table(
        ["Đơn", "Sản phẩm", "Cần giao", "Đã sản xuất", "Trạng thái"],
        jobs.map((job) =>
          tr(
            btn(job.id, "detail:" + job.id, "", "link"),
            dot(job.sku) + products[job.sku].name,
            number(job.qty) + " thùng",
            number(job.made) + " thùng",
            job.stage === 0
              ? tag("Chờ kiểm kho", "amber")
              : job.stage === 3
                ? tag("Đang làm " + job.need + " thùng", "violet")
                : job.made
                  ? tag("Hoàn thành", "green")
                  : tag(stages[job.stage], "blue"),
          ),
        ),
      ) +
      '</section><section class="sheet">' +
      title("Nhật ký xuất nhập Thành phẩm (Khu D)", "<small>Khớp 100% với số lượng thùng hàng trên kệ 3D A01–D02</small>") +
      table(
        ["Thời điểm", "Tham chiếu", "Sản phẩm", "Thay đổi", "Tồn sau"],
        s.moves.map((m) =>
          tr(
            clock(m.at) + " · " + day(m.at),
            m.id,
            products[m.sku].name,
            tag(
              (m.delta >= 0 ? "+" : "") + m.delta,
              m.delta >= 0 ? "green" : "blue",
            ),
            number(m.after) + " thùng",
          ),
        ),
      ) +
      '</section><section class="sheet">' +
      title("Nhật ký Nguyên vật liệu BOM (Khu C)", "<small>Tự động trừ BOM khi Nhà máy hoàn tất lô sản xuất</small>") +
      table(
        ["Thời điểm", "Tham chiếu", "Nguyên liệu", "Biến động", "Tồn sau", "Ghi chú"],
        s.rawMoves.slice(0, 20).map((m) =>
          tr(
            clock(m.at) + " · " + day(m.at),
            m.ref,
            rawMaterials[m.mat].name,
            tag(
              (m.delta >= 0 ? "+" : "") + number(m.delta) + " " + rawMaterials[m.mat].unit,
              m.delta >= 0 ? "green" : "amber",
            ),
            number(m.after) + " " + rawMaterials[m.mat].unit,
            esc(m.note || ""),
          ),
        ),
      ) +
      "</section>";
  } else if (page === "staff") {
    const cur = active(s);
    const list = CREW_DATA.map((c) => {
      const live = scene?.getActorInfo(c.id, s, cur);
      return { kpi: live?.kpi ?? c.kpiBase, busy: live?.busy ?? false };
    });
    const avgKpi = Math.round(list.reduce((sum, x) => sum + x.kpi, 0) / list.length);
    const busyCount = list.filter((x) => x.busy).length;
    const visCount = scene?.getVisibleNpcCount() ?? 40;
    const qLabels = { low: "Mức Thấp", medium: "Mức Trung bình", high: "Full HD · Cao", ultra: "4K Sắc nét" };
    target.innerHTML =
      pageHeader(
        "Quản trị Nhân sự & KPI (40 Nhân vật 3D)",
        "Theo dõi hiệu suất 40 nhân sự tại 7 phân khu A–G và 5 tầng Tháp Trụ sở, định vị và giao việc trực tiếp bằng thuật toán A* trong mô hình 3D.",
        btn("Xem toàn khu 3D", "goto:all", "Box"),
      ) +
      '<div class="grid">' +
      simpleCard("Tổng nhân sự 3D", number(list.length) + " <small>nhân viên</small>", tag("Chiikawa · Hachiware · Usagi", "violet")) +
      simpleCard("KPI trung bình", avgKpi + "%", tag("Đạt chuẩn vận hành", "green")) +
      simpleCard("Đang xử lý đơn / việc", number(busyCount) + " <small>nhân sự</small>", cur ? tag("Đơn " + cur.id, "blue") : tag("Trực ổn định", "green")) +
      simpleCard("Hiển thị trên 3D", visCount + " <small>/ 40 NPC</small>", `<small>Chế độ: ${qLabels[quality] || "4K Sắc nét"}</small>`) +
      '</div><section class="sheet">' +
      `<div class="sheetHead"><h2>Danh sách nhân sự & KPI thực tế</h2><div class="filters"><input type="search" id="staffSearch" aria-label="Tìm nhân sự" placeholder="Tìm họ tên, chức vụ hoặc nhân vật…" value="${esc(staffQuery)}"><select id="staffZoneSelect" aria-label="Lọc khu vực nhân sự"><option value="all">Tất cả 7 khu (40 nhân sự)</option><option value="Khu A">Khu A · Tháp Trụ sở 5 Tầng</option><option value="Khu B">Khu B · Nhà máy Sản xuất</option><option value="Khu C">Khu C · Kho Nguyên liệu</option><option value="Khu D">Khu D · Kho Thành phẩm</option><option value="Khu E">Khu E · Logistics</option><option value="Khu F">Khu F · Sinh hoạt & Căn tin</option><option value="Khu G">Khu G · Cổng & Bãi xe</option></select></div></div><div id="staffRows"></div></section>`;
    $("#staffZoneSelect").value = staffZone;
    $("#staffZoneSelect").onchange = (e) => {
      staffZone = e.target.value;
      renderStaffRows();
    };
    $("#staffSearch").oninput = (e) => {
      staffQuery = e.target.value;
      renderStaffRows();
    };
    renderStaffRows();
  } else if (page === "clients") {
    const rev = revenue(s);
    const debt = debtTotal(s);
    target.innerHTML =
      pageHeader(
        "Quản lý Đại lý & Công nợ",
        "Hồ sơ hệ thống phân phối, xếp hạng đối tác, theo dõi công nợ và kết nối trực tiếp cửa hàng trên đại lộ 3D.",
        btn("Thêm đại lý mới", "client", "Plus", "primary"),
      ) +
      '<div class="grid">' +
      simpleCard("Hệ thống Đại lý", number(s.clients.length) + " <small>đối tác</small>", tag("Khu vực Cần Thơ", "violet")) +
      simpleCard("Doanh thu từ Đại lý", money(rev), tag(sold.length + " chuyến giao", "green")) +
      simpleCard("Công nợ phải thu", money(debt), debt > 0 ? tag("Cần theo dõi thu", "amber") : tag("Đã thanh toán đủ", "green")) +
      simpleCard("Tỷ lệ thu hồi vốn", collectionRate(s) + "%", tag("Sức khỏe dòng tiền", "blue")) +
      '</div><section class="sheet">' +
      `<div class="sheetHead"><h2>Danh sách Đại lý phân phối</h2><div class="filters"><input type="search" id="clientSearch" aria-label="Tìm đại lý" placeholder="Tìm tên đại lý hoặc địa chỉ…" value="${esc(clientQuery)}"></div></div><div id="clientRows"></div></section>` +
      debtTable(sold);
    $("#clientSearch").oninput = (e) => {
      clientQuery = e.target.value;
      renderClientRows(sold);
    };
    renderClientRows(sold);
  } else if (page === "reports") {
    ensureExtended(s);
    const rev = revenue(s);
    const pending = debtTotal(s);
    const rate = collectionRate(s);
    const unpaidCount = sold.filter((o) => !o.paid).length;
    const syncedSet = new Set((s.syncLogs || []).filter((l) => l.ok).map((l) => l.orderId));
    const unsyncedCount = sold.filter((o) => !syncedSet.has(o.id)).length;
    const clientRevItems = s.clients.map((c, i) => ({
      name: c.name,
      val: sold.filter((o) => o.client === i).reduce((t, o) => t + total(o), 0),
    }));
    target.innerHTML =
      pageHeader(
        "Báo cáo Quản trị (BI) & Hội nhập ERP ↔ n8n",
        "Tổng hợp doanh thu, dòng tiền, tỷ trọng hương vị/đại lý và đối soát dữ liệu tự động qua Webhook n8n.",
        `<div class="row">${btn("Sơ đồ Hội nhập", "architecture", "Workflow", "secondary")}${btn("Tải n8n Workflow", "downloadN8nWorkflow", "Download", "secondary")}${btn("In Báo cáo (PDF)", "printReport", "FileText", "secondary")}${btn("Xuất CSV", "csv", "Download", "primary")}</div>`,
      ) +
      '<div class="grid">' +
      simpleCard("Tổng doanh thu", money(rev), tag(sold.length + " đơn đã giao", "violet")) +
      simpleCard("Tiền đã thu thực tế", money(rev - pending), tag("Đạt " + rate + "%", "green")) +
      simpleCard("Công nợ phải thu", money(pending), unpaidCount ? tag(unpaidCount + " đơn chưa thu", "amber") : tag("Không có nợ quá hạn", "green")) +
      simpleCard(
        "Sản lượng & Tồn kho",
        number(sold.reduce((t, o) => t + o.qty, 0)) + " <small>thùng bán</small>",
        `<small>Giá trị tồn: ${money(inventoryValue(s))}</small>`,
      ) +
      '</div><div class="biGrid"><section class="sheet inset"><h2 style="margin-bottom:18px">Doanh thu & Sản lượng theo 4 Hương vị</h2>' +
      products
        .map((p, i) => {
          const listP = sold.filter((o) => o.sku === i);
          const val = listP.reduce((t, o) => t + total(o), 0);
          const cases = listP.reduce((t, o) => t + o.qty, 0);
          return `<div class="line"><b>${dot(i)} ${p.name}</b><span><b>${money(val)}</b> · ${number(cases)} thùng (${rev ? Math.round((val / rev) * 100) : 0}%)</span></div><div class="bar"><div style="background:${p.color};width:${rev ? (val / rev) * 100 : 0}%"></div></div>`;
        })
        .join("") +
      '</section><section class="sheet inset"><h2 style="margin-bottom:16px">Tỷ trọng Doanh thu theo Đại lý</h2>' +
      buildDonutSvg(clientRevItems, rev) +
      "</section></div>" +
      debtTable(sold) +
      '<section class="sheet">' +
      title(
        "Cổng Hội nhập Doanh nghiệp ERP ↔ n8n",
        `<div class="row">${tag((s.syncLogs?.length || 0) + " lượt đối soát", "violet")}${unsyncedCount ? btn(`Đối soát nhanh (${unsyncedCount} đơn)`, "batchSync", "CheckCheck", "primary") : tag("Đã đối soát đủ 100%", "green")}</div>`,
      ) +
      `<div class="inset" style="padding-top:0;padding-bottom:14px"><div class="soft" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><span><b>Kênh Webhook cục bộ:</b> <code>POST /api/n8n → http://127.0.0.1:5678/webhook/novapop-giao-hang</code></span><small>${document.documentElement.dataset.local ? "Chế độ Local Server · Sẵn sàng gửi trực tiếp" : "Chế độ Tệp độc lập · Hỗ trợ tải novapop_n8n_workflow.json & đối soát mô phỏng"}</small></div></div>` +
      table(
        ["Thời điểm", "Mã đơn", "Kênh tích hợp", "Giá trị đơn", "Kết quả đối soát"],
        (s.syncLogs || []).map((l) =>
          tr(
            clock(l.at) + " · " + day(l.at),
            btn(l.orderId, "detail:" + l.orderId, "", "link"),
            tag(l.mode === "n8n" ? "Webhook n8n :5678" : "Đối soát ERP chuẩn", l.mode === "n8n" ? "violet" : "blue"),
            "<b>" + money(l.amount) + "</b>",
            tag(l.summary || (l.ok ? "Thành công" : "Chưa kết nối"), l.ok ? "green" : "amber"),
          ),
        ),
      ) +
      "</section>";
  }
}

function debtTable(orders) {
  return (
    '<section class="sheet">' +
    title("Đơn chưa thu tiền (Quản lý Công nợ)") +
    table(
      ["Đơn", "Đại lý", "Ngày giao", "Còn phải thu", "Thao tác"],
      orders
        .filter((o) => !o.paid)
        .reverse()
        .map((o) =>
          tr(
            btn(o.id, "detail:" + o.id, "", "link"),
            "<b>" + esc(s.clients[o.client].name) + "</b>",
            day(o.delivered),
            "<b>" + money(total(o)) + "</b>",
            `<div class="row" style="gap:10px">${btn("Thu tiền ngay", "quickPay:" + o.id, "Wallet", "link")}${btn("In phiếu", "invoice:" + o.id, "FileText", "link")}</div>`,
          ),
        ),
    ) +
    "</section>"
  );
}

function create(draft = {}) {
  modal(
    "Tạo đơn hàng",
    `<form class="form">
 <label>Đại lý<select name="client" required>${draft.client === -1 ? '<option value="">Chọn đại lý</option>' : ""}${options(
   s.clients.map((c) => c.name + " · " + c.location),
   draft.client ?? 0,
 )}</select></label>
 <label>Sản phẩm<select name="sku">${options(
   products.map((p) => p.name + " · " + money(p.price) + "/thùng"),
   draft.sku ?? 0,
 )}</select></label>
 <label>Số thùng<input required name="qty" type="number" step="1" min="1" max="9999" value="${draft.qty ?? 12}"></label>
 <div class="soft" id="estimate"></div>
 <div class="alert"></div><div class="row">${btn("Đóng", "close")}<button class="primary">${icon("Check")} Lưu đơn</button></div>
 </form>`,
  );
  const form = $("#dlg form");
  function calculate() {
    const i = +form.elements.sku.value;
    const n = +form.elements.qty.value;
    $("#estimate").innerHTML =
      Number.isInteger(n) && n > 0 && n < 10000
        ? `<div class="line"><span>Thành tiền</span><b>${money(n * products[i].price)}</b></div><div class="sub">Kho có ${s.stock[i]} thùng. ${n > s.stock[i] ? `Dự kiến sản xuất thêm ${n - s.stock[i]} thùng.` : "Hiện đủ hàng."} Kiểm tra lại khi xử lý.</div>`
        : "Nhập từ 1 đến 9.999 thùng.";
  }
  form.oninput = calculate;
  calculate();
  submit((f) => {
    const o = addOrder(s, +f.get("client"), +f.get("sku"), +f.get("qty"));
    save();
    refresh();
    detail(o.id);
  });
}

function invoiceModal(id) {
  const o = s.orders.find((v) => v.id === id);
  if (!o) return;
  const p = products[o.sku];
  const c = s.clients[o.client];
  const gross = total(o);
  const net = Math.round(gross / 1.08);
  const vat = gross - net;
  modal(
    "Phiếu Xuất Kho & Hóa đơn · " + o.id,
    `<div class="form invoiceDoc">
      <div class="invHead">
        <div>
          <strong style="font-size:15px;color:var(--p)">CÔNG TY CỔ PHẦN NƯỚC GIẢI KHÁT NOVAPOP</strong><br>
          <small>Khu Công nghiệp Thông minh NovaPop · Cần Thơ · MST: 1801502026</small>
        </div>
        <div style="text-align:right">
          ${o.paid ? tag("ĐÃ THANH TOÁN", "green") : tag("CÔNG NỢ PHẢI THU", "amber")}<br>
          <small>Ngày: ${day(o.delivered || o.created)}</small>
        </div>
      </div>
      <div class="soft">
        <b>Đơn vị mua hàng:</b> Đại lý ${esc(c.name)}<br>
        <b>Địa chỉ giao nhận:</b> ${esc(c.location)}<br>
        <b>Mã vận đơn / Chứng từ:</b> ${o.id} · Xe giao: 65C-150.26
      </div>
      <div>
        ${item("Sản phẩm", `${dot(o.sku)} ${p.name} (${p.code})`)}
        ${item("Quy cách & Số lượng", `${number(o.qty)} thùng (24 lon/thùng)`)}
        ${item("Đơn giá (đã gồm VAT)", money(p.price))}
        ${item("Tiền hàng trước thuế", money(net))}
        ${item("Thuế GTGT (8%)", money(vat))}
        ${item("TỔNG CỘNG THANH TOÁN", `<span style="color:var(--p);font-size:16px">${money(gross)}</span>`)}
      </div>
      <div class="signGrid">
        <div><b>Người lập phiếu</b><small>Trần Thu Thảo</small></div>
        <div><b>Thủ kho xuất</b><small>Đỗ Mỹ Linh</small></div>
        <div><b>Đại diện Đại lý</b><small>${esc(c.name)}</small></div>
      </div>
      <div class="row noPrint">
        ${btn("In / Lưu PDF", "printNow", "FileText", "primary")}
        ${btn("Đóng", "close")}
      </div>
    </div>`,
  );
}

function detail(id) {
  const o = s.orders.find((v) => v.id === id);
  if (!o) return;
  const p = products[o.sku];
  const c = s.clients[o.client];
  const pct = o.stage === 6 ? 100 : o.stage === 7 ? 0 : Math.round((o.stage / 6) * 100);
  let extra =
    o.stage === 0 && active(s)
      ? '<p class="sub">Đơn ' +
        active(s).id +
        " đang được xử lý. Bạn có thể bắt đầu đơn này sau khi chuyến trước kết thúc.</p>"
      : "";
  if (o.stage === 6)
    extra = `<p>${o.paid ? tag("Đã thanh toán", "green") : tag("Chưa thu tiền", "amber")}</p>`;
  modal(
    "Chi tiết Đơn " + id,
    `<div class="form"><div class="line">${statusInfo(o)}<small>${day(o.created)} · ${clock(o.created)}</small></div>
 <div class="bar" style="margin:0;height:7px"><div style="width:${pct}%;background:linear-gradient(90deg,#7047EB,#00D9FF)"></div></div>
 <div class="soft"><b>Đại lý ${esc(c.name)}</b><br>${esc(c.location)}</div>
 <div>${item("Sản phẩm", dot(o.sku) + " " + p.name)}${item("Số lượng", number(o.qty) + " thùng")}${item("Đơn giá", money(p.price))}${item("Thành tiền", money(total(o)))}${o.stage !== 7 ? item(o.stage <= 3 ? "Sản xuất dự kiến" : "Đã sản xuất", number(o.need ?? shortage(s, o)) + " thùng") : ""}</div>${extra}
 <div class="row">${o.stage === 0 ? btn("Hủy đơn", "cancel:" + id, "", "danger") + (active(s) ? btn("Xem tiến độ", "goto:all", "Box", "primary") : btn("Bắt đầu xử lý", "start:" + id, "Play", "primary")) : o.stage < 6 ? btn("Xem tiến độ 3D", "goto:all", "Box", "primary") : o.stage === 6 && !o.paid ? btn("Xác nhận đã thu tiền", "pay:" + id, "Wallet", "primary") + btn("In phiếu / Hóa đơn", "invoice:" + id, "FileText", "secondary") : btn("In phiếu / Hóa đơn", "invoice:" + id, "FileText", "primary") + btn("Đóng", "close")}</div>
 ${o.stage === 6 ? `<div class="row">${btn("Tải JSON cho n8n", "json:" + id, "Download", "secondary")}${btn("Đối soát mô phỏng", "mockHook:" + id, "CheckCheck", "secondary")}</div>` + (document.documentElement.dataset.local ? btn("Gửi sang n8n cục bộ (:5678)", "webhook:" + id, "Workflow") : "") + '<small id="hookNote" role="status">Chỉ gửi dữ liệu đơn hàng, không gửi thông tin cá nhân đại lý.</small>' : ""}</div>`,
  );
}

function assistant({ floating = false, autoAsk = "", silentReply = false } = {}) {
  modal(
    "Trợ lý AI Điều hành Nova",
    `<div class="row">${tag("AI cục bộ · Naive Bayes + ERP", "violet")}<small>Tra cứu thời gian thực & điều phối 1 chạm</small></div>
 <div id="chat"></div><div class="chips">${["Báo cáo tổng quan CEO", "Cần sản xuất thêm bao nhiêu?", "Kiểm tra tồn kho", "Kiểm tra nguyên liệu BOM", "Ai đang phụ trách đơn hàng?", "Mùa hạ nên sản xuất gì?", "Công nợ", "Đặt 50 thùng cam cho Tây Đô"].map((q) => `<button class="chip" data-ask="${q}">${q}</button>`).join("")}</div>
 <form id="ask" class="row"><input aria-label="Hỏi Nova" placeholder="Nhập câu hỏi quản trị hoặc yêu cầu tạo đơn…" maxlength="200" autocomplete="off" required><button class="primary" aria-label="Gửi">${icon("Send")}</button></form>`,
    { floating },
  );
  const log = $("#chat");
  function show() {
    log.innerHTML =
      '<div class="bubble">Xin chào! Mình là <b>Trợ lý AI Nova</b>. Mình có thể lập báo cáo điều hành CEO, kiểm tra tồn kho thành phẩm & BOM nguyên liệu, công nợ đại lý và soạn đơn hàng nhanh.</div>' +
      messages
        .map(
          (m, i) =>
            `<div class="bubble me">${esc(m.q)}</div><div class="bubble">${esc(m.text)}<div class="row" style="margin-top:8px;gap:10px;flex-wrap:wrap">${
              m.draft
                ? btn("Mở đơn nháp & Lưu", "draft:" + i, "ClipboardList", "link")
                : m.action
                  ? btn(m.action.label, m.action.act, "ArrowUpRight", "link")
                  : ""
            }<button type="button" class="voiceMiniBtn" data-do="speakMsg:${i}" title="Nghe lại câu trả lời bằng Giọng AI">${icon("Volume2", 14)} Nghe lại</button></div></div>`,
        )
        .join("");
    log.scrollTop = log.scrollHeight;
  }
  function send(q, speakNow = true) {
    if (!q.trim()) return;
    const reply = ask(s, q);
    messages.push({ q, ...reply });
    if (messages.length > 15) messages.shift();
    show();
    if (speakNow) voice.speak(reply.text);
    const inp = $("#ask input");
    if (inp) inp.value = "";
  }
  show();
  if (autoAsk) {
    const last = messages.at(-1);
    if (!last || last.q !== autoAsk) send(autoAsk, !silentReply);
  }
  dlg
    .querySelectorAll("[data-ask]")
    .forEach((b) => (b.onclick = () => send(b.dataset.ask)));
  $("#ask").onsubmit = (e) => {
    e.preventDefault();
    send($("#ask input").value);
  };
  if (!floating) $("#ask input").focus();
}

function download(name, text, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2500);
}

function csv() {
  const quote = (x) => {
    const t = String(x);
    return (
      '"' + (/^[\s]*[=+@-]/.test(t) ? "'" : "") + t.replaceAll('"', '""') + '"'
    );
  };
  const rows = [
    [
      "Mã đơn",
      "Ngày tạo",
      "Đại lý",
      "Sản phẩm",
      "Số thùng",
      "Giá trị đơn (đ)",
      "Trạng thái",
      "Doanh thu (đ)",
      "Đã thu (đ)",
    ],
    ...s.orders.map((o) => [
      o.id,
      day(o.created),
      s.clients[o.client].name,
      products[o.sku].name,
      o.qty,
      total(o),
      stages[o.stage],
      o.stage === 6 ? total(o) : 0,
      o.stage === 6 && o.paid ? total(o) : 0,
    ]),
  ];
  download(
    "NovaPop_don_hang.csv",
    "\uFEFF" + rows.map((row) => row.map(quote).join(";")).join("\r\n"),
    "text/csv;charset=utf-8",
  );
}

// === TƯƠNG TÁC TRỰC TIẾP V2: NHÂN VIÊN, MÁY MÓC, KHO HÀNG, XE TẢI ===
function inspectActor(actorId) {
  const cur = active(s);
  const info = scene?.getActorInfo(actorId, s, cur) || {
    id: actorId,
    name: CREW_DATA[actorId]?.name || "Nhân viên",
    role: CREW_DATA[actorId]?.role || "",
    dept: CREW_DATA[actorId]?.dept || "",
    room: CREW_DATA[actorId]?.room || "office",
    job: CREW_DATA[actorId]?.job || "",
    status: "Đang làm việc",
    task: CREW_DATA[actorId]?.job || "",
    progress: 65,
    kpi: CREW_DATA[actorId]?.kpiBase || 92,
    busy: false,
  };
  voice.speak(`Nhân sự ${info.name}, chức vụ ${info.role}, hiện ${info.status.toLowerCase()}.`);

  modal(
    esc(info.name),
    `<div class="form">
      <div class="line">
        ${tag(info.dept, "violet")}
        ${tag(info.status, info.busy ? "pink" : "green")}
      </div>
      <div class="soft">
        <b>${esc(info.role)}</b><br>
        ${esc(info.job)}
      </div>
      <div>
        ${item("Công việc hiện tại", esc(info.task))}
      </div>
      <div class="kpiRow">
        <div class="kpiBox">
          <small>Tiến độ nhiệm vụ</small>
          <strong>${info.progress}%</strong>
          <div class="bar" style="margin:6px 0 0;height:7px"><div style="width:${info.progress}%;background:linear-gradient(90deg,#7C3AED,#00D9FF)"></div></div>
        </div>
        <div class="kpiBox">
          <small>Chỉ số KPI thực tế</small>
          <strong>${info.kpi}%</strong>
          <div class="bar" style="margin:6px 0 0;height:7px"><div style="width:${info.kpi}%;background:#10B981"></div></div>
        </div>
      </div>
      <div>
        <small style="display:block;margin-bottom:8px;font-weight:650;color:var(--text)">Giao nhiệm vụ trực tiếp (nhân viên di chuyển bằng A*):</small>
        <div class="taskGrid">
          ${Object.entries(ASSIGNABLE_TASKS)
            .map(([k, t]) => btn(t.label, `assign:${info.id}:${k}`, "Navigation", "secondary"))
            .join("")}
        </div>
      </div>
      <div class="row">
        ${btn("Theo dõi nhân vật", `followActor:${info.id}`, "Eye", "primary")}
        ${btn("Xem phòng ban", `goto:${info.room === "factory" ? "line" : info.room}`, "Focus", "secondary")}
      </div>
    </div>`,
  );
}

function inspectMachine() {
  const cur = active(s);
  const manualOn = scene?.isManualLine() || false;
  const totalMade = s.orders.reduce((a, o) => a + o.made, 0);
  const inProd = cur?.stage === 3;
  const pct = inProd ? Math.min(100, Math.round((cur.elapsed / duration[3]) * 100)) : manualOn ? 100 : 0;
  const stateTag = inProd
    ? s.paused
      ? tag("Đang tạm dừng", "amber")
      : tag("Đang sản xuất " + cur.id, "violet")
    : manualOn
      ? tag("Đang chạy kiểm tra", "blue")
      : tag("Sẵn sàng vận hành", "green");

  modal(
    "Dây chuyền sản xuất NovaPop",
    `<div class="form">
      <div class="line">${stateTag}<small>Chiết rót & đóng nắp tự động</small></div>
      <div class="kpiRow">
        <div class="kpiBox"><small>Công suất mô phỏng</small><strong>240 lon/phút</strong><small>~10 thùng / phút</small></div>
        <div class="kpiBox"><small>Tổng đã sản xuất</small><strong>${number(totalMade)} thùng</strong><small>${inProd ? `Lô hiện tại: +${cur.need} thùng ${products[cur.sku].name}` : "Khớp dữ liệu sổ kho"}</small></div>
      </div>
      <div>
        <div class="line"><span>Tiến độ lô hiện tại</span><b>${pct}%</b></div>
        <div class="bar"><div style="width:${pct}%;background:linear-gradient(90deg,#7C3AED,#00D9FF)"></div></div>
      </div>
      <div class="row">
        ${
          inProd
            ? btn(s.paused ? "Tiếp tục sản xuất" : "Tạm dừng dây chuyền", "pause", s.paused ? "Play" : "Pause", "primary")
            : btn(manualOn ? "Dừng chạy thử" : "Bắt đầu chạy kiểm tra", "toggleLine", manualOn ? "Pause" : "Play", "primary")
        }
        ${btn("Mở trang Kho & SX", "page:factory", "Factory", "secondary")}
      </div>
    </div>`,
  );
}

function inspectWarehouse() {
  const totalStock = s.stock.reduce((a, b) => a + b, 0);
  const recentMoves = s.moves.slice(0, 5);
  modal(
    "Kho hàng thành phẩm NovaPop",
    `<div class="form">
      <div class="line">${tag("Tổng tồn: " + number(totalStock) + " thùng", "blue")}<small>Đồng bộ 3D trên kệ kho</small></div>
      <div>
        ${products
          .map(
            (p, i) =>
              `<div class="line divide"><span>${dot(i)} ${p.name} (${p.code})</span><b>${number(s.stock[i])} thùng ${s.stock[i] < lowStock ? "· Sắp hết" : ""}</b></div>`,
          )
          .join("")}
      </div>
      <div>
        <small style="display:block;margin-bottom:6px;font-weight:700;color:var(--text)">Lịch sử nhập xuất gần nhất</small>
        ${table(
          ["Tham chiếu", "Sản phẩm", "Biến động", "Tồn sau"],
          recentMoves.map((m) =>
            tr(
              m.id,
              products[m.sku].name,
              tag((m.delta >= 0 ? "+" : "") + m.delta, m.delta >= 0 ? "green" : "blue"),
              m.after,
            ),
          ),
        )}
      </div>
      <div class="row">
        ${btn("Xem chi tiết Kho & SX", "page:factory", "Warehouse", "primary")}
        ${btn("Đóng", "close")}
      </div>
    </div>`,
  );
}

function inspectTruck() {
  const cur = active(s);
  const lastDone = done(s).at(-1);
  const targetOrder = cur || lastDone;
  const client = targetOrder ? s.clients[targetOrder.client] : null;
  const truckState = scene?.getTruckStatus(cur) || "Đang đỗ tại bãi xuất hàng";

  modal(
    "Xe tải giao hàng NovaPop",
    `<div class="form">
      <div class="line">${tag(truckState, cur?.stage === 5 ? "violet" : "green")}<small>Biển số 65C-150.26</small></div>
      <div class="soft">
        <b>Tài xế: Nguyễn Văn Minh</b><br>
        Bộ phận Kho vận & Giao hàng nhanh NovaPop
      </div>
      <div>
        ${item("Đơn hàng", targetOrder ? `${targetOrder.id} (${products[targetOrder.sku].name} · ${targetOrder.qty} thùng)` : "Chưa có chuyến")}
        ${item("Đại lý nhận", client ? esc(client.name) : "—")}
        ${item("Địa điểm giao", client ? esc(client.location) : "—")}
        ${item("Trạng thái vận chuyển", truckState)}
      </div>
      <div class="row">
        ${btn("Theo dõi xe tải", "followTruck", "Eye", "primary")}
        ${btn("Đóng", "close")}
      </div>
    </div>`,
  );
}

function inspectRawWarehouse() {
  ensureExtended(s);
  modal(
    "Kho Nguyên vật liệu (Khu C) & Định mức BOM",
    `<div class="form">
      <div class="line">${tag("Khu C · Cấp đầu vào Nhà máy B", "amber")}<small>Tự động trừ BOM khi sản xuất</small></div>
      <div>
        ${rawMaterials
          .map(
            (m, i) =>
              `<div class="line divide"><span><span class="dot" style="--dot:${m.color}"></span> ${m.name} (${m.perCase} ${m.unit}/thùng)</span><b>${number(s.rawStock[i])} ${m.unit}${s.rawStock[i] < m.low ? " · Sắp hết" : ""}</b></div>`,
          )
          .join("")}
      </div>
      <div class="row">
        ${btn("Nhập nguyên liệu NCC", "restockRaw", "PackagePlus", "primary")}
        ${btn("Xem chi tiết Kho & SX", "page:factory", "Warehouse", "secondary")}
      </div>
    </div>`,
  );
}

function openRestockRawModal(defaultIndex = 0) {
  ensureExtended(s);
  const selIdx = Number.isInteger(defaultIndex) && rawMaterials[defaultIndex] ? defaultIndex : 0;
  modal(
    "Nhập Kho Nguyên vật liệu (Khu C)",
    `<form class="form">
      <label>Loại nguyên vật liệu<select name="mat">${options(
        rawMaterials.map((m, i) => `${m.name} (hiện có ${number(s.rawStock[i])} ${m.unit})`),
        selIdx,
      )}</select></label>
      <label>Số lượng nhập thêm<input required name="qty" type="number" step="any" min="1" max="500000" value="1200"></label>
      <label>Nhà cung cấp<input required name="supplier" maxlength="60" value="Công ty Bao bì & Nguyên liệu Miền Tây"></label>
      <div class="alert"></div>
      <div class="row">${btn("Đóng", "close")}<button class="primary">${icon("Check")} Xác nhận nhập kho</button></div>
    </form>`,
  );
  submit((f) => {
    const idx = +f.get("mat");
    const qty = +f.get("qty");
    restockRaw(s, idx, qty, f.get("supplier"));
    dlg.close();
    refresh();
    note(`Đã nhập +${number(qty)} ${rawMaterials[idx].unit} ${rawMaterials[idx].name} vào Khu C`);
  });
}

const NOVAPOP_N8N_WORKFLOW = {
  name: "NovaPop V3.0 - Hội nhập Đơn hàng ERP ↔ Kế toán & Thông báo tự động",
  nodes: [
    {
      parameters: { httpMethod: "POST", path: "novapop-giao-hang", responseMode: "responseNode", options: {} },
      id: "novapop-webhook-trigger",
      name: "Webhook Nhận đơn NovaPop",
      type: "n8n-nodes-base.webhook",
      typeVersion: 2,
      position: [220, 300],
      webhookId: "novapop-giao-hang",
    },
    {
      parameters: {
        jsCode:
          "const body = $input.first().json.body || $input.first().json;\nif (!body.id || !/^NP-\\d{4,10}$/.test(body.id) || !body.product || !Number.isInteger(body.quantity) || body.quantity <= 0) {\n  throw new Error('Dữ liệu đơn hàng NovaPop không hợp lệ');\n}\nreturn [{ json: { id: body.id, event: body.event || 'order.delivered', product: body.product, quantity: body.quantity, amount: body.amount, paid: Boolean(body.paid), statusText: body.paid ? 'Đã thu tiền' : 'Ghi nhận công nợ phải thu', deliveredAt: body.deliveredAt || new Date().toISOString(), processedAt: new Date().toISOString(), received: true } }];",
      },
      id: "novapop-validate-code",
      name: "Chuẩn hóa & Kiểm tra Chứng từ ERP",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [470, 300],
    },
    {
      parameters: { conditions: { boolean: [{ value1: "={{ $json.paid }}", value2: true }] } },
      id: "novapop-branch-paid",
      name: "Phân nhánh Đã thu / Công nợ",
      type: "n8n-nodes-base.if",
      typeVersion: 2,
      position: [730, 300],
    },
    {
      parameters: {
        jsCode:
          "const o = $input.first().json;\nreturn [{ json: { ...o, accountingLedger: 'TK 111/112 - Doanh thu đã thu ngay', summary: `Đã ghi sổ doanh thu ${o.id} (${o.amount} đ)` } }];",
      },
      id: "novapop-paid-ledger",
      name: "Hạch toán Doanh thu Đã thu",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [990, 200],
    },
    {
      parameters: {
        jsCode:
          "const o = $input.first().json;\nreturn [{ json: { ...o, accountingLedger: 'TK 131 - Công nợ phải thu Đại lý', summary: `Đã lập phiếu theo dõi công nợ ${o.id} (${o.amount} đ)` } }];",
      },
      id: "novapop-debt-ledger",
      name: "Lập phiếu Công nợ Đại lý",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [990, 410],
    },
    {
      parameters: {
        respondWith: "json",
        responseBody:
          "={{ { ok: true, received: true, id: $json.id, ledger: $json.accountingLedger, summary: $json.summary, syncedAt: $json.processedAt } }}",
        options: { responseCode: 200 },
      },
      id: "novapop-respond-webhook",
      name: "Phản hồi Xác nhận về NovaPop 3D",
      type: "n8n-nodes-base.respondToWebhook",
      typeVersion: 1.1,
      position: [1260, 300],
    },
  ],
  connections: {
    "Webhook Nhận đơn NovaPop": { main: [[{ node: "Chuẩn hóa & Kiểm tra Chứng từ ERP", type: "main", index: 0 }]] },
    "Chuẩn hóa & Kiểm tra Chứng từ ERP": { main: [[{ node: "Phân nhánh Đã thu / Công nợ", type: "main", index: 0 }]] },
    "Phân nhánh Đã thu / Công nợ": {
      main: [
        [{ node: "Hạch toán Doanh thu Đã thu", type: "main", index: 0 }],
        [{ node: "Lập phiếu Công nợ Đại lý", type: "main", index: 0 }],
      ],
    },
    "Hạch toán Doanh thu Đã thu": { main: [[{ node: "Phản hồi Xác nhận về NovaPop 3D", type: "main", index: 0 }]] },
    "Lập phiếu Công nợ Đại lý": { main: [[{ node: "Phản hồi Xác nhận về NovaPop 3D", type: "main", index: 0 }]] },
  },
  active: true,
  settings: { executionOrder: "v1" },
};

function openArchitectureModal({ floating = false } = {}) {
  ensureExtended(s);
  const cur = active(s);
  const stg = cur?.stage || 0;
  const cap = bomCapacity(s);
  const totalStock = s.stock.reduce((a, b) => a + b, 0);
  const syncCount = s.syncLogs?.length || 0;
  const nodeCls = (targetStage) =>
    stg === targetStage ? "archNode active" : stg > targetStage ? "archNode done" : "archNode";

  modal(
    "Kiến trúc Hội nhập Doanh nghiệp ERP ↔ 3D ↔ AI ↔ n8n",
    `<div class="archWrap">
      <div class="line">
        ${cur ? tag(`Đang chạy luồng thật: ${cur.id} · ${stages[cur.stage]}`, "violet") : tag("Hệ thống hội nhập 6 phân hệ sẵn sàng", "green")}
        <small>Đồng bộ thời gian thực 1 chiều chuẩn sạch · Không ghi trùng doanh thu · Không xuất âm kho</small>
      </div>
      <div class="archCanvas">
        <svg class="archSvg" viewBox="0 0 820 310" role="img" aria-label="Sơ đồ Kiến trúc Hội nhập ERP NovaPop">
          <!-- Đường nối chính giữa 6 phân hệ ERP -->
          <path class="archWire" d="M 190 78 L 245 78 M 425 78 L 480 78 M 660 78 L 710 78 L 710 175 L 660 175 M 480 175 L 425 175 M 245 175 L 190 175"/>
          <path class="archFlow" d="M 190 78 L 245 78"/>
          <path class="archFlow violet" d="M 425 78 L 480 78"/>
          <path class="archFlow pink" d="M 660 78 L 710 78 L 710 175 L 660 175"/>
          <path class="archFlow" d="M 480 175 L 425 175"/>
          <path class="archFlow green" d="M 245 175 L 190 175"/>
          <!-- Kết nối xuống lớp 3D WebGL & Trợ lý AI Nova -->
          <path class="archWire" d="M 335 124 L 335 232 M 570 218 L 570 264 L 495 264 M 105 218 L 105 264 L 180 264"/>
          <path class="archFlow violet" d="M 335 124 L 335 232"/>
          <path class="archFlow green" d="M 105 218 L 105 264 L 180 264"/>

          <!-- 1. Kinh doanh & Đại lý -->
          <g class="${nodeCls(1)}">
            <rect x="20" y="34" width="170" height="88" rx="14"/>
            <text x="34" y="56" class="archTag">01 · KHU A (TẦNG 1)</text>
            <text x="34" y="77" class="archTitle">Kinh doanh & Đại lý</text>
            <text x="34" y="96" class="archSub">Tiếp nhận đơn · 4 Đại lý</text>
            <text x="34" y="111" class="archSub">Khách hàng: ${s.clients.length} đối tác</text>
          </g>
          <!-- 2. Kho TP Khu D & BOM Khu C -->
          <g class="${nodeCls(2)}">
            <rect x="245" y="34" width="180" height="88" rx="14"/>
            <text x="259" y="56" class="archTag">02 · KHU C & KHU D</text>
            <text x="259" y="77" class="archTitle">Kiểm kho & MRP / BOM</text>
            <text x="259" y="96" class="archSub">Tồn kho: ${number(totalStock)} thùng</text>
            <text x="259" y="111" class="archSub">BOM Khu C: ${number(cap.maxCases)} th tối đa</text>
          </g>
          <!-- 3. Nhà máy 3 Dây chuyền Khu B -->
          <g class="${nodeCls(3)}">
            <rect x="480" y="34" width="180" height="88" rx="14"/>
            <text x="494" y="56" class="archTag">03 · KHU B · SMART FACTORY</text>
            <text x="494" y="77" class="archTitle">Sản xuất & Tự trừ BOM</text>
            <text x="494" y="96" class="archSub">3 Dây chuyền · 2 Robot</text>
            <text x="494" y="111" class="archSub">Chỉ làm đúng phần thiếu</text>
          </g>

          <!-- 4. Xuất kho & Xe nâng Khu D -->
          <g class="${nodeCls(4)}">
            <rect x="480" y="132" width="180" height="88" rx="14"/>
            <text x="494" y="154" class="archTag">04 · KHU D · DOCK 01–03</text>
            <text x="494" y="175" class="archTitle">Xuất kho & 2 Xe nâng</text>
            <text x="494" y="194" class="archSub">Kệ A01–D02 đồng bộ thật</text>
            <text x="494" y="209" class="archSub">Chặn tuyệt đối xuất âm kho</text>
          </g>
          <!-- 5. Logistics & Đội Xe tải Khu E -->
          <g class="${nodeCls(5)}">
            <rect x="245" y="132" width="180" height="88" rx="14"/>
            <text x="259" y="154" class="archTag">05 · KHU E · LOGISTICS</text>
            <text x="259" y="175" class="archTitle">Giao hàng & 4 Xe tải</text>
            <text x="259" y="194" class="archSub">Cổng xe tải riêng biệt</text>
            <text x="259" y="209" class="archSub">Giao tới cửa hàng mặt tiền</text>
          </g>
          <!-- 6. Kế toán Công nợ & Webhook n8n -->
          <g class="${stg === 6 || !cur ? "archNode done" : "archNode"}">
            <rect x="20" y="132" width="170" height="88" rx="14"/>
            <text x="34" y="154" class="archTag">06 · KẾ TOÁN & N8N :5678</text>
            <text x="34" y="175" class="archTitle">Doanh thu & Webhook</text>
            <text x="34" y="194" class="archSub">DT: ${money(revenue(s))}</text>
            <text x="34" y="209" class="archSub">Đối soát n8n: ${syncCount} lượt</text>
          </g>

          <!-- Lớp nền Hợp nhất: Digital Twin 3D WebGL + Trợ lý AI Nova + Giọng AI -->
          <g class="archNode active">
            <rect x="180" y="232" width="315" height="62" rx="14"/>
            <text x="196" y="254" class="archTag">DIGITAL TWIN 3D + TRỢ LÝ AI NOVA</text>
            <text x="196" y="274" class="archTitle">40 Nhân sự A* · 5 Tầng HQ · 8 Kịch bản Họp · Giọng AI</text>
          </g>
          <!-- Cổng Import Workflow n8n -->
          <g class="archNode done">
            <rect x="520" y="232" width="278" height="62" rx="14"/>
            <text x="536" y="254" class="archTag">WEBHOOK JSON CHUẨN N8N</text>
            <text x="536" y="274" class="archTitle">POST /webhook/novapop-giao-hang</text>
          </g>
        </svg>
      </div>
      <div class="archMeta">
        <div class="kpiBox"><small>Đơn hàng hoàn tất</small><strong>${done(s).length} đơn</strong></div>
        <div class="kpiBox"><small>Tỷ lệ thu hồi vốn</small><strong>${collectionRate(s)}%</strong></div>
        <div class="kpiBox"><small>Giá trị tồn kho Khu D</small><strong>${money(inventoryValue(s))}</strong></div>
        <div class="kpiBox"><small>Điểm nghẽn BOM Khu C</small><strong>${esc(cap.bottleneck?.name || "An toàn")}</strong></div>
      </div>
      <div class="soft">
        <b>Tệp Workflow n8n mẫu đi kèm:</b> <code>novapop_n8n_workflow.json</code> (nằm sẵn trong thư mục <code>NovaPop-AI</code>). Mở n8n tại <code>http://localhost:5678</code> → chọn <b>Import from File</b> → kích hoạt <b>Active</b> để nhận tự động mọi đơn hàng đã giao từ NovaPop!
      </div>
      <div class="row">
        ${btn("Tải novapop_n8n_workflow.json", "downloadN8nWorkflow", "Download", "primary")}
        ${btn("Chạy thử luồng đơn hàng 3D", "presDemoOrder", "Zap", "secondary")}
        ${btn("Mở Báo cáo BI & n8n", "page:reports", "ChartNoAxesCombined", "secondary")}
      </div>
    </div>`,
    { wide: true, floating },
  );
}

function inspectDepartment(zoneCode, label) {
  const crewInZone = CREW_DATA.filter((c) => c.dept.includes(`Khu ${zoneCode}`));
  const boot = v4.state.bootstrap;
  const openTasks = (boot?.orders || []).filter((o) => o.stage < 6);
  const heat = boot?.dashboard?.zoneHeatmap?.[zoneCode] ?? 68;
  modal(
    label || `Phân khu ${zoneCode}`,
    `<div class="form">
      <div class="line">${tag(`Phân khu ${zoneCode}`, "violet")}${tag(`Mức hoạt động: ${heat}%`, heat >= 80 ? "pink" : "green")}</div>
      <div class="soft"><b>Tổng nhân sự phụ trách khu vực:</b> ${crewInZone.length} người · <b>Đơn hàng đang điều phối:</b> ${openTasks.length} đơn</div>
      <div>
        ${crewInZone
          .slice(0, 8)
          .map((c) => item(`${esc(c.name)} (${esc(c.role)})`, btn("Xem hồ sơ", `inspectStaff:${c.id}`, "Eye", "link")))
          .join("") || '<p class="sub">Khu vực vận hành tự động.</p>'}
      </div>
      <div class="row">
        ${btn("Mở Executive Dashboard", "page:dashboard", "LayoutDashboard", "primary")}
        ${btn("Mở ERP 15 Phân hệ", "page:erp", "Database", "secondary")}
      </div>
    </div>`,
  );
}

function populateCmdTargets() {
  const sel = $("#cmdTargetSelect");
  if (!sel || sel.options.length > 0) return;
  const groupOpts = [
    `<option value="auto">Tự động chọn nhóm phù hợp</option>`,
    ...Object.entries(NPC_GROUPS).map(([k, g]) => `<option value="${k}">${esc(g.label)}</option>`),
  ].join("");
  const actorOpts = CREW_DATA.map(
    (c) => `<option value="actor:${c.id}">${esc(c.name)} · ${esc(c.role)}</option>`,
  ).join("");
  sel.innerHTML = `<optgroup label="Chọn theo Phòng ban / Tập thể">${groupOpts}</optgroup><optgroup label="Chọn đích danh 1 trong 40 NPC">${actorOpts}</optgroup>`;
}

function setPointCommandMode(on) {
  cmdUi.pointMode = !!on;
  scene?.setPointCommandMode?.(cmdUi.pointMode);
  syncSceneButtons();
  if (cmdUi.pointMode) {
    note("Chế độ Chỉ điểm 3D ĐANG BẬT: Hãy bấm chuột vào bất kỳ vị trí nào trên mô hình 3D để điều NPC chạy tới!");
  }
}

function toggleCmdDeck(force = null) {
  const next = force === null ? !cmdUi.open : Boolean(force);
  if (next) {
    if (meetUi.active) closeMeeting(false);
    if (pres.active) stopPresentation(false);
    if (moodUi.open) toggleMoodDeck(false);
    populateCmdTargets();
  } else {
    setPointCommandMode(false);
  }
  cmdUi.open = next;
  const deck = $("#npcCommandDeck");
  if (deck) deck.hidden = !cmdUi.open;
  syncSceneButtons();
}

function toggleMoodDeck(force = null) {
  const next = force === null ? !moodUi.open : Boolean(force);
  if (next) {
    if (meetUi.active) closeMeeting(false);
    if (pres.active) stopPresentation(false);
    if (cmdUi.open) toggleCmdDeck(false);
  }
  moodUi.open = next;
  const deck = $("#moodDeck");
  if (deck) deck.hidden = !moodUi.open;
  updateMoodDeckLive();
  syncSceneButtons();
}

function runEmotionScenario(key) {
  const sc = EMOTION_SCENARIOS[key];
  if (!sc || !scene?.triggerEmotionScenario) return;
  if (meetUi.active) closeMeeting(false);
  if (pres.active) stopPresentation(false);
  navigate("home");
  // Mở mái để nhìn trọn 40 NPC bên trong văn phòng, nhà máy, kho hàng & ngoài trời cùng biểu cảm!
  scene.setRoofsHidden(true);
  scene.setLabelsVisible(true);
  scene.triggerEmotionScenario(key);
  moodUi.activeKey = key;
  if (!moodUi.open) toggleMoodDeck(true);
  updateMoodDeckLive();
  syncSceneButtons();
  voice.speak(sc.voice);
  note(`Đã bật kịch bản cảm xúc: ${sc.short}`);
}

function resetEmotionScenario(announce = true) {
  scene?.clearEmotionScenario?.();
  moodUi.activeKey = null;
  updateMoodDeckLive();
  syncSceneButtons();
  if (announce) note("Đã đưa toàn bộ 40 NPC về trạng thái làm việc bình thường");
}

function updateMoodDeckLive() {
  const st = scene?.getEmotionStatus?.() || { active: false };
  moodUi.activeKey = st.active ? st.key : null;
  const bar = $("#moodBar");
  const badge = $("#moodBadge");
  const badgeTxt = $("#moodBadgeText");
  const titleEl = $("#moodTitle");
  const descEl = $("#moodLiveDesc");
  document.querySelectorAll(".moodBtn[data-mood]").forEach((btnEl) => {
    btnEl.classList.toggle("active", st.active && btnEl.dataset.mood === st.key);
  });
  if (!st.active) {
    if (bar) bar.style.width = "0%";
    if (badge) badge.style.background = "";
    if (badgeTxt) badgeTxt.textContent = "7 Biểu cảm 3D";
    if (titleEl) titleEl.textContent = "KỊCH BẢN CẢM XÚC 40 NPC 3D (CHIIKAWA · HACHIWARE · USAGI)";
    if (descEl) {
      descEl.textContent =
        "— Chọn 1 trong 6 kịch bản tập thể để xem 40 nhân vật nhảy ăn mừng, chạy KPI, đổ mồ hôi, mời NovaPop hoặc chào Sếp!";
    }
    return;
  }
  if (bar) bar.style.width = `${100 - (st.progressPct || 0)}%`;
  if (badge) badge.style.background = st.accent || "";
  if (badgeTxt) badgeTxt.textContent = `${st.short} · ${st.remainingSec}s`;
  if (titleEl) titleEl.textContent = st.title;
  if (descEl) descEl.textContent = `— ${st.desc}`;
}

function updateCmdDeckLive() {
  const st = scene?.getCommandStatus?.();
  const bar = $("#cmdBar");
  const badge = $("#cmdStatusBadge");
  const txt = $("#cmdStatusText");
  const desc = $("#cmdLiveDesc");
  if (!st || !st.active) {
    if (bar) bar.style.width = "0%";
    if (badge) badge.classList.remove("active");
    if (txt) txt.textContent = cmdUi.pointMode ? "Đang chờ bấm Chỉ điểm 3D..." : "Sẵn sàng phát lệnh";
    return;
  }
  if (bar) bar.style.width = Math.min(100, st.progress) + "%";
  if (badge) badge.classList.add("active");
  if (txt) txt.textContent = `Đã tới: ${st.arrived}/${st.total} NPC · ${st.progress}%`;
  if (desc) desc.textContent = `— ${st.label} (${st.targetLabel} · +${st.kpiBonus}% KPI · còn ${st.remainingSec}s)`;
}

async function executeNpcCommand({
  commandKey = "overtime_factory",
  rawText = "",
  targetKey = "auto",
  actorIds = null,
  targetLabel = "",
  point = null,
  source = "web",
  issuedBy = "",
  persist = true,
} = {}) {
  if (page !== "home") navigate("home", false);
  if (pres.active) stopPresentation(false);

  const preset = NPC_COMMAND_PRESETS[commandKey] || NPC_COMMAND_PRESETS.overtime_factory;
  let finalIds = Array.isArray(actorIds) && actorIds.length ? actorIds : null;
  let finalLabel = targetLabel;

  if (!finalIds) {
    const chosenTarget = targetKey && targetKey !== "auto" ? targetKey : preset.defaultGroup || "all";
    finalIds = resolveGroupActorIds(chosenTarget);
    if (!finalLabel) {
      if (chosenTarget.startsWith("actor:")) {
        const p = CREW_DATA.find((c) => c.id === finalIds[0]);
        finalLabel = p ? `${p.name} (${p.role})` : "1 nhân sự";
      } else {
        finalLabel = NPC_GROUPS[chosenTarget]?.label || `${finalIds.length} nhân sự`;
      }
    }
  }

  const labelText = point
    ? `Điều động tới điểm chỉ định (${point.x.toFixed(0)}m, ${point.z.toFixed(0)}m)`
    : rawText || preset.label;

  // 1. Trường hợp lệnh Họp khẩn -> kích hoạt luôn hệ thống Phòng họp Tầng 2!
  if (!point && preset.triggerMeeting) {
    toggleCmdDeck(false);
    openMeeting(finalIds.length >= 25 ? "allHands" : "executive");
  } else if (scene) {
    if (meetUi.active) closeMeeting(false);
    if (!point && preset.turnOnFactoryLine) {
      scene.setManualLine(true);
    }
    const res = scene.commandActors(finalIds, {
      commandKey: point ? "point3d" : commandKey,
      label: labelText,
      targetLabel: finalLabel,
      getSpot: point ? null : preset.getSpot,
      point,
      action: point ? "inspect" : preset.action,
      durationMs: point ? 42000 : preset.durationMs,
      kpiBonus: point ? 2 : preset.kpiBonus,
    });
    if (!point && preset.view) {
      zone = preset.view;
      scene.view(preset.view);
      scene.setRoofsHidden(!!preset.openRoofs);
      controls();
    }
    if (res.count === 0) {
      note("Không có nhân sự khả dụng (nhân sự đã chọn có thể đang nghỉ phép HRM).");
      return;
    }
  }

  const sourceTag =
    source === "zalo" ? "Zalo Bot" : source === "voice" ? "Giọng nói" : source === "point3d" ? "Chỉ điểm 3D" : "Web 3D";
  const record = {
    at: new Date().toLocaleTimeString("vi-VN"),
    source: sourceTag,
    issuedBy: issuedBy || v4.state.user?.full_name || "Tổng Giám đốc Lê Hải Anh",
    commandText: labelText,
    targetLabel: `${finalLabel} (${finalIds.length} NPC)`,
  };
  cmdUi.localHistory.unshift(record);
  if (cmdUi.localHistory.length > 30) cmdUi.localHistory.pop();

  updateCmdDeckLive();
  const speechLine =
    source === "zalo"
      ? `Nhận lệnh từ xa qua Zalo: ${labelText} cho ${finalLabel}.`
      : point
        ? `Đã chỉ điểm trên mô hình 3 D. ${finalLabel} đang di chuyển tới vị trí chỉ định.`
        : preset.voice || `Đã phát lệnh ${labelText} cho ${finalLabel}.`;
  voice.speak(speechLine, { chime: "success" });
  note(`[${sourceTag}] ${labelText} → ${finalLabel} (${finalIds.length} NPC)`);

  // Lưu vào SQLite (bảng npc_commands + ai_tasks + notifications) khi chạy server cục bộ
  if (persist && document.documentElement.dataset.local) {
    fetch("/api/npc-commands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        source,
        issuedBy: record.issuedBy,
        commandKey: point ? "point3d" : commandKey,
        commandText: labelText,
        targetLabel: finalLabel,
        actorIds: finalIds,
        targetX: point?.x ?? null,
        targetZ: point?.z ?? null,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.command?.id && d.command.id > cmdUi.lastCmdId) {
          cmdUi.lastCmdId = d.command.id;
        }
      })
      .catch(() => {});
  }
}

function startVoiceNpcCommand() {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) {
    note("Trình duyệt hiện tại chưa hỗ trợ Micro Web Speech API (khuyên dùng Chrome hoặc Edge). Bạn có thể gõ câu lệnh tiếng Việt trực tiếp!");
    return;
  }
  if (cmdUi.listening && cmdUi.speechRec) {
    try { cmdUi.speechRec.stop(); } catch {}
    cmdUi.listening = false;
    syncSceneButtons();
    return;
  }
  const rec = new Rec();
  rec.lang = "vi-VN";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  cmdUi.speechRec = rec;
  cmdUi.listening = true;
  syncSceneButtons();
  note("Đang nghe giọng nói tiếng Việt… Hãy nói lệnh (VD: 'Cho cả công ty đi ăn trưa' hoặc 'Tăng ca nhà máy')!");

  rec.onresult = (ev) => {
    const spoken = ev.results?.[0]?.[0]?.transcript || "";
    cmdUi.listening = false;
    syncSceneButtons();
    if (!spoken.trim()) return;
    const inp = $("#cmdNaturalInput");
    if (inp) inp.value = spoken;
    const targetSel = $("#cmdTargetSelect")?.value || "auto";
    const parsed = parseNaturalNpcCommand(spoken, targetSel);
    executeNpcCommand({
      commandKey: parsed.commandKey,
      rawText: spoken,
      targetKey: parsed.targetKey,
      actorIds: parsed.actorIds,
      targetLabel: parsed.targetLabel,
      source: "voice",
    });
  };
  rec.onerror = (ev) => {
    cmdUi.listening = false;
    syncSceneButtons();
    note(`Chưa nhận diện được giọng nói (${ev.error || "micro"}). Hãy kiểm tra quyền Micro hoặc gõ lệnh trực tiếp.`);
  };
  rec.onend = () => {
    cmdUi.listening = false;
    syncSceneButtons();
  };
  try {
    rec.start();
  } catch {
    cmdUi.listening = false;
    syncSceneButtons();
  }
}

async function openCmdHistoryModal() {
  let rows = cmdUi.localHistory;
  if (document.documentElement.dataset.local) {
    try {
      const res = await fetch("/api/npc-commands?limit=25", { credentials: "same-origin" });
      const data = await res.json();
      if (data?.ok && Array.isArray(data.items) && data.items.length) {
        rows = data.items.map((r) => ({
          at: r.created_at,
          source: r.source === "zalo" ? "Zalo Bot" : r.source === "voice" ? "Giọng nói" : r.source === "point3d" ? "Chỉ điểm 3D" : "Web 3D",
          issuedBy: r.issued_by,
          commandText: r.command_text,
          targetLabel: `${r.target_label} (${(r.actorIds || []).length} NPC)`,
        }));
      }
    } catch {}
  }
  modal(
    "Nhật ký Mệnh lệnh Ra lệnh NPC 3D (Web · Micro · Chỉ điểm 3D · Zalo)",
    `<div class="form">
      <div class="soft">Mọi mệnh lệnh phát từ Web, Giọng nói Micro, Chỉ điểm trên 3D hoặc từ xa qua <b>Zalo Bot Nova AI</b> (<code>/lenh ...</code>) đều được lưu đồng bộ vào CSDL SQLite!</div>
      ${table(
        ["Thời điểm", "Kênh", "Người phát lệnh", "Mệnh lệnh", "Đối tượng"],
        rows.map((r) => tr(esc(r.at), tag(r.source, r.source === "Zalo Bot" ? "violet" : r.source === "Giọng nói" ? "pink" : "blue"), esc(r.issuedBy), "<b>" + esc(r.commandText) + "</b>", esc(r.targetLabel))),
      )}
      <div class="row">${btn("Đóng", "close", "", "primary")}</div>
    </div>`,
    { wide: true },
  );
}

// Đồng bộ lệnh từ xa từ Zalo Bot Nova AI (polling nhẹ 2.5s một lần khi chạy máy chủ cục bộ)
async function initRemoteCommandSync() {
  if (!document.documentElement.dataset.local) return;
  try {
    const init = await fetch("/api/npc-commands?limit=1", { credentials: "same-origin" }).then((r) => r.json());
    cmdUi.lastCmdId = Number(init?.latestId || 0);
  } catch {}

  setInterval(async () => {
    if (!scene || document.hidden) return;
    try {
      const res = await fetch(`/api/npc-commands?sinceId=${cmdUi.lastCmdId}`, { credentials: "same-origin" }).then((r) => r.json());
      if (!res?.ok || !Array.isArray(res.items) || !res.items.length) return;
      for (const item of res.items) {
        if (item.id <= cmdUi.lastCmdId) continue;
        cmdUi.lastCmdId = item.id;
        // Chỉ tự chạy các lệnh phát từ xa (như Zalo Bot) để tránh lặp lại lệnh vừa bấm tại tab này
        if (item.source === "zalo") {
          executeNpcCommand({
            commandKey: item.command_key,
            rawText: item.command_text,
            actorIds: item.actorIds,
            targetLabel: item.target_label,
            point: item.target_x != null && item.target_z != null ? { x: item.target_x, z: item.target_z } : null,
            source: "zalo",
            issuedBy: item.issued_by,
            persist: false,
          });
        }
      }
    } catch {}
  }, 2500);
}

function handleScenePick(picked) {
  if (!picked) return;
  if (picked.pickType === "groundPoint") {
    const selVal = $("#cmdTargetSelect")?.value || "auto";
    const targetKey = selVal === "auto" ? "sales" : selVal;
    const ids = resolveGroupActorIds(targetKey);
    const lbl = targetKey.startsWith("actor:")
      ? CREW_DATA.find((c) => c.id === ids[0])?.name || "1 nhân sự"
      : NPC_GROUPS[targetKey]?.label || `${ids.length} nhân sự`;
    setPointCommandMode(false);
    executeNpcCommand({
      commandKey: "point3d",
      actorIds: ids,
      targetLabel: lbl,
      point: { x: picked.x, z: picked.z },
      source: "point3d",
    });
    return;
  }
  if (picked.pickType === "actor") inspectActor(picked.actorId);
  else if (picked.pickType === "department") inspectDepartment(picked.zoneCode, picked.label);
  else if (picked.pickType === "machine") inspectMachine();
  else if (picked.pickType === "warehouse") inspectWarehouse();
  else if (picked.pickType === "rawWarehouse") inspectRawWarehouse();
  else if (picked.pickType === "truck") inspectTruck();
  else if (picked.pickType === "heli") action("heliPatrol");
  else if (picked.pickType === "meeting") {
    if (!meetUi.active) openMeeting("allHands");
    else zoneTo("meeting");
  }
}

function settings() {
  const vList = voice.getVoices();
  const curUri = voice.getVoiceURI();
  const curRate = voice.getRate();
  const curTone = voice.getTone?.() || "maleMc";
  const toneOpts = Object.entries(VOICE_TONES)
    .map(([k, t]) => `<option value="${k}" ${curTone === k ? "selected" : ""}>${esc(t.label)}</option>`)
    .join("");
  const voiceOpts = [
    `<option value="" ${!curUri ? "selected" : ""}>Tự động chọn giọng NAM AI Tiếng Việt tốt nhất (${esc(voice.getActiveVoiceName())})</option>`,
    ...vList.slice(0, 28).map((v) => {
      const isVi = rankVietnameseVoice(v) >= 60;
      return `<option value="${esc(v.voiceURI)}" ${curUri === v.voiceURI ? "selected" : ""}>${isVi ? "[Tiếng Việt] " : ""}${esc(v.name)} (${esc(v.lang)})</option>`;
    }),
  ].join("");
  const rateOpts = [
    [0.9, "0.90× · Chậm rãi, rõ từng chữ"],
    [0.98, "0.98× · Đĩnh đạc, trầm ấm"],
    [1.04, "1.04× · Chuẩn MC Nam (Mặc định)"],
    [1.12, "1.12× · Năng động"],
    [1.25, "1.25× · Nhanh gọn"],
  ]
    .map(
      ([val, lbl]) =>
        `<option value="${val}" ${Math.abs(curRate - val) < 0.04 ? "selected" : ""}>${lbl}</option>`,
    )
    .join("");

  modal(
    "NovaPop V4.0 Enterprise Ultimate · Cài đặt Giọng Nam AI",
    `<div class="form">
 <div class="soft"><b>Văn phòng AI 3D quản lý Công ty Cổ phần Nước giải khát NovaPop (V4.0 Enterprise Ultimate)</b><br>Khu công nghiệp thông minh 120m × 90m (10.800 m²) · 7 phân khu (A–G) · Tháp Trụ sở 5 tầng · 40 nhân sự 3D · SQLite 22 bảng<br>Sinh viên thực hiện: <b>Lê Hải Anh · Bùi Duy Khánh</b> (CNTT 18-03)</div>
 <div class="voiceSettings">
   <h3>${icon("Volume2", 18)} Cài đặt Giọng Nam Lồng tiếng AI (Tiếng Việt)</h3>
   <div class="row" style="gap:16px">
     <label class="voiceCheck"><input type="checkbox" id="vEnableChk" ${voice.isEnabled() ? "checked" : ""}> Bật giọng Nam AI</label>
     <label class="voiceCheck"><input type="checkbox" id="vChimeChk" ${voice.isChime() ? "checked" : ""}> Chuông thông báo nhẹ</label>
   </div>
   <label>Chọn Tone giọng AI<select id="vToneSel">${toneOpts}</select></label>
   <label>Chọn giọng đọc trên máy (mở bằng Microsoft Edge có giọng Nam AI Nam Minh cực chuẩn)<select id="vVoiceSel">${voiceOpts}</select></label>
   <div class="row">
     <label class="flex">Tốc độ đọc<select id="vRateSel">${rateOpts}</select></label>
     <div style="align-self:flex-end">${btn("Nghe thử giọng Nam AI", "testVoice", "Volume2", "primary")}</div>
   </div>
 </div>
 <p class="sub">Toàn bộ dữ liệu lưu cục bộ an toàn — hỗ trợ sao lưu/khôi phục JSON & xuất CSV không phụ thuộc Internet.</p>
 <div class="row">${btn("Sao lưu ERP (.json)", "exportBackup", "Download", "primary")}${btn("Khôi phục (.json)", "importBackup", "Upload", "secondary")}</div>
 <div class="row">${btn("Xuất đơn hàng CSV", "csv", "FileDown", "secondary")}${btn("Khôi phục dữ liệu mẫu", "reset", "RotateCcw", "danger")}</div></div>`,
  );

  $("#vEnableChk")?.addEventListener("change", (e) => {
    voice.setEnabled(e.target.checked);
    syncVoiceButtons();
  });
  $("#vChimeChk")?.addEventListener("change", (e) => {
    voice.setChime(e.target.checked);
  });
  $("#vToneSel")?.addEventListener("change", (e) => {
    voice.setTone?.(e.target.value);
    const rSel = $("#vRateSel");
    if (rSel) {
      const targetR = voice.getRate();
      let best = rSel.options[0]?.value;
      let diff = 99;
      for (const opt of rSel.options) {
        const d = Math.abs(Number(opt.value) - targetR);
        if (d < diff) { diff = d; best = opt.value; }
      }
      if (best) rSel.value = best;
    }
    voice.speak("Xin chào quý thầy cô và các bạn. Đây là giọng nam A I của hệ thống Văn phòng 3 D NovaPop phiên bản 4.0.", { force: true, chime: "soft" });
  });
  $("#vVoiceSel")?.addEventListener("change", (e) => {
    voice.setVoiceURI(e.target.value);
    voice.speak("Xin chào! Đây là giọng nam A I của hệ thống Văn phòng 3 D NovaPop.", { force: true });
  });
  $("#vRateSel")?.addEventListener("change", (e) => {
    voice.setRate(Number(e.target.value));
    voice.speak("Đã cập nhật tốc độ đọc giọng nam A I.", { force: true });
  });
}

function zoneTo(k, speakZone = true) {
  if (pres.active) stopPresentation(false);
  zone = k;
  scene?.view(k);
  controls();
  if (speakZone && ZONE_VOICE_SCRIPTS[k]) {
    voice.speak(ZONE_VOICE_SCRIPTS[k]);
  }
}

const ZOOM_SLIDER_MIN_PCT = 20;
const ZOOM_SLIDER_MAX_PCT = 5000;
const sliderToZoomPct = (val) =>
  Math.round(ZOOM_SLIDER_MIN_PCT * Math.pow(ZOOM_SLIDER_MAX_PCT / ZOOM_SLIDER_MIN_PCT, Math.max(0, Math.min(1000, Number(val))) / 1000));
const zoomPctToSlider = (pct) => {
  const c = Math.max(ZOOM_SLIDER_MIN_PCT, Math.min(ZOOM_SLIDER_MAX_PCT, Number(pct) || 100));
  return Math.round((1000 * Math.log(c / ZOOM_SLIDER_MIN_PCT)) / Math.log(ZOOM_SLIDER_MAX_PCT / ZOOM_SLIDER_MIN_PCT));
};

let zoomDragging = false;

function syncFullscreenButtons() {
  const stageWide = $("#stage")?.classList.contains("wide") || false;
  const docFull = Boolean(document.fullscreenElement);
  const activeFull = stageWide || docFull;
  const fBtn = $("#full");
  if (fBtn) {
    fBtn.classList.toggle("active", stageWide);
    fBtn.innerHTML = `${icon(stageWide ? "Minimize2" : "Maximize2", 16)}<span id="fullStageText">${stageWide ? "Thoát toàn màn" : "Toàn màn hình"}</span>`;
    fBtn.title = stageWide ? "Thoát chế độ Toàn màn hình (Phím Esc hoặc F)" : "Mở Toàn màn hình 100% (Phím F)";
  }
  const fZoom = $("#btnFullZoom");
  if (fZoom) {
    fZoom.classList.toggle("sel", stageWide);
    fZoom.innerHTML = icon(stageWide ? "Minimize2" : "Maximize2", 16);
    fZoom.title = stageWide ? "Thoát Toàn màn hình (Esc)" : "Mở Toàn màn hình 100% (Phím F)";
  }
  const topBtn = $("#btnFullTop");
  if (topBtn) {
    topBtn.classList.toggle("active", activeFull);
    topBtn.innerHTML = `${icon(activeFull ? "Minimize2" : "Maximize2", 16)}<span>${activeFull ? "Thu gọn" : "Full"}</span>`;
    topBtn.title = activeFull ? "Thoát Toàn màn hình (Phím F hoặc Esc)" : "Xem Toàn màn hình (Phím F)";
  }
}

function wide(forceState = null, { useBrowserFullscreen = true } = {}) {
  const st = $("#stage");
  if (!st) return;
  const next = forceState === null ? !st.classList.contains("wide") : Boolean(forceState);
  st.classList.toggle("wide", next);
  document.body.classList.toggle("stage-wide", next);
  if (useBrowserFullscreen) {
    if (next && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!next && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }
  syncFullscreenButtons();
  setTimeout(() => scene?.resize(), 60);
  setTimeout(() => scene?.resize(), 220);
  note(
    next
      ? "Chế độ Toàn màn hình 100% · Kéo thanh trượt phóng to tới 5000%, bấm phím H ẩn hết nút, Esc thoát"
      : "Đã thoát chế độ Toàn màn hình",
  );
}

function toggleAppFullscreen() {
  if (page === "home") {
    wide();
    return;
  }
  if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
    if (!sidebarCollapsed) {
      sidebarCollapsed = true;
      applySidebarState();
    }
    note("Đã mở Full màn hình toàn ứng dụng · Nhấn F hoặc Esc để thoát");
  } else if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
    note("Đã thoát chế độ Toàn màn hình");
  }
  setTimeout(syncFullscreenButtons, 80);
}

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && $("#stage")?.classList.contains("wide")) {
    $("#stage").classList.remove("wide");
    document.body.classList.remove("stage-wide");
    setTimeout(() => scene?.resize(), 60);
  }
  syncFullscreenButtons();
});

function payload(o) {
  return {
    event: "order.delivered",
    id: o.id,
    product: products[o.sku].name,
    quantity: o.qty,
    amount: total(o),
    paid: o.paid,
    deliveredAt: new Date(o.delivered).toISOString(),
  };
}

async function sendLocal(o) {
  const msg = $("#hookNote");
  const sendBtn = $('#dlg [data-do^="webhook:"]');
  if (!msg || !sendBtn || o.stage !== 6 || !document.documentElement.dataset.local)
    return;
  sendBtn.disabled = true;
  msg.textContent = "Đang chờ n8n xác nhận…";
  try {
    const r = await fetch("/api/n8n", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload(o)),
    });
    const answer = await r.json();
    if (!r.ok || !answer.ok)
      throw Error(answer.error || "Chưa nhận được xác nhận.");
    logIntegration(s, {
      orderId: o.id,
      mode: "n8n",
      ok: true,
      amount: total(o),
      summary: "n8n đã đối soát thành công",
    });
    save();
    msg.textContent = "n8n đã đối soát đơn " + o.id + " và lưu Nhật ký hội nhập.";
  } catch (error) {
    logIntegration(s, {
      orderId: o.id,
      mode: "n8n",
      ok: false,
      amount: total(o),
      summary: "Chưa kết nối cổng 5678",
    });
    save();
    msg.textContent = error.message;
    sendBtn.disabled = false;
  }
}

function action(code) {
  const parts = code.split(":");
  const act = parts[0];
  const arg = parts[1];
  const arg2 = parts[2];
  const o = s.orders.find((v) => v.id === arg);

  switch (act) {
    case "close":
      dlg.close();
      break;
    case "page":
      dlg.close();
      navigate(arg, true);
      break;
    case "toggleVoice": {
      if (voice.isEnabled() && voice.isSpeaking()) {
        voice.stop();
        voice.setEnabled(false);
        note("Đã tắt giọng lồng tiếng AI");
      } else {
        const next = !voice.isEnabled();
        voice.setEnabled(next);
        if (next) {
          voice.speak("Đã bật giọng lồng tiếng AI NovaPop. Mời bạn nhấn vào các mục menu hoặc khu vực 3D để nghe thuyết minh.", { chime: "soft" });
          note("Đã bật Giọng lồng tiếng AI Tiếng Việt");
        } else {
          note("Đã tắt giọng lồng tiếng AI");
        }
      }
      syncVoiceButtons();
      break;
    }
    case "testVoice":
      voice.speak(
        "Xin chào quý thầy cô và các bạn. Chào mừng đến với Văn phòng A I 3 D quản lý Công ty Cổ phần Nước giải khát NovaPop phiên bản 4.0.",
        { force: true, chime: "soft" },
      );
      break;
    case "speakMsg": {
      const msg = messages[Number(arg)];
      if (msg?.text) voice.speak(msg.text, { force: true });
      break;
    }
    case "goto":
      dlg.close();
      navigate("home");
      zoneTo(arg);
      break;
    case "gotoInterior":
      dlg.close();
      navigate("home");
      zoneTo(arg);
      if (scene) {
        scene.setRoofsHidden(true);
        syncSceneButtons();
      }
      break;
    case "create":
      create({ client: arg == null ? 0 : Number(arg) });
      break;
    case "createSku":
      create({ client: 0, sku: arg == null ? 0 : Number(arg), qty: 24 });
      break;
    case "playTvc":
      voice.speak(TVC_VOICE_SCRIPT, { force: true, chime: "success" });
      note("Đang phát TVC Quảng cáo thương hiệu NovaPop bằng Giọng Nam AI!");
      break;
    case "toggleCmdDeckJump":
      navigate("home", false);
      toggleCmdDeck(true);
      break;
    case "client":
      modal(
        "Thêm đại lý",
        `<form class="form"><label>Tên đại lý<input name="name" required maxlength="56" placeholder="Ví dụ An Phát"></label><label>Địa chỉ giao hàng<input name="location" required maxlength="100" placeholder="Quận, thành phố"></label><div class="alert"></div><button class="primary">Lưu đại lý</button></form>`,
      );
      submit((f) => {
        addClient(s, f.get("name"), f.get("location"));
        dlg.close();
        refresh();
        note("Đã thêm đại lý");
      });
      break;
    case "cancel":
      modal(
        "Hủy đơn " + arg + "?",
        `<div class="form"><p>Đơn bị hủy sẽ được giữ lại trong lịch sử.</p><div class="row">${btn("Quay lại", "detail:" + arg)}${btn("Xác nhận hủy", "stop:" + arg, "", "danger")}</div></div>`,
      );
      break;
    case "stop":
      cancel(s, o);
      dlg.close();
      refresh();
      note("Đã hủy đơn " + arg);
      break;
    case "start":
      start(s, o);
      dlg.close();
      save();
      openTruckDeliveryView(true);
      note(`Đang xử lý #${o.id} — Camera đang bám theo xe tải giao hàng 65C-150.26`);
      break;
    case "detail":
      detail(arg);
      break;
    case "pay":
      if (o.stage === 6 && !o.paid) {
        o.paid = true;
        dlg.close();
        refresh();
        note("Đã thu " + money(total(o)) + " · " + arg);
      }
      break;
    case "quickPay":
      if (o?.stage === 6 && !o.paid) {
        o.paid = true;
        refresh();
        note("Đã ghi nhận thu tiền đơn " + arg + " · " + money(total(o)));
      }
      break;
    case "invoice":
      invoiceModal(arg);
      break;
    case "printNow":
      window.print();
      break;
    case "printReport":
      window.print();
      break;
    case "batchSync": {
      const synced = batchSyncDelivered(s);
      refresh();
      note(
        synced
          ? `Đã đối soát hàng loạt thành công ${synced} đơn hàng đã giao vào Nhật ký Hội nhập!`
          : "Tất cả đơn đã giao đều đã được đối soát trước đó.",
      );
      break;
    }
    case "autoRestockRaw": {
      const cnt = restockAllLowRaw(s);
      refresh();
      note(
        cnt
          ? `Đã nhập bổ sung tự động ${cnt} nhóm nguyên vật liệu sắp hết vào Kho Khu C!`
          : "Tất cả nguyên vật liệu tại Khu C đều đang ở mức an toàn.",
      );
      break;
    }
    case "exportBackup":
      download(
        `NovaPop_ERP_Backup_${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(s, null, 2),
        "application/json",
      );
      note("Đã tải tệp sao lưu toàn bộ dữ liệu ERP (.json)");
      break;
    case "importBackup": {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = "application/json,.json";
      inp.onchange = async () => {
        const file = inp.files?.[0];
        if (!file) return;
        try {
          const parsed = validateBackup(JSON.parse(await file.text()));
          s = parsed;
          dlg.close();
          save();
          $("#other").innerHTML = "";
          refresh();
          note("Đã khôi phục thành công toàn bộ dữ liệu từ " + file.name);
        } catch (err) {
          note("Không thể khôi phục: " + (err.message || "Tệp không hợp lệ"));
        }
      };
      inp.click();
      break;
    }
    case "csv":
      csv();
      break;
    case "json":
      if (o?.stage === 6) {
        download(
          arg + ".json",
          JSON.stringify(payload(o), null, 2),
          "application/json",
        );
      }
      break;
    case "webhook":
      sendLocal(o);
      break;
    case "mockHook":
      if (o?.stage === 6) {
        const statusTxt = o.paid
          ? "Đã đối soát doanh thu & thu tiền"
          : "Đã đối soát · Theo dõi công nợ";
        logIntegration(s, {
          orderId: o.id,
          mode: "mock",
          ok: true,
          amount: total(o),
          summary: statusTxt,
        });
        save();
        const msg = $("#hookNote");
        if (msg) msg.textContent = `Đối soát mô phỏng hoàn tất cho ${o.id} (${statusTxt}). Xem tại Báo cáo.`;
        note(`Đã ghi nhận đối soát ${o.id} vào Nhật ký Hội nhập`);
      }
      break;
    case "restockRaw":
      openRestockRawModal(arg != null ? Number(arg) : 0);
      break;
    case "locateStaff": {
      const id = Number(arg);
      const person = CREW_DATA.find((c) => c.id === id);
      dlg.close();
      navigate("home");
      if (scene && person) {
        if ((person.y ?? 0) > 7.0) {
          // Nhân sự Tầng 3–5 trong Tháp kính: đóng mái để giữ nguyên kết cấu 3 tầng trên xuyên kính!
          scene.setRoofsHidden(false);
          scene.setFloorFilter("all");
        } else {
          if (!person.outdoor) scene.setRoofsHidden(true);
          if ((person.y ?? 0) > 3.0 && scene.getFloorFilter() === "f1") scene.setFloorFilter("all");
        }
        syncSceneButtons();
        scene.followActor(id);
        note(`Đang định vị ${person.name} (${person.dept})`);
      }
      break;
    }
    case "inspectStaff":
      inspectActor(Number(arg));
      break;
    case "assistant":
      assistant();
      voice.speak("Trợ lý AI Nova sẵn sàng hỗ trợ. Mời bạn chọn câu hỏi quản trị hoặc nhập yêu cầu.");
      break;
    case "draft":
      create(messages[+arg].draft);
      break;
    case "settings":
      settings();
      break;
    case "reset":
      modal(
        "Khôi phục dữ liệu mẫu?",
        `<div class="form"><p>Thao tác này xóa đơn hàng, tồn kho và đại lý bạn đã nhập trong bản mô phỏng này.</p><div class="row">${btn("Giữ dữ liệu", "close")}${btn("Khôi phục", "confirmReset", "RotateCcw", "danger")}</div></div>`,
      );
      break;
    case "confirmReset":
      s = seed();
      messages = [];
      query = "";
      flt = "all";
      speed = 1;
      dlg.close();
      save();
      $("#other").innerHTML = "";
      navigate("home", false);
      zoneTo("all", false);
      voice.speak("Đã khôi phục dữ liệu mẫu ban đầu.");
      note("Đã khôi phục dữ liệu mẫu");
      break;
    case "zone":
      zoneTo(arg);
      break;
    case "pause": {
      const wasPaused = s.paused;
      s.paused = !s.paused;
      if (dlg.open) dlg.close();
      refresh();
      if (wasPaused && !s.paused && active(s)) {
        openTruckDeliveryView(true);
        note("Đang tiếp tục xử lý đơn — Đã chuyển sang góc nhìn xe tải giao hàng 65C-150.26!");
      }
      break;
    }
    case "toggleLine":
      if (scene) {
        const next = !scene.isManualLine();
        scene.setManualLine(next);
        dlg.close();
        note(next ? "Đã bật chạy kiểm tra dây chuyền" : "Đã dừng chạy kiểm tra dây chuyền");
      }
      break;
    case "speed":
      speed = +arg;
      controls();
      break;
    case "resetcam":
      zoneTo("all");
      break;
    case "in":
      scene?.zoom(1.5);
      break;
    case "out":
      scene?.zoom(0.67);
      break;
    case "fullscreen":
      wide();
      break;
    case "fullscreenApp":
      toggleAppFullscreen();
      break;
    case "projection":
      projection = projection === "perspective" ? "ortho" : "perspective";
      scene?.setProjection(projection);
      syncSceneButtons();
      voice.speak(
        projection === "perspective"
          ? "Đã chuyển sang góc nhìn phối cảnh 3D thật."
          : "Đã chuyển sang góc nhìn sa bàn quy hoạch phẳng.",
      );
      note(
        projection === "perspective"
          ? "Chế độ Phối cảnh 3D Thật (Perspective) — có chiều sâu thực, bầu trời & mây 3D"
          : "Chế độ Sa bàn Isometric — quan sát mặt bằng quy hoạch phẳng",
      );
      break;
    case "toggleRoof":
      if (scene) {
        const nextHide = !scene.areRoofsHidden();
        scene.setRoofsHidden(nextHide);
        if (!nextHide && scene.getFloorFilter() === "split") scene.setFloorFilter("all");
        syncSceneButtons();
        voice.speak(
          nextHide
            ? "Đã mở mái các tòa nhà để quan sát nội thất và nhân sự làm việc bên trong."
            : "Đã đóng mái nhà trở về chế độ quan sát ngoại thất.",
        );
        note(nextHide ? "Chế độ Nội thất: Đã mở mái các tòa nhà" : "Chế độ Ngoại thất: Đã đóng mái nhà");
      }
      break;
    case "splitFloor":
      if (scene) {
        const nextSplit = scene.getFloorFilter() !== "split";
        scene.setFloorFilter(nextSplit ? "split" : "all");
        if (nextSplit) scene.view("office");
        syncSceneButtons();
        voice.speak(
          nextSplit
            ? "Đã bật chế độ tách trọn 5 tầng Tháp Trụ sở để quan sát đồng thời tất cả phòng ban và 40 nhân sự."
            : "Đã ghép lại kết cấu 5 tầng Tháp Trụ sở Tập đoàn.",
        );
        note(nextSplit ? "Chế độ Tách 5 tầng: Nâng đồng bộ T1–T5 cùng nội thất & nhân sự" : "Đã ghép lại kết cấu 5 tầng Tháp Trụ sở");
      }
      break;
    case "floor": {
      if (!scene) break;
      const fl = arg || "all";
      if (fl === "all") {
        scene.setRoofsHidden(false);
        scene.setFloorFilter("all");
        zoneTo("office", true);
        note("Hiển thị đầy đủ cả 5 tầng Tháp Trụ sở & Thang máy kính");
      } else {
        const mapView = { f1: "officeF1", f2: "officeF2", f3: "officeF3", f4: "officeF4", f5: "officeF5" };
        zoneTo(mapView[fl] || "office", true);
        note(`Đang soi cận cảnh Tầng ${fl.slice(1)} · Tháp Trụ sở Khu A`);
      }
      syncSceneButtons();
      break;
    }
    case "heliPatrol": {
      if (!scene) break;
      dlg.close();
      navigate("home");
      const flying = scene.isHeliPatrolling();
      if (!flying) {
        scene.setRoofsHidden(false);
        scene.setFloorFilter("all");
        scene.followHeli();
        syncSceneButtons();
        voice.speak("Trực thăng doanh nghiệp NovaPop đang cất cánh từ bãi đáp chữ H đỉnh Tháp 5 tầng để bay tuần tra toàn bộ 7 phân khu.");
        note("Trực thăng NovaPop đang cất cánh bay tuần tra 7 phân khu!");
      } else {
        scene.setHeliPatrol(false);
        scene.stopFollow();
        zoneTo("office", false);
        syncSceneButtons();
        voice.speak("Trực thăng NovaPop đang quay về hạ cánh êm trên bãi đáp chữ H đỉnh Tháp 5 tầng.");
        note("Trực thăng NovaPop đang quay về hạ cánh tại bãi đáp chữ H");
      }
      break;
    }
    case "architecture":
      openArchitectureModal();
      voice.speak("Mở sơ đồ kiến trúc hội nhập phần mềm doanh nghiệp giữa E R P, mô hình số 3 D, Trợ lý A I và cổng tự động hóa N 8 N.");
      break;
    case "downloadN8nWorkflow":
      download(
        "novapop_n8n_workflow.json",
        JSON.stringify(NOVAPOP_N8N_WORKFLOW, null, 2),
        "application/json",
      );
      note("Đã tải tệp novapop_n8n_workflow.json sẵn sàng Import vào n8n!");
      break;
    case "toggleLabels":
      if (scene) {
        const nextLbl = !scene.areLabelsVisible();
        scene.setLabelsVisible(nextLbl);
        syncSceneButtons();
        note(nextLbl ? "Đã hiện biển tên tòa nhà & phòng ban" : "Đã ẩn biển tên cho thoáng góc nhìn");
      }
      break;
    case "toggleCity":
      if (scene?.setCityVisible) {
        const nextCity = !scene.isCityVisible();
        scene.setCityVisible(nextCity);
        syncSceneButtons();
        note(nextCity ? "Đã bật toàn cảnh Thành phố Việt Nam 380×320m" : "Đã thu gọn, tập trung vào khuôn viên NovaPop");
      }
      break;
    case "toggleHeatmap":
      heatmapOn = !heatmapOn;
      scene?.setHeatmapVisible?.(heatmapOn);
      syncSceneButtons();
      note(heatmapOn ? "Đã bật Bản đồ nhiệt Hoạt động 7 Khu trên mô hình 3D!" : "Đã tắt Bản đồ nhiệt 3D");
      break;
    case "toggleSidebar":
      sidebarCollapsed = !sidebarCollapsed;
      try { localStorage.setItem("novapop_sidebar_collapsed", sidebarCollapsed ? "1" : "0"); } catch {}
      applySidebarState();
      break;
    case "toggleAppTheme":
      appDarkUi = !appDarkUi;
      try { localStorage.setItem("novapop_ui_dark", appDarkUi ? "1" : "0"); } catch {}
      applyAppTheme();
      note(appDarkUi ? "Đã chuyển sang Giao diện Tối (Dark Mode)" : "Đã chuyển sang Giao diện Sáng (Light Mode)");
      break;
    case "toggleNotifs":
      v4.toggleNotificationsPanel();
      break;
    case "presPace":
      if (PACE_FACTORS[arg]) {
        pres.paceMode = arg;
        renderPresentationDeck();
        const lbl = arg === "3m" ? "3 phút (Nhanh gọn)" : arg === "10m" ? "10 phút (Chuyên sâu)" : "5 phút (Tiêu chuẩn)";
        note("Đã chuyển chế độ thuyết trình sang " + lbl);
      }
      break;
    case "toggleHud":
      hudClean = !hudClean;
      syncSceneButtons();
      note(hudClean ? "Đã thu gọn giao diện nổi để ngắm trọn 3D" : "Đã hiển thị đầy đủ thanh công cụ");
      break;
    case "snapshot":
      if (scene) {
        const url = scene.snapshot();
        const a = document.createElement("a");
        a.href = url;
        a.download = "NovaPop_Campus_V3.png";
        a.click();
        note("Đã chụp và tải ảnh toàn cảnh NovaPop_Campus_V3.png");
      }
      break;
    case "theme":
      isNight = !isNight;
      scene?.setNight(isNight);
      syncSceneButtons();
      voice.speak(
        isNight
          ? "Đã chuyển sang chế độ Ban đêm Neon với hệ thống đèn đường, biển hiệu phát sáng và bầu trời sao."
          : "Đã chuyển sang chế độ Ban ngày với ánh sáng tự nhiên.",
      );
      note(isNight ? "Đã chuyển sang chế độ Ban đêm Neon" : "Đã chuyển sang chế độ Ban ngày");
      break;
    case "season":
      if (SEASONS[arg]) {
        season = arg;
        autoSeason = false;
        if (season === "winter" && isRaining) isRaining = false;
        scene?.setAutoSeason(false);
        scene?.setSeason(season);
        syncSceneButtons();
        voice.speak(`${SEASONS[season].name}. ${SEASONS[season].desc}`);
        note(`${SEASONS[season].name}: ${SEASONS[season].desc}`);
      }
      break;
    case "rain":
      isRaining = !isRaining;
      scene?.setRaining(isRaining);
      syncSceneButtons();
      voice.speak(
        isRaining
          ? "Đã bật hiệu ứng mưa rào, mặt đường phản chiếu và nhân viên ngoài trời tự động bung ô."
          : "Trời đã tạnh mưa.",
      );
      note(isRaining ? "Đã bật hiệu ứng mưa rào" : "Đã tạnh mưa");
      break;
    case "autoSeason":
      autoSeason = !autoSeason;
      scene?.setAutoSeason(autoSeason);
      syncSceneButtons();
      note(autoSeason ? "Đã bật tự động luân phiên 4 mùa Xuân → Hạ → Thu → Đông" : "Đã tắt tự động đổi mùa");
      break;
    case "present":
      if (pres.active) {
        stopPresentation(true);
        note("Đã kết thúc chế độ trình chiếu");
      } else {
        startPresentation();
      }
      break;
    case "presentStop":
      stopPresentation(true);
      note("Đã kết thúc chế độ trình chiếu");
      break;
    case "presentNext":
      if (pres.active) applyPresentationSlide(pres.index + 1);
      break;
    case "presentPrev":
      if (pres.active) applyPresentationSlide(pres.index - 1);
      break;
    case "presentPause":
      if (pres.active) {
        if (pres.finished) {
          pres.finished = false;
          pres.paused = false;
          applyPresentationSlide(0);
        } else {
          pres.paused = !pres.paused;
          if (pres.paused) voice.stop();
          renderPresentationDeck();
        }
      }
      break;
    case "presentMini":
      if (pres.active) {
        pres.mini = !pres.mini;
        renderPresentationDeck();
      }
      break;
    case "presentJump":
      if (pres.active) applyPresentationSlide(Number(arg));
      break;
    case "meetingToggle":
      if (meetUi.active) closeMeeting(true);
      else openMeeting("allHands");
      break;
    case "meetingMode":
      openMeeting(arg || "allHands");
      break;
    case "meetingGather":
      if (scene) {
        const st = scene.gatherMeetingNow();
        meetUi.arrived = st.arrivedCount;
        meetUi.total = st.totalCount;
        meetUi.announcedFull = true;
        renderMeetingDeck();
        startMeetingDialogue(meetUi.mode);
        note(`Tất cả ${st.arrivedCount}/${st.totalCount} nhân sự đã có mặt — bắt đầu phát biểu 3 lượt!`);
      }
      break;
    case "meetingDialogue":
      if (meetUi.active) startMeetingDialogue(meetUi.mode);
      break;
    case "meetingResolve": {
      if (arg === "urgentErp") {
        const n = restockAllLowRaw(s);
        if (n > 0) {
          refresh();
          scene?.triggerMeetingApplause(3.5);
          voice.speak(`Đã thực thi Nghị quyết khẩn, nhập bổ sung thành công ${n} nhóm nguyên vật liệu thiếu vào Kho Khu C.`, { chime: "success" });
          note(`Nghị quyết khẩn: Đã nhập bù ${n} nhóm nguyên liệu thiếu vào Khu C!`);
        } else {
          openRestockRawModal(0);
          note("Các nhóm nguyên liệu Khu C đang ổn định — bạn có thể nhập thêm dự trữ tại đây.");
        }
      } else if (arg === "production") {
        if (scene) {
          scene.setRoofsHidden(true);
          scene.setManualLine(true);
          zone = "line";
          scene.view("line");
          controls();
          voice.speak("Đã thực thi Nghị quyết sản xuất, bật chạy thử toàn bộ 3 dây chuyền và 2 cánh tay Robot tại Nhà máy Khu B.", { chime: "success" });
          note("Nghị quyết Sản xuất: Đã bật chạy thử 3 Dây chuyền & 2 Robot Khu B!");
        }
      } else if (arg === "salesMarketing") {
        const seasonSku = { spring: 3, summer: 1, autumn: 0, winter: 2 }[season] ?? 1;
        const created = addOrder(s, 0, seasonSku, 36);
        if (!active(s)) start(s, created);
        s.paused = false;
        refresh();
        scene?.triggerMeetingApplause(3.5);
        voice.speak(
          `Đã thực thi Nghị quyết Kinh doanh, khởi tạo đơn khuyến mãi ${created.id} gồm 36 thùng ${products[seasonSku].name} cho ${SEASONS[season].name}.`,
          { chime: "success" },
        );
        note(`Nghị quyết Marketing: Đã tạo đơn khuyến mãi ${created.id} (36 thùng ${products[seasonSku].name})!`);
      } else if (arg === "financeN8n") {
        const n = batchSyncDelivered(s);
        refresh();
        scene?.triggerMeetingApplause(3.5);
        voice.speak(
          n > 0
            ? `Đã thực thi Nghị quyết Tài chính, đối soát thành công ${n} đơn hàng sang cổng tự động N 8 N.`
            : "Tất cả đơn hàng đã giao đều đã được đối soát 100 phần trăm sang cổng N 8 N.",
          { chime: "success" },
        );
        note(n > 0 ? `Nghị quyết Tài chính: Đã đối soát ${n} đơn sang n8n!` : "Toàn bộ đơn hàng đã được đối soát đủ 100%!");
      }
      break;
    }
    case "meetingMinutes":
      exportMeetingMinutes();
      break;
    case "meetingEnd":
      closeMeeting(true);
      break;
    case "toggleCmdDeck":
      toggleCmdDeck();
      break;
    case "closeCmdDeck":
      toggleCmdDeck(false);
      break;
    case "toggleMoodDeck":
      toggleMoodDeck();
      break;
    case "closeMoodDeck":
      toggleMoodDeck(false);
      break;
    case "moodScenario":
      runEmotionScenario(arg);
      break;
    case "clearMood":
      resetEmotionScenario(true);
      break;
    case "openVideoStudio":
      if (pres.active) stopPresentation(false);
      videoStudio.openStudioModal();
      break;
    case "recPause":
      videoStudio.togglePause();
      break;
    case "recNext":
      videoStudio.nextChapter();
      break;
    case "recStop":
      videoStudio.stopRecording();
      break;
    case "togglePointCmd":
      if (!cmdUi.open) toggleCmdDeck(true);
      setPointCommandMode(!cmdUi.pointMode);
      break;
    case "cmdVoice":
      if (!cmdUi.open) toggleCmdDeck(true);
      startVoiceNpcCommand();
      break;
    case "cmdHistory":
      openCmdHistoryModal();
      break;
    case "npcCmd": {
      const targetSel = $("#cmdTargetSelect")?.value || "auto";
      executeNpcCommand({
        commandKey: arg || "overtime_factory",
        targetKey: targetSel,
        source: "web",
      });
      break;
    }
    case "presDemoOrder": {
      if (dlg.open) dlg.close();
      if (page !== "home") navigate("home", false);
      const running = active(s);
      if (running) {
        s.paused = false;
        refresh();
        note(`Đang chạy trực tiếp đơn ${running.id} trên mô hình 3D!`);
      } else {
        const waiting = s.orders.find((x) => x.stage === 0);
        if (waiting) {
          start(s, waiting);
          s.paused = false;
          refresh();
          note(`Đã kích hoạt chạy trực tiếp đơn ${waiting.id}!`);
        } else {
          const created = addOrder(s, 0, 0, 36);
          start(s, created);
          s.paused = false;
          refresh();
          note(`Đã tạo & kích hoạt đơn mẫu ${created.id} (36 thùng Nova Cola) để trình diễn!`);
        }
      }
      break;
    }
    case "tour":
      if (pres.active) stopPresentation(true);
      else startPresentation();
      break;
    case "followTruck":
      dlg.close();
      openTruckDeliveryView(true);
      note("Camera đang bám theo xe tải giao hàng 65C-150.26");
      break;
    case "followActor": {
      const fId = Number(arg);
      const fPerson = CREW_DATA.find((c) => c.id === fId);
      dlg.close();
      navigate("home");
      if (scene && fPerson) {
        if ((fPerson.y ?? 0) > 7.0) {
          scene.setRoofsHidden(false);
          scene.setFloorFilter("all");
        } else if (!fPerson.outdoor) {
          scene.setRoofsHidden(true);
        }
        syncSceneButtons();
      }
      scene?.followActor(fId);
      break;
    }
    case "stopMode":
      if (camState.follow?.type === "heli") scene?.setHeliPatrol(false);
      scene?.setTour(false);
      scene?.stopFollow();
      zoneTo("all");
      break;
    case "toggleMoreTools": {
      const pop = $("#toolsPopover");
      const btnMore = $("#btnMoreTools");
      if (pop) {
        const nextOpen = pop.hidden;
        pop.hidden = !nextOpen;
        btnMore?.classList.toggle("open", nextOpen);
      }
      break;
    }
    case "assign": {
      const actorId = Number(arg);
      const taskKey = arg2;
      if (scene?.assignTask(actorId, taskKey)) {
        const person = CREW_DATA.find((c) => c.id === actorId);
        dlg.close();
        note(`Đã giao "${ASSIGNABLE_TASKS[taskKey].label}" cho ${person?.name || "nhân viên"}`);
        scene.followActor(actorId);
      }
      break;
    }
  }
}

function closeToolsPopover() {
  const pop = $("#toolsPopover");
  if (pop && !pop.hidden) {
    pop.hidden = true;
    $("#btnMoreTools")?.classList.remove("open");
  }
}

function applyTwinSyncToScene(payload) {
  pendingTwinSync = payload;
  if (!scene || !payload) return;
  scene.setOnLeaveActorIds?.(payload.onLeaveActorIds || []);
  scene.setZoneHeatmap?.(payload.zoneHeatmap || {});
  scene.setAlerts?.(payload.alerts || {});
}

const v4 = createEnterpriseV4({
  onNote: note,
  onSync3D: applyTwinSyncToScene,
  onLocateActor: (actorId) => action(`locateStaff:${actorId}`),
  onNavigate: navigate,
  onDownload: download,
  onSpeak: (t) => voice.speak(t),
  getLegacyState: () => s,
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".moreWrap")) closeToolsPopover();
  if (!e.target.closest(".notifWrap")) {
    const np = $("#notifPanel");
    if (np) np.hidden = true;
  }
  if (!e.target.closest(".globalSearchWrap")) {
    const sr = $("#globalSearchResults");
    if (sr) sr.hidden = true;
  }
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.v4) {
    v4.handleAction(b.dataset.v4, page, $("#other"), modal);
    return;
  }
  if (b.dataset.page) navigate(b.dataset.page, true);
  if (b.dataset.do)
    try {
      const actName = b.dataset.do;
      if (actName !== "toggleMoreTools" && b.closest("#toolsPopover")) {
        if (["followTruck", "architecture", "snapshot", "toggleHud", "toggleHeatmap", "zone:firstPerson", "zone:topDown"].includes(actName)) {
          closeToolsPopover();
        }
      }
      action(actName);
    } catch (err) {
      note(err.message);
    }
});

let searchDebounce = null;
$("#globalSearch")?.addEventListener("input", (e) => {
  clearTimeout(searchDebounce);
  const val = e.target.value;
  searchDebounce = setTimeout(() => v4.runGlobalSearch(val), 180);
});

const zoomSliderEl = $("#zoomSlider");
if (zoomSliderEl) {
  zoomSliderEl.addEventListener("pointerdown", () => (zoomDragging = true));
  window.addEventListener("pointerup", () => (zoomDragging = false));
  zoomSliderEl.addEventListener("input", (e) => {
    const pct = sliderToZoomPct(e.target.value);
    scene?.setZoomPercent?.(pct);
    const zp = $("#zoomPct");
    if (zp) zp.textContent = pct + "%";
  });
}

$("#campusSelect")?.addEventListener("change", (e) => {
  if (e.target.value) {
    zoneTo(e.target.value);
  }
});

$("#meetSelect")?.addEventListener("change", (e) => {
  if (e.target.value) {
    openMeeting(e.target.value);
  }
});

$("#cmdNaturalForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const inp = $("#cmdNaturalInput");
  const raw = (inp?.value || "").trim();
  if (!raw) {
    note("Hãy nhập câu lệnh tiếng Việt (VD: Cho cả công ty đi ăn trưa) hoặc bấm 1 nút lệnh bên dưới!");
    return;
  }
  const targetSel = $("#cmdTargetSelect")?.value || "auto";
  const parsed = parseNaturalNpcCommand(raw, targetSel);
  executeNpcCommand({
    commandKey: parsed.commandKey,
    rawText: raw,
    targetKey: parsed.targetKey,
    actorIds: parsed.actorIds,
    targetLabel: parsed.targetLabel,
    source: "web",
  });
  if (inp) inp.value = "";
});

$("#qualitySelect")?.addEventListener("change", (e) => {
  quality = e.target.value;
  scene?.setQuality(quality);
  const names = {
    low: "Thấp (22 NPC · Tối ưu tối đa)",
    medium: "Trung bình (34 NPC · 4× MSAA)",
    high: "Full HD · Cao (40 NPC · 4× MSAA + CAS Sharpen)",
    ultra: "4K Sắc nét · Ultra (40 NPC · 4× MSAA + GTAO + Shadow 4K + CAS)",
  };
  note("Đã chuyển chất lượng đồ họa sang mức " + (names[quality] || quality));
});

dlg.addEventListener("click", (e) => {
  if (e.target === dlg) {
    const r = dlg.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dlg.close();
  }
});

document.addEventListener("keydown", (e) => {
  if ((dlg.open && !dlg.classList.contains("presFloatingDlg")) || e.target?.matches?.("input, textarea, select")) return;
  if (pres.active) {
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      applyPresentationSlide(pres.index + 1);
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      applyPresentationSlide(pres.index - 1);
      return;
    }
    if (e.key === " " && !e.target?.closest?.("button")) {
      e.preventDefault();
      action("presentPause");
      return;
    }
    if (/^[0-9]$/.test(e.key)) {
      const idx = e.key === "0" ? 9 : Number(e.key) - 1;
      if (idx < PRESENTATION_SLIDES.length) {
        e.preventDefault();
        applyPresentationSlide(idx);
        return;
      }
    }
    if (e.key === "Escape") {
      e.preventDefault();
      stopPresentation(true);
      note("Đã thoát chế độ trình chiếu");
      return;
    }
  }
  if (meetUi.active && e.key === "Escape") {
    e.preventDefault();
    closeMeeting(true);
    return;
  }
  if ((cmdUi.open || cmdUi.pointMode) && e.key === "Escape") {
    e.preventDefault();
    toggleCmdDeck(false);
    return;
  }
  if (moodUi.open && e.key === "Escape") {
    e.preventDefault();
    toggleMoodDeck(false);
    return;
  }
  if ((e.key === "f" || e.key === "F") && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    toggleAppFullscreen();
    return;
  }
  if ((e.key === "h" || e.key === "H") && page === "home" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    action("toggleHud");
    return;
  }
  if (page === "home" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      scene?.zoom(1.5);
      return;
    }
    if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      scene?.zoom(0.67);
      return;
    }
    if (e.key === "0") {
      e.preventDefault();
      zoneTo("all", false);
      return;
    }
  }
  if (e.key === "Escape" && $("#stage").classList.contains("wide"))
    wide(false);
});

window.addEventListener("pagehide", () => {
  voice.stop();
  save();
});
navigate("home", false);
syncVoiceButtons();
save();
v4.initAuth();
populateCmdTargets();
initRemoteCommandSync();

$("#office").addEventListener("dblclick", () => {
  zone = "all";
  controls();
});

let then = performance.now();
let lastFpsDom = 0;

function step(now) {
  const dt = Math.min(Math.max(0, now - then) / 1000, 0.35);
  then = now;
  const current = active(s);
  if (current && !s.paused) {
    const prevStage = current.stage;
    if (advance(s, dt * speed)) {
      refresh();
      if (prevStage < 5 && current.stage === 5 && !pres.active && !meetUi.active && camState.follow?.type !== "truck") {
        openTruckDeliveryView(false);
        note(`Xe tải 65C-150.26 xuất bến giao #${current.id} tới ${s.clients[current.client]?.name}!`);
      }
      if (current.stage === 6) {
        if (!pres.active) {
          voice.speak(
            `Đơn hàng ${current.id} đã giao thành công cho đại lý ${s.clients[current.client].name}, doanh thu tăng thêm ${formatMoneySpeech(total(current))}.`,
            { chime: "success" },
          );
        }
        note(current.id + " đã giao · " + money(total(current)));
      }
    }
    const bar = $("#bar");
    if (bar && current.stage < 6)
      bar.style.width =
        Math.min(100, (current.elapsed / duration[current.stage]) * 100) + "%";
    if (now - lastSaved > 850) {
      save();
      lastSaved = now;
    }
  }
  if (camState.follow?.type === "truck" && !pres.active && now - lastTruckHudMs > 180) {
    lastTruckHudMs = now;
    const ft = $("#followText");
    if (ft) ft.textContent = formatTruckFollowText();
  }
  if (pres.active) {
    const slide = PRESENTATION_SLIDES[pres.index];
    const slideDur = slide.duration * (PACE_FACTORS[pres.paceMode] || 1);
    if (!pres.paused) {
      pres.elapsed += dt;
      // Nếu MC AI đang đọc thuyết minh, nhẹ nhàng chờ đọc xong câu rồi mới tự lật sang phân cảnh tiếp theo!
      const waitingVoice = voice.isEnabled() && voice.isSpeaking() && pres.elapsed < Math.max(slideDur + 18, 28);
      if (pres.elapsed >= slideDur && !waitingVoice) {
        if (pres.index >= PRESENTATION_SLIDES.length - 1) {
          // Kết thúc bài thuyết trình gọn gàng ở phân cảnh cuối (không lặp đột ngột khi thầy đang đặt câu hỏi!)
          pres.paused = true;
          pres.finished = true;
          renderPresentationDeck();
          note("Hoàn tất toàn bộ 17 phân cảnh Tự trình bày! Nhấn 'Chiếu lại' hoặc 'Thoát'.");
        } else {
          applyPresentationSlide(pres.index + 1);
        }
      }
    }
    const pBar = $("#presBar");
    if (pBar) {
      pBar.style.width =
        Math.min(100, (pres.elapsed / slideDur) * 100) + "%";
    }
  }
  if (page === "home" && scene) {
    scene.paint(dt * speed, active(s), s.paused, s);
    if (meetUi.active) {
      const ms = scene.getMeetingStatus();
      if (ms.arrivedCount !== meetUi.arrived || ms.totalCount !== meetUi.total) {
        meetUi.arrived = ms.arrivedCount;
        meetUi.total = ms.totalCount;
        renderMeetingDeck();
        if (ms.allArrived && !meetUi.announcedFull) {
          meetUi.announcedFull = true;
          startMeetingDialogue(meetUi.mode);
          note(`Đủ ${ms.arrivedCount}/${ms.totalCount} nhân sự — bắt đầu hội thoại 3 lượt!`);
        }
      }
    }
    if (now - lastFpsDom > 650) {
      lastFpsDom = now;
      const fp = $("#fpsPill");
      if (fp) fp.textContent = scene.getFps() + " FPS";
      const cp = $("#clockPill");
      if (cp) cp.textContent = scene.getClock();
      const np = $("#npcPill");
      if (np) np.textContent = scene.getVisibleNpcCount() + " NPC";
      if (cmdUi.open) updateCmdDeckLive();
      if (moodUi.open || moodUi.activeKey) updateMoodDeckLive();
      const zPct = scene.getZoomPercent?.();
      if (zPct != null && !zoomDragging) {
        const zp = $("#zoomPct");
        if (zp) zp.textContent = zPct + "%";
        const zs = $("#zoomSlider");
        if (zs) zs.value = String(zoomPctToSlider(zPct));
      }
      const ef = scene.getElevatorFloor?.() || 1;
      const er = $("#elevReadout");
      if (er) er.textContent = `TM · T${ef}`;
      const fd = $("#floorDock");
      if (fd) {
        fd.querySelectorAll("button[data-fl]").forEach((b) => {
          b.classList.toggle("elevHere", b.dataset.fl === "f" + ef);
        });
      }
    }
  }
  requestAnimationFrame(step);
}
requestAnimationFrame(step);

function sceneError(err) {
  console.warn(err);
  $("#loading").hidden = false;
  $("#loading").innerHTML =
    "<b>Chưa mở được WebGL 2.</b><p>Thử bật tăng tốc đồ họa trong Chrome hoặc Edge, sau đó tải lại trang. Bạn vẫn có thể xử lý đơn và kiểm tra kho.</p>";
}

$("#office").addEventListener("webglcontextlost", () =>
  sceneError("WebGL context lost"),
);
$("#office").addEventListener("webglcontextrestored", () => {
  $("#loading").hidden = true;
});

createScene(
  $("#office"),
  handleScenePick,
  () => {
    $("#loading").hidden = true;
  },
  (nextCamState) => {
    camState = nextCamState;
    if (nextCamState.view) zone = nextCamState.view;
    if (nextCamState.projection) projection = nextCamState.projection;
    if (nextCamState.season) season = nextCamState.season;
    controls();
  },
)
  .then((x) => {
    scene = x;
    if (pendingTwinSync) applyTwinSyncToScene(pendingTwinSync);
    if (pres.active) applyPresentationSlide(pres.index);
    else if (zone !== "all") x.view(zone);
    syncSceneButtons();
  })
  .catch(sceneError);
