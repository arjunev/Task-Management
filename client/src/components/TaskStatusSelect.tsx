import type { ChangeEvent } from 'react';

export const taskStatuses = [
  { value: 'ToDo', label: 'To Do' },
  { value: 'InProgress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' }
] as const;

type TaskStatusSelectProps = {
  value: string;
  taskTitle: string;
  onChange: (status: string) => void;
};

export function TaskStatusSelect({ value, taskTitle, onChange }: TaskStatusSelectProps) {
  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value);
  return <select aria-label={`Status for ${taskTitle}`} value={value} onChange={handleChange}>{taskStatuses.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}</select>;
}
