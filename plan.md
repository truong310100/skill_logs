# Plan: Help-Log — CRUD + Logging + WAL/ARIES Recovery

> **Mục đích**: Bài tập học tập — Node.js + Express + Edge + TailwindCSS + Sequelize + MSSQL
> **Kiến trúc**: Clean Architecture — OOP — SOLID
> **Core concept**: Mỗi thao tác CRUD đều ghi log (audit + system), hỗ trợ backup/restore (WAL/ARIES style)

---

## 1. Tổng quan kiến trúc

```
help-log/
├── server.js                    # Entry point — bootstrap app
├── .env                         # Config (đã có)
├── .env.example                 # Template config
├── package.json
│
├── src/
│   ├── app.js                   # Express app setup (middleware, routes, error handler)
│   │
│   ├── config/
│   │   └── database.js          # Sequelize init + MSSQL connection
│   │   └── logger.js            # log4js config (file rotation)
│   │
│   ├── core/                    # === DOMAIN LAYER (không phụ thuộc framework) ===
│   │   ├── entities/
│   │   │   └── Product.js       # Domain entity — business rules, validation
│   │   ├── interfaces/
│   │   │   ├── IProductRepository.js    # Interface — contract cho repository
│   │   │   ├── IAuditLogRepository.js
│   │   │   └── IWalLogRepository.js
│   │   └── errors/
│   │       └── ServiceError.js  # Custom error classes (NotFound, Validation...)
│   │
│   ├── application/             # === APPLICATION LAYER (use cases / services) ===
│   │   ├── services/
│   │   │   ├── ProductService.js       # CRUD business logic
│   │   │   ├── AuditLogService.js      # Ghi audit log (ai, thay đổi gì, khi nào)
│   │   │   ├── SystemLogService.js     # Ghi system log (level, category, correlationId)
│   │   │   └── RecoveryService.js      # WAL/ARIES — backup snapshot + undo/redo
│   │   └── dto/
│   │       └── ProductDTO.js           # Data Transfer Object — validate input
│   │
│   ├── infrastructure/          # === INFRASTRUCTURE LAYER (implement interface) ===
│   │   ├── database/
│   │   │   ├── models/
│   │   │   │   ├── index.js            # Sequelize models loader + associations
│   │   │   │   ├── ProductModel.js     # Sequelize model definition
│   │   │   │   ├── AuditLogModel.js    # Bảng audit_logs
│   │   │   │   ├── SystemLogModel.js   # Bảng system_logs
│   │   │   │   └── WalLogModel.js      # Bảng wal_logs (Write-Ahead Log)
│   │   │   └── repositories/
│   │   │       ├── ProductRepository.js      # Implement IProductRepository
│   │   │       ├── AuditLogRepository.js
│   │   │       └── WalLogRepository.js
│   │   ├── logging/
│   │   │   ├── Log4jsLogger.js         # log4js wrapper (file logging)
│   │   │   └── SystemLogger.js         # DB logger (ghi vào system_logs)
│   │   └── middleware/
│   │       ├── correlationId.js        # Tạo + propagate correlation ID (AsyncLocalStorage)
│   │       ├── requestLogger.js        # Log mỗi request (method, url, status, duration)
│   │       └── errorHandler.js         # Global error handler — KHÔNG expose stack trace
│   │
│   ├── presentation/            # === PRESENTATION LAYER (controllers + views) ===
│   │   ├── controllers/
│   │   │   └── ProductController.js    # Thin controller — nhận req → gọi service → render/redirect
│   │   ├── routes/
│   │   │   ├── index.js                # Route aggregator
│   │   │   └── productRoutes.js        # /products — CRUD routes
│   │   └── views/                      # Edge template engine (SSR)
│   │       ├── layouts/
│   │       │   └── main.edge           # Base layout — TailwindCSS CDN, nav
│   │       ├── pages/
│   │       │   ├── products/
│   │       │   │   ├── index.edge      # Danh sách products + search + pagination
│   │       │   │   ├── create.edge     # Form tạo mới
│   │       │   │   ├── edit.edge       # Form chỉnh sửa
│   │       │   │   └── show.edge       # Chi tiết + audit history
│   │       │   ├── logs/
│   │       │   │   ├── audit.edge      # Xem audit log (ai thay đổi gì)
│   │       │   │   ├── system.edge     # Xem system log
│   │       │   │   └── wal.edge        # Xem WAL log + nút Undo/Redo/Restore
│   │       │   └── dashboard.edge      # Trang chủ — thống kê
│   │       ├── partials/
│   │       │   ├── navbar.edge
│   │       │   ├── flash.edge          # Toast messages
│   │       │   └── pagination.edge
│   │       └── errors/
│   │           └── 500.edge
│   │
│   └── shared/                  # === SHARED (cross-cutting concerns) ===
│       ├── constants.js                # Enum: LOG_LEVEL, AUDIT_ACTION, WAL_STATUS
│       ├── correlationStore.js         # AsyncLocalStorage instance
│       └── helpers.js                  # Pure utility functions
│
├── logs/                        # log4js output (gitignored)
│   ├── error.log
│   └── app.log
│
├── public/                      # Static files
│   └── css/
│       └── output.css           # TailwindCSS compiled (hoặc dùng CDN)
│
└── tests/                       # Unit + integration tests
    └── ...
```

---

## 2. Database Schema (4 bảng)

### 2.1. `products` — Bảng chính (CRUD target)

| Column       | Type         | Notes                      |
|-------------|-------------|----------------------------|
| id          | INT PK AI    | Auto increment             |
| name        | NVARCHAR(255)| NOT NULL                   |
| description | NVARCHAR(MAX)| Nullable                   |
| price       | DECIMAL(18,2)| NOT NULL, >= 0             |
| quantity    | INT          | NOT NULL, >= 0             |
| status      | VARCHAR(20)  | ENUM: active/inactive      |
| created_at  | DATETIME2    | Default NOW                |
| updated_at  | DATETIME2    | Auto update                |

### 2.2. `audit_logs` — Audit trail (ai thay đổi gì)

| Column         | Type         | Notes                           |
|---------------|-------------|----------------------------------|
| id            | INT PK AI    |                                  |
| entity_name   | VARCHAR(100) | 'Product'                        |
| entity_id     | INT          | FK → products.id                 |
| action        | VARCHAR(20)  | CREATE / UPDATE / DELETE         |
| old_values    | NVARCHAR(MAX)| JSON — snapshot trước thay đổi   |
| new_values    | NVARCHAR(MAX)| JSON — snapshot sau thay đổi     |
| changed_fields| NVARCHAR(MAX)| JSON — list fields đã thay đổi   |
| performed_by  | VARCHAR(100) | User/IP thực hiện                |
| correlation_id| VARCHAR(50)  | Trace request                    |
| created_at    | DATETIME2    |                                  |

### 2.3. `system_logs` — System log (ghi vào DB)

| Column         | Type         | Notes                          |
|---------------|-------------|----------------------------------|
| id            | INT PK AI    |                                  |
| level         | VARCHAR(10)  | INFO / WARN / ERROR / DEBUG      |
| category      | VARCHAR(100) | 'ProductService', 'Recovery'...  |
| message       | NVARCHAR(MAX)| Nội dung log                     |
| metadata      | NVARCHAR(MAX)| JSON — thêm context              |
| correlation_id| VARCHAR(50)  | Trace request                    |
| created_at    | DATETIME2    |                                  |

### 2.4. `wal_logs` — Write-Ahead Log (WAL/ARIES style)

| Column         | Type         | Notes                            |
|---------------|-------------|-----------------------------------|
| id            | INT PK AI    | = LSN (Log Sequence Number)       |
| transaction_id| VARCHAR(50)  | Group các thao tác cùng 1 action  |
| entity_name   | VARCHAR(100) | 'Product'                         |
| entity_id     | INT          | FK → products.id                  |
| operation     | VARCHAR(10)  | INSERT / UPDATE / DELETE          |
| before_image  | NVARCHAR(MAX)| JSON — data TRƯỚC thay đổi (undo) |
| after_image   | NVARCHAR(MAX)| JSON — data SAU thay đổi (redo)   |
| status        | VARCHAR(20)  | PENDING → COMMITTED → UNDONE     |
| correlation_id| VARCHAR(50)  |                                   |
| created_at    | DATETIME2    |                                   |

---

## 3. WAL vs ARIES — Concept thực thi trong project

### 3.1. Write-Ahead Logging (WAL)

**Nguyên tắc**: *"Ghi log TRƯỚC khi thay đổi data"*

```
Flow cho mỗi CRUD operation:
1. Bắt đầu transaction
2. Đọc before_image (snapshot hiện tại của record)
3. Ghi WAL log entry (status = PENDING) ← GHI LOG TRƯỚC
4. Thực hiện thay đổi data (INSERT/UPDATE/DELETE)
5. Cập nhật WAL status = COMMITTED
6. Commit transaction
```

### 3.2. ARIES Recovery (3 phases)

**ARIES** = Algorithm for Recovery and Isolation Exploiting Semantics

| Phase     | Mô tả                                                  | Implement trong project                    |
|-----------|--------------------------------------------------------|--------------------------------------------|
| **Analysis** | Scan WAL log, tìm các transaction chưa hoàn thành   | Query `wal_logs WHERE status = 'PENDING'`  |
| **Redo**     | Replay tất cả committed changes (đảm bảo durability)| Dùng `after_image` để restore record về trạng thái committed |
| **Undo**     | Rollback các transaction chưa commit                 | Dùng `before_image` để revert record về trạng thái trước |

### 3.3. UI Features cho WAL/ARIES

- **Undo**: Chọn 1 WAL entry → restore `before_image` → ghi WAL mới (operation=UNDO)
- **Redo**: Chọn 1 WAL entry đã UNDONE → restore `after_image` → cập nhật status
- **Point-in-time Restore**: Chọn 1 thời điểm → replay tất cả WAL entries đến thời điểm đó
- **Recovery Check**: Nút "Analyze" — scan tìm PENDING entries → hiển thị + cho phép redo/undo

---

## 4. SOLID Principles — Áp dụng cụ thể

| Principle | Áp dụng |
|-----------|---------|
| **S** — Single Responsibility | Mỗi class/file 1 nhiệm vụ: Controller chỉ route, Service chỉ logic, Repository chỉ DB |
| **O** — Open/Closed | Service mở rộng bằng composition (inject repository), không sửa code có sẵn |
| **L** — Liskov Substitution | Repository implement interface → swap được (mock cho test) |
| **I** — Interface Segregation | Tách interface nhỏ: IProductRepository, IAuditLogRepository — không 1 interface khổng lồ |
| **D** — Dependency Inversion | Controller → Service → Repository (depend on abstraction, không depend concrete class) |

---

## 5. Phases triển khai

### Phase 1: Foundation (Setup + DB + Core) ✅ _[Hoàn thành: 01/04/2026]_
- [x] Đọc `.env` — đã có config MSSQL
- [x] Init `package.json` — install dependencies (`express`, `sequelize`, `tedious`, `edge.js`, `log4js`, `uuid`, `dotenv`, `connect-flash`, `express-session`, `method-override`)
- [x] Setup Sequelize + MSSQL connection (`src/config/database.js`)
- [x] Tạo 4 models: `ProductModel`, `AuditLogModel`, `SystemLogModel`, `WalLogModel` + loader `models/index.js`
- [x] Setup Edge template engine + TailwindCSS CDN (`src/app.js` — `edge.mount`, global helpers)
- [x] Setup log4js — file rotation: `logs/app.log` + `logs/error.log` (`src/config/logger.js`)
- [x] Setup correlation ID middleware — AsyncLocalStorage (`src/infrastructure/middleware/correlationId.js`)
- [x] Setup error handler middleware — inline HTML, không expose stack (`src/infrastructure/middleware/errorHandler.js`)
- [x] Setup request logger middleware (`src/infrastructure/middleware/requestLogger.js`)
- [x] Tạo base layout + navbar + flash partials (`layouts/main.edge`, `partials/navbar.edge`, `partials/flash.edge`)
- [x] Tạo `Log4jsLogger` wrapper (`src/infrastructure/logging/Log4jsLogger.js`)
- [x] Tạo shared: `constants.js`, `correlationStore.js`, `helpers.js`
- [x] Bootstrap `server.js` + `src/app.js` với DI container đầy đủ
- [x] Verify: `node --input-type=module` import chain OK, `npm install` clean

**Dependencies:**
```
express, sequelize, tedious, edge.js, @edge.js/component,
log4js, uuid, dotenv, express-flash, express-session,
method-override
```

**Dev dependencies:**
```
tailwindcss (nếu build local), nodemon
```

### Phase 2: CRUD + Audit ✅
- [x] Implement domain entity `Product` (validation rules)
- [x] Implement `ProductRepository` (Sequelize queries)
- [x] Implement `ProductService` (CRUD logic + call audit)
- [x] Implement `AuditLogService` (ghi old/new values)
- [x] Implement `ProductController` (thin — route → service → view)
- [x] Tạo routes: GET / POST / PUT / DELETE
- [x] Tạo Edge views: list, create, edit, show
- [x] Flash messages cho success/error

### Phase 3: WAL/ARIES + Recovery ✅
- [x] Implement `WalLogRepository`
- [x] Implement `RecoveryService`:
  - `writeAheadLog(operation, entityId, beforeImage, afterImage)`
  - `commitLog(walId)`
  - `undoOperation(walId)` — restore before_image
  - `redoOperation(walId)` — restore after_image
  - `analyzeRecovery()` — tìm PENDING entries
  - `pointInTimeRestore(timestamp)` — replay đến thời điểm
- [x] Tích hợp WAL vào ProductService (ghi WAL trước mỗi CRUD)
- [x] Tạo Edge views: WAL log list, undo/redo buttons, restore form

### Phase 4: System Log + Dashboard ✅ _[Hoàn thành: 01/04/2026]_
- [x] Implement `SystemLogService` (ghi log với correlationId)
- [x] Tạo request logger middleware (log mỗi request vào system_logs)
- [x] Tạo Edge views: system log list (filter by level, category, date)
- [x] Tạo audit log view (filter by entity, action, date)
- [x] Dashboard: thống kê tổng product, số thay đổi hôm nay, pending WAL
- [x] Verify: tất cả routes trả HTTP 200 — `/`, `/logs/system`, `/logs/audit`, `/logs/wal`, `/products`

### Phase 5: Polish + Learning Notes ✅
- [x] Thêm pagination cho tất cả list views
- [x] Thêm search/filter
- [x] Responsive TailwindCSS
- [x] Viết README.md giải thích WAL vs ARIES theory
- [x] Comment code giải thích SOLID ở mỗi layer

---

## 6. Flow diagram — CRUD với full logging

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
        ├──1. Validate input (DTO)
        │
        ├──2. BEGIN TRANSACTION
        │
        ├──3. before_image = null (INSERT mới)
        │     after_image = { name, price, qty, status }
        │
        ├──4. WAL: Ghi wal_logs (status=PENDING) ← WRITE-AHEAD
        │
        ├──5. INSERT vào products
        │
        ├──6. WAL: Update status=COMMITTED
        │
        ├──7. Audit: Ghi audit_logs (action=CREATE, old=null, new=record)
        │
        ├──8. System: Ghi system_log (INFO, "Product created", { id, correlationId })
        │
        ├──9. COMMIT TRANSACTION
        │
        └──10. log4js: Ghi file app.log
        │
        ▼
[Controller redirect → /products] + flash("Tạo thành công!")
```

---

## 7. Key Design Decisions

| Quyết định | Lý do |
|-----------|-------|
| Edge template SSR (không SPA) | Đơn giản cho bài tập, focus BE logic |
| TailwindCSS CDN (không build) | Giảm complexity setup, focus learning |
| 1 bảng products | Đủ minh họa CRUD + WAL/ARIES flow |
| WAL ghi trước rồi mới thay đổi data | Đúng nguyên tắc Write-Ahead Logging |
| Tách Repository khỏi Service | SOLID — Dependency Inversion + testable |
| correlationId xuyên suốt | Trace được 1 request từ đầu đến cuối |
| Audit + System log tách riêng | Audit = business (ai đổi gì), System = technical (error, performance) |

---

## 8. Lý thuyết WAL vs ARIES (tóm tắt cho README)

### WAL — Write-Ahead Logging
- **Quy tắc**: PHẢI ghi log trước khi flush data page ra disk
- **Mục đích**: Đảm bảo **durability** — nếu crash, có thể recovery từ log
- **Ưu điểm**: Sequential write (nhanh), crash recovery
- **Nhược điểm**: Log file tăng liên tục, cần checkpoint

### ARIES — Algorithm for Recovery and Isolation Exploiting Semantics
- **3 phases**: Analysis → Redo → Undo
- **Steal/No-Force policy**: Cho phép flush dirty page trước commit (steal), không cần force flush khi commit
- **LSN (Log Sequence Number)**: Mỗi log entry có số thứ tự tăng dần
- **Checkpoint**: Periodic snapshot để giảm thời gian recovery
- **Compensation Log Record (CLR)**: Log cho thao tác undo — đảm bảo undo cũng idempotent

### So sánh

| Tiêu chí | WAL (đơn giản) | ARIES (nâng cao) |
|---------|----------------|-------------------|
| Recovery | Redo từ đầu log | 3 phases — chỉ redo/undo cần thiết |
| Performance | Checkpoint đơn giản | Fuzzy checkpoint — không block |
| Undo | Scan ngược log | CLR — không undo lại lần nữa |
| Concurrency | Cơ bản | Fine-grained locking + isolation levels |
| Implement trong project | ✅ Full | ✅ Simplified (3 phases) |

---

**Sẵn sàng implement Phase 1? Confirm để bắt đầu.**
