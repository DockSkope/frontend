import React, { useState, useEffect } from 'react';
import { Bell, Slack, Mail, MessageSquare, Save, TestTube } from 'lucide-react';

const NotificationSettings = () => {
  const [settings, setSettings] = useState({
    slack: {
      enabled: false,
      webhookUrl: '',
      channel: '#alerts',
      username: 'DockSkope Bot',
    },
    email: {
      enabled: false,
      smtpHost: '',
      smtpPort: 587,
      username: '',
      password: '',
      fromEmail: '',
      fromName: 'DockSkope Alerts',
    },
    teams: {
      enabled: false,
      webhookUrl: '',
      channel: 'General',
    },
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      // Load notification channels from backend
      const response = await fetch('/api/notification-channels');
      if (response.ok) {
        const channels = await response.json();
        // Update settings based on loaded channels
        // This would be implemented based on your backend API
      }
    } catch (error) {
      console.error('Failed to load notification settings:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage('');

    try {
      // Save settings to backend
      const response = await fetch('/api/notification-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setMessage('Settings saved successfully!');
      } else {
        setMessage('Failed to save settings');
      }
    } catch (error) {
      setMessage('Error saving settings');
      console.error('Error saving settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const testNotification = async (type) => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/test-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          settings: settings[type],
        }),
      });

      if (response.ok) {
        setMessage(`${type} notification test sent successfully!`);
      } else {
        setMessage(`Failed to send ${type} test notification`);
      }
    } catch (error) {
      setMessage(`Error testing ${type} notification`);
      console.error('Error testing notification:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (type, field, value) => {
    setSettings((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: value,
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">
          Notification Settings
        </h2>
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <Save className="w-4 h-4 mr-2" />
          Save Settings
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-lg ${
            message.includes('success')
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          }`}
        >
          {message}
        </div>
      )}

      {/* Slack Settings */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Slack className="w-6 h-6 mr-3 text-purple-600" />
            <h3 className="text-lg font-semibold">Slack Notifications</h3>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.slack.enabled}
              onChange={(e) =>
                updateSetting('slack', 'enabled', e.target.checked)
              }
              className="mr-2"
            />
            Enable
          </label>
        </div>

        {settings.slack.enabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Webhook URL
              </label>
              <input
                type="url"
                value={settings.slack.webhookUrl}
                onChange={(e) =>
                  updateSetting('slack', 'webhookUrl', e.target.value)
                }
                placeholder="https://hooks.slack.com/services/YOUR_WORKSPACE/YOUR_CHANNEL/YOUR_TOKEN"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Channel
                </label>
                <input
                  type="text"
                  value={settings.slack.channel}
                  onChange={(e) =>
                    updateSetting('slack', 'channel', e.target.value)
                  }
                  placeholder="#alerts"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bot Username
                </label>
                <input
                  type="text"
                  value={settings.slack.username}
                  onChange={(e) =>
                    updateSetting('slack', 'username', e.target.value)
                  }
                  placeholder="DockSkope Bot"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              onClick={() => testNotification('slack')}
              disabled={loading || !settings.slack.webhookUrl}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              <TestTube className="w-4 h-4 mr-2" />
              Test Slack Notification
            </button>
          </div>
        )}
      </div>

      {/* Email Settings */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Mail className="w-6 h-6 mr-3 text-blue-600" />
            <h3 className="text-lg font-semibold">Email Notifications</h3>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.email.enabled}
              onChange={(e) =>
                updateSetting('email', 'enabled', e.target.checked)
              }
              className="mr-2"
            />
            Enable
          </label>
        </div>

        {settings.email.enabled && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SMTP Host
                </label>
                <input
                  type="text"
                  value={settings.email.smtpHost}
                  onChange={(e) =>
                    updateSetting('email', 'smtpHost', e.target.value)
                  }
                  placeholder="smtp.gmail.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SMTP Port
                </label>
                <input
                  type="number"
                  value={settings.email.smtpPort}
                  onChange={(e) =>
                    updateSetting('email', 'smtpPort', parseInt(e.target.value))
                  }
                  placeholder="587"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <input
                  type="email"
                  value={settings.email.username}
                  onChange={(e) =>
                    updateSetting('email', 'username', e.target.value)
                  }
                  placeholder="your-email@gmail.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={settings.email.password}
                  onChange={(e) =>
                    updateSetting('email', 'password', e.target.value)
                  }
                  placeholder="App Password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From Email
                </label>
                <input
                  type="email"
                  value={settings.email.fromEmail}
                  onChange={(e) =>
                    updateSetting('email', 'fromEmail', e.target.value)
                  }
                  placeholder="alerts@dockskope.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From Name
                </label>
                <input
                  type="text"
                  value={settings.email.fromName}
                  onChange={(e) =>
                    updateSetting('email', 'fromName', e.target.value)
                  }
                  placeholder="DockSkope Alerts"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              onClick={() => testNotification('email')}
              disabled={
                loading || !settings.email.smtpHost || !settings.email.username
              }
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <TestTube className="w-4 h-4 mr-2" />
              Test Email Notification
            </button>
          </div>
        )}
      </div>

      {/* Teams Settings */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <MessageSquare className="w-6 h-6 mr-3 text-green-600" />
            <h3 className="text-lg font-semibold">
              Microsoft Teams Notifications
            </h3>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.teams.enabled}
              onChange={(e) =>
                updateSetting('teams', 'enabled', e.target.checked)
              }
              className="mr-2"
            />
            Enable
          </label>
        </div>

        {settings.teams.enabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Webhook URL
              </label>
              <input
                type="url"
                value={settings.teams.webhookUrl}
                onChange={(e) =>
                  updateSetting('teams', 'webhookUrl', e.target.value)
                }
                placeholder="https://your-org.webhook.office.com/webhookb2/YOUR_WEBHOOK_URL"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Channel
              </label>
              <input
                type="text"
                value={settings.teams.channel}
                onChange={(e) =>
                  updateSetting('teams', 'channel', e.target.value)
                }
                placeholder="General"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={() => testNotification('teams')}
              disabled={loading || !settings.teams.webhookUrl}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <TestTube className="w-4 h-4 mr-2" />
              Test Teams Notification
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationSettings;
