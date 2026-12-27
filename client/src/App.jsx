import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { AdminLayout } from './layouts/AdminLayout.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ProjectDetailPage } from './pages/ProjectDetailPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { ProtectedRoute } from './admin/ProtectedRoute.jsx';
import { LoginPage } from './admin/LoginPage.jsx';
import { DashboardPage } from './admin/DashboardPage.jsx';
import { ProjectsPage } from './admin/ProjectsPage.jsx';
import { EducationPage } from './admin/EducationPage.jsx';
import { CertificationsPage } from './admin/CertificationsPage.jsx';
import { ExperiencePage } from './admin/ExperiencePage.jsx';
import { MediaPage } from './admin/MediaPage.jsx';
import { MessagesPage } from './admin/MessagesPage.jsx';
import { SettingsPage } from './admin/SettingsPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public Portfolio */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/projects/:id" element={<ProjectDetailPage />} />
      </Route>

      {/* Admin Auth */}
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

      {/* Protected Admin CMS */}
      <Route
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/admin/projects" element={<ProjectsPage />} />
        <Route path="/admin/experience" element={<ExperiencePage />} />
        <Route path="/admin/education" element={<EducationPage />} />
        <Route path="/admin/certifications" element={<CertificationsPage />} />
        <Route path="/admin/media" element={<MediaPage />} />
        <Route path="/admin/messages" element={<MessagesPage />} />
        <Route path="/admin/settings" element={<SettingsPage />} />
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

