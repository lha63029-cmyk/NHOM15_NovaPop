// Mục Quảng cáo & Giới thiệu Thương hiệu: Văn phòng AI 3D quản lý Công ty Cổ phần Nước giải khát NovaPop V4.0
import { products, money, number, revenue, done } from "./model.js";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m],
  );

export const TVC_VOICE_SCRIPT =
  "Chào mừng đến với Công ty Cổ phần Nước giải khát NovaPop — nơi hương vị tươi mát bùng nổ hòa quyện cùng công nghệ Văn phòng A I 3 D tiên phong! Trên khuôn viên thông minh 10 nghìn 800 mét vuông với Tháp Trụ sở 5 tầng, nhà máy 3 dây chuyền tự động và 40 nhân sự 3 D, NovaPop tự hào mang đến 4 hương vị bứt phá: Nova Cola bùng nổ năng lượng, Cam Nắng giàu vitamin C, Chanh Bạc Hà thanh mát tức thì và Dâu Hồng ngọt ngào trẻ trung. Đặt hàng 24 trên 7 trực tiếp trên web hoặc qua Bot Nova A I trên Zalo, giao nhanh chuẩn xác tới hệ thống đại lý toàn quốc. NovaPop — Bật năng lượng số, dẫn đầu tương lai!";

const FLAVOR_COPY = [
  {
    badge: "BÁN CHẠY #1",
    tagline: "Bùng nổ năng lượng · Hương Cola nguyên bản sảng khoái",
    highlights: ["Vị gas êm sắc nét", "Công thức chuẩn vị quốc tế", "Đóng lon nhôm 330ml giữ lạnh lâu"],
    grad: "linear-gradient(135deg, #4c1d95 0%, #7047eb 55%, #00d9ff 100%)",
    canBody: "#6d4aff",
    canAccent: "#00d9ff",
  },
  {
    badge: "GIÀU VITAMIN C",
    tagline: "Tươi mát rạng rỡ · Chiết xuất cam chín mọng tự nhiên",
    highlights: ["Bổ sung Vitamin C mỗi ngày", "Chai PET tiện lợi dây chuyền số 2", "Được ưa chuộng nhất mùa Hè"],
    grad: "linear-gradient(135deg, #c2410c 0%, #f97316 58%, #facc15 100%)",
    canBody: "#f97316",
    canAccent: "#fef08a",
  },
  {
    badge: "THANH MÁT CỰC ĐÃ",
    tagline: "Giải nhiệt tức thì · Chanh tươi hòa quyện lá bạc hà",
    highlights: ["Hương bạc hà the mát tự nhiên", "Ít đường, nhẹ vị dễ uống", "Phù hợp giới trẻ & dân văn phòng"],
    grad: "linear-gradient(135deg, #065f46 0%, #10b981 58%, #38bdf8 100%)",
    canBody: "#10b981",
    canAccent: "#a7f3d0",
  },
  {
    badge: "NGỌT DỊU TRẺ TRUNG",
    tagline: "Thơm lừng quyến rũ · Hương dâu tây Đà Lạt chọn lọc",
    highlights: ["Hương dâu tây dịu ngọt tự nhiên", "Thiết kế lon hồng neon thời thượng", "Quà tặng lý tưởng dịp lễ & hội nghị"],
    grad: "linear-gradient(135deg, #9d174d 0%, #ec4899 58%, #f472b6 100%)",
    canBody: "#ec4899",
    canAccent: "#fbcfe8",
  },
];

const CAMPUS_SHOWCASE = [
  ["office", "Khu A · Tháp Trụ sở 5 Tầng", "Thang máy kính, Phòng TGĐ Lê Hải Anh, Phòng Họp 40 chỗ, Studio Media & Sân đỗ trực thăng.", "#7047eb"],
  ["line", "Khu B · Nhà máy 3 Dây chuyền", "Dây chuyền Đóng lon, Chai PET, Đóng thùng, 2 cánh tay Robot 3 khớp, Phòng QC & R&D.", "#0284c7"],
  ["rawWarehouse", "Khu C · Kho Nguyên vật liệu BOM", "Tự động khấu trừ định mức Vỏ lon, Đường, Hương liệu, CO2, Thùng carton theo lệnh SX.", "#d97706"],
  ["warehouse", "Khu D · Kho Thành phẩm 4 Tầng", "Kệ A01–D02 đồng bộ 100% tồn kho thực tế, chặn xuất âm kho & 2 xe nâng điện.", "#059669"],
  ["logistics", "Khu E · Trung tâm Logistics", "3 cửa Dock xuất hàng, bùng binh quay đầu & đội 4 xe tải 65C-150.26 giao tận đại lý.", "#475569"],
  ["amenity", "Khu F · Công viên & Căn tin", "Không gian sinh hoạt nhân viên, cây xanh 4 mùa Xuân–Hạ–Thu–Đông, ghế đá & cà phê.", "#ec4899"],
  ["gate", "Khu G · Cổng chính & Quảng trường", "Lon nước NovaPop khổng lồ xoay 3D, đài phun nước, cột cờ Việt Nam & trạm sạc xe điện EV.", "#6366f1"],
];

const TECH_PILLARS = [
  ["Digital Twin 3D (WebGL 2)", "Mô phỏng sống động khuôn viên 120×90m, 40 nhân sự tìm đường A*, góc nhìn FPV, Top-Down, Bản đồ nhiệt 3D, Ra lệnh NPC & Chỉ điểm trực tiếp trên sàn 3D."],
  ["ERP 15 Phân hệ & SQLite ACID", "22+ bảng quan hệ cục bộ (không MySQL), giao dịch ACID, ràng buộc CHECK chặn tồn kho âm, UNIQUE chặn ghi trùng doanh thu và phân quyền RBAC 8 vai trò."],
  ["CRM 8 Bước & HRM Đồng bộ 3D", "Chăm sóc đại lý theo 8 giai đoạn, chiết khấu VIP, công nợ; duyệt nghỉ phép HRM tự động ẩn nhân sự khỏi bàn làm việc trên mô hình 3D."],
  ["Đội ngũ 8 Multi-AI Agents", "8 trợ lý chuyên môn cho từng phòng ban dùng Quy tắc ERP + Naive Bayes cục bộ miễn phí, gắn nhân vật 3D và bắt buộc xác nhận trước khi sửa dữ liệu."],
  ["Hội nhập n8n & Zalo Bot Nova AI", "5 Workflow JSON sẵn sàng Import vào n8n (:5678) + Bot Nova AI kết nối Zalo Bot API chính thức (getUpdates/sendMessage) đặt hàng, báo giá & ra lệnh NPC từ xa."],
  ["Dashboard BI & Business Simulator", "12 KPI thực tế, 4 biểu đồ, xuất Excel/CSV/PDF, 8 kịch bản mô phỏng khủng hoảng tách biệt sổ vận hành & Chế độ Thuyết trình 3/5/10 phút có Giọng Nam AI."],
];

function renderCanSvg(name, code, bodyColor, accentColor) {
  return `<svg class="promoCanSvg" viewBox="0 0 110 175" aria-hidden="true">
    <defs>
      <linearGradient id="canG_${code}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${bodyColor}" stop-opacity="0.82"/>
        <stop offset="35%" stop-color="${bodyColor}"/>
        <stop offset="72%" stop-color="${accentColor}" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="${bodyColor}" stop-opacity="0.9"/>
      </linearGradient>
    </defs>
    <ellipse cx="55" cy="162" rx="34" ry="8" fill="rgba(15,23,42,0.22)"/>
    <path d="M24 28 Q55 18 86 28 L88 148 Q55 160 22 148 Z" fill="url(#canG_${code})" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
    <ellipse cx="55" cy="25" rx="31" ry="8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5"/>
    <ellipse cx="55" cy="24" rx="23" ry="5" fill="#cbd5e1"/>
    <path d="M24 62 Q55 72 87 60 L87 114 Q55 126 23 114 Z" fill="rgba(15,23,42,0.34)"/>
    <rect x="33" y="34" width="6" height="108" rx="3" fill="rgba(255,255,255,0.22)"/>
    <text x="55" y="83" text-anchor="middle" fill="#ffffff" font-size="13.5" font-weight="800" font-family="Inter,sans-serif">NovaPop</text>
    <text x="55" y="100" text-anchor="middle" fill="${accentColor}" font-size="9.5" font-weight="750" font-family="Inter,sans-serif">${esc(name.toUpperCase())}</text>
    <text x="55" y="138" text-anchor="middle" fill="rgba(255,255,255,0.9)" font-size="8.5" font-weight="700" font-family="Inter,sans-serif">330ML · ${esc(code)}</text>
  </svg>`;
}

export function renderPromoShowcase(container, { s, v4Bootstrap = null, icon }) {
  const liveRev = v4Bootstrap?.dashboard?.kpis?.totalRevenue ?? revenue(s);
  const liveOrders = v4Bootstrap?.dashboard?.kpis?.totalOrders ?? s.orders.filter((o) => o.stage !== 7).length;
  const liveDone = done(s).length;
  const liveProds = v4Bootstrap?.products || null;

  container.innerHTML = `
    <div class="promoWrap">
      <!-- 1. HERO BANNER QUẢNG CÁO THƯƠNG HIỆU -->
      <section class="promoHero">
        <div class="promoHeroGlow"></div>
        <div class="promoHeroBody">
          <div class="promoBadges">
            <span class="promoPill accent">NOVAPOP V4.0 ENTERPRISE ULTIMATE</span>
            <span class="promoPill">ĐỒ ÁN HỘI NHẬP &amp; QUẢN TRỊ PHẦN MỀM DOANH NGHIỆP</span>
            <span class="promoPill">NHÓM 15 · CNTT 18-03</span>
          </div>
          <h1>Văn phòng AI 3D quản lý<br><span>Công ty Cổ phần Nước giải khát NovaPop</span></h1>
          <p class="promoLead">
            Trải nghiệm mô hình doanh nghiệp sản xuất nước giải khát thông minh thế hệ mới: kết hợp hoàn hảo giữa
            <b>Digital Twin 3D tương tác thời gian thực</b>, <b>Hệ thống quản trị ERP 15 phân hệ trên SQLite</b>,
            <b>Đội ngũ 8 Multi-AI Agents</b>, <b>Tự động hóa 5 Workflow n8n</b> và <b>Trợ lý Zalo Bot Nova AI chính thức</b>.
          </p>
          <div class="promoHeroCtas">
            <button type="button" class="promoBtn primary" data-page="home">${icon("Box", 18)}<span>Khám phá Văn phòng 3D</span></button>
            <button type="button" class="promoBtn cyan" data-do="playTvc">${icon("Volume2", 18)}<span>Nghe TVC Quảng cáo AI</span></button>
            <button type="button" class="promoBtn glass" data-do="present">${icon("Video", 18)}<span>Tự động Thuyết trình 17 cảnh</span></button>
            <button type="button" class="promoBtn glass" data-v4="runDemo500">${icon("Zap", 18)}<span>Demo Xuyên suốt 500 thùng</span></button>
          </div>
        </div>
        <div class="promoHeroVisual" aria-hidden="true">
          <div class="promoCanStage">
            ${products
              .map((p, i) => `<div class="promoMiniCan" style="--idx:${i}">${renderCanSvg(p.name, p.code, FLAVOR_COPY[i].canBody, FLAVOR_COPY[i].canAccent)}</div>`)
              .join("")}
          </div>
          <div class="promoHeroCaption">4 Hương vị NovaPop Chuẩn Vị · Sản xuất trên 3 Dây chuyền Tự động Khu B</div>
        </div>
      </section>

      <!-- 2. DẢI THỐNG KÊ QUY MÔ & DỮ LIỆU THỰC TẾ -->
      <section class="promoStats">
        <div class="promoStat"><strong>10.800 m²</strong><span>Khuôn viên 120m × 90m · 7 phân khu A–G</span></div>
        <div class="promoStat"><strong>5 Tầng HQ</strong><span>Tháp Trụ sở kính · Thang máy · Trực thăng</span></div>
        <div class="promoStat"><strong>40 NPC 3D</strong><span>A* thông minh · 8 Kịch bản Họp · Ra lệnh từ xa</span></div>
        <div class="promoStat"><strong>${number(liveOrders)} Đơn</strong><span>Doanh thu thực: ${money(liveRev)} (${liveDone} giao V3)</span></div>
        <div class="promoStat"><strong>22+ Bảng</strong><span>SQLite ACID · RBAC 8 vai trò · 8 AI · 5 n8n</span></div>
      </section>

      <!-- 3. QUẢNG CÁO 4 HƯƠNG VỊ NƯỚC GIẢI KHÁT NOVAPOP -->
      <section class="promoSection">
        <div class="promoSecHead">
          <div>
            <span class="promoEyebrow">BỘ SƯU TẬP HƯƠNG VỊ CHỦ LỰC</span>
            <h2>4 Dòng Nước Giải Khát Bùng Nổ Thương Hiệu NovaPop</h2>
            <p>Giá niêm yết &amp; tình trạng tồn kho đồng bộ trực tiếp từ Kho Thành phẩm Khu D — bấm <b>Đặt hàng ngay</b> để khởi tạo đơn thực tế chạy trên dây chuyền 3D!</p>
          </div>
          <button type="button" class="secondary" data-do="gotoInterior:line">${icon("Factory", 17)}<span>Xem 3 Dây chuyền Sản xuất 3D</span></button>
        </div>
        <div class="promoProductGrid">
          ${products
            .map((p, i) => {
              const fc = FLAVOR_COPY[i] || FLAVOR_COPY[0];
              const liveP = liveProds?.find((x) => x.sku_index === i);
              const price = liveP?.unit_price ?? p.price;
              const stock = liveP?.stock ?? s.stock[i];
              return `<article class="promoProductCard">
                <div class="promoProductBanner" style="background:${fc.grad}">
                  <span class="promoProdBadge">${fc.badge}</span>
                  ${renderCanSvg(p.name, p.code, fc.canBody, fc.canAccent)}
                </div>
                <div class="promoProductInfo">
                  <div class="line">
                    <h3>${esc(p.name)}</h3>
                    <span class="promoCode">${esc(p.code)}</span>
                  </div>
                  <p class="promoTagline">${fc.tagline}</p>
                  <ul class="promoFeatureList">
                    ${fc.highlights.map((h) => `<li>✓ ${esc(h)}</li>`).join("")}
                  </ul>
                  <div class="promoPriceRow">
                    <div>
                      <strong>${money(price)}</strong>
                      <small>/ thùng 24 lon (gồm VAT 8%) · Tồn Khu D: <b>${number(stock)} th</b></small>
                    </div>
                  </div>
                  <div class="row" style="margin-top:10px">
                    <button type="button" class="primary flex" data-do="createSku:${i}">${icon("ShoppingBag", 16)}<span>Đặt hàng ngay</span></button>
                    <button type="button" class="secondary" data-do="gotoInterior:warehouse" title="Xem vị trí trên kệ 3D Khu D">${icon("Eye", 16)}</button>
                  </div>
                </div>
              </article>`;
            })
            .join("")}
        </div>
      </section>

      <!-- 4. 6 TRỤ CỘT CÔNG NGHỆ VĂN PHÒNG AI 3D -->
      <section class="promoSection">
        <div class="promoSecHead">
          <div>
            <span class="promoEyebrow">CÔNG NGHỆ QUẢN TRỊ DOANH NGHIỆP TOÀN DIỆN</span>
            <h2>6 Điểm Đột Phá Của Hệ Thống NovaPop V4.0</h2>
          </div>
          <button type="button" class="secondary" data-do="architecture">${icon("Workflow", 17)}<span>Xem Sơ đồ Kiến trúc Hội nhập</span></button>
        </div>
        <div class="promoPillarGrid">
          ${TECH_PILLARS.map(
            ([t, d], idx) => `<div class="promoPillarCard">
              <span class="promoPillarNum">0${idx + 1}</span>
              <h3>${esc(t)}</h3>
              <p>${esc(d)}</p>
            </div>`,
          ).join("")}
        </div>
      </section>

      <!-- 5. THAM QUAN NHANH 7 PHÂN KHU KHUÔN VIÊN 3D -->
      <section class="promoSection">
        <div class="promoSecHead">
          <div>
            <span class="promoEyebrow">QUY HOẠCH KHU CÔNG NGHIỆP THÔNG MINH 120M × 90M</span>
            <h2>Nhấn Vào Bất Kỳ Phân Khu Nào Để Bay Thẳng Camera 3D</h2>
          </div>
          <button type="button" class="primary" data-do="toggleCmdDeckJump">${icon("Radio", 17)}<span>Mở Trung tâm Ra lệnh 40 NPC</span></button>
        </div>
        <div class="promoZoneGrid">
          ${CAMPUS_SHOWCASE.map(
            ([viewKey, zTitle, zDesc, color]) => `<button type="button" class="promoZoneCard" data-do="goto:${viewKey}" style="--zc:${color}">
              <div class="line"><b>${esc(zTitle)}</b><span>${icon("ArrowUpRight", 16)}</span></div>
              <small>${esc(zDesc)}</small>
            </button>`,
          ).join("")}
        </div>
      </section>

      <!-- 6. QUẢNG CÁO KÊNH ZALO BOT NOVA AI & HỢP TÁC ĐẠI LÝ -->
      <section class="promoBannerCta">
        <div>
          <span class="promoPill accent">KẾT NỐI ĐẠI LÝ TOÀN QUỐC · ZALO BOT NOVA AI 24/7</span>
          <h2>Trở Thành Đại Lý Phân Phối NovaPop — Hưởng Chiết Khấu VIP Đến 5%</h2>
          <p>
            Tra cứu bảng giá, nhận báo giá tự động, đặt đơn hàng có xác nhận 2 bước, theo dõi hành trình xe tải 65C-150.26
            và nhận hóa đơn minh bạch ngay trên <b>Bot Nova AI (Zalo Bot API chính thức)</b> &amp; <b>5 Workflow n8n tự động</b>!
          </p>
        </div>
        <div class="promoCtaActions">
          <button type="button" class="promoBtn primary" data-do="client">${icon("Store", 17)}<span>Đăng ký Đại lý mới</span></button>
          <button type="button" class="promoBtn cyan" data-page="dashboard">${icon("LayoutDashboard", 17)}<span>Mở Executive Dashboard</span></button>
          <button type="button" class="promoBtn glass" data-page="agents">${icon("Bot", 17)}<span>Trò chuyện 8 AI Agents</span></button>
        </div>
      </section>

      <!-- 7. THÔNG TIN DOANH NGHIỆP & NHÓM THỰC HIỆN -->
      <section class="promoFooterCard">
        <div>
          <b>CÔNG TY CỔ PHẦN NƯỚC GIẢI KHÁT NOVAPOP</b>
          <small>Khu Công nghiệp Thông minh NovaPop · Cần Thơ · MST: 1801502026 · Hotline Đại lý: 1900 1503</small>
        </div>
        <div class="promoAuthors">
          <span>Đồ án môn <b>Hội nhập &amp; Quản trị phần mềm doanh nghiệp</b></span>
          <small>Nhóm 15 · CNTT 18-03 · <b>Lê Hải Anh</b> (Tổng Giám đốc) &amp; <b>Bùi Duy Khánh</b> (Phó Chủ tịch HĐQT)</small>
        </div>
      </section>
    </div>`;
}
