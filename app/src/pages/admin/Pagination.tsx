import { pageList } from '../../lib/pageList'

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
