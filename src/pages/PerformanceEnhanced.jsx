import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Box,
  Cpu,
  HardDrive,
  Info,
  MemoryStick,
  Network,
  RefreshCw,
  Settings,
  TrendingUp,
  Users,
  Zap,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Filter,
  Download,
  Eye,
  EyeOff,
} from 'lucide-react';
import { systemAPI, containerAPI } from '../services/api';

const PerformanceEnhanced = () => {
  // Core data states
  const [masterMetrics, setMasterMetrics] = useState(null);
  const [agentMetrics, setAgentMetrics] = useState(null);
  const [availableAgents, setAvailableAgents] = useState([]);
  const [containers, setContainers] = useState([]);
  const [containerMetrics, setContainerMetrics] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [alertRules, setAlertRules] = useState([]);

  // UI states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedTimeRange, setSelectedTimeRange] = useState('1h');
  const [showAlerts, setShowAlerts] = useState(true);

  // Container filtering and sorting
  const [containerFilter, setContainerFilter] = useState({
    host: 'all',
    status: 'all',
    alertStatus: 'all', // 'all', 'alerted', 'normal'
  });
  const [containerSort, setContainerSort] = useState({
    field: 'name',
    direction: 'asc',
  });

  // Fetch all data
  const fetchData = useCallback(async (isBackgroundRefresh = false) => {
    try {
      if (isBackgroundRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [
        masterResponse,
        agentResponse,
        agentsResponse,
        containersResponse,
        alertsResponse,
        alertRulesResponse,
      ] = await Promise.all([
        systemAPI.getSystemMetrics('master').catch((err) => {
          console.error('❌ Master metrics error:', err);
          return null;
        }),
        systemAPI.getSystemMetrics('agent').catch((err) => {
          console.error('❌ Agent metrics error:', err);
          return null;
        }),
        systemAPI.getAvailableAgents().catch((err) => {
          console.error('❌ Available agents error:', err);
          return { data: [] };
        }),
        containerAPI.getContainers().catch((err) => {
          console.error('❌ Containers error:', err);
          return { data: [] };
        }),
        // Fetch alerts and alert rules
        fetch('http://localhost:9449/alerts')
          .then((r) => r.json())
          .catch(() => []), // Alert rules
        fetch('http://localhost:9449/enhanced-alerts/events')
          .then((r) => r.json())
          .catch(() => []), // Alert events
      ]);

      // Process master metrics
      if (masterResponse?.data) {
        setMasterMetrics(masterResponse.data);
      }

      // Process agent metrics
      if (agentResponse?.data) {
        setAgentMetrics(agentResponse.data);
      }

      // Process available agents
      const agentsData = Array.isArray(agentsResponse?.data?.data)
        ? agentsResponse.data.data
        : Array.isArray(agentsResponse?.data)
        ? agentsResponse.data
        : [];
      setAvailableAgents(agentsData);

      // Process containers
      const containersData = Array.isArray(containersResponse?.data?.data)
        ? containersResponse.data.data
        : Array.isArray(containersResponse?.data)
        ? containersResponse.data
        : Array.isArray(containersResponse)
        ? containersResponse
        : [];
      setContainers(containersData);

      // Fetch container metrics
      const metricsPromises = containersData
        .filter(
          (c) =>
            c.state === 'running' ||
            (c.status && c.status.toLowerCase().includes('up'))
        )
        .map((container) =>
          containerAPI
            .getContainerMetrics(container.id, container.host_id)
            .then((response) => ({ id: container.id, metrics: response.data }))
            .catch((err) => {
              console.error(`❌ Metrics error for ${container.id}:`, err);
              return { id: container.id, metrics: null };
            })
        );

      const metricsResults = await Promise.all(metricsPromises);
      const metricsMap = {};
      metricsResults.forEach(({ id, metrics }) => {
        if (metrics) {
          metricsMap[id] = metrics;
        }
      });
      setContainerMetrics(metricsMap);

      // Process alerts and alert rules
      setAlerts(Array.isArray(alertsResponse) ? alertsResponse : []);
      setAlertRules(
        Array.isArray(alertRulesResponse) ? alertRulesResponse : []
      );
    } catch (error) {
      console.error('❌ Error fetching performance data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Auto-refresh effect
  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => fetchData(true), 30000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, fetchData]);

  // Helper functions
  const formatPercent = (value) => `${(value || 0).toFixed(1)}%`;
  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const getStatusColor = (value, type) => {
    if (type === 'cpu' || type === 'memory') {
      if (value > 80) return 'text-red-500';
      if (value > 60) return 'text-yellow-500';
      return 'text-green-500';
    }
    return 'text-blue-500';
  };

  const getAlertLevel = (container) => {
    const metrics = containerMetrics[container.id];
    if (!metrics) return 'normal';

    if (metrics.cpu_percent > 80 || metrics.memory_percent > 80) {
      return 'critical';
    }
    if (metrics.cpu_percent > 60 || metrics.memory_percent > 60) {
      return 'warning';
    }
    if (metrics.restart_count > 5) {
      return 'warning';
    }
    return 'normal';
  };

  const getAlertIcon = (level) => {
    switch (level) {
      case 'critical':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
  };

  // Container filtering and sorting
  const getFilteredAndSortedContainers = () => {
    let filtered = containers.filter((container) => {
      // Host filter
      if (
        containerFilter.host !== 'all' &&
        container.host_id !== containerFilter.host
      ) {
        return false;
      }

      // Status filter
      if (containerFilter.status !== 'all') {
        const isRunning =
          container.state === 'running' ||
          (container.status && container.status.toLowerCase().includes('up'));
        const isStopped =
          container.state === 'exited' || container.state === 'stopped';
        const isPaused = container.state === 'paused';

        if (containerFilter.status === 'running' && !isRunning) return false;
        if (containerFilter.status === 'stopped' && !isStopped) return false;
        if (containerFilter.status === 'paused' && !isPaused) return false;
      }

      // Alert status filter
      if (containerFilter.alertStatus !== 'all') {
        const alertLevel = getAlertLevel(container);
        if (
          containerFilter.alertStatus === 'alerted' &&
          alertLevel === 'normal'
        )
          return false;
        if (containerFilter.alertStatus === 'normal' && alertLevel !== 'normal')
          return false;
      }

      return true;
    });

    // Sort containers
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (containerSort.field) {
        case 'name':
          aValue = a.name || '';
          bValue = b.name || '';
          break;
        case 'cpu':
          aValue = containerMetrics[a.id]?.cpu_percent || 0;
          bValue = containerMetrics[b.id]?.cpu_percent || 0;
          break;
        case 'memory':
          aValue = containerMetrics[a.id]?.memory_mb || 0;
          bValue = containerMetrics[b.id]?.memory_mb || 0;
          break;
        case 'restart_count':
          aValue = containerMetrics[a.id]?.restart_count || 0;
          bValue = containerMetrics[b.id]?.restart_count || 0;
          break;
        case 'alert_level':
          const aLevel = getAlertLevel(a);
          const bLevel = getAlertLevel(b);
          const levelOrder = { critical: 3, warning: 2, normal: 1 };
          aValue = levelOrder[aLevel] || 0;
          bValue = levelOrder[bLevel] || 0;
          break;
        default:
          aValue = a.name || '';
          bValue = b.name || '';
      }

      if (containerSort.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  };

  const getUniqueHosts = () => {
    const hosts = [...new Set(containers.map((c) => c.host_id))];
    return hosts.sort();
  };

  const getAlertSummary = () => {
    const critical = containers.filter(
      (c) => getAlertLevel(c) === 'critical'
    ).length;
    const warning = containers.filter(
      (c) => getAlertLevel(c) === 'warning'
    ).length;
    const normal = containers.filter(
      (c) => getAlertLevel(c) === 'normal'
    ).length;
    return { critical, warning, normal };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading enhanced performance data...</p>
        </div>
      </div>
    );
  }

  const alertSummary = getAlertSummary();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-6 w-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">
                  Enhanced Performance Monitor
                </h1>
              </div>
              {refreshing && (
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Refreshing...</span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-4">
              {/* Alert Summary */}
              <div className="flex items-center space-x-2">
                <Bell className="h-5 w-5 text-gray-400" />
                <div className="flex items-center space-x-1">
                  {alertSummary.critical > 0 && (
                    <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">
                      {alertSummary.critical} Critical
                    </span>
                  )}
                  {alertSummary.warning > 0 && (
                    <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">
                      {alertSummary.warning} Warning
                    </span>
                  )}
                  {alertSummary.critical === 0 &&
                    alertSummary.warning === 0 && (
                      <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                        All Normal
                      </span>
                    )}
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowAlerts(!showAlerts)}
                  className={`p-2 rounded-lg ${
                    showAlerts
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                  title={showAlerts ? 'Hide Alerts' : 'Show Alerts'}
                >
                  {showAlerts ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
                <button
                  onClick={() => fetchData()}
                  className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                  title="Refresh Data"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`p-2 rounded-lg ${
                    autoRefresh
                      ? 'bg-green-100 text-green-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                  title={
                    autoRefresh ? 'Disable Auto-refresh' : 'Enable Auto-refresh'
                  }
                >
                  <Clock className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="mt-4">
            <nav className="flex space-x-8">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'containers', label: 'Containers', icon: Box },
                { id: 'alerts', label: 'Alerts', icon: Bell },
                { id: 'trends', label: 'Trends', icon: TrendingUp },
                { id: 'settings', label: 'Settings', icon: Settings },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 pb-2 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* System Health Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      System Health
                    </p>
                    <p className="text-2xl font-bold text-green-600">Good</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Active Alerts
                    </p>
                    <p className="text-2xl font-bold text-red-600">
                      {alertSummary.critical + alertSummary.warning}
                    </p>
                  </div>
                  <Bell className="h-8 w-8 text-red-500" />
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Total Containers
                    </p>
                    <p className="text-2xl font-bold text-blue-600">
                      {containers.length}
                    </p>
                  </div>
                  <Box className="h-8 w-8 text-blue-500" />
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Avg CPU Usage
                    </p>
                    <p className="text-2xl font-bold text-purple-600">
                      {formatPercent(
                        Object.values(containerMetrics).reduce(
                          (sum, m) => sum + (m.cpu_percent || 0),
                          0
                        ) / Math.max(Object.keys(containerMetrics).length, 1)
                      )}
                    </p>
                  </div>
                  <Cpu className="h-8 w-8 text-purple-500" />
                </div>
              </div>
            </div>

            {/* System Metrics */}
            {masterMetrics && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  System Performance
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600">
                      {formatPercent(masterMetrics.cpu?.usage_percent)}
                    </div>
                    <div className="text-sm text-gray-500">CPU Usage</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600">
                      {formatPercent(masterMetrics.memory?.usage_percent)}
                    </div>
                    <div className="text-sm text-gray-500">Memory Usage</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-purple-600">
                      {formatPercent(masterMetrics.disk?.usage_percent)}
                    </div>
                    <div className="text-sm text-gray-500">Disk Usage</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-orange-600">
                      {formatBytes(
                        masterMetrics.network?.bytes_sent +
                          masterMetrics.network?.bytes_recv
                      )}
                    </div>
                    <div className="text-sm text-gray-500">Network I/O</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Containers Tab */}
        {activeTab === 'containers' && (
          <div className="space-y-6">
            {/* Enhanced Container Filters */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Host Filter */}
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-1">
                      Host
                    </label>
                    <select
                      value={containerFilter.host}
                      onChange={(e) =>
                        setContainerFilter((prev) => ({
                          ...prev,
                          host: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All Hosts</option>
                      {getUniqueHosts().map((host) => (
                        <option
                          key={host}
                          value={host}
                        >
                          {host}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status Filter */}
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      value={containerFilter.status}
                      onChange={(e) =>
                        setContainerFilter((prev) => ({
                          ...prev,
                          status: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All Status</option>
                      <option value="running">Running</option>
                      <option value="stopped">Stopped</option>
                      <option value="paused">Paused</option>
                    </select>
                  </div>

                  {/* Alert Status Filter */}
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-1">
                      Alert Status
                    </label>
                    <select
                      value={containerFilter.alertStatus}
                      onChange={(e) =>
                        setContainerFilter((prev) => ({
                          ...prev,
                          alertStatus: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All</option>
                      <option value="alerted">With Alerts</option>
                      <option value="normal">Normal</option>
                    </select>
                  </div>
                </div>

                {/* Sorting Controls */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-1">
                      Sort By
                    </label>
                    <select
                      value={containerSort.field}
                      onChange={(e) =>
                        setContainerSort((prev) => ({
                          ...prev,
                          field: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="name">Name</option>
                      <option value="cpu">CPU Usage</option>
                      <option value="memory">Memory Usage</option>
                      <option value="restart_count">Restart Count</option>
                      <option value="alert_level">Alert Level</option>
                    </select>
                  </div>

                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-1">
                      Order
                    </label>
                    <select
                      value={containerSort.direction}
                      onChange={(e) =>
                        setContainerSort((prev) => ({
                          ...prev,
                          direction: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="asc">Ascending</option>
                      <option value="desc">Descending</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Results Count */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Showing {getFilteredAndSortedContainers().length} of{' '}
                  {containers.length} containers
                </p>
              </div>
            </div>

            {/* Enhanced Container Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {getFilteredAndSortedContainers().map((container) => {
                const metrics = containerMetrics[container.id];
                const alertLevel = getAlertLevel(container);
                const isRunning =
                  container.state === 'running' ||
                  (container.status &&
                    container.status.toLowerCase().includes('up'));

                return (
                  <div
                    key={container.id}
                    className={`bg-white rounded-xl p-6 shadow-sm border ${
                      alertLevel === 'critical'
                        ? 'border-red-200 bg-red-50'
                        : alertLevel === 'warning'
                        ? 'border-yellow-200 bg-yellow-50'
                        : 'border-gray-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        {getAlertIcon(alertLevel)}
                        <div>
                          <h4 className="font-semibold text-gray-900">
                            {container.name}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {container.image}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            isRunning
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {isRunning ? 'Running' : 'Stopped'}
                        </span>
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            alertLevel === 'critical'
                              ? 'bg-red-100 text-red-800'
                              : alertLevel === 'warning'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {alertLevel === 'critical'
                            ? 'Critical'
                            : alertLevel === 'warning'
                            ? 'Warning'
                            : 'Normal'}
                        </span>
                      </div>
                    </div>

                    {metrics && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center">
                          <div
                            className={`text-xl font-bold ${getStatusColor(
                              metrics.cpu_percent,
                              'cpu'
                            )}`}
                          >
                            {formatPercent(metrics.cpu_percent)}
                          </div>
                          <div className="text-sm text-gray-500">CPU</div>
                        </div>
                        <div className="text-center">
                          <div
                            className={`text-xl font-bold ${getStatusColor(
                              metrics.memory_percent,
                              'memory'
                            )}`}
                          >
                            {formatPercent(metrics.memory_percent)}
                          </div>
                          <div className="text-sm text-gray-500">Memory</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xl font-bold text-blue-600">
                            {metrics.restart_count || 0}
                          </div>
                          <div className="text-sm text-gray-500">Restarts</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xl font-bold text-purple-600">
                            {metrics.uptime || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500">Uptime</div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Alert Management
              </h3>
              <p className="text-gray-600">
                Alert management features will be implemented here.
              </p>
            </div>
          </div>
        )}

        {/* Trends Tab */}
        {activeTab === 'trends' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Performance Trends
              </h3>
              <p className="text-gray-600">
                Historical trends and analytics will be implemented here.
              </p>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Monitoring Settings
              </h3>
              <p className="text-gray-600">
                Monitoring configuration and preferences will be implemented
                here.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PerformanceEnhanced;
