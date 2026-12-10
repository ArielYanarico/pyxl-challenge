import {
  Building2,
  FilePlus2,
  FolderKanban,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useSession } from '../context/SessionContext';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, users, isLoadingUsers, setUserId } = useSession();

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <Building2 size={18} aria-hidden="true" />
            <span>NewCo Vendor Network</span>
          </Link>

          <nav aria-label="Primary">
            <ul className="nav-list">
              <li>
                <NavLink to="/" end className="nav-link">
                  <FilePlus2 size={15} aria-hidden="true" />
                  <span>Intake</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/records" className="nav-link">
                  <FolderKanban size={15} aria-hidden="true" />
                  <span>Records</span>
                </NavLink>
              </li>
              {user?.role === 'staff' && (
                <li>
                  <NavLink to="/approved" className="nav-link">
                    <ShieldCheck size={15} aria-hidden="true" />
                    <span>Approved</span>
                  </NavLink>
                </li>
              )}
            </ul>
          </nav>

          <div className="row">
            <label htmlFor="demo-session-select" className="row">
              <UserCheck size={15} aria-hidden="true" />
              <span className="field-hint">Session</span>
            </label>
            <select
              id="demo-session-select"
              className="select"
              style={{ width: 'auto', minWidth: '220px' }}
              value={user?.id ?? ''}
              disabled={isLoadingUsers}
              onChange={(e) => setUserId(e.target.value || null)}
            >
              <option value="">Select demo user…</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.id} ({u.role}) — {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main id="main-content" className="shell">
        {children}
      </main>
    </>
  );
}
