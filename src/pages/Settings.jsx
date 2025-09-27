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
  Box,
  Cog,
} from 'lucide-react';
import { healthAPI, settingsAPI } from '../services/api';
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

  // Debug effect to track settings changes
  useEffect(() => {
    console.log('Settings changed:', settings);
  }, [settings]);

  // Add auto-refresh status
  const [autoRefreshActive, setAutoRefreshActive] = useState(false);

  // Auto-refresh effect
  useEffect(() => {
    if (!settings.autoRefresh) {
      setAutoRefreshActive(false);
      // Clear any existing intervals if auto refresh is disabled
      return () => {};
    }

    console.log(
      `Setting up auto-refresh with interval: ${settings.refreshInterval} seconds`
    );
    setAutoRefreshActive(true);

    const interval = setInterval(() => {
      console.log('Auto-refresh triggered');
      setLoading(true);
      fetchSystemInfo();
    }, settings.refreshInterval * 1000);

    return () => {
      console.log('Clearing auto-refresh interval');
      setAutoRefreshActive(false);
      clearInterval(interval);
    };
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

  const loadSettings = async () => {
    try {
      console.log('Loading settings from database...');
      const response = await settingsAPI.getSettings();

      if (
        response &&
        response.data &&
        response.data.success &&
        response.data.data
      ) {
        const dbSettings = {};

        response.data.data.forEach((appSetting) => {
          const value = appSetting.value;

          // Convert string values to appropriate types
          if (appSetting.key === 'autoRefresh') {
            dbSettings[appSetting.key] = value === 'true';
          } else if (appSetting.key === 'refreshInterval') {
            dbSettings[appSetting.key] = parseInt(value) || 10;
          } else {
            dbSettings[appSetting.key] = value;
          }
        });

        console.log('Loaded settings from database:', dbSettings);
        setSettings((prevSettings) => ({ ...prevSettings, ...dbSettings }));
      } else {
        console.log('No settings found in database, using defaults');
        // Fallback to localStorage if database has no settings
        const savedSettings = localStorage.getItem('dockskope-settings');
        if (savedSettings) {
          try {
            const parsedSettings = JSON.parse(savedSettings);
            setSettings(parsedSettings);
          } catch (error) {
            console.error('Error parsing saved settings:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error loading settings from database:', error);
      // Fallback to localStorage
      const savedSettings = localStorage.getItem('dockskope-settings');
      if (savedSettings) {
        try {
          const parsedSettings = JSON.parse(savedSettings);
          setSettings(parsedSettings);
        } catch (parseError) {
          console.error('Error parsing saved settings:', parseError);
        }
      }
    }
  };

  const saveSettings = async () => {
    try {
      console.log('Saving settings to database...', settings);

      // Convert settings to format for database
      const settingsToSave = {
        autoRefresh: settings.autoRefresh,
        refreshInterval: settings.refreshInterval,
        theme: settings.theme,
        language: settings.language,
        notifications: settings.notifications,
        darkMode: settings.darkMode,
      };

      const response = await settingsAPI.saveSettings(settingsToSave);

      if (response && response.data && response.data.success) {
        console.log('Settings saved to database successfully');

        // Also save to localStorage as backup
        localStorage.setItem('dockskope-settings', JSON.stringify(settings));

        setNotification({
          visible: true,
          message: 'Settings saved successfully to database!',
          type: 'success',
        });
      } else {
        console.error('Failed to save settings to database');
        setNotification({
          visible: true,
          message: 'Failed to save settings to database',
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Error saving settings to database:', error);

      // Fallback to localStorage
      localStorage.setItem('dockskope-settings', JSON.stringify(settings));
      setNotification({
        visible: true,
        message: 'Settings saved locally (database unavailable)',
        type: 'warning',
      });
    }

    // Auto-hide notification after 3 seconds
    setTimeout(() => {
      setNotification({ visible: false, message: '', type: 'success' });
    }, 3000);
  };

  const handleSettingChange = async (key, value) => {
    setSettings((prev) => {
      const newSettings = { ...prev, [key]: value };

      // Auto-save critical settings to database immediately
      if (key === 'refreshInterval' || key === 'autoRefresh') {
        localStorage.setItem('dockskope-settings', JSON.stringify(newSettings));
        console.log(`Settings updated: ${key} = ${value}`);

        // Also save to database for critical settings
        settingsAPI.saveSetting(key, value, 'general').catch((error) => {
          console.error(`Failed to auto-save ${key} to database:`, error);
        });
      }

      return newSettings;
    });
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
            {autoRefreshActive && (
              <span className="flex items-center text-xs text-green-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></div>
                Auto-refresh
              </span>
            )}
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
      <div className="card bg-gradient-to-br from-gray-50 to-blue-50 border-2 border-gray-100 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-200 to-purple-200 rounded-full -translate-y-12 translate-x-12 opacity-30"></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <Info className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">
                  System Details
                </h3>
                <p className="text-sm text-gray-600">
                  Real-time system information
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  systemInfo.status === 'online'
                    ? 'bg-green-500 animate-pulse'
                    : 'bg-red-500'
                }`}
              ></div>
              <span className="text-sm font-medium text-gray-600">
                Live Status
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Backend Information Card */}
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-lg">
                  <Server className="h-5 w-5 text-white" />
                </div>
                <h4 className="text-lg font-semibold text-gray-800">
                  Backend Services
                </h4>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        systemInfo.status === 'online'
                          ? 'bg-green-500 animate-pulse'
                          : 'bg-red-500'
                      }`}
                    ></div>
                    <span className="text-sm font-medium text-gray-700">
                      Status
                    </span>
                  </div>
                  <span
                    className={`text-sm font-bold px-3 py-1 rounded-full ${
                      systemInfo.status === 'online'
                        ? 'text-green-700 bg-green-100'
                        : 'text-red-700 bg-red-100'
                    }`}
                  >
                    {systemInfo.status === 'online' ? 'Online' : 'Offline'}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Version
                  </span>
                  <span className="text-sm font-bold text-gray-800 bg-blue-100 px-2 py-1 rounded-full">
                    {systemInfo.version || '1.0.0'}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Uptime
                  </span>
                  <span className="text-sm font-bold text-gray-800">
                    {systemInfo.uptime || '0h 0m'}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Backend URL
                  </span>
                  <span className="text-xs font-medium text-gray-600 truncate max-w-24">
                    localhost:9449
                  </span>
                </div>
              </div>
            </div>

            {/* Container Information Card */}
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-purple-100 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg">
                  <Box className="h-5 w-5 text-white" />
                </div>
                <h4 className="text-lg font-semibold text-gray-800">
                  Container Runtime
                </h4>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Total Containers
                  </span>
                  <span className="text-lg font-bold text-purple-600 bg-purple-100 px-3 py-1 rounded-full">
                    {systemInfo.containers || 0}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Active Alerts
                  </span>
                  <span className="text-sm font-bold text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
                    {systemInfo.alerts || 0}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Users
                  </span>
                  <span className="text-sm font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
                    {systemInfo.users || 0}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">
                    Docker Status
                  </span>
                  <span className="text-xs font-medium text-green-600 px-2 py-1 rounded-full bg-green-100">
                    Connected
                  </span>
                </div>
              </div>
            </div>

            {/* Application Settings Card */}
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-indigo-100 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg">
                  <Cog className="h-5 w-5 text-white" />
                </div>
                <h4 className="text-lg font-semibold text-gray-800">
                  App Settings
                </h4>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Auto Refresh
                  </span>
                  <span
                    className={`text-sm font-bold px-3 py-1 rounded-full ${
                      settings.autoRefresh
                        ? 'text-green-700 bg-green-100'
                        : 'text-red-700 bg-red-100'
                    }`}
                  >
                    {settings.autoRefresh ? 'Enabled' : 'Disabled'}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Refresh Rate
                  </span>
                  <span className="text-sm font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
                    {settings.refreshInterval}s
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Theme
                  </span>
                  <span className="text-sm font-bold text-gray-800 bg-gray-100 px-3 py-1 rounded-full">
                    {settings.theme || 'Default'}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">
                    Data Storage
                  </span>
                  <span className="text-xs font-medium text-indigo-600 px-2 py-1 rounded-full bg-indigo-100">
                    {autoRefreshActive ? 'Auto-sync' : 'Manual sync'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Summary Bar */}
          <div className="mt-6 bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-4 border border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {systemInfo.containers || 0}
                </div>
                <div className="text-xs font-medium text-gray-600">
                  Containers
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {systemInfo.alerts || 0}
                </div>
                <div className="text-xs font-medium text-gray-600">Alerts</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {systemInfo.users || 0}
                </div>
                <div className="text-xs font-medium text-gray-600">Users</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {formatLastUpdated()}
                </div>
                <div className="text-xs font-medium text-gray-600">
                  Last Update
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
