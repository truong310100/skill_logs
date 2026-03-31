export function formatDate(date) {
  if (!date) return ''
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
}

export function safeJsonParse(str, fallback = null) {
  try {
    return str ? JSON.parse(str) : fallback
  } catch {
    return fallback
  }
}

export function truncate(str, len = 100) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

export function buildPagination(page, totalPages, baseUrl, queryParams = {}) {
  const params = { ...queryParams }
  delete params.page

  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')

  const buildUrl = (p) => {
    const parts = [qs, `page=${p}`].filter(Boolean).join('&')
    return `${baseUrl}?${parts}`
  }

  const pages = []
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, page + 2)

  for (let i = start; i <= end; i++) {
    pages.push({ number: i, active: i === page, url: buildUrl(i) })
  }

  return {
    currentPage: page,
    totalPages,
    pages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    prevUrl: buildUrl(page - 1),
    nextUrl: buildUrl(page + 1),
  }
}
