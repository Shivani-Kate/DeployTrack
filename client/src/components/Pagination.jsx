const Pagination = ({ page, totalPages, total, onPageChange }) => {
  if (!total || totalPages <= 1) {
    return total ? (
      <div className="pagination">
        <span>Showing {total} item{total === 1 ? '' : 's'}</span>
      </div>
    ) : null;
  }

  return (
    <div className="pagination">
      <span>
        Page {page} of {totalPages} ({total} total)
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default Pagination;
