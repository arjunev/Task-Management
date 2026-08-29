type TaskCardTask = {
  id: number;
  title: string;
  description?: string;
  priority: string;
  status: string;
  dueDate: string;
  ownerName: string;
};

type TaskCardProps = {
  task: TaskCardTask;
  formatStatus: (status: string) => string;
  onView: (taskId: number) => void;
};

export function TaskCard({ task, formatStatus, onView }: TaskCardProps) {
  return (
    <button type="button" className={`task task-button ${task.status === 'Completed' ? 'task-completed' : ''}`} onClick={() => onView(task.id)}>
      <div className="task-main">
        <div className="task-topline">
          <h3>{task.title}</h3>
          <span className={`pill pill-${task.status.toLowerCase()}`}>{formatStatus(task.status)}</span>
        </div>
        <p className="task-description">{task.description || 'No description provided.'}</p>
        <div className="task-meta">
          <span>Priority: {task.priority}</span>
          <span>Owner: {task.ownerName}</span>
          <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
        </div>
      </div>
    </button>
  );
}
