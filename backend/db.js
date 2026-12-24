// Cơ sở dữ liệu SQLite cục bộ thực tế (Node 26 native node:sqlite) cho NovaPop V4.0 Enterprise Ultimate.
// Đủ 22 bảng nghiệp vụ cốt lõi + các bảng phụ trợ, có khóa chính, khóa ngoại, ràng buộc CHECK và giao dịch ACID.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync, copyFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { hashPassword } from "./auth.js";
import { products as MODEL_PRODUCTS, rawMaterials as MODEL_MATERIALS } from "../src/model.js";
import { CREW_DATA } from "../src/world/campus.js";

export const DEFAULT_DB_PATH = resolve(process.cwd(), "data", "novapop.db");

export const ROLES_SEED = [
  {
    code: "admin",
    name: "Quản trị viên",
    description: "Toàn quyền quản trị hệ thống, phân quyền, sao lưu và cấu hình hội nhập",
    permissions: ["*"],
  },
  {
    code: "ceo",
    name: "Tổng giám đốc",
    description: "Xem toàn bộ Dashboard, phê duyệt sản xuất/nghỉ phép, điều hành AI và báo cáo",
    permissions: [
      "dashboard:read", "erp:*", "orders:*", "customers:*", "products:*", "suppliers:*",
      "materials:*", "inventory:*", "bom:*", "production:*", "maintenance:*", "deliveries:*",
      "invoices:*", "payments:*", "expenses:*", "crm:*", "hrm:*", "employees:*",
      "attendance:*", "leaves:*", "payroll:*", "ai:*", "n8n:*", "simulator:*",
      "notifications:*", "audit:read", "backup:read",
    ],
  },
  {
    code: "sales",
    name: "Nhân viên kinh doanh",
    description: "Quản lý đơn hàng, khách hàng, đại lý, CRM và AI Kinh doanh/CSKH",
    permissions: [
      "dashboard:read", "orders:*", "customers:*", "crm:*", "products:read", "inventory:read", "ai:sales", "ai:cskh", "notifications:read",
    ],
  },
  {
    code: "accounting",
    name: "Nhân viên kế toán",
    description: "Quản lý hóa đơn, thanh toán, doanh thu, chi phí, công nợ, bảng lương và đối soát n8n",
    permissions: [
      "dashboard:read", "orders:read", "invoices:*", "payments:*", "expenses:*", "payroll:read", "payroll:approve", "n8n:read", "n8n:sync", "ai:accounting", "notifications:read",
    ],
  },
  {
    code: "warehouse",
    name: "Nhân viên kho",
    description: "Quản lý tồn kho thành phẩm, nguyên vật liệu, nhập/xuất kho và nhà cung cấp",
    permissions: [
      "dashboard:read", "inventory:*", "materials:*", "suppliers:*", "orders:read", "orders:advance", "products:read", "ai:warehouse", "notifications:read",
    ],
  },
  {
    code: "production",
    name: "Nhân viên sản xuất",
    description: "Quản lý kế hoạch sản xuất, định mức BOM, bảo trì thiết bị và dây chuyền 3D",
    permissions: [
      "dashboard:read", "production:*", "bom:*", "materials:read", "maintenance:*", "orders:read", "orders:advance", "ai:production", "notifications:read",
    ],
  },
  {
    code: "hr",
    name: "Nhân viên nhân sự",
    description: "Quản lý hồ sơ nhân viên, phòng ban, chấm công, nghỉ phép, lương thưởng và KPI",
    permissions: [
      "dashboard:read", "hrm:*", "employees:*", "attendance:*", "leaves:*", "payroll:*", "ai:hr", "notifications:read",
    ],
  },
  {
    code: "logistics",
    name: "Nhân viên giao hàng",
    description: "Quản lý vận chuyển, theo dõi xe tải giao hàng và cập nhật trạng thái giao",
    permissions: [
      "dashboard:read", "deliveries:*", "orders:read", "orders:advance", "customers:read", "ai:logistics", "notifications:read",
    ],
  },
];

export const DEMO_USERS_SEED = [
  { username: "admin", password: "Admin@123", full_name: "Quản trị Hệ thống", email: "admin@novapop.vn", role: "admin", actor_id: 21 },
  { username: "ceo", password: "Ceo@123", full_name: "Lê Hải Anh", email: "haianh.ceo@novapop.vn", role: "ceo", actor_id: 7 },
  { username: "sales", password: "Sales@123", full_name: "Trần Thu Thảo", email: "thao.sales@novapop.vn", role: "sales", actor_id: 0 },
  { username: "accounting", password: "Acc@123", full_name: "Nguyễn Ngọc Ánh", email: "anh.acc@novapop.vn", role: "accounting", actor_id: 9 },
  { username: "warehouse", password: "Kho@123", full_name: "Đỗ Mỹ Linh", email: "linh.kho@novapop.vn", role: "warehouse", actor_id: 5 },
  { username: "production", password: "Prod@123", full_name: "Lê Hoàng Nam", email: "nam.prod@novapop.vn", role: "production", actor_id: 3 },
  { username: "hr", password: "Hr@123", full_name: "Vũ Thanh Hằng", email: "hang.hr@novapop.vn", role: "hr", actor_id: 10 },
  { username: "logistics", password: "Log@123", full_name: "Nguyễn Văn Minh", email: "minh.log@novapop.vn", role: "logistics", actor_id: 6 },
];

export const DEPARTMENTS_SEED = [
  { code: "BOD", name: "Ban Điều hành & HĐQT", zone_code: "Khu A", floor: "Tầng 2 & 5", head_name: "Lê Hải Anh" },
  { code: "SALES", name: "Phòng Kinh doanh & CSKH", zone_code: "Khu A", floor: "Tầng 1", head_name: "Trần Thu Thảo" },
  { code: "ACC", name: "Phòng Tài chính Kế toán", zone_code: "Khu A", floor: "Tầng 2", head_name: "Nguyễn Ngọc Ánh" },
  { code: "HR", name: "Phòng Nhân sự & Hành chính", zone_code: "Khu A", floor: "Tầng 2", head_name: "Vũ Thanh Hằng" },
  { code: "MKT", name: "Phòng Marketing & Studio Media", zone_code: "Khu A", floor: "Tầng 2 & 3", head_name: "Bùi Thu Hà" },
  { code: "AI_IT", name: "Trung tâm Điều hành AI & Dữ liệu", zone_code: "Khu A", floor: "Tầng 2 & 3", head_name: "Ngô Khánh Vy" },
  { code: "PROD", name: "Nhà máy Sản xuất, R&D & QC", zone_code: "Khu B", floor: "Xưởng chính", head_name: "Lê Hoàng Nam" },
  { code: "RAW", name: "Kho Nguyên vật liệu (BOM)", zone_code: "Khu C", floor: "Kho C", head_name: "Nguyễn Thị Lan" },
  { code: "WH", name: "Kho Thành phẩm & Xuất hàng", zone_code: "Khu D", floor: "Kho D", head_name: "Đỗ Mỹ Linh" },
  { code: "LOG", name: "Trung tâm Logistics & An ninh", zone_code: "Khu E & G", floor: "Sân vận tải", head_name: "Nguyễn Văn Minh" },
];

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- 1. roles
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  permissions_json TEXT NOT NULL DEFAULT '[]'
);

-- 2. departments
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  zone_code TEXT NOT NULL DEFAULT 'Khu A',
  floor TEXT DEFAULT 'Tầng 1',
  head_name TEXT DEFAULT ''
);

-- 3. employees
CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER UNIQUE,
  emp_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  shift TEXT NOT NULL DEFAULT 'Ca hành chính (08:00-17:00)',
  base_salary INTEGER NOT NULL DEFAULT 12000000 CHECK(base_salary >= 0),
  allowance INTEGER NOT NULL DEFAULT 1500000 CHECK(allowance >= 0),
  kpi_score REAL NOT NULL DEFAULT 92 CHECK(kpi_score >= 0 AND kpi_score <= 100),
  status TEXT NOT NULL DEFAULT 'working' CHECK(status IN ('working','resting','meeting','delivering','on_leave','handling_task')),
  email TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  hire_date TEXT DEFAULT '2025-01-15',
  is_demo INTEGER NOT NULL DEFAULT 1
);

-- 4. users
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT DEFAULT '',
  role_id INTEGER NOT NULL REFERENCES roles(id),
  employee_id INTEGER REFERENCES employees(id),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Bảng phiên đăng nhập phía máy chủ
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

-- 5. customers (Khách hàng, Đại lý & Khách tiềm năng CRM)
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  customer_type TEXT NOT NULL DEFAULT 'dealer' CHECK(customer_type IN ('dealer','customer','lead')),
  crm_stage TEXT NOT NULL DEFAULT 'ordered' CHECK(crm_stage IN ('lead','consulting','quoted','ordered','producing','delivering','paid','aftercare')),
  tier TEXT NOT NULL DEFAULT 'Thân thiết',
  discount_rate REAL NOT NULL DEFAULT 0 CHECK(discount_rate >= 0 AND discount_rate <= 50),
  credit_limit INTEGER NOT NULL DEFAULT 30000000 CHECK(credit_limit >= 0),
  location TEXT NOT NULL,
  contact_name TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  churn_risk TEXT NOT NULL DEFAULT 'low' CHECK(churn_risk IN ('low','medium','high')),
  next_care_date TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  is_demo INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 6. suppliers
CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  contact_name TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  address TEXT DEFAULT '',
  lead_time_days INTEGER NOT NULL DEFAULT 2 CHECK(lead_time_days >= 0),
  rating REAL NOT NULL DEFAULT 4.8 CHECK(rating >= 0 AND rating <= 5),
  is_demo INTEGER NOT NULL DEFAULT 1
);

-- 7. products
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku_index INTEGER UNIQUE,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'thùng (24 lon)',
  unit_price INTEGER NOT NULL CHECK(unit_price > 0),
  unit_cost INTEGER NOT NULL CHECK(unit_cost > 0),
  color TEXT NOT NULL DEFAULT '#7047EB',
  low_threshold INTEGER NOT NULL DEFAULT 28 CHECK(low_threshold >= 0),
  is_active INTEGER NOT NULL DEFAULT 1
);

-- 8. materials
CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mat_index INTEGER UNIQUE,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  per_case REAL NOT NULL CHECK(per_case > 0),
  stock REAL NOT NULL DEFAULT 0 CHECK(stock >= 0),
  low_threshold REAL NOT NULL DEFAULT 100 CHECK(low_threshold >= 0),
  unit_cost REAL NOT NULL DEFAULT 1000 CHECK(unit_cost >= 0),
  supplier_id INTEGER REFERENCES suppliers(id),
  color TEXT NOT NULL DEFAULT '#00D9FF'
);

-- Định mức BOM quan hệ
CREATE TABLE IF NOT EXISTS bom_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  material_id INTEGER NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  qty_per_case REAL NOT NULL CHECK(qty_per_case > 0),
  UNIQUE(product_id, material_id)
);

-- 9. inventory
CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL UNIQUE REFERENCES products(id),
  warehouse_zone TEXT NOT NULL DEFAULT 'Khu D',
  rack_code TEXT NOT NULL DEFAULT 'A01',
  qty INTEGER NOT NULL DEFAULT 0 CHECK(qty >= 0),
  reserved_qty INTEGER NOT NULL DEFAULT 0 CHECK(reserved_qty >= 0),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 10. orders
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  status_stage INTEGER NOT NULL DEFAULT 0 CHECK(status_stage >= 0 AND status_stage <= 7),
  subtotal INTEGER NOT NULL DEFAULT 0 CHECK(subtotal >= 0),
  discount_amount INTEGER NOT NULL DEFAULT 0 CHECK(discount_amount >= 0),
  total_amount INTEGER NOT NULL DEFAULT 0 CHECK(total_amount >= 0),
  need_produce INTEGER NOT NULL DEFAULT 0 CHECK(need_produce >= 0),
  produced_qty INTEGER NOT NULL DEFAULT 0 CHECK(produced_qty >= 0),
  paid INTEGER NOT NULL DEFAULT 0 CHECK(paid IN (0,1)),
  elapsed_sec REAL NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  created_by TEXT DEFAULT 'system',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  delivered_at TEXT,
  is_demo INTEGER NOT NULL DEFAULT 1
);

-- 11. order_items
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  qty INTEGER NOT NULL CHECK(qty > 0 AND qty <= 99999),
  unit_price INTEGER NOT NULL CHECK(unit_price > 0),
  line_total INTEGER NOT NULL CHECK(line_total > 0)
);

-- 12. inventory_transactions
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER REFERENCES products(id),
  material_id INTEGER REFERENCES materials(id),
  tx_type TEXT NOT NULL CHECK(tx_type IN ('in','out','production_in','bom_out','adjustment')),
  qty_delta REAL NOT NULL,
  balance_after REAL NOT NULL CHECK(balance_after >= 0),
  ref_code TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_by TEXT DEFAULT 'system',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 13. production_orders
CREATE TABLE IF NOT EXISTS production_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  order_id TEXT REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  planned_qty INTEGER NOT NULL CHECK(planned_qty > 0),
  completed_qty INTEGER NOT NULL DEFAULT 0 CHECK(completed_qty >= 0),
  line_name TEXT NOT NULL DEFAULT 'Dây chuyền 1 · Đóng lon',
  status TEXT NOT NULL DEFAULT 'pending_approval' CHECK(status IN ('pending_approval','approved','in_progress','completed','cancelled')),
  approved_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

-- 14. deliveries
CREATE TABLE IF NOT EXISTS deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  driver_employee_id INTEGER REFERENCES employees(id),
  vehicle_plate TEXT NOT NULL DEFAULT '65C-150.26',
  destination TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','loading','in_transit','delivered','delayed')),
  delay_reason TEXT DEFAULT '',
  eta_at TEXT,
  delivered_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 15. invoices (UNIQUE order_id chặn tuyệt đối ghi nhận doanh thu trùng lặp!)
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_no TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  subtotal INTEGER NOT NULL CHECK(subtotal >= 0),
  vat_amount INTEGER NOT NULL CHECK(vat_amount >= 0),
  total_amount INTEGER NOT NULL CHECK(total_amount >= 0),
  paid_amount INTEGER NOT NULL DEFAULT 0 CHECK(paid_amount >= 0),
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK(status IN ('unpaid','partial','paid','void')),
  due_date TEXT NOT NULL,
  issued_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 16. payments
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id),
  order_id TEXT NOT NULL REFERENCES orders(id),
  amount INTEGER NOT NULL CHECK(amount > 0),
  method TEXT NOT NULL DEFAULT 'Chuyển khoản ngân hàng',
  reference TEXT DEFAULT '',
  recorded_by TEXT DEFAULT 'accounting',
  paid_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 17. expenses
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL CHECK(category IN ('raw_material','payroll','logistics','maintenance','marketing','utilities')),
  description TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK(amount > 0),
  department_id INTEGER REFERENCES departments(id),
  expense_date TEXT NOT NULL,
  created_by TEXT DEFAULT 'accounting',
  is_demo INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 18. attendance
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL REFERENCES employees(id),
  work_date TEXT NOT NULL,
  shift TEXT NOT NULL DEFAULT 'Ca hành chính',
  check_in TEXT DEFAULT '08:00',
  check_out TEXT DEFAULT '17:00',
  status TEXT NOT NULL DEFAULT 'present' CHECK(status IN ('present','late','on_leave','absent')),
  overtime_hours REAL NOT NULL DEFAULT 0 CHECK(overtime_hours >= 0),
  UNIQUE(employee_id, work_date)
);

-- 19. payroll
CREATE TABLE IF NOT EXISTS payroll (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL REFERENCES employees(id),
  period TEXT NOT NULL,
  base_salary INTEGER NOT NULL CHECK(base_salary >= 0),
  allowance INTEGER NOT NULL DEFAULT 0 CHECK(allowance >= 0),
  bonus INTEGER NOT NULL DEFAULT 0 CHECK(bonus >= 0),
  deduction INTEGER NOT NULL DEFAULT 0 CHECK(deduction >= 0),
  net_salary INTEGER NOT NULL CHECK(net_salary >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','paid')),
  generated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(employee_id, period)
);

-- 20. notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT NOT NULL CHECK(level IN ('info','success','warning','urgent')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_view TEXT NOT NULL DEFAULT 'dashboard',
  ref_id TEXT DEFAULT '',
  is_read INTEGER NOT NULL DEFAULT 0 CHECK(is_read IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 21. audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  username TEXT NOT NULL DEFAULT 'system',
  role_code TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT DEFAULT '',
  detail_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 22. integration_logs
CREATE TABLE IF NOT EXISTS integration_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  idempotency_key TEXT NOT NULL UNIQUE,
  workflow_code TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'webhook',
  order_id TEXT DEFAULT '',
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','success','failed')),
  http_status INTEGER DEFAULT 0,
  response_text TEXT DEFAULT '',
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- === CÁC BẢNG PHỤ TRỢ CHO CRM, HRM, BẢO TRÌ, HỘI NHẬP & MULTI-AI AGENT ===
CREATE TABLE IF NOT EXISTS leave_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL REFERENCES employees(id),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  leave_type TEXT NOT NULL DEFAULT 'Nghỉ phép năm',
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  approved_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS equipment_maintenance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  machine_name TEXT NOT NULL,
  zone_code TEXT NOT NULL DEFAULT 'Khu B',
  status TEXT NOT NULL DEFAULT 'operational' CHECK(status IN ('operational','maintenance_due','fault','repairing')),
  last_service_date TEXT NOT NULL,
  next_service_date TEXT NOT NULL,
  technician TEXT DEFAULT 'Lê Hoàng Nam',
  cost INTEGER NOT NULL DEFAULT 0 CHECK(cost >= 0),
  notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS crm_activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK(activity_type IN ('call','meeting','quote','email','care')),
  summary TEXT NOT NULL,
  owner_name TEXT NOT NULL DEFAULT 'Trần Thu Thảo',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  order_id TEXT DEFAULT '',
  subject TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','resolved')),
  resolution TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS integration_configs (
  channel TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  endpoint_url TEXT DEFAULT '',
  has_secret INTEGER NOT NULL DEFAULT 0,
  secret_value TEXT DEFAULT '',
  safe_mode INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_code TEXT NOT NULL,
  from_agent TEXT DEFAULT 'user',
  title TEXT NOT NULL,
  detail TEXT DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','done','transferred')),
  ref_id TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_code TEXT NOT NULL,
  username TEXT DEFAULT 'ceo',
  prompt TEXT NOT NULL,
  reply TEXT NOT NULL,
  engine_mode TEXT NOT NULL DEFAULT 'rules_naive_bayes_local',
  requires_confirm INTEGER NOT NULL DEFAULT 0,
  draft_json TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS simulator_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scenario_code TEXT NOT NULL,
  scenario_title TEXT NOT NULL,
  decision_code TEXT NOT NULL,
  before_kpi_json TEXT NOT NULL,
  after_kpi_json TEXT NOT NULL,
  summary TEXT NOT NULL,
  is_simulation INTEGER NOT NULL DEFAULT 1,
  created_by TEXT DEFAULT 'ceo',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- === CÁC BẢNG TÍCH HỢP ZALO BOT API CHÍNH THỨC (BOT NOVA AI) ===
CREATE TABLE IF NOT EXISTS zalo_bot_users (
  chat_id TEXT PRIMARY KEY,
  zalo_user_id TEXT DEFAULT '',
  display_name TEXT NOT NULL DEFAULT 'Khách Zalo',
  role_code TEXT NOT NULL DEFAULT 'customer',
  linked_username TEXT DEFAULT '',
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS zalo_bot_pending_orders (
  chat_id TEXT PRIMARY KEY,
  draft_json TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS zalo_bot_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id TEXT UNIQUE,
  chat_id TEXT NOT NULL,
  sender_name TEXT DEFAULT '',
  role_code TEXT DEFAULT 'customer',
  intent TEXT DEFAULT 'chat',
  incoming_text TEXT NOT NULL DEFAULT '',
  reply_text TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ok',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- === BẢNG MỆNH LỆNH RA LỆNH NPC 3D (WEB + GIỌNG NÓI + CHỈ ĐIỂM 3D + ZALO BOT TỪ XA) ===
CREATE TABLE IF NOT EXISTS npc_commands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL DEFAULT 'web',
  issued_by TEXT NOT NULL DEFAULT 'Tổng Giám đốc Lê Hải Anh',
  command_key TEXT NOT NULL,
  command_text TEXT NOT NULL,
  target_label TEXT NOT NULL DEFAULT 'Toàn bộ 40 nhân sự',
  actor_ids_json TEXT NOT NULL DEFAULT '[]',
  target_x REAL,
  target_z REAL,
  status TEXT NOT NULL DEFAULT 'dispatched',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

export function withTransaction(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {}
    throw err;
  }
}

function mapDeptCode(crewItem) {
  const d = (crewItem.dept || "").toLowerCase();
  if (d.includes("giám đốc") || d.includes("hđqt") || d.includes("ban giám đốc")) return "BOD";
  if (d.includes("kinh doanh") || d.includes("cskh") || d.includes("sảnh") || d.includes("quảng trường")) return "SALES";
  if (d.includes("kế toán") || d.includes("tài chính")) return "ACC";
  if (d.includes("nhân sự") || d.includes("pháp chế") || d.includes("sinh hoạt") || d.includes("căn tin")) return "HR";
  if (d.includes("marketing") || d.includes("studio")) return "MKT";
  if (d.includes("ai") || d.includes("it") || d.includes("dữ liệu")) return "AI_IT";
  if (d.includes("khu b") || d.includes("nhà máy")) return "PROD";
  if (d.includes("khu c") || d.includes("nguyên liệu")) return "RAW";
  if (d.includes("khu d") || d.includes("thành phẩm")) return "WH";
  return "LOG";
}

function seedDemoData(db) {
  withTransaction(db, () => {
    // 1. Roles
    const insRole = db.prepare(
      "INSERT OR IGNORE INTO roles(code, name, description, permissions_json) VALUES(?,?,?,?)",
    );
    for (const r of ROLES_SEED) {
      insRole.run(r.code, r.name, r.description, JSON.stringify(r.permissions));
    }

    // 2. Departments
    const insDept = db.prepare(
      "INSERT OR IGNORE INTO departments(code, name, zone_code, floor, head_name) VALUES(?,?,?,?,?)",
    );
    for (const dep of DEPARTMENTS_SEED) {
      insDept.run(dep.code, dep.name, dep.zone_code, dep.floor, dep.head_name);
    }
    const deptByCode = Object.fromEntries(
      db.prepare("SELECT id, code FROM departments").all().map((r) => [r.code, r.id]),
    );

    // 3. Employees (40 nhân sự đồng bộ 1:1 với 40 nhân vật 3D CREW_DATA!)
    const insEmp = db.prepare(`
      INSERT OR IGNORE INTO employees(
        actor_id, emp_code, full_name, role_title, department_id, shift,
        base_salary, allowance, kpi_score, status, email, phone, hire_date, is_demo
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)
    `);
    for (const c of CREW_DATA) {
      const dCode = mapDeptCode(c);
      const isExec = c.id === 7 || c.id === 38;
      const isLead = /trưởng|giám đốc|đạo diễn|chuyên gia/i.test(c.role);
      const baseSalary = isExec ? 42000000 : isLead ? 22000000 : 12500000 + (c.id % 5) * 800000;
      const allowance = isExec ? 6000000 : isLead ? 3000000 : 1500000;
      const shift = dCode === "PROD" || dCode === "WH" ? "Ca 1 (07:30-16:30)" : "Ca hành chính (08:00-17:00)";
      const empCode = "NV-" + String(c.id + 1).padStart(3, "0");
      insEmp.run(
        c.id,
        empCode,
        c.name,
        c.role,
        deptByCode[dCode] || deptByCode.SALES,
        shift,
        baseSalary,
        allowance,
        c.kpiBase || 92,
        "working",
        `nv${String(c.id + 1).padStart(2, "0")}@novapop.vn`,
        `090${String(1502000 + c.id * 137).slice(0, 7)}`,
        "2025-01-15",
      );
    }

    // 4. Users (8 tài khoản demo ứng với 8 vai trò RBAC)
    const roleByCode = Object.fromEntries(
      db.prepare("SELECT id, code FROM roles").all().map((r) => [r.code, r.id]),
    );
    const empByActor = Object.fromEntries(
      db.prepare("SELECT id, actor_id FROM employees").all().map((r) => [r.actor_id, r.id]),
    );
    const insUser = db.prepare(`
      INSERT OR IGNORE INTO users(username, password_hash, full_name, email, role_id, employee_id, is_active)
      VALUES (?,?,?,?,?,?,1)
    `);
    for (const u of DEMO_USERS_SEED) {
      insUser.run(
        u.username,
        hashPassword(u.password),
        u.full_name,
        u.email,
        roleByCode[u.role],
        empByActor[u.actor_id] || null,
      );
    }

    // 5. Suppliers
    const insSup = db.prepare(`
      INSERT OR IGNORE INTO suppliers(code, name, category, contact_name, phone, email, address, lead_time_days, rating, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,1)
    `);
    const suppliersSeed = [
      ["NCC-01", "Công ty Bao bì Nhôm Miền Tây", "Vỏ lon & nắp nhôm", "Nguyễn Thành Đạt", "0292-3812-101", "kinhdoanh@baobimientay.vn", "KCN Trà Nóc 1, Cần Thơ", 2, 4.9],
      ["NCC-02", "Nhà máy Đường Mía Hậu Giang", "Đường tinh luyện", "Lê Văn Sơn", "0293-3876-202", "sales@duonghaugiang.vn", "Phụng Hiệp, Hậu Giang", 2, 4.8],
      ["NCC-03", "Trung tâm Lọc RO Mekong Pure", "Nước tinh khiết RO", "Trần Thị Bích", "0292-3744-303", "ro@mekongpure.vn", "Bình Thủy, Cần Thơ", 1, 4.9],
      ["NCC-04", "Công ty Khí Thực phẩm Việt Nam", "Khí CO₂ thực phẩm", "Phạm Quốc Cường", "028-3899-404", "co2@khithucpham.vn", "KCN Hiệp Phước, TP.HCM", 3, 4.7],
      ["NCC-05", "Viện Hương liệu Tự nhiên Nam Bộ", "Tinh dầu & hương liệu", "Đỗ Hoàng Mai", "028-3711-505", "huonglieu@namboaroma.vn", "Thủ Đức, TP.HCM", 3, 4.8],
    ];
    for (const sup of suppliersSeed) insSup.run(...sup);
    const supIds = db.prepare("SELECT id FROM suppliers ORDER BY id").all().map((r) => r.id);

    // 6. Products & Inventory
    const insProd = db.prepare(`
      INSERT OR IGNORE INTO products(sku_index, code, name, unit, unit_price, unit_cost, color, low_threshold, is_active)
      VALUES (?,?,?,?,?,?,?,?,1)
    `);
    const insInv = db.prepare(`
      INSERT OR IGNORE INTO inventory(product_id, warehouse_zone, rack_code, qty, reserved_qty)
      VALUES (?,?,?,?,0)
    `);
    const racks = ["A01", "B01", "C01", "D01"];
    MODEL_PRODUCTS.forEach((p, idx) => {
      const unitCost = Math.round(p.price * 0.58);
      insProd.run(idx, p.code, p.name, "thùng (24 lon)", p.price, unitCost, p.color, 28);
      const prodRow = db.prepare("SELECT id FROM products WHERE code = ?").get(p.code);
      insInv.run(prodRow.id, "Khu D", racks[idx], p.stock);
    });

    // 7. Materials & BOM
    const insMat = db.prepare(`
      INSERT OR IGNORE INTO materials(mat_index, code, name, unit, per_case, stock, low_threshold, unit_cost, supplier_id, color)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `);
    const matCosts = [1800, 19000, 1200, 32000, 48000];
    MODEL_MATERIALS.forEach((m, idx) => {
      insMat.run(idx, m.code, m.name, m.unit, m.perCase, m.stock, m.low, matCosts[idx], supIds[idx % supIds.length], m.color);
    });
    const prodRows = db.prepare("SELECT id FROM products ORDER BY sku_index").all();
    const matRows = db.prepare("SELECT id, per_case FROM materials ORDER BY mat_index").all();
    const insBom = db.prepare("INSERT OR IGNORE INTO bom_items(product_id, material_id, qty_per_case) VALUES (?,?,?)");
    for (const pr of prodRows) {
      for (const mr of matRows) insBom.run(pr.id, mr.id, mr.per_case);
    }

    // 8. Customers & Dealers (4 đại lý chính thức + 2 khách B2B/tiềm năng CRM!)
    const insCust = db.prepare(`
      INSERT OR IGNORE INTO customers(
        code, name, customer_type, crm_stage, tier, discount_rate, credit_limit,
        location, contact_name, phone, email, churn_risk, next_care_date, notes, is_demo
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)
    `);
    const customersSeed = [
      ["DL-001", "Minh Phát", "dealer", "aftercare", "Đối tác VIP", 5, 60000000, "Quận Ninh Kiều, Cần Thơ", "Anh Nguyễn Minh Phát", "0907-111-222", "minhphat@daily.vn", "low", "2026-12-28", "Đại lý mặt tiền số 1 · Doanh số dẫn đầu"],
      ["DL-002", "Hồng Hà", "dealer", "paid", "Thân thiết", 3, 45000000, "Quận Cái Răng, Cần Thơ", "Chị Trần Hồng Hà", "0907-333-444", "hongha@daily.vn", "low", "2026-12-26", "Thanh toán đúng hạn, ưa chuộng Cam Nắng"],
      ["DL-003", "An Nhiên", "dealer", "aftercare", "Thân thiết", 3, 40000000, "Quận Bình Thủy, Cần Thơ", "Chị Lê An Nhiên", "0907-555-666", "annhien@daily.vn", "medium", "2026-12-23", "Cần nhắc công nợ đơn NP-1003 và chăm sóc định kỳ"],
      ["DL-004", "Tây Đô", "dealer", "paid", "Đối tác VIP", 4, 55000000, "Quận Ô Môn, Cần Thơ", "Anh Võ Tây Đô", "0907-777-888", "taydo@daily.vn", "low", "2026-12-29", "Kênh phân phối mạnh vị Dâu Hồng"],
      ["KH-005", "Chuỗi Siêu thị Mekong Mart", "customer", "quoted", "Khách doanh nghiệp", 6, 120000000, "TP. Cần Thơ & Vĩnh Long", "Chị Phan Thanh Thảo", "0918-222-999", "procurement@mekongmart.vn", "medium", "2026-12-24", "Đã gửi báo giá 500 thùng Tết 2027"],
      ["LD-006", "Hệ thống Café Xanh Cần Thơ", "lead", "consulting", "Tiềm năng", 2, 25000000, "Quận Ninh Kiều, Cần Thơ", "Anh Huỳnh Gia Bảo", "0939-888-777", "baohg@cafexanh.vn", "high", "2026-12-22", "Khách tiềm năng cần tư vấn combo Chanh Bạc Hà"],
    ];
    for (const c of customersSeed) insCust.run(...c);
    const custIds = db.prepare("SELECT id FROM customers ORDER BY id").all().map((r) => r.id);

    // 9. Demo Orders, Order Items, Invoices, Payments, Deliveries & Inventory Transactions (đồng bộ chính xác với V3!)
    const now = Date.now();
    const dAgo = (days) => new Date(now - days * 86400000).toISOString();
    const demoOrders = [
      { id: "NP-1001", custIdx: 0, skuIdx: 0, qty: 24, stage: 6, made: 0, paid: 1, daysAgo: 26 },
      { id: "NP-1002", custIdx: 1, skuIdx: 1, qty: 18, stage: 6, made: 0, paid: 1, daysAgo: 18 },
      { id: "NP-1003", custIdx: 2, skuIdx: 2, qty: 20, stage: 6, made: 6, paid: 0, daysAgo: 10 },
      { id: "NP-1004", custIdx: 3, skuIdx: 3, qty: 16, stage: 6, made: 0, paid: 1, daysAgo: 5 },
      { id: "NP-1005", custIdx: 0, skuIdx: 1, qty: 22, stage: 6, made: 8, paid: 1, daysAgo: 2 },
      { id: "NP-1006", custIdx: 1, skuIdx: 2, qty: 15, stage: 0, made: 0, paid: 0, daysAgo: 1 },
      { id: "NP-1007", custIdx: 0, skuIdx: 0, qty: 60, stage: 0, made: 0, paid: 0, daysAgo: 0 },
    ];
    const insOrd = db.prepare(`
      INSERT OR IGNORE INTO orders(id, customer_id, status_stage, subtotal, discount_amount, total_amount, need_produce, produced_qty, paid, notes, created_by, created_at, delivered_at, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)
    `);
    const insItem = db.prepare("INSERT INTO order_items(order_id, product_id, qty, unit_price, line_total) VALUES (?,?,?,?,?)");
    const insInvDoc = db.prepare(`
      INSERT OR IGNORE INTO invoices(invoice_no, order_id, customer_id, subtotal, vat_amount, total_amount, paid_amount, status, due_date, issued_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `);
    const insPay = db.prepare("INSERT INTO payments(invoice_id, order_id, amount, method, reference, recorded_by, paid_at) VALUES (?,?,?,?,?,?,?)");
    const insDel = db.prepare(`
      INSERT OR IGNORE INTO deliveries(code, order_id, driver_employee_id, vehicle_plate, destination, status, delivered_at, created_at)
      VALUES (?,?,?,?,?,?,?,?)
    `);
    const insTx = db.prepare(`
      INSERT INTO inventory_transactions(product_id, material_id, tx_type, qty_delta, balance_after, ref_code, note, created_by, created_at)
      VALUES (?,?,?,?,?,?,?,?,?)
    `);
    const driverEmp = db.prepare("SELECT id FROM employees WHERE actor_id = 6").get();
    const custRows = db.prepare("SELECT id, location FROM customers ORDER BY id").all();

    for (const o of demoOrders) {
      const prod = MODEL_PRODUCTS[o.skuIdx];
      const prodId = prodRows[o.skuIdx].id;
      const custId = custIds[o.custIdx];
      const total = o.qty * prod.price;
      const createdAt = dAgo(o.daysAgo);
      const deliveredAt = o.stage === 6 ? dAgo(Math.max(0, o.daysAgo - 0.2)) : null;
      const info = insOrd.run(
        o.id, custId, o.stage, total, 0, total, 0, o.made, o.paid,
        "[Dữ liệu mẫu V4.0]", "sales", createdAt, deliveredAt,
      );
      if (info.changes > 0) {
        insItem.run(o.id, prodId, o.qty, prod.price, total);
        if (o.stage === 6) {
          const net = Math.round(total / 1.08);
          const vat = total - net;
          const invNo = "HD-" + o.id;
          const due = new Date(Date.parse(deliveredAt) + 7 * 86400000).toISOString().slice(0, 10);
          insInvDoc.run(
            invNo, o.id, custId, net, vat, total, o.paid ? total : 0,
            o.paid ? "paid" : "unpaid", due, deliveredAt,
          );
          if (o.paid) {
            const invRow = db.prepare("SELECT id FROM invoices WHERE order_id = ?").get(o.id);
            insPay.run(invRow.id, o.id, total, "Chuyển khoản Vietcombank", "CK-" + o.id, "accounting", deliveredAt);
          }
          insDel.run(
            "VC-" + o.id, o.id, driverEmp?.id || null, "65C-150.26",
            custRows[o.custIdx].location, "delivered", deliveredAt, createdAt,
          );
          insTx.run(prodId, null, "out", -o.qty, prod.stock, o.id, "Xuất kho giao hàng [Dữ liệu mẫu]", "warehouse", deliveredAt);
        }
      }
    }

    // 10. Expenses mẫu (cho phép Dashboard tính Lợi nhuận thật = Doanh thu - Chi phí!)
    const expCount = db.prepare("SELECT COUNT(*) AS c FROM expenses").get().c;
    if (expCount === 0) {
      const insExp = db.prepare(
        "INSERT INTO expenses(category, description, amount, department_id, expense_date, created_by, is_demo) VALUES (?,?,?,?,?,?,1)",
      );
      const today = new Date().toISOString().slice(0, 10);
      const expensesSeed = [
        ["raw_material", "Nhập lô vỏ lon nhôm & đường mía đầu kỳ Khu C [Mẫu]", 5400000, deptByCode.RAW, dAgo(20).slice(0, 10)],
        ["utilities", "Điện vận hành 3 dây chuyền Nhà máy Khu B [Mẫu]", 1850000, deptByCode.PROD, dAgo(12).slice(0, 10)],
        ["logistics", "Nhiên liệu & bảo dưỡng đội xe tải Khu E [Mẫu]", 1420000, deptByCode.LOG, dAgo(8).slice(0, 10)],
        ["marketing", "Quay TVC 4 hương vị tại Studio Media Tầng 3 [Mẫu]", 2100000, deptByCode.MKT, dAgo(4).slice(0, 10)],
        ["maintenance", "Bảo trì định kỳ đầu chiết rót Dây chuyền 1 [Mẫu]", 980000, deptByCode.PROD, today],
      ];
      for (const ex of expensesSeed) insExp.run(...ex, "accounting");
    }

    // 11. Attendance & Payroll mẫu
    const todayStr = new Date().toISOString().slice(0, 10);
    const periodStr = todayStr.slice(0, 7);
    const allEmps = db.prepare("SELECT id, shift, base_salary, allowance, kpi_score FROM employees").all();
    const insAtt = db.prepare(
      "INSERT OR IGNORE INTO attendance(employee_id, work_date, shift, check_in, check_out, status, overtime_hours) VALUES (?,?,?,?,?,?,?)",
    );
    const insPayr = db.prepare(
      "INSERT OR IGNORE INTO payroll(employee_id, period, base_salary, allowance, bonus, deduction, net_salary, status) VALUES (?,?,?,?,?,?,?,?)",
    );
    for (const e of allEmps) {
      const late = e.id % 13 === 0;
      insAtt.run(e.id, todayStr, e.shift, late ? "08:18" : "07:55", "17:05", late ? "late" : "present", e.id % 5 === 0 ? 1.5 : 0);
      const bonus = Math.round((e.kpi_score >= 95 ? 1800000 : 900000));
      const ded = late ? 150000 : 0;
      const net = e.base_salary + e.allowance + bonus - ded;
      insPayr.run(e.id, periodStr, e.base_salary, e.allowance, bonus, ded, net, "approved");
    }

    // 12. Leave requests mẫu
    const lvCount = db.prepare("SELECT COUNT(*) AS c FROM leave_requests").get().c;
    if (lvCount === 0) {
      const emp28 = db.prepare("SELECT id FROM employees WHERE actor_id = 28").get();
      if (emp28) {
        db.prepare(
          "INSERT INTO leave_requests(employee_id, start_date, end_date, leave_type, reason, status) VALUES (?,?,?,?,?,'pending')",
        ).run(emp28.id, todayStr, todayStr, "Nghỉ phép năm", "Giải quyết việc gia đình (chờ HR/TGĐ duyệt)");
      }
    }

    // 13. Equipment maintenance mẫu (1 máy đến hạn bảo trì để cảnh báo 3D + thông báo!)
    const insEq = db.prepare(`
      INSERT OR IGNORE INTO equipment_maintenance(code, machine_name, zone_code, status, last_service_date, next_service_date, technician, cost, notes)
      VALUES (?,?,?,?,?,?,?,?,?)
    `);
    const eqSeed = [
      ["TB-01", "Dây chuyền 1 · Chiết rót Lon NovaPop", "Khu B", "operational", "2026-11-20", "2027-01-20", "Lê Hoàng Nam", 950000, "Vận hành ổn định 240 lon/phút"],
      ["TB-02", "Dây chuyền 2 · Đóng chai PET tự động", "Khu B", "maintenance_due", "2026-10-15", todayStr, "Nguyễn Minh Khôi", 1200000, "Đến hạn tra dầu băng tải & kiểm tra đầu đóng nắp"],
      ["TB-03", "Cánh tay Robot 3 khớp đóng thùng #1", "Khu B", "operational", "2026-12-01", "2027-02-01", "Trần Đức Huy", 850000, "Hiệu chuẩn khớp servo đạt chuẩn"],
      ["TB-04", "Xe nâng điện Heli #1 · Kho Thành phẩm", "Khu D", "operational", "2026-12-05", "2027-02-05", "Phạm Gia Bảo", 600000, "Pin Lithium 96%"],
    ];
    for (const eq of eqSeed) insEq.run(...eq);

    // 14. CRM Activities & Tickets mẫu
    if (db.prepare("SELECT COUNT(*) AS c FROM crm_activities").get().c === 0) {
      const insAct = db.prepare("INSERT INTO crm_activities(customer_id, activity_type, summary, owner_name) VALUES (?,?,?,?)");
      insAct.run(custIds[0], "call", "Xác nhận đơn NP-1007 (60 thùng Nova Cola) và ưu đãi VIP 5%", "Trần Thu Thảo");
      insAct.run(custIds[2], "email", "Gửi bảng đối chiếu công nợ đơn NP-1003 quá hạn thanh toán", "Nguyễn Ngọc Ánh");
      insAct.run(custIds[4], "quote", "Gửi báo giá chương trình 500 thùng Tết cho Mekong Mart", "Trần Thu Thảo");
    }
    if (db.prepare("SELECT COUNT(*) AS c FROM crm_tickets").get().c === 0) {
      db.prepare(
        "INSERT INTO crm_tickets(ticket_code, customer_id, order_id, subject, priority, status, resolution) VALUES (?,?,?,?,?,?,?)",
      ).run("CSKH-001", custIds[2], "NP-1003", "Đề nghị bổ sung chứng từ VAT điện tử & gia hạn thanh toán 3 ngày", "medium", "open", "");
    }

    // 15. Integration Configs (5 kênh tùy chọn — mặc định safe_mode = 1, không bao giờ gửi người thật khi kiểm thử!)
    const insCfg = db.prepare(`
      INSERT OR IGNORE INTO integration_configs(channel, display_name, enabled, endpoint_url, has_secret, safe_mode)
      VALUES (?,?,?,?,0,1)
    `);
    const cfgSeed = [
      ["webhook", "n8n Webhook cục bộ (:5678)", 1, "http://127.0.0.1:5678/webhook/novapop-giao-hang"],
      ["gmail", "Gmail SMTP / n8n Gmail Node", 0, "http://127.0.0.1:5678/webhook/novapop-gmail"],
      ["telegram", "Telegram Bot Cảnh báo", 0, "http://127.0.0.1:5678/webhook/novapop-telegram"],
      ["google_sheets", "Google Sheets Sổ Doanh thu", 0, "http://127.0.0.1:5678/webhook/novapop-sheets"],
      ["zalo_oa", "Zalo OA Chăm sóc Đại lý", 0, "http://127.0.0.1:5678/webhook/novapop-zalo"],
    ];
    for (const cf of cfgSeed) insCfg.run(...cf);

    // 16. Initial Notifications (phản ánh đúng dữ liệu thật trong DB!)
    if (db.prepare("SELECT COUNT(*) AS c FROM notifications").get().c === 0) {
      const insNotif = db.prepare(
        "INSERT INTO notifications(level, category, title, message, target_view, ref_id) VALUES (?,?,?,?,?,?)",
      );
      insNotif.run("warning", "inventory", "Đơn NP-1007 cần sản xuất bổ sung", "Đại lý Minh Phát đặt 60 thùng Nova Cola, kho D còn 36 thùng — cần lập lệnh sản xuất 24 thùng.", "orders", "NP-1007");
      insNotif.run("warning", "maintenance", "Thiết bị TB-02 đến hạn bảo trì", "Dây chuyền 2 · Đóng chai PET tại Khu B đã đến lịch bảo trì định kỳ hôm nay.", "factory", "TB-02");
      insNotif.run("urgent", "debt", "Công nợ đơn NP-1003 cần thu hồi", "Đại lý An Nhiên còn công nợ 3.600.000 ₫ (đơn NP-1003 quá hạn 3 ngày).", "clients", "NP-1003");
      insNotif.run("info", "hr", "Có 1 đơn xin nghỉ phép chờ duyệt", "Nhân viên Đặng Quốc Bảo đã gửi yêu cầu nghỉ phép năm cần phòng Nhân sự phê duyệt.", "staff", "LV-1");
    }

    // 17. Initial AI Tasks
    if (db.prepare("SELECT COUNT(*) AS c FROM ai_tasks").get().c === 0) {
      const insAiT = db.prepare("INSERT INTO ai_tasks(agent_code, from_agent, title, detail, priority, status, ref_id) VALUES (?,?,?,?,?,?,?)");
      insAiT.run("ceo", "system", "Rà soát báo cáo KPI tổng hợp tuần", "Tổng hợp doanh thu, chi phí, lợi nhuận & công nợ toàn công ty", "high", "open", "");
      insAiT.run("production", "sales", "Chuẩn bị kế hoạch sản xuất 24 thùng Nova Cola cho NP-1007", "Kiểm tra BOM Khu C trước khi chạy Dây chuyền 1", "high", "open", "NP-1007");
      insAiT.run("accounting", "system", "Thu hồi công nợ đơn NP-1003 (Đại lý An Nhiên)", "Số tiền cần thu: 3.600.000 ₫", "medium", "open", "NP-1003");
      insAiT.run("hr", "system", "Xét duyệt yêu cầu nghỉ phép chờ xử lý", "Kiểm tra ca trực và phê duyệt trong HRM", "medium", "open", "LV-1");
    }
  });
}

export function createDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ":memory:") {
    mkdirSync(dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(SCHEMA_SQL);
  seedDemoData(db);
  return db;
}

export function resetDemoDatabase(db) {
  withTransaction(db, () => {
    db.exec("PRAGMA foreign_keys = OFF");
    const tables = [
      "payments", "invoices", "deliveries", "production_orders", "order_items",
      "inventory_transactions", "orders", "inventory", "bom_items", "materials",
      "products", "suppliers", "crm_activities", "crm_tickets", "customers",
      "expenses", "attendance", "payroll", "leave_requests", "equipment_maintenance",
      "notifications", "audit_logs", "integration_logs", "integration_configs",
      "ai_tasks", "ai_history", "simulator_runs", "npc_commands", "zalo_bot_logs", "zalo_bot_pending_orders",
      "zalo_bot_users", "sessions", "users", "employees",
      "departments", "roles",
    ];
    for (const t of tables) db.exec(`DELETE FROM ${t}`);
    db.exec("PRAGMA foreign_keys = ON");
  });
  seedDemoData(db);
  return { ok: true, resetAt: new Date().toISOString() };
}

export function backupDatabaseFile(dbPath = DEFAULT_DB_PATH) {
  if (dbPath === ":memory:" || !existsSync(dbPath)) return null;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const out = resolve(dirname(dbPath), `novapop-backup-${stamp}.db`);
  copyFileSync(dbPath, out);
  return out;
}

export function writeAudit(db, { user = null, action, entity, entityId = "", detail = {} }) {
  db.prepare(
    "INSERT INTO audit_logs(user_id, username, role_code, action, entity, entity_id, detail_json) VALUES (?,?,?,?,?,?,?)",
  ).run(
    user?.id ?? null,
    user?.username || "system",
    user?.role_code || "system",
    action,
    entity,
    String(entityId),
    JSON.stringify(detail),
  );
}

export function pushNotification(db, { level = "info", category = "system", title, message, targetView = "dashboard", refId = "" }) {
  db.prepare(
    "INSERT INTO notifications(level, category, title, message, target_view, ref_id) VALUES (?,?,?,?,?,?)",
  ).run(level, category, title, message, targetView, String(refId));
}
