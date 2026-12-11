function Pagination({
  page,
  totalPages,
  onPageChange,
  summary,
  className,
  buttonsClassName,
  currentPageClassName,
  currentPageAsButton = false,
}) {
  return (
    <div className={className}>
      <span>{summary}</span>
      <div className={buttonsClassName}>
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ‹
        </button>
        {currentPageAsButton ? (
          <button type="button" className={currentPageClassName} aria-current="page">
            {page}
          </button>
        ) : (
          <span className={currentPageClassName} aria-current="page">
            {page}
          </span>
        )}
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          ›
        </button>
      </div>
    </div>
  );
}

export default Pagination;