import { StrictMode, useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import { TaskStatusSelect } from './components/TaskStatusSelect';
import { FieldError } from './components/FieldError';
import { Navigation } from './components/Navigation';
import { PasswordInput } from './components/PasswordInput';
import { Pagination } from './components/Pagination';
import { TaskCard } from './components/TaskCard';
import { TaskFilters } from './components/TaskFilters';
import './styles.css';

type Task = { id: number; title: string; description?: string; priority: string; status: string; dueDate: string; ownerName: string; userId: number };
type User = { id: number; email: string; displayName: string; role: string; createdAt: string };
type TaskForm = { title: string; description: string; priority: string; status: string; dueDate: string };
type UserForm = { displayName: string; email: string; password: string; role: string };

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5038/api' });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('task-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(response => {
  if (response.config.url?.endsWith('/users') && Array.isArray(response.data)) {
    response.data = { items: response.data, totalCount: response.data.length, page: 1, pageSize: response.data.length };
  }
  return response;
});

const priorities = ['Low', 'Medium', 'High'];
const statuses = ['ToDo', 'InProgress', 'Completed'];
const formatEnumLabel = (value: string) => value === 'ToDo' ? 'To Do' : value === 'InProgress' ? 'In Progress' : value;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validateEmail = (email: string) => emailPattern.test(email.trim()) ? '' : 'Enter a valid email address.';
const limitText = (value: string, maximum: number) => value.slice(0, maximum);
const validateTaskForm = (form: TaskForm) => {
  if (!form.title.trim()) return 'Task title is required.';
  if (form.title.trim().length > 100) return 'Task title must be 100 characters or fewer.';
  if (form.description.length > 250) return 'Description must be 250 characters or fewer.';
  if (!form.dueDate) return 'Due date is required.';
  if (new Date(`${form.dueDate}T00:00:00`).getTime() < new Date().setHours(0, 0, 0, 0)) return 'Due date cannot be in the past.';
  return '';
};
const validateUserForm = (form: UserForm) => {
  if (!form.displayName.trim()) return 'Display name is required.';
  if (form.displayName.trim().length > 100) return 'Display name must be 100 characters or fewer.';
  if (validateEmail(form.email)) return validateEmail(form.email);
  if (form.password.length < 6) return 'Password must be at least 6 characters.';
  return '';
};
const emptyTask = (): TaskForm => ({
  title: '',
  description: '',
  priority: 'Medium',
  status: 'ToDo',
  dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10)
});
const errorText = (error: unknown) => axios.isAxiosError(error) ? error.response?.data?.message ?? 'Request failed.' : 'Something went wrong.';
const isAdminRole = (role: unknown) => role === 'Admin' || role === 1 || role === '1';

function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => { document.title = 'Login | Task Control'; }, []);

  return (
    <main className="login">
      <section className="login-panel">
        <p className="eyebrow">TASK CONTROL</p>
        <h1>Make every deadline visible.</h1>
        <p className="muted">A focused workspace for teams that finish what they start.</p>
        <form noValidate onSubmit={async event => {
          event.preventDefault();
          const emailError = validateEmail(email);
          if (emailError) {
            setEmailError(emailError);
            setError(emailError);
            return;
          }
          setEmailError('');
          if (!password) {
            setPasswordError('Password is required.');
            setError('Password is required.');
            return;
          }
          setPasswordError('');
          try {
            const { data } = await api.post('/auth/login', { email, password });
            localStorage.setItem('task-token', data.token);
            localStorage.setItem('task-user', JSON.stringify(data));
            history.pushState({}, '', '/home');
            onLogin();
          } catch (reason) {
            setError(axios.isAxiosError(reason) && !reason.response ? 'Cannot connect to the API.' : 'Invalid email or password.');
          }
        }}>
          <label>
            Email
            <input required type="email" placeholder="you@example.com" value={email} onBlur={() => setEmailError(validateEmail(email))} onChange={event => { const value = event.target.value; setEmail(value); setEmailError(value ? validateEmail(value) : ''); }} />
            <FieldError message={emailError} />
          </label>
          <label>
            Password
            <PasswordInput value={password} onChange={value => { setPassword(value); setPasswordError(value ? '' : 'Password is required.'); }} placeholder="Enter your password" />
            <FieldError message={passwordError} />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="primary-action">Sign in</button>
        </form>
      </section>
    </main>
  );
}

function TaskPage({ onViewTask, onEditTask, setNotice, setError }: {
  onViewTask: (taskId: number) => void;
  onEditTask: (taskId: number) => void;
  setNotice: (value: string) => void;
  setError: (value: string) => void;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [form, setForm] = useState<TaskForm>(emptyTask());
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState('dueDate');
  const [descending, setDescending] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [titleError, setTitleError] = useState('');
  const [dueDateError, setDueDateError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const response = await api.get('/tasks', { params: { search: search || undefined, status: status || undefined, priority: priority || undefined, sortBy, descending, page, pageSize } });
      setTasks(response.data.items ?? []);
      setTotal(response.data.totalCount ?? 0);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, status, priority, sortBy, descending, page, pageSize]);

  const createTask = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateTaskForm(form);
    const titleMissing = !form.title.trim();
    const dueDateMissing = !form.dueDate;
    const dueDatePast = !!form.dueDate && new Date(`${form.dueDate}T00:00:00`).getTime() < new Date().setHours(0, 0, 0, 0);
    if (validationError) {
      setTitleError(titleMissing ? 'Task title is required.' : '');
      setDueDateError(dueDateMissing ? 'Due date is required.' : dueDatePast ? 'Due date cannot be in the past.' : '');
      setError(validationError);
      return;
    }
    setTitleError('');
    setDueDateError('');
    try {
      await api.post('/tasks', {
        ...form,
        priority: priorities.indexOf(form.priority),
        status: form.status,
        dueDate: new Date(form.dueDate).toISOString()
      });
      setNotice('Task created.');
      setForm(emptyTask());
      setPage(1);
      await load();
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  const deleteTask = async (taskId: number) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setNotice('Task deleted.');
      await load();
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">TASK CONTROL / OVERVIEW</p>
          <h1>Task workspace</h1>
          <p className="muted">Track priorities, own your deadlines, and move tasks through their lifecycle.</p>
        </div>
      </header>

      <section className="panel compact-panel">
        <div className="panel-heading compact-heading">
          <div>
            <p className="eyebrow">NEW TASK</p>
            <h2>Create task</h2>
          </div>
        </div>

        <form noValidate className="task-form compact-form" onSubmit={createTask}>
          <label>
            Title
            <input required maxLength={100} value={form.title} onBlur={() => setTitleError(form.title.trim() ? form.title.length === 100 ? 'Maximum 100 characters reached.' : '' : 'Task title is required.')} onChange={event => { const value = limitText(event.target.value, 100); setForm(current => ({ ...current, title: value })); setTitleError(value.trim() ? value.length === 100 ? 'Maximum 100 characters reached.' : '' : 'Task title is required.'); }} />
            <FieldError message={titleError} />
          </label>
          <label>
            Priority
            <select value={form.priority} onChange={event => setForm(current => ({ ...current, priority: event.target.value }))}>
              {priorities.map(priority => <option key={priority} value={priority}>{priority}</option>)}
            </select>
          </label>
          <label>
            Status
            <TaskStatusSelect value={form.status} taskTitle="new task" onChange={value => setForm(current => ({ ...current, status: value }))} />
          </label>
          <label>
            Due date
            <input required type="date" value={form.dueDate} onBlur={() => setDueDateError(!form.dueDate ? 'Due date is required.' : '')} onChange={event => { const value = event.target.value; setForm(current => ({ ...current, dueDate: value })); setDueDateError(''); }} />
            <FieldError message={dueDateError} />
          </label>
          <div className="description-field full-width compact-description">
            <label>
              Description
              <textarea maxLength={250} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} />
            </label>
            <small>{form.description.length}/250</small>
          </div>
          <button type="submit" className="primary-action compact-button">Add task</button>
        </form>
      </section>

      <section className="panel">
        <TaskFilters
          search={search}
          status={status}
          priority={priority}
          sortBy={sortBy}
          descending={descending}
          pageSize={pageSize}
          statuses={statuses}
          priorities={priorities}
          formatStatus={formatEnumLabel}
          onSearchChange={value => { setPage(1); setSearch(value); }}
          onStatusChange={value => { setPage(1); setStatus(value); }}
          onPriorityChange={value => { setPage(1); setPriority(value); }}
          onSortChange={setSortBy}
          onDirectionChange={() => setDescending(value => !value)}
          onPageSizeChange={value => { setPage(1); setPageSize(value); }}
        />

        {loading ? <p className="muted">Loading tasks…</p> : tasks.length === 0 ? <p className="muted">No tasks match the current filters.</p> : (
          <>
            <div className="task-list">
              {tasks.map(task => <TaskCard key={task.id} task={task} formatStatus={formatEnumLabel} onView={onViewTask} />)}
            </div>

            <Pagination page={page} totalPages={totalPages} onPrevious={() => setPage(current => Math.max(1, current - 1))} onNext={() => setPage(current => current + 1)} />
          </>
        )}
      </section>
    </>
  );
}

function TaskDetailPage({ taskId, onBack, onEdit, setNotice, setError }: { taskId: number; onBack: () => void; onEdit: (taskId: number) => void; setNotice: (value: string) => void; setError: (value: string) => void; }) {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTask = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/tasks/${taskId}`);
      setTask(response.data);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTask(); }, [taskId]);

  const deleteTask = async () => {
    if (!task || !window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      setNotice('Task deleted.');
      onBack();
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  if (loading) return <section className="panel"><p className="muted">Loading task…</p></section>;
  if (!task) return <section className="panel"><p className="muted">Task not found.</p></section>;

  return (
    <section className="panel detail-panel">
      <div className="detail-header">
        <div>
          <p className="eyebrow">TASK DETAILS</p>
          <h1>{task.title}</h1>
        </div>
        <button type="button" onClick={onBack}>Back to list</button>
      </div>

      <div className="detail-grid">
        <div><strong>Status</strong><p>{formatEnumLabel(task.status)}</p></div>
        <div><strong>Priority</strong><p>{task.priority}</p></div>
        <div><strong>Due date</strong><p>{new Date(task.dueDate).toLocaleDateString()}</p></div>
        <div><strong>Owner</strong><p>{task.ownerName}</p></div>
      </div>

      <div className="detail-description">
        <strong>Description</strong>
        <p>{task.description || 'No description provided.'}</p>
      </div>

      <div className="task-actions detail-actions">
        <button type="button" onClick={() => onEdit(task.id)}>Edit</button>
        <button type="button" className="danger-button" onClick={deleteTask}>Delete</button>
      </div>
    </section>
  );
}

function TaskEditPage({ taskId, onBack, setNotice, setError }: { taskId: number; onBack: () => void; setNotice: (value: string) => void; setError: (value: string) => void; }) {
  const [form, setForm] = useState<TaskForm>(emptyTask());
  const [loading, setLoading] = useState(true);
  const [titleError, setTitleError] = useState('');
  const [dueDateError, setDueDateError] = useState('');

  const loadTask = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/tasks/${taskId}`);
      const task = response.data as Task;
      setForm({
        title: task.title,
        description: task.description ?? '',
        priority: task.priority,
        status: task.status,
        dueDate: new Date(task.dueDate).toISOString().slice(0, 10)
      });
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTask(); }, [taskId]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const validationError = validateTaskForm(form);
      const titleMissing = !form.title.trim();
      const dueDateMissing = !form.dueDate;
      const dueDatePast = !!form.dueDate && new Date(`${form.dueDate}T00:00:00`).getTime() < new Date().setHours(0, 0, 0, 0);
      if (validationError) {
        setTitleError(titleMissing ? 'Task title is required.' : '');
        setDueDateError(dueDateMissing ? 'Due date is required.' : dueDatePast ? 'Due date cannot be in the past.' : '');
        setError(validationError);
        return;
      }
      setTitleError('');
      setDueDateError('');
      await api.put(`/tasks/${taskId}`, {
        ...form,
        priority: priorities.indexOf(form.priority),
        status: form.status,
        dueDate: new Date(form.dueDate).toISOString()
      });
      setNotice('Task updated.');
      onBack();
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  if (loading) return <section className="panel"><p className="muted">Loading task…</p></section>;

  return (
    <section className="panel">
      <div className="detail-header">
        <div>
          <p className="eyebrow">EDIT TASK</p>
          <h1>Update task</h1>
        </div>
        <button type="button" onClick={onBack}>Cancel</button>
      </div>

      <form noValidate className="task-form" onSubmit={save}>
        <label>
          Title
          <input required maxLength={100} value={form.title} onBlur={() => setTitleError(form.title.trim() ? form.title.length === 100 ? 'Maximum 100 characters reached.' : '' : 'Task title is required.')} onChange={event => { const value = limitText(event.target.value, 100); setForm(current => ({ ...current, title: value })); setTitleError(value.trim() ? value.length === 100 ? 'Maximum 100 characters reached.' : '' : 'Task title is required.'); }} />
          <FieldError message={titleError} />
        </label>
        <label>
          Priority
          <select value={form.priority} onChange={event => setForm(current => ({ ...current, priority: event.target.value }))}>
            {priorities.map(priority => <option key={priority} value={priority}>{priority}</option>)}
          </select>
        </label>
        <label>
          Status
          <TaskStatusSelect value={form.status} taskTitle="task" onChange={value => setForm(current => ({ ...current, status: value }))} />
        </label>
        <label>
          Due date
          <input required type="date" value={form.dueDate} onBlur={() => setDueDateError(!form.dueDate ? 'Due date is required.' : '')} onChange={event => { const value = event.target.value; setForm(current => ({ ...current, dueDate: value })); setDueDateError(''); }} />
          <FieldError message={dueDateError} />
        </label>
        <div className="description-field full-width">
          <label>
            Description
            <textarea value={form.description} maxLength={250} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} />
          </label>
          <small>{form.description.length}/250</small>
        </div>
        <div className="task-actions detail-actions">
          <button type="submit" className="primary-action">Save changes</button>
        </div>
      </form>
    </section>
  );
}

function UsersPage({ setNotice, setError }: { setNotice: (value: string) => void; setError: (value: string) => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState<UserForm>({ displayName: '', email: '', password: '', role: 'User' });
  const [displayNameError, setDisplayNameError] = useState('');
  const [userEmailError, setUserEmailError] = useState('');
  const [userPasswordError, setUserPasswordError] = useState('');

  const load = async () => {
    try {
      const response = await api.get('/users', { params: { role: role || undefined, page, pageSize } });
      setUsers(response.data.items ?? []);
      setTotal(response.data.totalCount ?? 0);
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  useEffect(() => { load(); }, [role, page, pageSize]);

  const createUser = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateUserForm(form);
    const displayNameMissing = !form.displayName.trim();
    const emailError = validateEmail(form.email);
    const passwordError = form.password.length < 6;
    if (validationError) {
      setDisplayNameError(displayNameMissing ? 'Display name is required.' : '');
      setUserEmailError(emailError || '');
      setUserPasswordError(passwordError ? 'Password must be at least 6 characters.' : '');
      setError(validationError);
      return;
    }
    setDisplayNameError('');
    setUserEmailError('');
    setUserPasswordError('');
    try {
      await api.post('/users', form);
      setNotice('User created.');
      setForm({ displayName: '', email: '', password: '', role: 'User' });
      await load();
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">TASK CONTROL / ADMINISTRATION</p>
          <h1>User management</h1>
          <p className="muted">Control access and keep your workspace membership current.</p>
        </div>
      </header>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">DIRECTORY</p>
            <h2>{total} users</h2>
          </div>
          <select value={role} onChange={event => { setPage(1); setRole(event.target.value); }}>
            <option value="">All roles</option>
            <option value="Admin">Admin</option>
            <option value="User">User</option>
          </select>
        </div>

        <div className="users">
          {users.map(item => (
            <div className="user-row" key={item.id}>
              <div>
                <strong>{item.displayName}</strong>
                <small>{item.email}</small>
              </div>
              <select value={item.role} onChange={async event => {
                try {
                  await api.put(`/users/${item.id}/role`, { role: event.target.value });
                  setNotice('Role updated.');
                  await load();
                } catch (reason) {
                  setError(errorText(reason));
                }
              }}>
                <option value="User">User</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
          ))}
        </div>

        <Pagination page={page} totalPages={pages} onPrevious={() => setPage(current => Math.max(1, current - 1))} onNext={() => setPage(current => current + 1)} />
      </section>

      <section className="panel user-editor">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">ADD USER</p>
            <h2>Create account</h2>
          </div>
        </div>

        <form noValidate className="user-form" onSubmit={createUser}>
          <label>
            Display name
            <input required maxLength={100} value={form.displayName} onBlur={() => setDisplayNameError(form.displayName.trim() ? form.displayName.length === 100 ? 'Maximum 100 characters reached.' : '' : 'Display name is required.')} onChange={event => { const value = limitText(event.target.value, 100); setForm(current => ({ ...current, displayName: value })); setDisplayNameError(value.trim() ? value.length === 100 ? 'Maximum 100 characters reached.' : '' : 'Display name is required.'); }} />
            <FieldError message={displayNameError} />
          </label>
          <label>
            Email
            <input required type="email" value={form.email} onBlur={() => setUserEmailError(validateEmail(form.email))} onChange={event => { const value = event.target.value; setForm(current => ({ ...current, email: value })); setUserEmailError(value ? validateEmail(value) : ''); }} />
            <FieldError message={userEmailError} />
          </label>
          <label>
            Password
            <PasswordInput value={form.password} onChange={value => { setForm(current => ({ ...current, password: value })); setUserPasswordError(value.length < 6 ? 'Password must be at least 6 characters.' : ''); }} placeholder="Create a password" />
            <FieldError message={userPasswordError} />
          </label>
          <label>
            Role
            <select value={form.role} onChange={event => setForm(current => ({ ...current, role: event.target.value }))}>
              <option value="User">User</option>
              <option value="Admin">Admin</option>
            </select>
          </label>
          <button type="submit" className="primary-action">Create user</button>
        </form>
      </section>
    </>
  );
}

function AccessDenied({ onBack }: { onBack: () => void }) {
  return (
    <section className="panel access-denied">
      <p className="eyebrow">ACCESS RESTRICTED</p>
      <h1>Access Denied</h1>
      <p className="muted">You do not have permission to manage users and roles.</p>
      <button type="button" onClick={onBack}>Return to tasks</button>
    </section>
  );
}

function App() {
  const [path, setPath] = useState<string>(location.pathname || '/home');
  const [loggedIn, setLoggedIn] = useState<boolean>(!!localStorage.getItem('task-token') && ['/home', '/users'].includes(location.pathname));
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const storedUser = JSON.parse(localStorage.getItem('task-user') ?? '{}');
  const admin = isAdminRole(storedUser.role);

  const navigate = (next: string) => {
    history.pushState({}, '', next);
    setPath(next);
  };

  useEffect(() => {
    const onPopState = () => setPath(location.pathname);
    addEventListener('popstate', onPopState);
    return () => removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (notice || error) {
      const timer = window.setTimeout(() => {
        setNotice('');
        setError('');
      }, 5000);
      return () => window.clearTimeout(timer);
    }
  }, [notice, error]);

  if (!loggedIn) {
    return (
      <Login onLogin={() => {
        setLoggedIn(true);
        setPath('/home');
      }} />
    );
  }

  const currentTaskId = path.startsWith('/tasks/') ? Number(path.split('/').filter(Boolean)[1] ?? '0') : 0;

  const content = () => {
    if (path === '/users' && !admin) {
      return <AccessDenied onBack={() => navigate('/home')} />;
    }

    if (path === '/users' && admin) {
      return <UsersPage setNotice={setNotice} setError={setError} />;
    }

    if (path.startsWith('/tasks/')) {
      if (path.endsWith('/edit')) {
        return <TaskEditPage taskId={currentTaskId} onBack={() => navigate(`/tasks/${currentTaskId}`)} setNotice={setNotice} setError={setError} />;
      }

      return <TaskDetailPage taskId={currentTaskId} onBack={() => navigate('/home')} onEdit={taskId => navigate(`/tasks/${taskId}/edit`)} setNotice={setNotice} setError={setError} />;
    }

    return (
      <TaskPage
        onViewTask={taskId => navigate(`/tasks/${taskId}`)}
        onEditTask={taskId => navigate(`/tasks/${taskId}/edit`)}
        setNotice={setNotice}
        setError={setError}
      />
    );
  };

  const logout = () => {
    localStorage.clear();
    history.replaceState({}, '', '/login');
    setLoggedIn(false);
  };

  return (
    <div className="app">
      <Navigation current={path} onNavigate={navigate} isAdmin={admin} onLogout={logout} />
      {error && <p className="error banner">{error}</p>}
      {notice && <p className="success banner">{notice}</p>}
      {content()}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
