import { Route, Routes } from 'react-router';
import AppShell from './components/AppShell.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/** Route table. Citizen routes arrive from W03; admin routes (/admin) from W06-07. */
export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
