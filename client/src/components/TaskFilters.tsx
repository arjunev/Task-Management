type TaskFiltersProps = {
  search: string;
  status: string;
  priority: string;
  sortBy: string;
  descending: boolean;
  pageSize: number;
  statuses: string[];
  priorities: string[];
  formatStatus: (status: string) => string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onPriorityChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onDirectionChange: () => void;
  onPageSizeChange: (value: number) => void;
};

export function TaskFilters({ search, status, priority, sortBy, descending, pageSize, statuses, priorities, formatStatus, onSearchChange, onStatusChange, onPriorityChange, onSortChange, onDirectionChange, onPageSizeChange }: TaskFiltersProps) {
  return (
    <div className="toolbar">
      <div className="search-wrap">
        <span aria-hidden="true">⌕</span>
        <input placeholder="Search by title" value={search} onChange={event => onSearchChange(event.target.value)} />
      </div>
      <select value={status} onChange={event => onStatusChange(event.target.value)}>
        <option value="">All statuses</option>
        {statuses.map(item => <option key={item} value={item}>{formatStatus(item)}</option>)}
      </select>
      <select value={priority} onChange={event => onPriorityChange(event.target.value)}>
        <option value="">All priorities</option>
        {priorities.map(item => <option key={item} value={item}>{item}</option>)}
      </select>
      <select value={sortBy} onChange={event => onSortChange(event.target.value)}>
        <option value="dueDate">Sort by due date</option>
        <option value="createdDate">Sort by created date</option>
      </select>
      <button className="sort-button" type="button" onClick={onDirectionChange}>{descending ? 'Descending' : 'Ascending'}</button>
      <select value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))}>
        <option value={5}>5/page</option>
        <option value={10}>10/page</option>
        <option value={15}>15/page</option>
        <option value={20}>20/page</option>
      </select>
    </div>
  );
}
