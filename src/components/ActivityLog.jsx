import React, { useState, useEffect } from 'react';
import {
  Activity,
  Clock,
  User,
  Container,
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  Filter,
  RefreshCw,
} from 'lucide-react';
import { config } from '../config';

const ActivityLog = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    type: '',
    severity: '',
    containerId: '',
    userId: '',
  });
  const [limit, setLimit] = useState(50);

  useEffect(() => {
    loadActivities();
  }, [filters, limit]);

  const loadActivities = async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value !== '')
        ),
      });

      const response = await fetch(
        `${config.API_BASE_URL}/activities?${params}`
      );
      if (response.ok) {
        const data = await response.json();
        setActivities(data);
      } else {
        setError('Failed to load activities');
      }
    } catch (error) {
      setError('Error loading activities');
      console.error('Error loading activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const logActivity = async (activityData) => {
    try {
      const response = await fetch(`${config.API_BASE_URL}/activities/log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(activityData),
      });

      if (response.ok) {
        // Reload activities after logging
        loadActivities();
        return true;
      } else {
        setError('Failed to log activity');
        return false;
      }
    } catch (error) {
      setError('Error logging activity');
      console.error('Error logging activity:', error);
      return false;
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      default:
        return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'success':
        return 'bg-green-50 border-green-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'container_start':
      case 'container_stop':
      case 'container_restart':
        return <Container className="w-4 h-4" />;
      case 'user_action':
      case 'user_login':
      case 'user_logout':
        return <User className="w-4 h-4" />;
      case 'resource_alert':
      case 'security_alert':
        return <AlertTriangle className="w-4 h-4" />;
      case 'system_event':
      case 'backup_completed':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      type: '',
      severity: '',
      containerId: '',
      userId: '',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Activity Log</h3>
        <button
          onClick={loadActivities}
          disabled={loading}
          className="flex items-center px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
      >
          <RefreshCw
            className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {/* Compact Filters */}
      <div className="bg-gray-50 p-3 rounded-lg">
        <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
          <Filter className="w-4 h-4 mr-2" />
          Filters
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
              <option value="">All</option>
              <option value="container_start">Container Start</option>
              <option value="container_stop">Container Stop</option>
              <option value="user_action">User Action</option>
              <option value="resource_alert">Resource Alert</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Severity
            </label>
            <select
              value={filters.severity}
              onChange={(e) => handleFilterChange('severity', e.target.value)}
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
              <option value="">All</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <label className="flex items-center text-xs">
            <span className="mr-2 text-gray-700">Limit:</span>
            <select
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value))}
              className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </label>
          <button
            onClick={clearFilters}
            className="text-xs text-gray-600 hover:text-gray-800"
        >
            Clear
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
          {error}
        </div>
      )}

      {/* Activities List - Compact */}
      <div className="bg-white rounded border">
        {loading ? (
          <div className="p-4 text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-xs text-gray-600">Loading...</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="p-4 text-center">
            <Activity className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-xs text-gray-600">No activities</p>
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className={`p-3 border-b border-gray-100 ${getSeverityColor(
                  activity.severity
                )}`}
            >
                <div className="flex items-start space-x-2">
                  <div className="flex items-center space-x-1">
                    {getActivityIcon(activity.type)}
                    {getSeverityIcon(activity.severity)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-medium text-gray-900 truncate">
                      {activity.title}
                    </h5>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                      {activity.description}
                    </p>
                    <div className="flex items-center space-x-2 mt-1 text-xs text-gray-500">
                      <span className="flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {formatTimestamp(activity.timestamp)}
                      </span>
                      {activity.containerId && (
                        <span className="flex items-center">
                          <Container className="w-3 h-3 mr-1" />
                          {activity.containerId.substring(0, 8)}...
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        activity.severity === 'error'
                          ? 'bg-red-100 text-red-800'
                          : activity.severity === 'warning'
                          ? 'bg-yellow-100 text-yellow-800'
                          : activity.severity === 'success'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                  >
                      {activity.severity}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity Count */}
      {!loading && activities.length > 0 && (
        <div className="text-xs text-gray-600 text-center">
          Showing {activities.length} activities
        </div>
      )}
    </div>
  );
};

export default ActivityLog;
