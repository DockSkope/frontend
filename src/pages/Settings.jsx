import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Server,
  Database,
  Bell,
  Shield,
  Info,
  Save,
  RefreshCw,
  Activity,
  Globe,
} from 'lucide-react';
import { healthAPI } from '../services/api';
import Notification from '../components/Notification';

const Settings = () => {
  const [systemInfo, setSystemInfo] = useState({
    status: 'unknown',
    version: '1.0.0',
    uptime: '0h 0m',
    containers: 0,
    alerts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    refreshInterval: 10,
    autoRefresh: true,
    notifications: true,
    language: 'en',
  });
  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'success',
  });
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    fetchSystemInfo();
    loadSettings();
  }, []);

  // Auto-refresh effect
  useEffect(() => {
    if (!settings.autoRefresh) return;

    const interval = setInterval(() => {
      fetchSystemInfo();
    }, settings.refreshInterval * 1000);

    return () => clearInterval(interval);
  }, [settings.autoRefresh, settings.refreshInterval]);

  const fetchSystemInfo = async () => {
    try {
      setLoading(true);
      const response = await healthAPI.checkHealth();

      // Update system info with real data from backend
      setSystemInfo({
        status: response.data.status === 'ok' ? 'online' : 'offline',
        version: response.data.version || '1.0.0',
        uptime: response.data.uptime || '0h 0m',
        containers: response.data.containers || 0,
        alerts: response.data.alerts || 0,
      });

      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching system info:', err);
      setSystemInfo({
        status: 'offline',
        version: '1.0.0',
        uptime: '0h 0m',
        containers: 0,
        alerts: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = () => {
    const savedSettings = localStorage.getItem('dockskope-settings');
    if (savedSettings) {
      const parsedSettings = JSON.parse(savedSettings);
      setSettings(parsedSettings);
    }
  };

  const saveSettings = () => {
    localStorage.setItem('dockskope-settings', JSON.stringify(settings));
    setNotification({
      visible: true,
      message: 'Settings saved successfully!',
      type: 'success',
    });

    // Auto-hide notification after 3 seconds
    setTimeout(() => {
      setNotification({ visible: false, message: '', type: 'success' });
    }, 3000);
  };

  const handleSettingChange = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'online':
        return 'text-green-600 bg-green-100';
      case 'offline':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const formatLastUpdated = () => {
    if (!lastUpdated) return 'Never';
    return lastUpdated.toLocaleTimeString();
  };

  return (
    <div className="space-y-6">
      <Notification
        message={notification.message}
        type={notification.type}
        visible={notification.visible}
        onClose={() =>
          setNotification({ visible: false, message: '', type: 'success' })
        }
      />
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Configure your DockSkope application</p>
      </div>

      {/* System Information */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            System Information
          </h3>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500">
              Last updated: {formatLastUpdated()}
            </span>
            <button
              onClick={fetchSystemInfo}
              disabled={loading}
              className="btn-secondary flex items-center text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`}
              />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="metric-card">
            <div className="flex items-center">
              <div className="p-2 rounded-lg bg-blue-50">
                <Activity className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Status</p>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                    systemInfo.status
                  )}`}
                >
                  {systemInfo.status}
                </span>
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center">
              <div className="p-2 rounded-lg bg-green-50">
                <Server className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Version</p>
                <p className="text-lg font-bold text-gray-900">
                  {systemInfo.version}
                </p>
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center">
              <div className="p-2 rounded-lg bg-purple-50">
                <Globe className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Uptime</p>
                <p className="text-lg font-bold text-gray-900">
                  {systemInfo.uptime}
                </p>
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center">
              <div className="p-2 rounded-lg bg-orange-50">
                <Database className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Containers</p>
                <p className="text-lg font-bold text-gray-900">
                  {systemInfo.containers}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Additional System Info */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="metric-card">
            <div className="flex items-center">
              <div className="p-2 rounded-lg bg-red-50">
                <Bell className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Active Alerts
                </p>
                <p className="text-lg font-bold text-gray-900">
                  {systemInfo.alerts}
                </p>
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center">
              <div className="p-2 rounded-lg bg-indigo-50">
                <Shield className="h-6 w-6 text-indigo-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Auto Refresh
                </p>
                <p className="text-lg font-bold text-gray-900">
                  {settings.autoRefresh ? 'Enabled' : 'Disabled'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Application Settings */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            Application Settings
          </h3>
          <SettingsIcon className="h-5 w-5 text-gray-400" />
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Refresh Interval (seconds)
            </label>
            <select
              value={settings.refreshInterval}
              onChange={(e) =>
                handleSettingChange('refreshInterval', parseInt(e.target.value))
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value={5}>5 seconds</option>
              <option value={10}>10 seconds</option>
              <option value={15}>15 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={60}>1 minute</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Auto Refresh
              </label>
              <p className="text-xs text-gray-500">
                Automatically refresh data every {settings.refreshInterval}{' '}
                seconds
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoRefresh}
                onChange={(e) =>
                  handleSettingChange('autoRefresh', e.target.checked)
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Notifications
              </label>
              <p className="text-xs text-gray-500">
                Show browser notifications
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={(e) =>
                  handleSettingChange('notifications', e.target.checked)
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Language
            </label>
            <select
              value={settings.language}
              onChange={(e) => handleSettingChange('language', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
            </select>
          </div>
        </div>

        {/* Save Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={saveSettings}
            className="btn-primary flex items-center"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Settings
          </button>
        </div>
      </div>

      {/* System Details */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">System Details</h3>
          <Info className="h-5 w-5 text-gray-400" />
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Backend Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span
                    className={`font-medium ${
                      systemInfo.status === 'online'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {systemInfo.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Version:</span>
                  <span className="font-medium">{systemInfo.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Uptime:</span>
                  <span className="font-medium">{systemInfo.uptime}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Container Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Containers:</span>
                  <span className="font-medium">{systemInfo.containers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Active Alerts:</span>
                  <span className="font-medium">{systemInfo.alerts}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Auto Refresh:</span>
                  <span className="font-medium">
                    {settings.autoRefresh
                      ? 'Every ' + settings.refreshInterval + 's'
                      : 'Disabled'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
