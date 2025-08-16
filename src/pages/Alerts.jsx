import React, { useState, useEffect } from 'react';
import {
  Bell,
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Clock,
  Settings,
  Mail,
  MessageSquare,
} from 'lucide-react';
import { alertAPI, containerAPI, emailAlertAPI } from '../services/api';
import Notification from '../components/Notification';

const Alerts = () => {
  const [alertRules, setAlertRules] = useState([]);
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'success',
  });
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    type: 'high_cpu',
    threshold: 80,
    status: 'active',
    container_id: '',
    email: '',
    slack_webhook: '',
  });

  useEffect(() => {
    fetchAlertRules();
    fetchContainers();
  }, []);

  const fetchAlertRules = async () => {
    try {
      setLoading(true);
      const response = await alertAPI.getAlertRules();
      // Handle null response from backend
      setAlertRules(response.data || []);
    } catch (err) {
      setError('Failed to fetch alert rules');
      console.error('Error fetching alert rules:', err);
      setAlertRules([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const fetchContainers = async () => {
    try {
      const response = await containerAPI.getContainers();
      setContainers(response.data || []);
    } catch (err) {
      console.error('Error fetching containers:', err);
      setContainers([]); // Set empty array on error
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Generate ID for new alerts if not editing
      const alertData = { ...formData };
      if (!editingRule) {
        alertData.id = `alert_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;
      }

      if (editingRule) {
        await alertAPI.updateAlertRule(editingRule.id, alertData);
        setNotification({
          visible: true,
          message: 'Alert rule updated successfully!',
          type: 'success',
        });
      } else {
        await alertAPI.createAlertRule(alertData);
        setNotification({
          visible: true,
          message: 'Alert rule created successfully!',
          type: 'success',
        });
      }

      setShowCreateModal(false);
      setEditingRule(null);
      resetForm();

      // Refresh the alert rules list
      await fetchAlertRules();
    } catch (err) {
      console.error('Error saving alert rule:', err);
      setNotification({
        visible: true,
        message: 'Error saving alert rule. Please try again.',
        type: 'error',
      });
    }
  };

  const handleDelete = async (ruleId) => {
    if (window.confirm('Are you sure you want to delete this alert rule?')) {
      try {
        await alertAPI.deleteAlertRule(ruleId);
        setNotification({
          visible: true,
          message: 'Alert rule deleted successfully!',
          type: 'success',
        });

        // Refresh the alert rules list
        await fetchAlertRules();
      } catch (err) {
        console.error('Error deleting alert rule:', err);
        setNotification({
          visible: true,
          message: 'Error deleting alert rule. Please try again.',
          type: 'error',
        });
      }
    }
  };

  const testEmailAlert = async (rule) => {
    try {
      const testAlert = {
        id: `test_${Date.now()}`,
        rule_id: rule.id,
        type: rule.type,
        title: `Test Alert: ${rule.name || rule.id}`,
        description: `This is a test alert for ${rule.type} monitoring`,
        severity: 'warning',
        container_id: rule.container_id || 'test-container',
        container_name: rule.container_id || 'Test Container',
        value: rule.threshold + 5, // Simulate value above threshold
        threshold: rule.threshold,
        timestamp: new Date(),
      };

      const response = await emailAlertAPI.testEmailAlert(testAlert);

      if (response.data.success) {
        setNotification({
          visible: true,
          message: `Test email alert sent successfully to ${
            rule.email || 'configured email'
          }`,
          type: 'success',
        });
      } else {
        setNotification({
          visible: true,
          message: response.data.message || 'Failed to send test email alert',
          type: 'error',
        });
      }
    } catch (err) {
      setNotification({
        visible: true,
        message: 'Failed to send test email alert',
        type: 'error',
      });
    }
  };

  const handleEdit = (rule) => {
    setEditingRule(rule);
    setFormData({
      id: rule.id,
      name: rule.name || '',
      type: rule.type,
      threshold: rule.threshold,
      status: rule.status || 'active',
      container_id: rule.container_id || '',
      email: rule.email || '',
      slack_webhook: rule.slack_webhook || '',
    });
    setShowCreateModal(true);
  };

  const resetForm = () => {
    setFormData({
      id: '',
      name: '',
      type: 'high_cpu',
      threshold: 80,
      status: 'active',
      container_id: '',
      email: '',
      slack_webhook: '',
    });
  };

  const getAlertTypeLabel = (type) => {
    switch (type) {
      case 'high_cpu':
        return 'High CPU Usage';
      case 'high_memory':
        return 'High Memory Usage';
      case 'log_pattern':
        return 'Log Pattern';
      default:
        return type;
    }
  };

  const getAlertTypeIcon = (type) => {
    switch (type) {
      case 'high_cpu':
        return '🔥';
      case 'high_memory':
        return '💾';
      case 'log_pattern':
        return '📝';
      default:
        return '⚠️';
    }
  };

  const getStatusColor = (status) => {
    return status === 'active' ? 'status-running' : 'status-stopped';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Notification */}
      <Notification
        visible={notification.visible}
        message={notification.message}
        type={notification.type}
        onClose={() => setNotification({ ...notification, visible: false })}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Alert Rules</h1>
          <p className="text-gray-600">
            Manage monitoring alerts and notifications
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center"
      >
          <Plus className="h-4 w-4 mr-2" />
          Create Alert
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-blue-50">
              <Bell className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Rules</p>
              <p className="text-2xl font-bold text-gray-900">
                {alertRules.length}
              </p>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-green-50">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-gray-900">
                {alertRules.filter((r) => r.status === 'active').length}
              </p>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-red-50">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Inactive</p>
              <p className="text-2xl font-bold text-gray-900">
                {alertRules.filter((r) => r.status !== 'active').length}
              </p>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-yellow-50">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">CPU Alerts</p>
              <p className="text-2xl font-bold text-gray-900">
                {alertRules.filter((r) => r.type === 'high_cpu').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Rules List */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Alert Rules</h3>
          <Settings className="h-5 w-5 text-gray-400" />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {alertRules.length === 0 ? (
          <div className="text-center py-8">
            <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No alert rules
            </h3>
            <p className="text-gray-600">
              Create your first alert rule to start monitoring
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {alertRules.map((rule) => (
              <div
                key={rule.id}
                className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
            >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">
                      {getAlertTypeIcon(rule.type)}
                    </span>
                    <div>
                      <h4 className="font-medium text-gray-900">{rule.id}</h4>
                      <p className="text-sm text-gray-500">
                        {getAlertTypeLabel(rule.type)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        Threshold: {rule.threshold}
                        {rule.type === 'high_cpu' || rule.type === 'high_memory'
                          ? '%'
                          : ''}
                      </p>
                      <p className="text-xs text-gray-500">
                        Container: {rule.container_id || 'All'}
                      </p>
                    </div>

                    <span
                      className={`status-indicator ${getStatusColor(
                        rule.status
                      )}`}
                  >
                      {rule.status === 'active' ? 'Active' : 'Inactive'}
                    </span>

                    <div className="flex items-center space-x-2">
                      {rule.email && (
                        <Mail
                          className="h-4 w-4 text-gray-400"
                          title="Email notifications enabled"
                        />
                      )}
                      {rule.slack_webhook && (
                        <MessageSquare
                          className="h-4 w-4 text-gray-400"
                          title="Slack notifications enabled"
                        />
                      )}

                      {rule.email && (
                        <button
                          onClick={() => testEmailAlert(rule)}
                          className="text-blue-400 hover:text-blue-600"
                          title="Test Email Alert"
                      >
                          <Mail className="h-4 w-4" />
                        </button>
                      )}

                      <button
                        onClick={() => handleEdit(rule)}
                        className="text-gray-400 hover:text-gray-600"
                        title="Edit"
                    >
                        <Edit className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(rule.id)}
                        className="text-red-400 hover:text-red-600"
                        title="Delete"
                    >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                {editingRule ? 'Edit Alert Rule' : 'Create Alert Rule'}
              </h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingRule(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
            >
                ×
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto p-6 space-y-3"
          >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alert Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alert Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                    <option value="high_cpu">High CPU Usage</option>
                    <option value="high_memory">High Memory Usage</option>
                    <option value="log_pattern">Log Pattern</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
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
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Container (Optional)
                </label>
                <select
                  value={formData.container_id}
                  onChange={(e) =>
                    setFormData({ ...formData, container_id: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                  <option value="">All Containers</option>
                  {containers &&
                    containers.map((container) => (
                      <option
                        key={container.id}
                        value={container.id}
                    >
                        {container.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Notifications (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="admin@company.com, devops@company.com"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter multiple email addresses separated by commas
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Slack Webhook (optional)
                </label>
                <input
                  type="url"
                  value={formData.slack_webhook}
                  onChange={(e) =>
                    setFormData({ ...formData, slack_webhook: e.target.value })
                  }
                  placeholder="https://hooks.slack.com/services/..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingRule(null);
                    resetForm();
                  }}
                  className="btn-secondary"
              >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
              >
                  {editingRule ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Alerts;
