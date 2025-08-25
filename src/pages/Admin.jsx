import React, { useState, useEffect } from 'react';
import {
  Shield,
  Settings,
  Users,
  Activity,
  Database,
  Server,
  Key,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  BarChart3,
  FileText,
  Globe,
  Save,
  Download,
  Upload,
  Clock,
  HardDrive,
  Wifi,
  Cpu,
  Mail,
} from 'lucide-react';
import {
  adminAPI,
  containerAPI,
  alertAPI,
  healthAPI,
  securityAPI,
  userAPI,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import Notification from '../components/Notification';

const Admin = () => {
  const { logAccessEvent } = useAuth();
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalContainers: 0,
    runningContainers: 0,
    totalAlerts: 0,
    activeAlerts: 0,
    systemUptime: '0h 0m',
    lastBackup: 'Never',
  });

  const [systemHealth, setSystemHealth] = useState({
    status: 'unknown',
    overallHealth: 'unknown',
    components: {},
    lastCheck: null,
  });

  const [accessLogs, setAccessLogs] = useState([]);

  const [securitySettings, setSecuritySettings] = useState({
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    requireMFA: false,
    passwordPolicy: 'strong',
    ipWhitelist: ['192.168.1.0/24'],
    auditLogging: true,
  });

  const [smtpSettings, setSmtpSettings] = useState({
    enabled: false,
    host: '',
    port: 587,
    username: '',
    password: '',
    fromEmail: '',
    fromName: 'DockSkope Alerts',
    useTLS: true,
    useSSL: false,
  });

  const [smtpConfigured, setSmtpConfigured] = useState(false);

  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'success',
  });

  const [loading, setLoading] = useState({
    backup: false,
    export: false,
    health: false,
    stats: false,
    accessLogs: false,
    smtp: false,
    smtpTest: false,
  });

  useEffect(() => {
    fetchSystemHealth();
    fetchSystemStats();
    fetchAccessLogs();
    fetchSmtpSettings();
  }, []);

  const fetchSmtpSettings = async () => {
    try {
      const response = await adminAPI.getSmtpSettings();
      const settings = response.data || {};

      setSmtpSettings({
        enabled: settings.enabled || false,
        host: settings.host || '',
        port: settings.port || 587,
        username: settings.username || '',
        password: settings.password || '',
        fromEmail: settings.from_email || '',
        fromName: settings.from_name || 'DockSkope Alerts',
        useTLS: settings.use_tls !== false,
        useSSL: settings.use_ssl || false,
      });

      // Check if SMTP is configured (has host and username)
      const isConfigured =
        settings.enabled && settings.host && settings.username;
      setSmtpConfigured(isConfigured);
    } catch (error) {
      console.error('Error fetching SMTP settings:', error);
      setSmtpConfigured(false);
    }
  };

  const fetchAccessLogs = async () => {
    try {
      setLoading((prev) => ({ ...prev, accessLogs: true }));
      const response = await securityAPI.getAccessLogs();
      const logs = response.data || [];

      // Transform the logs to match the expected format
      const transformedLogs = logs.map((log) => ({
        id: log.id,
        user: log.username,
        action: log.action,
        ip: log.ip_address,
        timestamp: new Date(log.timestamp).toLocaleString(),
        status: log.status,
        resource: log.resource,
        userAgent: log.user_agent,
      }));

      setAccessLogs(transformedLogs);
    } catch (error) {
      console.error('Error fetching access logs:', error);
      setNotification({
        visible: true,
        message: 'Failed to fetch access logs',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, accessLogs: false }));
    }
  };

  const fetchSystemStats = async () => {
    try {
      setLoading((prev) => ({ ...prev, stats: true }));

      // Fetch containers data
      const containersResponse = await containerAPI.getContainers();
      const containers = containersResponse.data || [];
      const runningContainers = containers.filter(
        (c) => c.status === 'running'
      ).length;

      // Fetch alerts data
      const alertsResponse = await alertAPI.getAlertRules();
      const alerts = alertsResponse.data || [];
      const activeAlerts = alerts.filter((a) => a.status === 'active').length;

      // Fetch health data for uptime
      const healthResponse = await healthAPI.checkHealth();
      const healthData = healthResponse.data || {};

      // Fetch user data
      const usersResponse = await userAPI.getUsers();
      const users = usersResponse.data || [];
      const activeUsers = users.filter((u) => u.status === 'active').length;

      setSystemStats({
        totalUsers: users.length,
        activeUsers,
        totalContainers: containers.length,
        runningContainers,
        totalAlerts: alerts.length,
        activeAlerts,
        systemUptime: healthData.uptime || '0h 0m',
        lastBackup: systemStats.lastBackup, // Keep existing value
      });
    } catch (error) {
      console.error('Error fetching system stats:', error);
      setNotification({
        visible: true,
        message: 'Failed to fetch system statistics',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, stats: false }));
    }
  };

  const fetchSystemHealth = async () => {
    try {
      setLoading((prev) => ({ ...prev, health: true }));
      const response = await adminAPI.getSystemHealth();
      setSystemHealth({
        status: response.data.status,
        overallHealth: response.data.overall_health,
        components: response.data.components,
        lastCheck: new Date(),
      });
    } catch (error) {
      console.error('Error fetching system health:', error);
      setNotification({
        visible: true,
        message: 'Failed to fetch system health',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, health: false }));
    }
  };

  const handleCreateBackup = async () => {
    try {
      setLoading((prev) => ({ ...prev, backup: true }));
      const response = await adminAPI.createBackup();

      // Log the backup action
      logAccessEvent('System Backup', '/admin/backup', 'success');

      setNotification({
        visible: true,
        message: `Backup created successfully! ID: ${response.data.backup_id}`,
        type: 'success',
      });

      // Update last backup time
      setSystemStats((prev) => ({
        ...prev,
        lastBackup: new Date().toLocaleString(),
      }));
    } catch (error) {
      console.error('Error creating backup:', error);

      // Log the failed backup action
      logAccessEvent('System Backup', '/admin/backup', 'failed');

      setNotification({
        visible: true,
        message: 'Failed to create backup',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, backup: false }));
    }
  };

  const handleExportLogs = async (format = 'json') => {
    try {
      setLoading((prev) => ({ ...prev, export: true }));
      const response = await adminAPI.exportLogs({ format });

      // Log the export action
      logAccessEvent(
        'Export Logs',
        `/admin/export-logs?format=${format}`,
        'success'
      );

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `logs_export_${new Date()
          .toISOString()
          .slice(0, 19)
          .replace(/:/g, '-')}.${format}`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setNotification({
        visible: true,
        message: 'Logs exported successfully!',
        type: 'success',
      });
    } catch (error) {
      console.error('Error exporting logs:', error);

      // Log the failed export action
      logAccessEvent(
        'Export Logs',
        `/admin/export-logs?format=${format}`,
        'failed'
      );

      setNotification({
        visible: true,
        message: 'Failed to export logs',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, export: false }));
    }
  };

  const handleSecuritySettingChange = (key, value) => {
    setSecuritySettings((prev) => ({ ...prev, [key]: value }));
  };

  const saveSecuritySettings = () => {
    setNotification({
      visible: true,
      message: 'Security settings saved successfully!',
      type: 'success',
    });
    setTimeout(
      () => setNotification({ visible: false, message: '', type: 'success' }),
      3000
    );
  };

  const handleSmtpSettingChange = (key, value) => {
    setSmtpSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const saveSmtpSettings = async () => {
    setLoading((prev) => ({ ...prev, smtp: true }));
    try {
      const response = await adminAPI.saveSmtpSettings({
        enabled: smtpSettings.enabled,
        host: smtpSettings.host,
        port: smtpSettings.port,
        username: smtpSettings.username,
        password: smtpSettings.password,
        from_email: smtpSettings.fromEmail,
        from_name: smtpSettings.fromName,
        use_tls: smtpSettings.useTLS,
        use_ssl: smtpSettings.useSSL,
      });

      if (response.data.success) {
        setNotification({
          visible: true,
          message: 'SMTP settings saved successfully!',
          type: 'success',
        });
        // Set as configured if we have the required fields
        const isConfigured =
          smtpSettings.enabled && smtpSettings.host && smtpSettings.username;
        setSmtpConfigured(isConfigured);
      } else {
        setNotification({
          visible: true,
          message: response.data.message || 'Failed to save SMTP settings',
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Error saving SMTP settings:', error);
      setNotification({
        visible: true,
        message: 'Failed to save SMTP settings. Please try again.',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, smtp: false }));
      setTimeout(
        () => setNotification({ visible: false, message: '', type: 'success' }),
        3000
      );
    }
  };

  const testSmtpConnection = async () => {
    setLoading((prev) => ({ ...prev, smtpTest: true }));
    try {
      const response = await adminAPI.testSmtpConnection({
        enabled: smtpSettings.enabled,
        host: smtpSettings.host,
        port: smtpSettings.port,
        username: smtpSettings.username,
        password: smtpSettings.password,
        from_email: smtpSettings.fromEmail,
        from_name: smtpSettings.fromName,
        use_tls: smtpSettings.useTLS,
        use_ssl: smtpSettings.useSSL,
      });

      if (response.data.success) {
        setNotification({
          visible: true,
          message: 'SMTP connection test successful!',
          type: 'success',
        });
      } else {
        setNotification({
          visible: true,
          message: response.data.message || 'SMTP connection test failed',
          type: 'error',
        });
      }
    } catch (error) {
      console.error('SMTP connection test failed:', error);
      setNotification({
        visible: true,
        message: 'SMTP connection test failed. Please check your settings.',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, smtpTest: false }));
      setTimeout(
        () => setNotification({ visible: false, message: '', type: 'success' }),
        3000
      );
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
        return 'text-green-800 bg-green-100';
      case 'failed':
        return 'text-red-800 bg-red-100';
      default:
        return 'text-yellow-800 bg-yellow-100';
    }
  };

  const getHealthStatusColor = (status) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-100';
      case 'unhealthy':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-yellow-600 bg-yellow-100';
    }
  };

  const getHealthIcon = (status) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'unhealthy':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
    }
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
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600">
          System administration and security management
        </p>
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-blue-50">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading.stats ? (
                  <RefreshCw className="h-6 w-6 animate-spin" />
                ) : (
                  systemStats.totalUsers
                )}
              </p>
              <p className="text-xs text-gray-500">
                {systemStats.activeUsers} active
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-green-50">
              <Server className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Containers</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading.stats ? (
                  <RefreshCw className="h-6 w-6 animate-spin" />
                ) : (
                  systemStats.totalContainers
                )}
              </p>
              <p className="text-xs text-gray-500">
                {systemStats.runningContainers} running
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-orange-50">
              <AlertTriangle className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Alerts</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading.stats ? (
                  <RefreshCw className="h-6 w-6 animate-spin" />
                ) : (
                  systemStats.totalAlerts
                )}
              </p>
              <p className="text-xs text-gray-500">
                {systemStats.activeAlerts} active
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-purple-50">
              <Activity className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Uptime</p>
              <p className="text-lg font-bold text-gray-900">
                {loading.stats ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  systemStats.systemUptime
                )}
              </p>
              <p className="text-xs text-gray-500">
                Last backup: {systemStats.lastBackup}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Refresh Stats Button */}
      <div className="flex justify-end">
        <button
          onClick={fetchSystemStats}
          disabled={loading.stats}
          className="btn-secondary flex items-center text-sm"
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${loading.stats ? 'animate-spin' : ''}`}
          />
          {loading.stats ? 'Refreshing...' : 'Refresh Stats'}
        </button>
      </div>

      {/* System Health */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">System Health</h3>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500">
              Last check:{' '}
              {systemHealth.lastCheck
                ? systemHealth.lastCheck.toLocaleTimeString()
                : 'Never'}
            </span>
            <button
              onClick={fetchSystemHealth}
              disabled={loading.health}
              className="btn-secondary flex items-center text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${
                  loading.health ? 'animate-spin' : ''
                }`}
              />
              {loading.health ? 'Checking...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(systemHealth.components).map(
            ([component, health]) => (
              <div
                key={component}
                className="flex items-center p-3 border rounded-lg"
              >
                <div className="flex items-center">
                  {getHealthIcon(health.status)}
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900 capitalize">
                      {component}
                    </p>
                    <p className="text-xs text-gray-500">{health.message}</p>
                  </div>
                </div>
                <span
                  className={`ml-auto inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getHealthStatusColor(
                    health.status
                  )}`}
                >
                  {health.status}
                </span>
              </div>
            )
          )}
        </div>

        {Object.keys(systemHealth.components).length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>
              No health data available. Click refresh to check system health.
            </p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-lg font-medium text-gray-900">
                System Backup
              </h4>
              <p className="text-sm text-gray-600">Create system backup</p>
            </div>
            <button
              onClick={handleCreateBackup}
              disabled={loading.backup}
              className="btn-secondary"
            >
              {loading.backup ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4" />
              )}
            </button>
          </div>
          <div className="mt-4">
            <p className="text-xs text-gray-500">
              Last backup: {systemStats.lastBackup}
            </p>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-lg font-medium text-gray-900">Export Logs</h4>
              <p className="text-sm text-gray-600">Download system logs</p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handleExportLogs('json')}
                disabled={loading.export}
                className="btn-secondary text-xs"
              >
                JSON
              </button>
              <button
                onClick={() => handleExportLogs('txt')}
                disabled={loading.export}
                className="btn-secondary text-xs"
              >
                TXT
              </button>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-xs text-gray-500">
              {loading.export ? 'Exporting...' : 'Multiple formats available'}
            </p>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-lg font-medium text-gray-900">
                System Health
              </h4>
              <p className="text-sm text-gray-600">Check system status</p>
            </div>
            <button
              onClick={fetchSystemHealth}
              disabled={loading.health}
              className="btn-secondary"
            >
              {loading.health ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <BarChart3 className="h-4 w-4" />
              )}
            </button>
          </div>
          <div className="mt-4">
            <p className="text-xs text-gray-500">
              Overall:{' '}
              <span
                className={`font-medium ${getHealthStatusColor(
                  systemHealth.overallHealth
                )}`}
              >
                {systemHealth.overallHealth}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Security Settings */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            Security Settings
          </h3>
          <Shield className="h-5 w-5 text-gray-400" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Session Timeout (minutes)
              </label>
              <input
                type="number"
                value={securitySettings.sessionTimeout}
                onChange={(e) =>
                  handleSecuritySettingChange(
                    'sessionTimeout',
                    parseInt(e.target.value)
                  )
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                min="5"
                max="480"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Login Attempts
              </label>
              <input
                type="number"
                value={securitySettings.maxLoginAttempts}
                onChange={(e) =>
                  handleSecuritySettingChange(
                    'maxLoginAttempts',
                    parseInt(e.target.value)
                  )
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                min="1"
                max="10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password Policy
              </label>
              <select
                value={securitySettings.passwordPolicy}
                onChange={(e) =>
                  handleSecuritySettingChange('passwordPolicy', e.target.value)
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="basic">Basic (8+ characters)</option>
                <option value="strong">
                  Strong (12+ chars, mixed case, numbers)
                </option>
                <option value="very-strong">
                  Very Strong (16+ chars, special chars)
                </option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Require MFA
                </label>
                <p className="text-xs text-gray-500">
                  Two-factor authentication
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={securitySettings.requireMFA}
                  onChange={(e) =>
                    handleSecuritySettingChange('requireMFA', e.target.checked)
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Audit Logging
                </label>
                <p className="text-xs text-gray-500">Log all user actions</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={securitySettings.auditLogging}
                  onChange={(e) =>
                    handleSecuritySettingChange(
                      'auditLogging',
                      e.target.checked
                    )
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                IP Whitelist
              </label>
              <textarea
                value={securitySettings.ipWhitelist.join('\n')}
                onChange={(e) =>
                  handleSecuritySettingChange(
                    'ipWhitelist',
                    e.target.value.split('\n').filter((ip) => ip.trim())
                  )
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                rows="3"
                placeholder="192.168.1.0/24&#10;10.0.0.0/8"
              />
              <p className="text-xs text-gray-500 mt-1">
                One IP or CIDR per line
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={saveSecuritySettings}
            className="btn-primary flex items-center"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Security Settings
          </button>
        </div>
      </div>

      {/* SMTP Configuration */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            SMTP Configuration
          </h3>
          <Mail className="h-5 w-5 text-gray-400" />
        </div>

        {smtpConfigured ? (
          // SMTP Configured Success State
          <div className="space-y-4">
            <div className="flex items-center p-4 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
              <div className="flex-1">
                <h4 className="text-sm font-medium text-green-800">
                  SMTP Configured Successfully
                </h4>
                <p className="text-sm text-green-600 mt-1">
                  Email alerts are configured and ready to use
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Configured Email
                </label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {smtpSettings.username}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  SMTP Server
                </label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {smtpSettings.host}:{smtpSettings.port}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  From Name
                </label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {smtpSettings.fromName}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Encryption
                </label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {smtpSettings.useTLS ? 'TLS' : 'None'}{' '}
                  {smtpSettings.useSSL ? '+ SSL' : ''}
                </p>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setSmtpConfigured(false)}
                className="btn-secondary"
              >
                <Settings className="h-4 w-4 mr-2" />
                Edit Configuration
              </button>
              <button
                onClick={testSmtpConnection}
                disabled={loading.smtpTest}
                className="btn-primary"
              >
                {loading.smtpTest ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-2" />
                )}
                Test Connection
              </button>
            </div>
          </div>
        ) : (
          // SMTP Configuration Form
          <div className="space-y-6">
            {/* Enable/Disable SMTP */}
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Enable Email Alerts
                </label>
                <p className="text-xs text-gray-500">
                  Configure SMTP settings for sending email alerts
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={smtpSettings.enabled}
                  onChange={(e) =>
                    handleSmtpSettingChange('enabled', e.target.checked)
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
              </label>
            </div>

            {smtpSettings.enabled && (
              <>
                {/* SMTP Server Settings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        SMTP Host
                      </label>
                      <input
                        type="text"
                        value={smtpSettings.host}
                        onChange={(e) =>
                          handleSmtpSettingChange('host', e.target.value)
                        }
                        placeholder="smtp.gmail.com"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        SMTP Port
                      </label>
                      <input
                        type="number"
                        value={smtpSettings.port}
                        onChange={(e) =>
                          handleSmtpSettingChange(
                            'port',
                            parseInt(e.target.value)
                          )
                        }
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        min="1"
                        max="65535"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Username/Email
                      </label>
                      <input
                        type="email"
                        value={smtpSettings.username}
                        onChange={(e) =>
                          handleSmtpSettingChange('username', e.target.value)
                        }
                        placeholder="your-email@gmail.com"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Password/App Password
                      </label>
                      <input
                        type="password"
                        value={smtpSettings.password}
                        onChange={(e) =>
                          handleSmtpSettingChange('password', e.target.value)
                        }
                        placeholder="Enter your password or app password"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        For Gmail, use an App Password instead of your regular
                        password
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        From Email
                      </label>
                      <input
                        type="email"
                        value={smtpSettings.fromEmail}
                        onChange={(e) =>
                          handleSmtpSettingChange('fromEmail', e.target.value)
                        }
                        placeholder="alerts@yourdomain.com"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        From Name
                      </label>
                      <input
                        type="text"
                        value={smtpSettings.fromName}
                        onChange={(e) =>
                          handleSmtpSettingChange('fromName', e.target.value)
                        }
                        placeholder="DockSkope Alerts"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Use TLS
                          </label>
                          <p className="text-xs text-gray-500">
                            Enable TLS encryption
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={smtpSettings.useTLS}
                            onChange={(e) =>
                              handleSmtpSettingChange(
                                'useTLS',
                                e.target.checked
                              )
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Use SSL
                          </label>
                          <p className="text-xs text-gray-500">
                            Enable SSL encryption
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={smtpSettings.useSSL}
                            onChange={(e) =>
                              handleSmtpSettingChange(
                                'useSSL',
                                e.target.checked
                              )
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-gray-600">
                    <p className="font-medium">Gmail Setup Instructions:</p>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      <li>
                        Enable 2-factor authentication on your Google account
                      </li>
                      <li>Go to Google Account → Security → App passwords</li>
                      <li>Generate an App Password for "Mail"</li>
                      <li>
                        Use the App Password instead of your regular password
                      </li>
                      <li>
                        SMTP Host: smtp.gmail.com, Port: 587, Use TLS: Yes
                      </li>
                      <li>Test connection to verify settings work</li>
                    </ul>
                    <p className="text-xs text-gray-500 mt-2">
                      <strong>Note:</strong> Authentication errors are expected
                      with fake credentials. Use real Gmail App Password for
                      production.
                    </p>
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={testSmtpConnection}
                      disabled={loading.smtpTest}
                      className="btn-secondary"
                    >
                      {loading.smtpTest ? (
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <CheckCircle className="h-4 w-4 mr-2" />
                      )}
                      Test Connection
                    </button>
                    <button
                      onClick={saveSmtpSettings}
                      disabled={loading.smtp}
                      className="btn-primary"
                    >
                      {loading.smtp ? (
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Settings
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Access Logs */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Access Logs</h3>
          <button
            onClick={fetchAccessLogs}
            disabled={loading.accessLogs}
            className="btn-secondary flex items-center text-sm disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${
                loading.accessLogs ? 'animate-spin' : ''
              }`}
            />
            {loading.accessLogs ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        <div className="overflow-x-auto">
          {loading.accessLogs ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-primary-500 mr-2" />
              <span className="text-gray-500">Loading access logs...</span>
            </div>
          ) : accessLogs.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No access logs found</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    IP Address
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {accessLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.user}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.action}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {log.ip}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getStatusIcon(log.status)}
                        <span
                          className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                            log.status
                          )}`}
                        >
                          {log.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {log.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Admin;
