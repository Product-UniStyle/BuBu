// Page numbers to show: always the first and last page, plus one on each side
// of the current page, with a gap marker wherever pages are skipped.
function pageList(page: number, pages: number): (number | 'gap')[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter(n => n >= 1 && n <= pages))
  const sorted = [...keep].sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push('gap')
    out.push(n)
  })
  return out
}

export default function Pagination({ page, pages, total, limit, onPage, disabled }: {
  page: number; pages: number; total: number; limit: number; onPage: (page: number) => void; disabled?: boolean
}) {
  if (total === 0) return null
  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  return (
    <nav className="admin-pager" aria-label="Pages">
      <span className="admin-note">Showing {from}–{to} of {total}</span>
      {pages > 1 && (
        <div className="admin-pager-pages">
          <button type="button" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
          {pageList(page, pages).map((n, i) =>
            n === 'gap'
              ? <span key={`gap-${i}`} className="admin-pager-gap" aria-hidden="true">…</span>
              : (
                <button
                  key={n}
                  type="button"
                  className={n === page ? 'on' : undefined}
                  aria-current={n === page ? 'page' : undefined}
                  aria-label={`Page ${n}`}
                  disabled={disabled}
                  onClick={() => n !== page && onPage(n)}
                >{n}</button>
              ),
          )}
          <button type="button" disabled={disabled || page >= pages} onClick={() => onPage(page + 1)}>Next</button>
        </div>
      )}
    </nav>
  )
}
