import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import FahrzeugePage from '@/pages/FahrzeugePage';
import WartungenPage from '@/pages/WartungenPage';
import TankbelegePage from '@/pages/TankbelegePage';
import FahrzeugkostenPage from '@/pages/FahrzeugkostenPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="fahrzeuge" element={<FahrzeugePage />} />
          <Route path="wartungen" element={<WartungenPage />} />
          <Route path="tankbelege" element={<TankbelegePage />} />
          <Route path="fahrzeugkosten" element={<FahrzeugkostenPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}