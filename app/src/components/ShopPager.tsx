import { pageList } from '../lib/pageList'

// Page buttons under the shop grid: Previous, page numbers (with … for skipped ones), Next.
export default function ShopPager({ page, pages, onPage }: {
  page: number; pages: number; onPage: (page: number) => void
}) {
  if (pages <= 1) return null
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="pager-step" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <span aria-hidden="true">‹</span><span className="pager-word" aria-hidden="true">Previous</span>
      </button>
      {pageList(page, pages).map((n, i) =>
        n === 'gap'
          ? <span key={`gap-${i}`} className="pager-gap" aria-hidden="true">…</span>
          : (
            <button
              key={n}
              type="button"
              className={n === page ? 'on' : undefined}
              aria-current={n === page ? 'page' : undefined}
              aria-label={`Page ${n}`}
              onClick={() => n !== page && onPage(n)}
            >{n}</button>
          ),
      )}
      <button type="button" className="pager-step" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        <span className="pager-word" aria-hidden="true">Next</span><span aria-hidden="true">›</span>
      </button>
    </nav>
  )
}
