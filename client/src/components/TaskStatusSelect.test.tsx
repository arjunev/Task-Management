import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TaskStatusSelect } from './TaskStatusSelect';

describe('TaskStatusSelect', () => {
  it('renders all supported statuses', () => {
    render(<TaskStatusSelect value="ToDo" taskTitle="Prepare report" onChange={vi.fn()} />);
    expect(screen.getByRole('option', { name: 'To Do' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'In Progress' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Completed' })).toBeInTheDocument();
  });

  it('reports the selected status', async () => {
    const onChange = vi.fn();
    render(<TaskStatusSelect value="ToDo" taskTitle="Prepare report" onChange={onChange} />);
    await userEvent.selectOptions(screen.getByRole('combobox'), 'InProgress');
    expect(onChange).toHaveBeenCalledWith('InProgress');
  });
});
