import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

// Student & Live Player Pages
import StandardQuizzes from './pages/student/StandardQuizzes';
import TakeStandardQuiz from './pages/student/TakeStandardQuiz';
import AttemptResult from './pages/student/AttemptResult';
import MyHistory from './pages/student/MyHistory';
import JoinLiveQuiz from './pages/live/JoinLiveQuiz';

// Host Pages
import HostQuizzes from './pages/host/HostQuizzes';
import QuizBuilder from './pages/host/QuizBuilder';
import HostLiveSessions from './pages/host/HostLiveSessions';
import HostLiveControl from './pages/host/HostLiveControl';

// Admin Pages
import AdminUsers from './pages/admin/AdminUsers';
import AdminQuizzes from './pages/admin/AdminQuizzes';
import AdminSessions from './pages/admin/AdminSessions';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Role-Aware Primary Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Student & Quiz Participation Routes */}
          <Route
            path="/student/quizzes"
            element={
              <ProtectedRoute>
                <StandardQuizzes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/quiz/:id"
            element={
              <ProtectedRoute>
                <TakeStandardQuiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/results/:id"
            element={
              <ProtectedRoute>
                <AttemptResult />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/history"
            element={
              <ProtectedRoute>
                <MyHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/live/join"
            element={
              <ProtectedRoute>
                <JoinLiveQuiz />
              </ProtectedRoute>
            }
          />

          {/* Host Routes */}
          <Route
            path="/host/quizzes"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <HostQuizzes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/quizzes/new"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <QuizBuilder />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/quizzes/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <QuizBuilder />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/live"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <HostLiveSessions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host/live/:pin"
            element={
              <ProtectedRoute allowedRoles={['host', 'admin']}>
                <HostLiveControl />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/quizzes"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminQuizzes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sessions"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminSessions />
              </ProtectedRoute>
            }
          />

          {/* Default Redirects */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
