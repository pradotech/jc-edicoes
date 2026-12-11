import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { useAutoAtualizacao } from './hooks/useAutoAtualizacao';
import { AdminPage } from './pages/AdminPage';
import { PortalLeitorPage } from './pages/PortalLeitorPage';

export function App() {
  useAutoAtualizacao();

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-neutral-50">
        <Header />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<PortalLeitorPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
