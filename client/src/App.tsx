import { UserCheck } from 'lucide-react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { useSession } from './context/SessionContext';
import { IntakePage } from './pages/IntakePage';

function PlaceholderView({ title }: { title: string }) {
  const { user } = useSession();

  if (!user) {
    return (
      <section className="card stack">
        <div className="row">
          <UserCheck size={18} aria-hidden="true" />
          <h1>Select a demo session</h1>
        </div>
        <p className="field-hint">
          Choose a seeded vendor or staff reviewer in the top bar to start.
        </p>
      </section>
    );
  }

  return (
    <section className="card stack">
      <h1>{title}</h1>
      <p className="field-hint">
        Signed in as <strong>{user.id}</strong> ({user.role}). View ready for
        next ticket.
      </p>
    </section>
  );
}

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<IntakePage />} />
        <Route
          path="/records"
          element={<PlaceholderView title="Vendor Records" />}
        />
        <Route
          path="/records/:id"
          element={<PlaceholderView title="Record Detail & Review" />}
        />
        <Route
          path="/approved"
          element={<PlaceholderView title="Approved Vendors" />}
        />
      </Routes>
    </AppShell>
  );
}
