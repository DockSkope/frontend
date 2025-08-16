import React, { useEffect, useState } from 'react';
import { Bell, Mail, Save, TestTube } from 'lucide-react';

const SimpleNotificationPreferences = () => {
  const [preferences, setPreferences] = useState({
    emailAlerts: {
      enabled: true,
      recipients: [],
      alertTypes: {
        containerDown: true,
        highCpu: true,
        highMemory: true,
        securityBreach: true,
      },
      frequency: 'immediate',
    },
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newRecipient, setNewRecipient] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/notification-preferences');
        if (res.ok) {
          const data = await res.json();
          setPreferences(data);
        }
      } catch (e) {
        // ignore; defaults will be used
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/notification-preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      });
      if (res.ok) {
        setMessage('Saved successfully');
      } else {
        setMessage('Failed to save');
      }
    } catch (e) {
      setMessage('Error saving');
    } finally {
      setLoading(false);
    }
  };

  const testNotification = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/test-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'emailAlerts',
          settings: { recipients: preferences.emailAlerts.recipients },
        }),
      });
      if (res.ok) setMessage('Test sent. Check inbox.');
      else setMessage('Test failed');
    } catch (e) {
      setMessage('Error sending test');
    } finally {
      setLoading(false);
    }
  };

  const addRecipient = () => {
    if (!newRecipient || !newRecipient.includes('@')) return;
    setPreferences((prev) => ({
      ...prev,
      emailAlerts: {
        ...prev.emailAlerts,
        recipients: [...prev.emailAlerts.recipients, newRecipient],
      },
    }));
    setNewRecipient('');
    setShowAdd(false);
  };

  const removeRecipient = (idx) => {
    setPreferences((prev) => ({
      ...prev,
      emailAlerts: {
        ...prev.emailAlerts,
        recipients: prev.emailAlerts.recipients.filter((_, i) => i !== idx),
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Email Alert Preferences
          </h2>
          <p className="text-gray-600 mt-1">
            Configure email recipients for alerts
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
          <Save className="w-4 h-4 mr-2" />
          Save
        </button>
      </div>

      {message && (
        <div
          className={`p-3 rounded ${
            message.includes('Saved') || message.includes('sent')
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          }`}
      >
          {message}
        </div>
      )}

      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Mail className="w-6 h-6 mr-3 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              Email Alert Preferences
            </h3>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={preferences.emailAlerts.enabled}
              onChange={(e) =>
                setPreferences((p) => ({
                  ...p,
                  emailAlerts: { ...p.emailAlerts, enabled: e.target.checked },
                }))
              }
              className="mr-2"
            />
            <span className="text-gray-700">Enable</span>
          </label>
        </div>

        {preferences.emailAlerts.enabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alert Recipients
              </label>
              <div className="space-y-2">
                {preferences.emailAlerts.recipients.map((r, i) => (
                  <div
                    key={i}
                    className="flex items-center space-x-2"
                >
                    <input
                      type="email"
                      value={r}
                      onChange={(e) => {
                        const copy = [...preferences.emailAlerts.recipients];
                        copy[i] = e.target.value;
                        setPreferences((p) => ({
                          ...p,
                          emailAlerts: { ...p.emailAlerts, recipients: copy },
                        }));
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 bg-white text-gray-900 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => removeRecipient(i)}
                      className="px-2 py-1 text-red-600"
                  >
                      Remove
                    </button>
                  </div>
                ))}
                {showAdd ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="email"
                      value={newRecipient}
                      onChange={(e) => setNewRecipient(e.target.value)}
                      placeholder="email@example.com"
                      className="flex-1 px-3 py-2 border border-gray-300 bg-white text-gray-900 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={addRecipient}
                      disabled={!newRecipient.includes('@')}
                      className="px-3 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50"
                  >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setShowAdd(false);
                        setNewRecipient('');
                      }}
                      className="px-3 py-2 text-gray-700"
                  >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAdd(true)}
                    className="text-blue-600 text-sm"
                >
                    + Add Recipient
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alert Frequency
              </label>
              <select
                value={preferences.emailAlerts.frequency}
                onChange={(e) =>
                  setPreferences((p) => ({
                    ...p,
                    emailAlerts: {
                      ...p.emailAlerts,
                      frequency: e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 bg-white text-gray-900 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                <option value="immediate">Immediate</option>
                <option value="hourly">Hourly</option>
                <option value="daily">Daily</option>
              </select>
            </div>

            <button
              onClick={testNotification}
              disabled={
                loading || preferences.emailAlerts.recipients.length === 0
              }
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
              <TestTube className="w-4 h-4 mr-2" />
              Test Email Alert
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SimpleNotificationPreferences;
