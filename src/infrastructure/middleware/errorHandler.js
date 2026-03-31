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
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50 flex items-center justify-center min-h-screen p-4">
  <div class="bg-white rounded-2xl shadow-lg border border-gray-200 max-w-lg w-full p-8">

    <!-- Icon + Status -->
    <div class="flex items-center space-x-3 mb-6">
      <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
        <svg class="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
        </svg>
      </div>
      <div>
        <p class="text-xs font-semibold text-red-500 uppercase tracking-wide">Lỗi ${code}</p>
        <h1 class="text-lg font-bold text-gray-900">${title}</h1>
      </div>
    </div>

    <!-- Detail message -->
    <p class="text-sm text-gray-600 mb-6">${detail}</p>

    <!-- Correlation ID box -->
    <div class="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
      <p class="text-xs text-gray-500 mb-1">Nếu sự cố tiếp tục, hãy cung cấp mã lỗi cho bộ phận hỗ trợ:</p>
      <div class="flex items-center justify-between gap-2 mt-2">
        <code id="cid-value" class="text-sm font-mono text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded break-all flex-1">${cid}</code>
        <button onclick="copyCorrelationId()"
          id="copy-btn"
          class="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700 active:scale-95 transition-all">
          <svg id="copy-icon" class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
          </svg>
          <span id="copy-label">Sao chép</span>
        </button>
      </div>
      <p class="text-xs text-gray-400 mt-2">Thời gian: ${now}</p>
    </div>

    <!-- Actions -->
    <div class="flex gap-3">
      <a href="javascript:history.back()"
        class="flex-1 text-center px-4 py-2 text-sm font-medium border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
        ← Quay lại
      </a>
      <a href="/"
        class="flex-1 text-center px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
        Về trang chủ
      </a>
    </div>

  </div>

  <script>
    function copyCorrelationId() {
      const cid = document.getElementById('cid-value').textContent
      navigator.clipboard.writeText(cid).then(() => {
        const btn = document.getElementById('copy-btn')
        const label = document.getElementById('copy-label')
        const icon = document.getElementById('copy-icon')
        label.textContent = 'Đã sao chép!'
        icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>'
        btn.classList.replace('bg-indigo-600', 'bg-green-600')
        btn.classList.replace('hover:bg-indigo-700', 'hover:bg-green-700')
        setTimeout(() => {
          label.textContent = 'Sao chép'
          icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>'
          btn.classList.replace('bg-green-600', 'bg-indigo-600')
          btn.classList.replace('hover:bg-green-700', 'hover:bg-indigo-700')
        }, 2000)
      })
    }
  </script>
</body>
</html>`
}

