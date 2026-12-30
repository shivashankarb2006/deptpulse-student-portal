import { Route, Routes } from 'react-router-dom';
import { HardDrive } from 'lucide-react';
import { Navbar } from './components/Navbar.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { StudentCreatePage } from './pages/StudentCreatePage.jsx';
import { StudentEditPage } from './pages/StudentEditPage.jsx';
import { StudentDetailPage } from './pages/StudentDetailPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <div className="demo-banner" role="status" aria-live="polite">
        <div className="demo-banner-inner">
          <HardDrive size={14} aria-hidden="true" />
          <span>
            <strong>Demo Mode</strong> – Data is stored locally in this browser.
          </span>
        </div>
      </div>
      <main className="main-content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/contact" element={<ContactPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students/new"
            element={
              <ProtectedRoute>
                <StudentCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students/:id"
            element={
              <ProtectedRoute>
                <StudentDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students/:id/edit"
            element={
              <ProtectedRoute>
                <StudentEditPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="app-footer">
        DeptPulse — Student Records Portal · Demo Mode (Frontend-only, localStorage persistence)
      </footer>
    </div>
  );
}
