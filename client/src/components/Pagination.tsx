type PaginationProps = {
  page: number;
  totalPages: number;
  onPrevious: () => void;
  onNext: () => void;
};

export function Pagination({ page, totalPages, onPrevious, onNext }: PaginationProps) {
  return (
    <div className="pagination">
      <button type="button" disabled={page <= 1} onClick={onPrevious}>Previous</button>
      <span>Page {page} / {totalPages}</span>
      <button type="button" disabled={page >= totalPages} onClick={onNext}>Next</button>
    </div>
  );
}
