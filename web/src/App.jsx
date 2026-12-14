import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import UploadResumePage from './pages/UploadResumePage';
import AnalysisPage from './pages/AnalysisPage';
import JobBoardPage from './pages/JobBoardPage';
import InterviewPage from './pages/InterviewPage';
import KanbanPage from './pages/KanbanPage';
import DocumentsPage from './pages/DocumentsPage';
import OfficerDashboardPage from './pages/OfficerDashboardPage';

const PrivateRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen text-gray-400">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
      <Route index element={<Navigate to="/dashboard" replace />} />
      <Route path="dashboard" element={<DashboardPage />} />
      <Route path="upload" element={<UploadResumePage />} />
      <Route path="analysis/:resumeId" element={<AnalysisPage />} />
      <Route path="jobs" element={<JobBoardPage />} />
      <Route path="interview" element={<InterviewPage />} />
      <Route path="kanban" element={<KanbanPage />} />
      <Route path="documents" element={<DocumentsPage />} />
      <Route
        path="officer"
        element={
          <PrivateRoute allowedRoles={['placement_officer', 'admin']}>
            <OfficerDashboardPage />
          </PrivateRoute>
        }
      />
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      <AppRoutes />
    </AuthProvider>
  );
}
