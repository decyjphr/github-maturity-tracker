import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { OKRProvider } from './context/OKRContext';
import Layout from './components/Layout';
import UploadPage from './pages/UploadPage';
import DashboardPage from './pages/DashboardPage';
import ManagePage from './pages/ManagePage';
import ScoringPage from './pages/ScoringPage';
import SearchPage from './pages/SearchPage';
import MaturityPage from './pages/MaturityPage';
import ExportPage from './pages/ExportPage';

export default function App() {
  return (
    <BrowserRouter>
      <OKRProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<UploadPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/manage" element={<ManagePage />} />
            <Route path="/scoring" element={<ScoringPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/maturity" element={<MaturityPage />} />
            <Route path="/export" element={<ExportPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </OKRProvider>
    </BrowserRouter>
  );
}

