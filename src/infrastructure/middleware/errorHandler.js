import { errLogger } from '../../config/logger.js'
import { getCorrelationId } from '../../shared/correlationStore.js'

export default function errorHandler(err, req, res, _next) {
  const correlationId = getCorrelationId()
  const statusCode = err.statusCode || 500

  errLogger(JSON.stringify({ correlationId, message: err.message, stack: err.stack }))

  if (statusCode === 404) {
    return res.status(404).send(renderErrorPage(404, 'Không tìm thấy trang', 'Trang bạn tìm kiếm không tồn tại hoặc đã bị xóa.', correlationId))
  }

  res.status(statusCode).send(renderErrorPage(statusCode, 'Đã xảy ra lỗi hệ thống', err.message || 'Hệ thống gặp sự cố không mong muốn. Vui lòng thử lại sau.', correlationId))
}

function renderErrorPage(code, title, detail, correlationId) {
  const now = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
  const cid = correlationId || 'N/A'

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lỗi ${code} — Help-Log</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-slate-50 flex items-center justify-center min-h-screen p-4 antialiased">
  <div class="bg-white rounded-2xl shadow-sm border border-slate-200 max-w-md w-full overflow-hidden">

    <!-- Header bar -->
    <div class="h-1.5 bg-gradient-to-r from-red-500 to-rose-500"></div>

    <div class="p-8">
      <!-- Icon + Status -->
      <div class="flex items-start gap-4 mb-6">
        <div class="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
          <svg class="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
          </svg>
        </div>
        <div>
          <p class="text-xs font-semibold text-red-500 uppercase tracking-widest mb-1">HTTP ${code}</p>
          <h1 class="text-xl font-bold text-slate-900 leading-tight">${title}</h1>
        </div>
      </div>

      <!-- Detail message -->
      <p class="text-sm text-slate-500 leading-relaxed mb-6">${detail}</p>

      <!-- Correlation ID box -->
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
        <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Mã lỗi (Correlation ID)</p>
        <div class="flex items-center gap-2">
          <code id="cid-value" class="flex-1 text-xs font-mono text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-2 rounded-lg break-all">${cid}</code>
          <button onclick="copyCorrelationId()" id="copy-btn"
            class="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 active:scale-95 transition-all">
            <svg id="copy-icon" class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
            </svg>
            <span id="copy-label">Sao chép</span>
          </button>
        </div>
        <p class="text-xs text-slate-400 mt-2.5">Cung cấp mã này khi liên hệ bộ phận hỗ trợ &bull; ${now}</p>
      </div>

      <!-- Actions -->
      <div class="flex gap-3">
        <a href="javascript:history.back()"
          class="flex-1 text-center px-4 py-2.5 text-sm font-semibold border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors">
          ← Quay lại
        </a>
        <a href="/"
          class="flex-1 text-center px-4 py-2.5 text-sm font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors">
          Về trang chủ
        </a>
      </div>
    </div>
  </div>

  <script>
    function copyCorrelationId() {
      var cid = document.getElementById('cid-value').textContent
      navigator.clipboard.writeText(cid).then(function() {
        var btn = document.getElementById('copy-btn')
        var label = document.getElementById('copy-label')
        var icon = document.getElementById('copy-icon')
        label.textContent = 'Đã sao chép!'
        icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>'
        btn.classList.replace('bg-indigo-600', 'bg-emerald-600')
        btn.classList.replace('hover:bg-indigo-700', 'hover:bg-emerald-700')
        setTimeout(function() {
          label.textContent = 'Sao chép'
          icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>'
          btn.classList.replace('bg-emerald-600', 'bg-indigo-600')
          btn.classList.replace('hover:bg-emerald-700', 'hover:bg-indigo-700')
        }, 2000)
      })
    }
  </script>
</body>
</html>`
}

