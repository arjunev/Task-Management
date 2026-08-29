type NavigationProps = {
  current: string;
  onNavigate: (path: string) => void;
  isAdmin: boolean;
  onLogout: () => void;
};

export function Navigation({ current, onNavigate, isAdmin, onLogout }: NavigationProps) {
  return (
    <nav className="navigation">
      <div className="brand"><span className="brand-mark">T</span><span>Task Control</span></div>
      <div className="nav-links">
        <button className={current === '/home' ? 'nav-link active' : 'nav-link'} onClick={() => onNavigate('/home')}>Home</button>
        {isAdmin && <button className={current === '/users' ? 'nav-link active' : 'nav-link'} onClick={() => onNavigate('/users')}>User management</button>}
        <button className="nav-logout" onClick={onLogout}>Sign out</button>
      </div>
    </nav>
  );
}
