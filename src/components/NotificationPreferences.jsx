import React, { useState, useEffect } from 'react';
import {
  Bell,
  Mail,
  Slack,
  MessageSquare,
  Save,
  TestTube,
  AlertTriangle,
} from 'lucide-react';

const NotificationPreferences = () => {
  const [preferences, setPreferences] = useState({
    emailAlerts: {
      enabled: true,
      recipients: ['admin@example.com'],
      alertTypes: {
        containerDown: true,
        highCpu: true,
        highMemory: true,
        securityBreach: true,
      },
      frequency: 'immediate',
      quietHours: {
        enabled: false,
        start: '22:00',
        end: '08:00',
      },
    },
    slack: {
      enabled: false,
      webhookUrl: '',
      channel: '#alerts',
      alertTypes: {
        containerDown: true,
        highCpu: true,
        highMemory: true,
        securityBreach: true,
      },
    },
    teams: {
      enabled: false,
      webhookUrl: '',
      channel: 'General',
      alertTypes: {
        containerDown: true,
        highCpu: true,
        highMemory: true,
        securityBreach: true,
      },
    },
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  useEffect(() => {
    loadPreferences();
    checkSmtpConfiguration();
  }, []);

  const checkSmtpConfiguration = async () => {
    try {
      const response = await fetch('/api/admin/smtp/settings');
      if (response.ok) {
        const smtpSettings = await response.json();
        setSmtpConfigured(smtpSettings.enabled);
      }
    } catch (error) {
      console.error('Failed to check SMTP configuration:', error);
    }
  };

  const loadPreferences = async () => {
    try {
      const response = await fetch('/api/notification-preferences');
      if (response.ok) {
        const data = await response.json();
        setPreferences(data);
      }
    } catch (error) {
      console.error('Failed to load notification preferences:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/notification-preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferences),
      });

      if (response.ok) {
        setMessage('Notification preferences saved successfully!');
      } else {
        setMessage('Failed to save notification preferences');
      }
    } catch (error) {
      setMessage('Error saving notification preferences');
      console.error('Error saving preferences:', error);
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
          settings: preferences[type],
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

  const updatePreference = (section, field, value) => {
    setPreferences((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const updateAlertTypes = (section, alertType, value) => {
    setPreferences((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        alertTypes: {
          ...prev[section].alertTypes,
          [alertType]: value,
        },
      },
    }));
  };

  const [showAddRecipient, setShowAddRecipient] = useState(false);
  const [newRecipient, setNewRecipient] = useState('');

  const addRecipient = () => {
    if (newRecipient && newRecipient.includes('@')) {
      setPreferences((prev) => ({
        ...prev,
        emailAlerts: {
          ...prev.emailAlerts,
          recipients: [...prev.emailAlerts.recipients, newRecipient],
        },
      }));
      setNewRecipient('');
      setShowAddRecipient(false);
    }
  };

  const handleAddRecipient = () => {
    if (showAddRecipient) {
      addRecipient();
    } else {
      setShowAddRecipient(true);
    }
  };

  const removeRecipient = (index) => {
    setPreferences((prev) => ({
      ...prev,
      emailAlerts: {
        ...prev.emailAlerts,
        recipients: prev.emailAlerts.recipients.filter((_, i) => i !== index),
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Notification Preferences
          </h2>
          <p className="text-gray-600 mt-1">
            Configure how and when you want to receive alerts
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
          <Save className="w-4 h-4 mr-2" />
          Save Preferences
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

      {/* SMTP Configuration Status */}
      {!smtpConfigured && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mr-2" />
            <div>
              <h3 className="text-sm font-medium text-yellow-800">
                SMTP Server Not Configured
              </h3>
              <p className="text-sm text-yellow-700 mt-1">
                Email notifications require SMTP server configuration.
                <a
                  href="/admin"
                  className="text-blue-600 hover:text-blue-800 ml-1 underline"
              >
                  Configure SMTP in Admin settings
                </a>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Email Alert Preferences */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Mail className="w-6 h-6 mr-3 text-blue-600" />
            <h3 className="text-lg font-semibold">Email Alert Preferences</h3>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={preferences.emailAlerts.enabled}
              onChange={(e) =>
                updatePreference('emailAlerts', 'enabled', e.target.checked)
              }
              disabled={!smtpConfigured}
              className="mr-2"
            />
            Enable
          </label>
        </div>

        {preferences.emailAlerts.enabled && (
          <div className="space-y-4">
            {/* Recipients */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alert Recipients
              </label>
              <div className="space-y-2">
                {preferences.emailAlerts.recipients.map((recipient, index) => (
                  <div
                    key={index}
                    className="flex items-center space-x-2"
                >
                    <input
                      type="email"
                      value={recipient}
                      onChange={(e) => {
                        const newRecipients = [
                          ...preferences.emailAlerts.recipients,
                        ];
                        newRecipients[index] = e.target.value;
                        updatePreference(
                          'emailAlerts',
                          'recipients',
                          newRecipients
                        );
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => removeRecipient(index)}
                      className="px-2 py-1 text-red-600 hover:text-red-800"
                  >
                      Remove
                    </button>
                  </div>
                ))}
                {showAddRecipient ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="email"
                      value={newRecipient}
                      onChange={(e) => setNewRecipient(e.target.value)}
                      placeholder="Enter email address"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          addRecipient();
                        }
                      }}
                    />
                    <button
                      onClick={addRecipient}
                      disabled={!newRecipient || !newRecipient.includes('@')}
                      className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setShowAddRecipient(false);
                        setNewRecipient('');
                      }}
                      className="px-3 py-2 text-gray-600 hover:text-gray-800"
                  >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleAddRecipient}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                >
                    + Add Recipient
                  </button>
                )}
              </div>
            </div>

            {/* Alert Types */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alert Types
              </label>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(preferences.emailAlerts.alertTypes).map(
                  ([type, enabled]) => (
                    <label
                      key={type}
                      className="flex items-center"
                  >
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) =>
                          updateAlertTypes(
                            'emailAlerts',
                            type,
                            e.target.checked
                          )
                        }
                        className="mr-2"
                      />
                      {type
                        .replace(/([A-Z])/g, ' $1')
                        .replace(/^./, (str) => str.toUpperCase())}
                    </label>
                  )
                )}
              </div>
            </div>

            {/* Frequency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alert Frequency
              </label>
              <select
                value={preferences.emailAlerts.frequency}
                onChange={(e) =>
                  updatePreference('emailAlerts', 'frequency', e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                <option value="immediate">Immediate</option>
                <option value="hourly">Hourly Digest</option>
                <option value="daily">Daily Digest</option>
              </select>
            </div>

            <button
              onClick={() => testNotification('emailAlerts')}
              disabled={
                loading ||
                !smtpConfigured ||
                preferences.emailAlerts.recipients.length === 0
              }
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
              <TestTube className="w-4 h-4 mr-2" />
              Test Email Alert
            </button>
          </div>
        )}
      </div>

      {/* Slack Integration */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Slack className="w-6 h-6 mr-3 text-purple-600" />
            <h3 className="text-lg font-semibold">Slack Integration</h3>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={preferences.slack.enabled}
              onChange={(e) =>
                updatePreference('slack', 'enabled', e.target.checked)
              }
              className="mr-2"
            />
            Enable
          </label>
        </div>

        {preferences.slack.enabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Webhook URL
              </label>
              <input
                type="url"
                value={preferences.slack.webhookUrl}
                onChange={(e) =>
                  updatePreference('slack', 'webhookUrl', e.target.value)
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
                  value={preferences.slack.channel}
                  onChange={(e) =>
                    updatePreference('slack', 'channel', e.target.value)
                  }
                  placeholder="#alerts"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              onClick={() => testNotification('slack')}
              disabled={loading || !preferences.slack.webhookUrl}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
          >
              <TestTube className="w-4 h-4 mr-2" />
              Test Slack Notification
            </button>
          </div>
        )}
      </div>

      {/* Teams Integration */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <MessageSquare className="w-6 h-6 mr-3 text-green-600" />
            <h3 className="text-lg font-semibold">
              Microsoft Teams Integration
            </h3>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={preferences.teams.enabled}
              onChange={(e) =>
                updatePreference('teams', 'enabled', e.target.checked)
              }
              className="mr-2"
            />
            Enable
          </label>
        </div>

        {preferences.teams.enabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Webhook URL
              </label>
              <input
                type="url"
                value={preferences.teams.webhookUrl}
                onChange={(e) =>
                  updatePreference('teams', 'webhookUrl', e.target.value)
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
                value={preferences.teams.channel}
                onChange={(e) =>
                  updatePreference('teams', 'channel', e.target.value)
                }
                placeholder="General"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={() => testNotification('teams')}
              disabled={loading || !preferences.teams.webhookUrl}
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

export default NotificationPreferences;
