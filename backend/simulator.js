// Business Simulator — Mô phỏng 8 tình huống kinh doanh tách biệt hoàn toàn khỏi dữ liệu vận hành SQLite!
// Mọi kết quả đều tính từ số liệu nền thực tế nhưng KHÔNG sửa bảng orders/inventory/invoices.
import { money, number } from "../src/model.js";
import { writeAudit } from "./db.js";

export const SIMULATOR_SCENARIOS = [
  {
    code: "demand_surge",
    title: "Đơn hàng tăng đột biến (+250% dịp lễ)",
    cause: "Đại lý đồng loạt đặt gấp 350 thùng nước giải khát dịp lễ cuối tuần.",
    affectedDept: "Kinh doanh · Kho D · Nhà máy B · Logistics E",
    severity: "Cao",
    alert: "Tồn kho thành phẩm không đủ đáp ứng 100%, dây chuyền cần chạy tăng ca.",
    aiRecommendation: "Kích hoạt ca tăng cường 3 dây chuyền + nhập gấp vỏ lon Khu C và điều phối cả 4 xe tải.",
    decisions: [
      { code: "overtime_and_restock", label: "Phê duyệt tăng ca & nhập gấp nguyên liệu (+chi phí 14%, doanh thu +65%)", revMul: 1.65, costMul: 1.14, kpiDelta: +6, onTimeDelta: +4 },
      { code: "partial_fulfill", label: "Chỉ giao phần tồn kho sẵn (an toàn chi phí, doanh thu +22%)", revMul: 1.22, costMul: 1.02, kpiDelta: -2, onTimeDelta: -8 },
    ],
  },
  {
    code: "raw_shortage",
    title: "Thiếu nguyên vật liệu đầu vào (Vỏ lon & Đường)",
    cause: "Nhà cung cấp bao bì chậm giao 48 giờ khiến tồn kho Khu C giảm 70%.",
    affectedDept: "Kho Nguyên liệu C · Nhà máy B · Kế toán",
    severity: "Khẩn cấp",
    alert: "Nguy cơ dừng dây chuyền 1 sau 12 giờ nếu không bổ sung nguồn cung dự phòng.",
    aiRecommendation: "Chuyển đơn nhập khẩn sang NCC dự phòng khu vực TP.HCM và ưu tiên sản xuất dòng Chai PET.",
    decisions: [
      { code: "backup_supplier", label: "Kích hoạt NCC dự phòng (+chi phí 8%, giữ 96% kế hoạch giao)", revMul: 0.98, costMul: 1.08, kpiDelta: +3, onTimeDelta: -2 },
      { code: "wait_primary", label: "Chờ NCC cũ (tiết kiệm chi phí nhưng trễ 30% đơn hàng)", revMul: 0.74, costMul: 0.99, kpiDelta: -11, onTimeDelta: -24 },
    ],
  },
  {
    code: "machine_breakdown",
    title: "Máy sản xuất bị hỏng (Dây chuyền chiết rót #1)",
    cause: "Đầu chiết rót tự động quá tải nhiệt, cảm biến dừng khẩn cấp dây chuyền lon.",
    affectedDept: "Nhà máy B · Bảo trì · Kho D",
    severity: "Khẩn cấp",
    alert: "Công suất sản xuất giảm 45%, đơn hàng đang chờ bị ùn tắc.",
    aiRecommendation: "Cử tổ kỹ thuật thay van khẩn trong 3 giờ và chuyển tải sang Dây chuyền 2.",
    decisions: [
      { code: "express_repair", label: "Bảo trì khẩn + chuyển tải Dây chuyền 2 (+chi phí 6%, giữ 94% sản lượng)", revMul: 0.95, costMul: 1.06, kpiDelta: +2, onTimeDelta: -3 },
      { code: "delay_schedule", label: "Tạm hoãn lịch giao chờ sửa thường (doanh thu -22%)", revMul: 0.78, costMul: 1.01, kpiDelta: -9, onTimeDelta: -20 },
    ],
  },
  {
    code: "truck_incident",
    title: "Xe giao hàng gặp sự cố trên tuyến đại lộ",
    cause: "Xe tải 65C-150.26 nổ lốp cách Đại lý Minh Phát 4 km khi đang giao đơn lớn.",
    affectedDept: "Logistics E · CSKH · Đại lý",
    severity: "Trung bình",
    alert: "Đơn hàng có nguy cơ giao trễ 3 giờ, ảnh hưởng độ hài lòng đại lý VIP.",
    aiRecommendation: "Điều xe tải dự phòng #2 từ Khu E sang chuyển tải ngay và AI CSKH báo trước đại lý.",
    decisions: [
      { code: "dispatch_backup_truck", label: "Điều xe dự phòng + CSKH chủ động báo (chi phí +3%, giao trễ nhẹ 25 phút)", revMul: 1.0, costMul: 1.03, kpiDelta: +4, onTimeDelta: -2 },
      { code: "wait_tow", label: "Chờ cứu hộ sửa tại chỗ (trễ 4 giờ, nguy cơ hủy đơn)", revMul: 0.88, costMul: 1.02, kpiDelta: -7, onTimeDelta: -18 },
    ],
  },
  {
    code: "late_payment",
    title: "Khách hàng chậm thanh toán công nợ lớn",
    cause: "2 đại lý xin gia hạn công nợ thêm 15 ngày khiến dòng tiền thu hồi giảm mạnh.",
    affectedDept: "Kế toán · CRM · Ban Điều hành",
    severity: "Cao",
    alert: "Tỷ lệ thu hồi vốn giảm 22%, áp lực lên quỹ nhập nguyên liệu kỳ sau.",
    aiRecommendation: "Chạy Workflow n8n nhắc công nợ tự động + áp dụng chiết khấu thanh toán sớm 2%.",
    decisions: [
      { code: "early_pay_incentive", label: "Chiết khấu thanh toán sớm 2% + nhắc n8n (thu hồi 92% công nợ)", revMul: 0.98, costMul: 1.0, kpiDelta: +5, onTimeDelta: +0, debtMul: 0.28 },
      { code: "freeze_credit", label: "Khóa hạn mức tín dụng ngay (giảm doanh số ngắn hạn -15%)", revMul: 0.85, costMul: 1.0, kpiDelta: -4, onTimeDelta: +0, debtMul: 0.55 },
    ],
  },
  {
    code: "material_inflation",
    title: "Chi phí nguyên liệu tăng (+18% giá nhôm & đường)",
    cause: "Biến động thị trường đẩy giá vỏ lon và đường tinh luyện tăng đồng loạt.",
    affectedDept: "Kế toán · Mua hàng Khu C · Kinh doanh",
    severity: "Cao",
    alert: "Biên lợi nhuận gộp thu hẹp mạnh nếu giữ nguyên cơ cấu giá cũ.",
    aiRecommendation: "Ký hợp đồng bao tiêu 3 tháng khóa giá với NCC Miền Tây + đẩy mạnh combo biên lợi nhuận cao.",
    decisions: [
      { code: "lock_contract_combo", label: "Khóa giá NCC + bán combo 4 vị (giảm tác động chi phí còn +7%, doanh thu +10%)", revMul: 1.1, costMul: 1.07, kpiDelta: +4, onTimeDelta: 0 },
      { code: "absorb_cost", label: "Giữ nguyên mọi thứ và tự chịu chênh lệch (+18% chi phí)", revMul: 1.0, costMul: 1.18, kpiDelta: -6, onTimeDelta: 0 },
    ],
  },
  {
    code: "revenue_drop",
    title: "Doanh thu giảm (-25% mùa thấp điểm mưa lạnh)",
    cause: "Thời tiết mưa kéo dài làm sức mua nước giải khát truyền thống giảm sút.",
    affectedDept: "Marketing · Kinh doanh · CRM",
    severity: "Trung bình",
    alert: "Tồn kho thành phẩm tăng chậm luân chuyển tại Khu D.",
    aiRecommendation: "Tung chiến dịch Marketing Studio T3 + ưu đãi chiết khấu đại lý B2B và kích hoạt lead CRM.",
    decisions: [
      { code: "promo_crm_campaign", label: "Kích hoạt chiến dịch CRM + chiết khấu 4% (kéo doanh thu về 108%, chi phí +5%)", revMul: 1.08, costMul: 1.05, kpiDelta: +5, onTimeDelta: +2 },
      { code: "cut_production", label: "Thu hẹp sản xuất chờ thị trường hồi phục (doanh thu -22%)", revMul: 0.78, costMul: 0.94, kpiDelta: -5, onTimeDelta: 0 },
    ],
  },
  {
    code: "staff_absence",
    title: "Nhân viên nghỉ đột xuất (5 công nhân xưởng & kho)",
    cause: "Cúm mùa khiến 5 nhân sự khối sản xuất và kho nghỉ phép đột xuất cùng ngày.",
    affectedDept: "Nhân sự HRM · Nhà máy B · Kho D",
    severity: "Trung bình",
    alert: "Thiếu nhân lực ca sáng tại dây chuyền đóng thùng và khu xếp hàng Dock.",
    aiRecommendation: "HRM điều chuyển chéo 3 nhân sự dự phòng + tăng tự động hóa Robot 3 khớp và thưởng phụ cấp ca.",
    decisions: [
      { code: "cross_shift_robot", label: "Điều chuyển chéo ca + phụ cấp động viên (giữ 97% năng suất, chi phí +4%)", revMul: 0.98, costMul: 1.04, kpiDelta: +3, onTimeDelta: -1 },
      { code: "no_backfill", label: "Không bố trí người thay (chậm tiến độ xuất kho -16%)", revMul: 0.86, costMul: 0.99, kpiDelta: -8, onTimeDelta: -15 },
    ],
  },
];

export function runSimulation(db, { scenarioCode, decisionCode, user = null }) {
  const sc = SIMULATOR_SCENARIOS.find((x) => x.code === scenarioCode);
  if (!sc) throw new Error("Tình huống mô phỏng không hợp lệ.");
  const dec = sc.decisions.find((d) => d.code === decisionCode) || sc.decisions[0];

  // Đọc chỉ số nền thực tế từ SQLite (chỉ đọc, KHÔNG sửa bất kỳ bảng vận hành nào!)
  const baseRev = db.prepare("SELECT COALESCE(SUM(total_amount),0) AS v FROM orders WHERE status_stage = 6").get().v || 20000000;
  const baseCost = db.prepare("SELECT COALESCE(SUM(amount),0) AS v FROM expenses").get().v || 10000000;
  const baseDebt = db.prepare("SELECT COALESCE(SUM(total_amount - paid_amount),0) AS v FROM invoices WHERE status IN ('unpaid','partial')").get().v || 3600000;
  const baseKpi = +(db.prepare("SELECT COALESCE(AVG(kpi_score),94) AS v FROM employees").get().v).toFixed(1);
  const baseOnTime = 96;

  const beforeKpi = {
    revenue: Math.round(baseRev),
    expenses: Math.round(baseCost),
    profit: Math.round(baseRev - baseCost),
    debt: Math.round(baseDebt),
    avgKpi: baseKpi,
    onTimeRate: baseOnTime,
  };

  const afterRev = Math.round(baseRev * dec.revMul);
  const afterCost = Math.round(baseCost * dec.costMul);
  const afterDebt = Math.round(baseDebt * (dec.debtMul ?? 1));
  const afterKpi = Math.max(55, Math.min(100, +(baseKpi + dec.kpiDelta).toFixed(1)));
  const afterOnTime = Math.max(40, Math.min(100, baseOnTime + dec.onTimeDelta));

  const afterKpiObj = {
    revenue: afterRev,
    expenses: afterCost,
    profit: afterRev - afterCost,
    debt: afterDebt,
    avgKpi: afterKpi,
    onTimeRate: afterOnTime,
  };

  const profitDiff = afterKpiObj.profit - beforeKpi.profit;
  const summary =
    `[MÔ PHỎNG TÁCH BIỆT — KHÔNG ẢNH HƯỞNG DỮ LIỆU THẬT] Kịch bản "${sc.title}" với quyết định "${dec.label}": ` +
    `Lợi nhuận dự phóng thay đổi ${profitDiff >= 0 ? "+" : ""}${money(profitDiff)}, KPI TB ${beforeKpi.avgKpi}% → ${afterKpiObj.avgKpi}%, Giao đúng hạn ${beforeKpi.onTimeRate}% → ${afterKpiObj.onTimeRate}%.`;

  const info = db
    .prepare(
      `INSERT INTO simulator_runs(scenario_code, scenario_title, decision_code, before_kpi_json, after_kpi_json, summary, is_simulation, created_by)
       VALUES (?,?,?,?,?,?,1,?)`,
    )
    .run(sc.code, sc.title, dec.code, JSON.stringify(beforeKpi), JSON.stringify(afterKpiObj), summary, user?.username || "ceo");

  writeAudit(db, {
    user,
    action: "simulator.run",
    entity: "simulator_runs",
    entityId: info.lastInsertRowid,
    detail: { scenarioCode: sc.code, decisionCode: dec.code, is_simulation: true },
  });

  return {
    id: Number(info.lastInsertRowid),
    is_simulation: true,
    scenario: sc,
    decision: dec,
    before: beforeKpi,
    after: afterKpiObj,
    summary,
    note: `Đã lưu kết quả mô phỏng #${number(Number(info.lastInsertRowid))} vào bảng simulator_runs tách biệt hoàn toàn khỏi sổ kế toán/kho thực.`,
  };
}
