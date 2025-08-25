import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, User, Lock, Eye, EyeOff, Server } from 'lucide-react';
import Notification from '../components/Notification';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'error',
  });

  const { login } = useAuth();
  const navigate = useNavigate();

  // Mock users for demo
  const mockUsers = [
    {
      id: 'admin-1',
      name: 'Admin User',
      email: 'admin@dockskope.com',
      password: 'admin123',
      role: 'admin',
      permissions: {
        dashboard: true,
        containers: true,
        logs: true,
        alerts: true,
        settings: true,
        users: true,
        admin: true,
      },
    },
    {
      id: 'user-1',
      name: 'John Developer',
      email: 'john@company.com',
      password: 'dev123',
      role: 'developer',
      permissions: {
        dashboard: true,
        containers: true,
        logs: true,
        alerts: false,
        settings: false,
        users: false,
        admin: false,
      },
    },
    {
      id: 'user-2',
      name: 'Sarah Operator',
      email: 'sarah@company.com',
      password: 'op123',
      role: 'operator',
      permissions: {
        dashboard: true,
        containers: true,
        logs: false,
        alerts: true,
        settings: false,
        users: false,
        admin: false,
      },
    },
    {
      id: 'user-3',
      name: 'Mike Viewer',
      email: 'mike@company.com',
      password: 'view123',
      role: 'viewer',
      permissions: {
        dashboard: true,
        containers: false,
        logs: false,
        alerts: false,
        settings: false,
        users: false,
        admin: false,
      },
    },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Find user by email
      const user = mockUsers.find((u) => u.email === formData.email);

      if (!user) {
        setNotification({
          visible: true,
          message: 'User not found',
          type: 'error',
        });
        return;
      }

      if (user.password !== formData.password) {
        setNotification({
          visible: true,
          message: 'Invalid password',
          type: 'error',
        });
        return;
      }

      // Login successful
      login(user);
      setNotification({
        visible: true,
        message: 'Login successful!',
        type: 'success',
      });

      // Redirect to dashboard
      setTimeout(() => {
        navigate('/');
      }, 1000);
    } catch (error) {
      setNotification({
        visible: true,
        message: 'Login failed. Please try again.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleDemoLogin = (role) => {
    const demoUser = mockUsers.find((u) => u.role === role);
    if (demoUser) {
      setFormData({
        email: demoUser.email,
        password: demoUser.password,
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Notification
        message={notification.message}
        type={notification.type}
        visible={notification.visible}
        onClose={() =>
          setNotification({ visible: false, message: '', type: 'error' })
        }
      />

      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center">
            <Server className="h-12 w-12 text-primary-600" />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Welcome to DockSkope
          </h2>
          <p className="mt-2 text-sm text-gray-600">Sign in to your account</p>
        </div>

        <div className="card">
          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email Address
              </label>
              <div className="mt-1 relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 pl-10 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Enter your email"
                />
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                Password
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 pl-10 pr-10 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Enter your password"
                />
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary flex items-center justify-center"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <>
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign In
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Demo Accounts */}
          <div className="mt-6">
            <p className="text-sm text-gray-600 mb-3">Demo Accounts:</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleDemoLogin('admin')}
                className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded hover:bg-blue-200"
              >
                Admin
              </button>
              <button
                onClick={() => handleDemoLogin('developer')}
                className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded hover:bg-green-200"
              >
                Developer
              </button>
              <button
                onClick={() => handleDemoLogin('operator')}
                className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded hover:bg-yellow-200"
              >
                Operator
              </button>
              <button
                onClick={() => handleDemoLogin('viewer')}
                className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded hover:bg-gray-200"
              >
                Viewer
              </button>
            </div>
          </div>
        </div>

        <div className="text-center">
          <p className="text-xs text-gray-500">
            DockSkope - Docker Container Monitoring System
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
