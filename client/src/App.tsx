import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ApprovedPage } from './pages/ApprovedPage';
import { IntakePage } from './pages/IntakePage';
import { RecordDetailPage } from './pages/RecordDetailPage';
import { RecordsPage } from './pages/RecordsPage';

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<IntakePage />} />
        <Route path="/records" element={<RecordsPage />} />
        <Route path="/records/:id" element={<RecordDetailPage />} />
        <Route path="/approved" element={<ApprovedPage />} />
      </Routes>
    </AppShell>
  );
}
