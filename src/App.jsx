import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Containers from './pages/Containers';
import Logs from './pages/Logs';
import Shell from './pages/Shell';
import Performance from './pages/Performance';
import PerformanceNew from './pages/PerformanceNew';
import PerformanceEnhanced from './pages/PerformanceEnhanced';
import Alerts from './pages/Alerts';
import Users from './pages/Users';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route
            path="/login"
            element={<Login />}
          />
          <Route
            path="/*"
            element={
              <Layout>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute requiredPermission="dashboard">
                        <Dashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/containers"
                    element={
                      <ProtectedRoute requiredPermission="containers">
                        <Containers />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/logs"
                    element={
                      <ProtectedRoute requiredPermission="logs">
                        <Logs />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/shell"
                    element={
                      <ProtectedRoute requiredPermission="containers">
                        <Shell />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/performance"
                    element={
                      <ProtectedRoute requiredPermission="dashboard">
                        <PerformanceNew />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/performance-old"
                    element={
                      <ProtectedRoute requiredPermission="dashboard">
                        <Performance />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/performance-enhanced"
                    element={
                      <ProtectedRoute requiredPermission="dashboard">
                        <PerformanceEnhanced />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/alerts"
                    element={
                      <ProtectedRoute requiredPermission="alerts">
                        <Alerts />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/users"
                    element={
                      <ProtectedRoute requiredPermission="users">
                        <Users />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute requiredPermission="admin">
                        <Admin />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute requiredPermission="settings">
                        <Settings />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute requiredPermission="admin">
                        <Notifications />
                      </ProtectedRoute>
                    }
                  />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
