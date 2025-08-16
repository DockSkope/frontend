import React, { useState } from 'react';
import {
  Bell,
  Mail,
  MessageCircle,
  Webhook,
  Settings,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  User,
} from 'lucide-react';
import Notification from './Notification';

const EnhancedAlerts = () => {
  const [alerts, setAlerts] = useState([
    {
      id: 'alert-1',
      name: 'High CPU Alert',
      type: 'cpu_usage',
      threshold: 80,
      status: 'active',
      channels: ['email', 'slack'],
      escalation: 'immediate',
      acknowledged: false,
      lastTriggered: '2025-01-01 10:30:00',
      triggeredCount: 5,
    },
    {
      id: 'alert-2',
      name: 'Memory Usage Alert',
      type: 'memory_usage',
      threshold: 90,
      status: 'active',
      channels: ['email', 'teams'],
      escalation: 'progressive',
      acknowledged: true,
      lastTriggered: '2025-01-01 09:15:00',
      triggeredCount: 2,
    },
    {
      id: 'alert-3',
      name: 'Container Down Alert',
      type: 'container_status',
      threshold: 0,
      status: 'inactive',
      channels: ['slack', 'webhook'],
      escalation: 'immediate',
      acknowledged: false,
      lastTriggered: null,
      triggeredCount: 0,
    },
  ]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAlert, setEditingAlert] = useState(null);
  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'success',
  });
  const [formData, setFormData] = useState({
    name: '',
    type: 'cpu_usage',
    threshold: 80,
    channels: [],
    escalation: 'immediate',
    status: 'active',
  });

  const notificationChannels = [
    { id: 'email', name: 'Email', icon: Mail, color: 'text-blue-600' },
    {
      id: 'slack',
      name: 'Slack',
      icon: MessageCircle,
      color: 'text-purple-600',
    },
    {
      id: 'teams',
      name: 'Microsoft Teams',
      icon: MessageCircle,
      color: 'text-blue-600',
    },
    { id: 'webhook', name: 'Webhook', icon: Webhook, color: 'text-green-600' },
    { id: 'sms', name: 'SMS', icon: Bell, color: 'text-orange-600' },
  ];

  const alertTypes = [
    { id: 'cpu_usage', name: 'CPU Usage', unit: '%' },
    { id: 'memory_usage', name: 'Memory Usage', unit: '%' },
    { id: 'disk_usage', name: 'Disk Usage', unit: '%' },
    { id: 'network_usage', name: 'Network Usage', unit: 'MB/s' },
    { id: 'container_status', name: 'Container Status', unit: '' },
    { id: 'log_pattern', name: 'Log Pattern', unit: '' },
  ];

  const escalationLevels = [
    {
      id: 'immediate',
      name: 'Immediate',
      description: 'Send notification immediately',
    },
    {
      id: 'progressive',
      name: 'Progressive',
      description: 'Escalate after 5 minutes',
    },
    { id: 'delayed', name: 'Delayed', description: 'Send after 15 minutes' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingAlert) {
        // Update existing alert
        setAlerts((prev) =>
          prev.map((alert) =>
            alert.id === editingAlert.id
              ? {
                  ...formData,
                  id: alert.id,
                  lastTriggered: alert.lastTriggered,
                  triggeredCount: alert.triggeredCount,
                }
              : alert
          )
        );
        setNotification({
          visible: true,
          message: 'Alert updated successfully!',
          type: 'success',
        });
      } else {
        // Create new alert
        const newAlert = {
          ...formData,
          id: `alert-${Date.now()}`,
          acknowledged: false,
          lastTriggered: null,
          triggeredCount: 0,
        };
        setAlerts((prev) => [...prev, newAlert]);
        setNotification({
          visible: true,
          message: 'Alert created successfully!',
          type: 'success',
        });
      }

      setShowCreateModal(false);
      setEditingAlert(null);
      resetForm();

      setTimeout(() => {
        setNotification({ visible: false, message: '', type: 'success' });
      }, 3000);
    } catch (error) {
      setNotification({
        visible: true,
        message: 'Error saving alert',
        type: 'error',
      });
    }
  };

  const handleDelete = (alertId) => {
    if (window.confirm('Are you sure you want to delete this alert?')) {
      setAlerts((prev) => prev.filter((alert) => alert.id !== alertId));
      setNotification({
        visible: true,
        message: 'Alert deleted successfully!',
        type: 'success',
      });
      setTimeout(() => {
        setNotification({ visible: false, message: '', type: 'success' });
      }, 3000);
    }
  };

  const handleAcknowledge = (alertId) => {
    setAlerts((prev) =>
      prev.map((alert) =>
        alert.id === alertId
          ? { ...alert, acknowledged: !alert.acknowledged }
          : alert
      )
    );
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'cpu_usage',
      threshold: 80,
      channels: [],
      escalation: 'immediate',
      status: 'active',
    });
  };

  const toggleChannel = (channelId) => {
    setFormData((prev) => ({
      ...prev,
      channels: prev.channels.includes(channelId)
        ? prev.channels.filter((id) => id !== channelId)
        : [...prev.channels, channelId],
    }));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-100';
      case 'inactive':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getEscalationColor = (escalation) => {
    switch (escalation) {
      case 'immediate':
        return 'text-red-600';
      case 'progressive':
        return 'text-yellow-600';
      case 'delayed':
        return 'text-blue-600';
      default:
        return 'text-gray-600';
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Enhanced Alerts</h2>
          <p className="text-gray-600">
            Manage alerts with multiple notification channels
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowCreateModal(true);
          }}
          className="btn-primary flex items-center"
      >
          <Plus className="h-4 w-4 mr-2" />
          Create Alert
        </button>
      </div>

      {/* Alerts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="card"
        >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                {alert.name}
              </h3>
              <div className="flex items-center space-x-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                    alert.status
                  )}`}
              >
                  {alert.status}
                </span>
                <button
                  onClick={() => handleAcknowledge(alert.id)}
                  className={`p-1 rounded ${
                    alert.acknowledged ? 'text-green-600' : 'text-gray-400'
                  }`}
                  title={alert.acknowledged ? 'Acknowledged' : 'Acknowledge'}
              >
                  <CheckCircle className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Type:</span>
                <span className="text-sm font-medium">
                  {alertTypes.find((t) => t.id === alert.type)?.name}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Threshold:</span>
                <span className="text-sm font-medium">
                  {alert.threshold}
                  {alertTypes.find((t) => t.id === alert.type)?.unit}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Escalation:</span>
                <span
                  className={`text-sm font-medium ${getEscalationColor(
                    alert.escalation
                  )}`}
              >
                  {
                    escalationLevels.find((e) => e.id === alert.escalation)
                      ?.name
                  }
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Channels:</span>
                <div className="flex space-x-1">
                  {alert.channels.map((channelId) => {
                    const channel = notificationChannels.find(
                      (c) => c.id === channelId
                    );
                    return (
                      <div
                        key={channelId}
                        className={`p-1 rounded ${channel.color}`}
                        title={channel.name}
                    >
                        <channel.icon className="h-3 w-3" />
                      </div>
                    );
                  })}
                </div>
              </div>

              {alert.lastTriggered && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Last Triggered:</span>
                  <span className="text-sm text-gray-500">
                    {alert.lastTriggered}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Triggered:</span>
                <span className="text-sm font-medium">
                  {alert.triggeredCount} times
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between pt-4 border-t border-gray-200">
              <button
                onClick={() => {
                  setEditingAlert(alert);
                  setFormData(alert);
                  setShowCreateModal(true);
                }}
                className="text-primary-600 hover:text-primary-700 text-sm"
            >
                <Edit className="h-4 w-4" />
              </button>
              <button
                onClick={() => handleDelete(alert.id)}
                className="text-red-600 hover:text-red-700 text-sm"
            >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className=""
              <h3 className=""
                {editingAlert ? 'Edit Alert' : 'Create Alert'}
              </h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingAlert(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
            >
                ×
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto p-6 space-y-4"
          >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1">
                    Alert Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1">
                    Alert Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                    className="rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                    {alertTypes.map((type) => (
                      <option
                        key={type.id}
                        value={type.id}
                    >
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1">
                    Threshold
                  </label>
                  <input
                    type="number"
                    value={formData.threshold}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        threshold: parseFloat(e.target.value),
                      })
                    }
                    className="rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1">
                    Escalation
                  </label>
                  <select
                    value={formData.escalation}
                    onChange={(e) =>
                      setFormData({ ...formData, escalation: e.target.value })
                    }
                    className="rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                    {escalationLevels.map((level) => (
                      <option
                        key={level.id}
                        value={level.id}
                    >
                        {level.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-3">
                  Notification Channels
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {notificationChannels.map((channel) => (
                    <label
                      key={channel.id}
                      className="flex items-center space-x-3"
                  >
                      <input
                        type="checkbox"
                        checked={formData.channels.includes(channel.id)}
                        onChange={() => toggleChannel(channel.id)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <div className="flex items-center">
                        <channel.icon
                          className={`h-4 w-4 ${channel.color} mr-2`}
                        />
                        <span className=""
                          {channel.name}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </form>

            <div className=""
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingAlert(null);
                  resetForm();
                }}
                className="btn-secondary"
            >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="btn-primary"
            >
                {editingAlert ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedAlerts;
