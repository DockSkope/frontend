import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Box,
  FileText,
  Bell,
  Settings,
  Menu,
  X,
  Activity,
  Server,
  Users,
  Shield,
  LogOut,
  User,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMinimized, setSidebarMinimized] = useState(false);
  const location = useLocation();
  const { currentUser, logout } = useAuth();

  // Ensure dark mode is always disabled
  useEffect(() => {
    // Remove any existing dark classes
    document.documentElement.classList.remove('dark');
    document.body.classList.remove('dark');
    
    // Update settings to disable dark mode
    const savedSettings = localStorage.getItem('dockscope-settings');
    const settings = savedSettings ? JSON.parse(savedSettings) : {};
    settings.darkMode = false;
    localStorage.setItem('dockscope-settings', JSON.stringify(settings));
  }, []);

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Containers', href: '/containers', icon: Box },
    { name: 'Logs', href: '/logs', icon: FileText },
    { name: 'Security', href: '/security', icon: Shield },
    { name: 'Alerts', href: '/alerts', icon: Bell },
    { name: 'Notifications', href: '/notifications', icon: MessageSquare },
    { name: 'Users', href: '/users', icon: Users },
    { name: 'Admin', href: '/admin', icon: Shield },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
    >
        <div
          className="fixed inset-0 bg-gray-600 bg-opacity-75 transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
        <div className="fixed inset-y-0 left-0 flex w-80 flex-col bg-white shadow-xl border-r border-gray-200">
          <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200">
            <div className="flex items-center">
              <Server className="h-8 w-8 text-primary-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">
                DockScope
              </span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-md p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          >
              <X className="h-6 w-6" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-3 py-3 text-base font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-100 text-blue-900 border border-blue-200'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setSidebarOpen(false)}
              >
                  <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User Info */}
          <div className="border-t border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900">
                  {currentUser?.name}
                </p>
                <p className="text-xs text-gray-500">
                  {currentUser?.role}
                </p>
              </div>
              <button
                onClick={logout}
                className="rounded-md p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                title="Logout"
            >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div
        className={`hidden lg:fixed lg:inset-y-0 lg:flex lg:flex-col ${
          sidebarMinimized ? 'lg:w-16' : 'lg:w-64'
        }`}
    >
        <div className="flex flex-col flex-grow bg-white border-r border-gray-200">
          <div className="flex h-16 items-center px-4 border-b border-gray-200">
            <Server className="h-8 w-8 text-blue-600" />
            {!sidebarMinimized && (
              <span className="ml-2 text-xl font-bold text-gray-900">
                DockScope
              </span>
            )}
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                    isActive
                      ? 'bg-blue-100 text-blue-900'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  } ${sidebarMinimized ? 'justify-center' : ''}`}
                  title={sidebarMinimized ? item.name : ''}
              >
                  <item.icon
                    className={`h-5 w-5 ${sidebarMinimized ? '' : 'mr-3'}`}
                  />
                  {!sidebarMinimized && item.name}
                </Link>
              );
            })}
          </nav>

          {/* User Info */}
          <div className="border-t border-gray-200 p-4">
            <div
              className={`flex items-center ${
                sidebarMinimized ? 'justify-center' : ''
              }`}
          >
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <User className="h-4 w-4 text-blue-600" />
                </div>
              </div>
              {!sidebarMinimized && (
                <>
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {currentUser?.name}
                    </p>
                    <p className="text-xs text-gray-500">{currentUser?.role}</p>
                  </div>
                  <button
                    onClick={logout}
                    className="text-gray-400 hover:text-gray-600"
                    title="Logout"
                >
                    <LogOut className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Minimize/Expand Toggle */}
          <div className="border-t border-gray-200 p-2">
            <button
              onClick={() => setSidebarMinimized(!sidebarMinimized)}
              className="w-full flex items-center justify-center p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-md"
              title={sidebarMinimized ? 'Expand Sidebar' : 'Minimize Sidebar'}
          >
              {sidebarMinimized ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className={sidebarMinimized ? 'lg:pl-16' : 'lg:pl-64'}>
        {/* Top bar */}
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-gray-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
          <button
            type="button"
            className="-m-2.5 p-2.5 text-gray-700 lg:hidden rounded-md hover:bg-gray-100 transition-colors"
            onClick={() => setSidebarOpen(true)}
        >
            <Menu className="h-6 w-6" />
          </button>

          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="flex flex-1"></div>
            <div className="flex items-center gap-x-4 lg:gap-x-6">
              {/* Mobile: Show status in a more compact way */}
              <div className="flex items-center gap-x-2 sm:hidden">
                <Activity className="h-4 w-4 text-green-500 animate-pulse" />
                <span className="text-xs text-gray-600">
                  Online
                </span>
              </div>
              {/* Desktop: Show full status */}
              <div className="hidden sm:flex items-center gap-x-2">
                <Activity className="h-4 w-4 text-green-500 animate-pulse" />
                <span className="text-sm text-gray-600">
                  System Online
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="py-4 sm:py-6 pb-20 sm:pb-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 lg:hidden z-40">
          <div className="flex justify-around">
            {navigation.slice(0, 4).map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex flex-col items-center py-2 px-3 min-w-0 flex-1 ${
                    isActive
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  onClick={() => setSidebarOpen(false)}
              >
                  <item.icon className="h-5 w-5 mb-1" />
                  <span className="text-xs font-medium truncate">
                    {item.name}
                  </span>
                </Link>
              );
            })}
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center py-2 px-3 min-w-0 flex-1 text-gray-600 hover:text-gray-900"
          >
              <Menu className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">More</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Layout;
