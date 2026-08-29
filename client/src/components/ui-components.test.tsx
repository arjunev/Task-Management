import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FieldError } from './FieldError';
import { Navigation } from './Navigation';
import { Pagination } from './Pagination';
import { PasswordInput } from './PasswordInput';
import { TaskCard } from './TaskCard';
import { TaskFilters } from './TaskFilters';

describe('shared UI components', () => {
  it('toggles password visibility', async () => {
    render(<PasswordInput value="secret123" onChange={vi.fn()} placeholder="Password" />);
    const input = screen.getByPlaceholderText('Password');

    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide' })).toBeInTheDocument();
  });

  it('renders a field validation message only when provided', () => {
    const { rerender } = render(<FieldError message="Email is required." />);
    expect(screen.getByText('Email is required.')).toBeInTheDocument();

    rerender(<FieldError message="" />);
    expect(screen.queryByText('Email is required.')).not.toBeInTheDocument();
  });

  it('opens a task when its card is clicked', async () => {
    const onView = vi.fn();
    render(
      <TaskCard
        task={{ id: 7, title: 'Prepare report', description: 'Review the latest numbers.', priority: 'High', status: 'InProgress', dueDate: '2026-09-01', ownerName: 'Alex' }}
        formatStatus={status => status === 'InProgress' ? 'In Progress' : status}
        onView={onView}
      />
    );

    expect(screen.getByRole('heading', { name: 'Prepare report' })).toBeInTheDocument();
    expect(screen.getByText('Owner: Alex')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Prepare report/ }));
    expect(onView).toHaveBeenCalledWith(7);
  });

  it('sends filter changes to the parent', async () => {
    const onSearchChange = vi.fn();
    const onStatusChange = vi.fn();
    function FilterHarness() {
      const [search, setSearch] = useState('');
      const [status, setStatus] = useState('');
      return <TaskFilters search={search} status={status} priority="" sortBy="dueDate" descending={false} pageSize={5} statuses={['ToDo', 'Completed']} priorities={['Low', 'High']} formatStatus={value => value} onSearchChange={value => { setSearch(value); onSearchChange(value); }} onStatusChange={value => { setStatus(value); onStatusChange(value); }} onPriorityChange={vi.fn()} onSortChange={vi.fn()} onDirectionChange={vi.fn()} onPageSizeChange={vi.fn()} />;
    }
    render(
      <FilterHarness />
    );

    await userEvent.type(screen.getByPlaceholderText('Search by title'), 'report');
    expect(onSearchChange).toHaveBeenLastCalledWith('report');
    await userEvent.selectOptions(screen.getAllByRole('combobox')[0], 'Completed');
    expect(onStatusChange).toHaveBeenCalledWith('Completed');
  });

  it('handles pagination controls and disabled states', async () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    const { rerender } = render(<Pagination page={2} totalPages={3} onPrevious={onPrevious} onNext={onNext} />);

    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPrevious).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();

    rerender(<Pagination page={1} totalPages={1} onPrevious={onPrevious} onNext={onNext} />);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    rerender(<Pagination page={1} totalPages={2} onPrevious={onPrevious} onNext={onNext} />);
    expect(screen.getByRole('button', { name: 'Next' })).not.toBeDisabled();
  });

  it('shows admin navigation only for administrators', () => {
    const { rerender } = render(<Navigation current="/home" onNavigate={vi.fn()} isAdmin={false} onLogout={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'User management' })).not.toBeInTheDocument();

    rerender(<Navigation current="/home" onNavigate={vi.fn()} isAdmin onLogout={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'User management' })).toBeInTheDocument();
  });
});
