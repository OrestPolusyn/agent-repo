interface PaginationProps {
  page: number
  totalPages: number
  disabled: boolean
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, disabled, onChange }: PaginationProps) {
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1}>
        Previous
      </button>
      <span className="pagination__status" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <button type="button" onClick={() => onChange(page + 1)} disabled={disabled || page >= totalPages}>
        Next
      </button>
    </nav>
  )
}
