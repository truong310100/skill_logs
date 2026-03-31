# Help-Log — CRUD + Logging + WAL/ARIES Recovery

> **Mục đích**: Bài tập học tập — Node.js + Express + Edge.js + TailwindCSS + Sequelize + MSSQL
>
> **Kiến trúc**: Clean Architecture — OOP — SOLID
>
> **Core concept**: Mỗi thao tác CRUD đều ghi log (audit + system), hỗ trợ backup/restore theo WAL/ARIES.

---

## Mục lục

- [Cài đặt](#cài-đặt)
- [Chạy project](#chạy-project)
- [Kiến trúc](#kiến-trúc)
- [Database schema](#database-schema)
- [SOLID Principles](#solid-principles)
- [WAL vs ARIES — Lý thuyết](#wal-vs-aries--lý-thuyết)
- [Luồng CRUD với full logging](#luồng-crud-với-full-logging)

---

## Cài đặt

```bash
# 1. Clone repo
git clone <repo-url>
cd help-log

# 2. Install dependencies
npm install

# 3. Copy .env
cp .env.example .env
# Sửa thông tin MSSQL trong .env

# 4. Chạy
npm run dev
```

**Yêu cầu:**
- Node.js >= 18
- Microsoft SQL Server (local hoặc Docker)

---

## Chạy project

```bash
npm run dev     # Development (nodemon auto-reload)
npm start       # Production
```

Mặc định chạy tại `http://localhost:3000`

---

## Kiến trúc

Project áp dụng **Clean Architecture** — chia thành 4 layers rõ ràng:

```
src/
├── core/                    ← DOMAIN LAYER (entities, interfaces, errors)
│   ├── entities/            │  Không phụ thuộc framework
│   ├── interfaces/          │  Định nghĩa contract (IProductRepository...)
│   └── errors/              │  Custom error hierarchy
│
├── application/             ← APPLICATION LAYER (use cases / services)
│   ├── services/            │  Orchestrate business logic
│   └── dto/                 │  Validate + transform input
│
├── infrastructure/          ← INFRASTRUCTURE LAYER (implementations)
│   ├── database/            │  Sequelize models + repositories
│   ├── logging/             │  log4js + SystemLogger
│   └── middleware/          │  Express middleware
│
├── presentation/            ← PRESENTATION LAYER (HTTP interface)
│   ├── controllers/         │  Thin controllers
│   ├── routes/              │  Route definitions
│   └── views/               │  Edge.js templates (SSR)
│
├── config/                  ← Config (database, logger)
└── shared/                  ← Cross-cutting (constants, helpers, correlationStore)
```

**Dependency Rule**: Mũi tên phụ thuộc luôn hướng VÀO trong.
```
Presentation → Application → Core ← Infrastructure
```

---

## Database schema

### 4 bảng chính:

| Bảng | Mục đích |
|------|----------|
| `products` | CRUD target — sản phẩm |
| `audit_logs` | Audit trail — ai thay đổi gì, khi nào |
| `system_logs` | System log — level, category, correlationId |
| `wal_logs` | Write-Ahead Log — WAL/ARIES recovery |

### Quan hệ:
- `audit_logs.entity_id` → `products.id`
- `wal_logs.entity_id` → `products.id`
- Tất cả log tables có `correlation_id` để trace request

---

## SOLID Principles

| Principle | Áp dụng cụ thể trong project |
|-----------|-------------------------------|
| **S** — Single Responsibility | Mỗi class 1 nhiệm vụ: Controller chỉ route, Service chỉ logic, Repository chỉ DB, Entity chỉ validation |
| **O** — Open/Closed | Thêm behavior mới bằng inject service vào constructor (composition), không sửa code có sẵn. Error hierarchy mở rộng bằng subclass. |
| **L** — Liskov Substitution | Mọi Repository implement interface → swap được (mock cho test). Mọi ServiceError subclass thay thế được ServiceError. |
| **I** — Interface Segregation | Tách interface nhỏ: `IProductRepository`, `IAuditLogRepository`, `IWalLogRepository` — mỗi interface chỉ chứa operations cần thiết. |
| **D** — Dependency Inversion | Service depend on interface (abstraction). Concrete class được inject từ Composition Root (`app.js`). Không import trực tiếp. |

---

## WAL vs ARIES — Lý thuyết

### WAL — Write-Ahead Logging

**Quy tắc số 1**: *"PHẢI ghi log TRƯỚC khi flush data page ra disk"*

#### Tại sao cần WAL?

Khi hệ thống crash giữa chừng một thao tác ghi:
- **Không có WAL**: Data corruption — nửa record cũ, nửa record mới
- **Có WAL**: Recovery từ log — biết chính xác cần redo hay undo

#### WAL trong project này

```
CRUD Operation Flow:
1. BEGIN TRANSACTION
2. Đọc before_image (snapshot hiện tại)
3. ★ GHI WAL LOG (status = PENDING) ← WRITE-AHEAD
4. Thực hiện thay đổi data (INSERT/UPDATE/DELETE)
5. Cập nhật WAL status = COMMITTED
6. Ghi audit log
7. COMMIT TRANSACTION
```

**Ưu điểm WAL:**
- Sequential write → nhanh hơn random write
- Crash recovery được đảm bảo
- Có thể undo/redo từng thao tác

**Nhược điểm:**
- Log file tăng liên tục → cần checkpoint
- Thêm overhead cho mỗi write operation

---

### ARIES — Algorithm for Recovery and Isolation Exploiting Semantics

ARIES là thuật toán recovery **tiêu chuẩn công nghiệp** (IBM, 1992), được dùng trong hầu hết RDBMS hiện đại (SQL Server, PostgreSQL, MySQL InnoDB).

#### 3 Phases của ARIES Recovery:

```
         ┌─────────────┐      ┌────────────┐      ┌────────────┐
  Crash  │  ANALYSIS    │ ───→ │    REDO     │ ───→ │    UNDO    │  Recovery
  ====>  │  Scan WAL    │      │  Replay     │      │  Rollback  │  Complete
         │  tìm pending │      │  committed  │      │  pending   │
         └─────────────┘      └────────────┘      └────────────┘
```

| Phase | Mô tả | Implementation |
|-------|--------|----------------|
| **Analysis** | Scan WAL, tìm transaction chưa hoàn thành | `analyzeRecovery()` — query `WHERE status = 'PENDING'` |
| **Redo** | Replay TẤT CẢ committed changes (đảm bảo durability) | `redoOperation(walId)` — dùng `after_image` |
| **Undo** | Rollback transaction chưa commit | `undoOperation(walId)` — dùng `before_image` |

#### Khái niệm quan trọng:

| Khái niệm | Giải thích |
|-----------|------------|
| **LSN** (Log Sequence Number) | Số thứ tự tăng dần cho mỗi log entry — `wal_logs.id` |
| **Before Image** | Snapshot data TRƯỚC thay đổi — dùng cho **Undo** |
| **After Image** | Snapshot data SAU thay đổi — dùng cho **Redo** |
| **Steal Policy** | Cho phép flush dirty page trước commit |
| **No-Force Policy** | Không bắt buộc flush khi commit — WAL log đảm bảo durability |
| **CLR** (Compensation Log Record) | Log cho thao tác undo — đảm bảo undo cũng idempotent |
| **Checkpoint** | Periodic snapshot để giảm thời gian recovery |

#### UI Features (WAL/ARIES):

- **Undo**: Chọn WAL entry → restore `before_image` → cập nhật status = UNDONE
- **Redo**: Chọn WAL entry đã UNDONE → restore `after_image` → cập nhật status = COMMITTED
- **Point-in-time Restore**: Chọn timestamp → replay tất cả committed entries đến thời điểm đó
- **Recovery Check**: Analyze button → tìm PENDING entries → hiển thị cảnh báo

---

### So sánh WAL vs ARIES

| Tiêu chí | WAL (đơn giản) | ARIES (nâng cao) |
|---------|----------------|-------------------|
| Recovery phases | Redo từ đầu log | 3 phases — chỉ redo/undo cần thiết |
| Performance | Checkpoint đơn giản (block) | Fuzzy checkpoint — không block operations |
| Undo handling | Scan ngược log, có thể undo lại | CLR — đảm bảo không undo lại lần nữa |
| Concurrency | Cơ bản | Fine-grained locking + isolation levels |
| **Trong project** | ✅ Implement đầy đủ | ✅ Simplified (3 phases, không fuzzy checkpoint) |

---

## Luồng CRUD với full logging

```
User click "Create Product"
        │
        ▼
[Correlation ID Middleware] ← Tạo UUID, lưu vào AsyncLocalStorage
        │
        ▼
[Request Logger Middleware] ← Ghi system_log: "POST /products" + correlationId
        │
        ▼
[ProductController.create()]
        │
        ▼
[ProductService.create(dto)]
        │
        ├── 1. Validate input (ProductDTO → Product entity)
        │
        ├── 2. BEGIN TRANSACTION
        │
        ├── 3. before_image = null (INSERT mới)
        │      after_image = { name, price, qty, status }
        │
        ├── 4. WAL: Ghi wal_logs (status=PENDING) ← WRITE-AHEAD
        │
        ├── 5. INSERT vào products
        │
        ├── 6. WAL: Update status=COMMITTED
        │
        ├── 7. Audit: Ghi audit_logs (action=CREATE, old=null, new=record)
        │
        ├── 8. COMMIT TRANSACTION
        │
        ├── 9. System: Ghi system_log (INFO, "Product created")
        │
        └── 10. log4js: Ghi file app.log
        │
        ▼
[Controller redirect → /products] + flash("Tạo thành công!")
```

---

## Các trang UI

| URL | Mô tả |
|-----|--------|
| `/` | Dashboard — thống kê tổng quan |
| `/products` | Danh sách products + search + filter + pagination |
| `/products/create` | Form tạo mới |
| `/products/:id` | Chi tiết + audit history |
| `/products/:id/edit` | Form chỉnh sửa |
| `/logs/audit` | Audit log — filter by entity, action, date range |
| `/logs/system` | System log — filter by level, category, date range |
| `/logs/wal` | WAL log — Undo/Redo/Restore + filter by status, operation |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js (ESM) |
| Framework | Express.js |
| Template Engine | Edge.js (SSR) |
| CSS | TailwindCSS (CDN) |
| ORM | Sequelize |
| Database | Microsoft SQL Server |
| Logging | log4js (file) + SystemLogger (DB) |
| Tracing | AsyncLocalStorage (Correlation ID) |

---

## License

ISC — Learning project
# skill_logs
# skill_logs
