import React, { useState, useEffect, useCallback } from 'react';
import {
  Cpu,
  Database,
  HardDrive,
  Network,
  RefreshCw,
  Clock,
  Server,
  Activity,
  Box,
  Users,
  Globe,
  TrendingUp,
  ToggleLeft,
  ToggleRight,
  Monitor,
  Layers,
  Zap,
  BarChart3,
  PieChart,
  LineChart,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
} from 'lucide-react';
import { systemAPI, containerAPI } from '../services/api';

const PerformanceNew = () => {
  // Core state
  const [masterMetrics, setMasterMetrics] = useState(null);
  const [agentMetrics, setAgentMetrics] = useState(null);
  const [multiAgentData, setMultiAgentData] = useState(null);
  const [availableAgents, setAvailableAgents] = useState([]);
  const [masterHistory, setMasterHistory] = useState([]);
  const [agentHistory, setAgentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // For background refresh indicator
  const [error, setError] = useState(null);

  // View mode and controls
  const [viewMode, setViewMode] = useState('single');
  const [selectedAgents, setSelectedAgents] = useState(['master']);
  const [timeRange, setTimeRange] = useState('1h');
  const [autoRefresh, setAutoRefresh] = useState(false); // Disabled by default to prevent constant reloading
  const [activeTab, setActiveTab] = useState('overview');

  // Container metrics
  const [containerMetrics, setContainerMetrics] = useState({});
  const [containers, setContainers] = useState([]);

  // Alert functionality
  const [alerts, setAlerts] = useState([]);
  const [alertRules, setAlertRules] = useState([]);
  const [showAlerts, setShowAlerts] = useState(true);

  // Container filters and sorting
  const [containerFilter, setContainerFilter] = useState({
    host: 'all', // 'all', 'master', 'agent', etc.
    status: 'all', // 'all', 'running', 'stopped', 'paused'
    alertStatus: 'all', // 'all', 'alerted', 'normal'
  });
  const [containerSort, setContainerSort] = useState({
    field: 'name', // 'name', 'cpu', 'memory', 'restart_count', 'uptime', 'alert_level'
    direction: 'asc', // 'asc', 'desc'
  });

  // Fetch data
  const fetchData = useCallback(async (isBackgroundRefresh = false) => {
    try {
      if (isBackgroundRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      console.log('🚀 Starting to fetch performance data...');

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

      console.log('✅ API responses received:');
      console.log('Master metrics:', masterResponse?.data);
      console.log('Agent metrics:', agentResponse?.data);
      console.log('Available agents:', agentsResponse?.data);
      console.log('Containers response:', containersResponse);
      console.log('Containers data:', containersResponse?.data);
      console.log('Containers data type:', typeof containersResponse?.data);
      console.log(
        'Is containers data array?',
        Array.isArray(containersResponse?.data)
      );

      setMasterMetrics(masterResponse?.data);
      setAgentMetrics(agentResponse?.data);
      setAvailableAgents(agentsResponse?.data || []);

      // Set containers and fetch their metrics
      console.log('containersResponse:', containersResponse);
      console.log('containersResponse?.data:', containersResponse?.data);
      console.log(
        'Array.isArray(containersResponse?.data):',
        Array.isArray(containersResponse?.data)
      );

      const containersData = Array.isArray(containersResponse?.data?.data)
        ? containersResponse.data.data
        : Array.isArray(containersResponse?.data)
        ? containersResponse.data
        : Array.isArray(containersResponse)
        ? containersResponse
        : [];

      console.log('containersData:', containersData);
      console.log(
        'Array.isArray(containersData):',
        Array.isArray(containersData)
      );
      setContainers(containersData);

      // Fetch metrics for running containers
      if (!Array.isArray(containersData)) {
        console.error('containersData is not an array:', containersData);
        setContainers([]);
        return; // Exit early if containersData is not an array
      }

      const runningContainers = containersData.filter(
        (c) =>
          c.state === 'running' ||
          (c.status && c.status.toLowerCase().includes('up'))
      );

      const metricsPromises = runningContainers.map(async (container) => {
        try {
          const metrics = await containerAPI.getContainerMetrics(
            container.id,
            'master'
          );
          return { containerId: container.id, metrics: metrics?.data };
        } catch (err) {
          console.error(
            `Failed to fetch metrics for container ${container.id}:`,
            err
          );
          return { containerId: container.id, metrics: null };
        }
      });

      const metricsResults = await Promise.all(metricsPromises);
      const metricsMap = {};
      metricsResults.forEach(({ containerId, metrics }) => {
        if (metrics) {
          metricsMap[containerId] = metrics;
        }
      });
      setContainerMetrics(metricsMap);

      // Process alerts and alert rules
      setAlerts(Array.isArray(alertsResponse) ? alertsResponse : []);
      setAlertRules(
        Array.isArray(alertRulesResponse) ? alertRulesResponse : []
      );
    } catch (err) {
      setError('Failed to fetch system metrics');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []); // Empty dependency array to prevent infinite loops

  useEffect(() => {
    fetchData();
  }, []); // Only run once on mount

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => fetchData(true), 30000); // 30 seconds, background refresh
      return () => clearInterval(interval);
    }
  }, [autoRefresh]); // Only depend on autoRefresh, not fetchData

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

  // Alert helper functions
  const getAlertLevel = (container) => {
    const metrics = containerMetrics[container.id];

    // Use actual metrics for alert levels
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

  // Container filtering and sorting functions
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
        case 'uptime':
          // For uptime, we'll sort by the uptime string length (rough approximation)
          aValue = (containerMetrics[a.id]?.uptime || '').length;
          bValue = (containerMetrics[b.id]?.uptime || '').length;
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

  const getStatusIcon = (value, type) => {
    if (type === 'cpu' || type === 'memory') {
      if (value > 80) return <AlertTriangle className="h-4 w-4" />;
      if (value > 60) return <Info className="h-4 w-4" />;
      return <CheckCircle className="h-4 w-4" />;
    }
    return <Activity className="h-4 w-4" />;
  };

  // Quick Stats Component
  const QuickStats = ({ metrics, title, icon: Icon }) => (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-50 rounded-lg">
            <Icon className="h-5 w-5 text-blue-600" />
          </div>
          <h3 className="font-semibold text-gray-800">{title}</h3>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Clock className="h-4 w-4" />
          <span>Live</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div
            className={`text-2xl font-bold ${getStatusColor(
              metrics?.cpu?.usage_percent,
              'cpu'
            )}`}
          >
            {formatPercent(metrics?.cpu?.usage_percent)}
          </div>
          <div className="text-xs text-gray-500">CPU Usage</div>
        </div>
        <div className="text-center">
          <div
            className={`text-2xl font-bold ${getStatusColor(
              metrics?.memory?.usage_percent,
              'memory'
            )}`}
          >
            {formatPercent(metrics?.memory?.usage_percent)}
          </div>
          <div className="text-xs text-gray-500">Memory</div>
        </div>
      </div>
    </div>
  );

  // Metric Card Component
  const MetricCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    color = 'blue',
    trend = null,
  }) => {
    const colorClasses = {
      blue: 'bg-blue-50 text-blue-600',
      green: 'bg-green-50 text-green-600',
      purple: 'bg-purple-50 text-purple-600',
      orange: 'bg-orange-50 text-orange-600',
      red: 'bg-red-50 text-red-600',
    };

    return (
      <div className="bg-white rounded-lg p-4 border border-gray-100 hover:border-gray-200 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
            <Icon className="h-4 w-4" />
          </div>
          {trend && (
            <div
              className={`flex items-center space-x-1 text-xs ${
                trend > 0
                  ? 'text-green-600'
                  : trend < 0
                  ? 'text-red-600'
                  : 'text-gray-500'
              }`}
            >
              <TrendingUp
                className={`h-3 w-3 ${trend < 0 ? 'rotate-180' : ''}`}
              />
              <span>{Math.abs(trend)}%</span>
            </div>
          )}
        </div>
        <div className="space-y-1">
          <div className="text-lg font-semibold text-gray-800">{value}</div>
          <div className="text-xs text-gray-500">{title}</div>
          {subtitle && <div className="text-xs text-gray-400">{subtitle}</div>}
        </div>
      </div>
    );
  };

  // System Health Component
  const SystemHealth = ({ metrics }) => {
    const cpuStatus =
      metrics?.cpu?.usage_percent > 80
        ? 'critical'
        : metrics?.cpu?.usage_percent > 60
        ? 'warning'
        : 'healthy';
    const memoryStatus =
      metrics?.memory?.usage_percent > 80
        ? 'critical'
        : metrics?.memory?.usage_percent > 60
        ? 'warning'
        : 'healthy';

    const overallStatus =
      cpuStatus === 'critical' || memoryStatus === 'critical'
        ? 'critical'
        : cpuStatus === 'warning' || memoryStatus === 'warning'
        ? 'warning'
        : 'healthy';

    const statusConfig = {
      healthy: {
        color: 'text-green-600',
        bg: 'bg-green-50',
        icon: CheckCircle,
        text: 'Healthy',
      },
      warning: {
        color: 'text-yellow-600',
        bg: 'bg-yellow-50',
        icon: AlertTriangle,
        text: 'Warning',
      },
      critical: {
        color: 'text-red-600',
        bg: 'bg-red-50',
        icon: XCircle,
        text: 'Critical',
      },
    };

    const config = statusConfig[overallStatus];
    const Icon = config.icon;

    return (
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800">System Health</h3>
          <div
            className={`flex items-center space-x-2 px-3 py-1 rounded-full ${config.bg}`}
          >
            <Icon className={`h-4 w-4 ${config.color}`} />
            <span className={`text-sm font-medium ${config.color}`}>
              {config.text}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">CPU</span>
            <div className="flex items-center space-x-2">
              <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    cpuStatus === 'critical'
                      ? 'bg-red-500'
                      : cpuStatus === 'warning'
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
                  }`}
                  style={{ width: `${metrics?.cpu?.usage_percent || 0}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700">
                {formatPercent(metrics?.cpu?.usage_percent)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Memory</span>
            <div className="flex items-center space-x-2">
              <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    memoryStatus === 'critical'
                      ? 'bg-red-500'
                      : memoryStatus === 'warning'
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
                  }`}
                  style={{ width: `${metrics?.memory?.usage_percent || 0}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700">
                {formatPercent(metrics?.memory?.usage_percent)}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Tab Navigation
  const TabButton = ({ id, label, icon: Icon, isActive, onClick }) => (
    <button
      onClick={() => onClick(id)}
      className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        isActive
          ? 'bg-blue-100 text-blue-700 border border-blue-200'
          : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="h-32 bg-gray-200 rounded-xl"
                ></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-800 mb-2">
              Error Loading Performance Data
            </h3>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchData}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Performance Dashboard
                </h1>
                <p className="text-sm text-gray-600">
                  Real-time system monitoring and analytics
                </p>
              </div>
            </div>

            {/* Alert Summary */}
            {showAlerts &&
              (() => {
                const alertSummary = getAlertSummary();
                return (
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-5 w-5 text-gray-400" />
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
                );
              })()}

            <div className="flex items-center space-x-3">
              {refreshing && (
                <div className="flex items-center space-x-2 text-sm text-blue-600">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Refreshing...</span>
                </div>
              )}

              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  autoRefresh
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                <Zap className="h-4 w-4" />
                <span>Auto Refresh</span>
              </button>

              <button
                onClick={() => setShowAlerts(!showAlerts)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  showAlerts
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-600'
                }`}
                title={showAlerts ? 'Hide Alerts' : 'Show Alerts'}
              >
                <AlertTriangle className="h-4 w-4" />
                <span>Alerts</span>
              </button>

              <button
                onClick={() => fetchData(false)}
                disabled={loading || refreshing}
                className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Tab Navigation */}
        <div className="flex items-center space-x-2 mb-8">
          <TabButton
            id="overview"
            label="Overview"
            icon={BarChart3}
            isActive={activeTab === 'overview'}
            onClick={setActiveTab}
          />
          <TabButton
            id="metrics"
            label="Detailed Metrics"
            icon={LineChart}
            isActive={activeTab === 'metrics'}
            onClick={setActiveTab}
          />
          <TabButton
            id="analysis"
            label="Analysis"
            icon={PieChart}
            isActive={activeTab === 'analysis'}
            onClick={setActiveTab}
          />
          <TabButton
            id="containers"
            label="Container Metrics"
            icon={Box}
            isActive={activeTab === 'containers'}
            onClick={setActiveTab}
          />
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {masterMetrics && (
                <QuickStats
                  metrics={masterMetrics}
                  title="Master System"
                  icon={Server}
                />
              )}
              {agentMetrics && (
                <QuickStats
                  metrics={agentMetrics}
                  title="Agent System"
                  icon={Box}
                />
              )}
            </div>

            {/* System Health */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {masterMetrics && <SystemHealth metrics={masterMetrics} />}
              {agentMetrics && <SystemHealth metrics={agentMetrics} />}
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {masterMetrics && (
                <>
                  <MetricCard
                    title="CPU Cores"
                    value={masterMetrics.cpu?.core_count || 0}
                    icon={Cpu}
                    color="blue"
                  />
                  <MetricCard
                    title="Memory Total"
                    value={formatBytes(masterMetrics.memory?.total)}
                    icon={Database}
                    color="green"
                  />
                  <MetricCard
                    title="Disk Total"
                    value={formatBytes(masterMetrics.disk?.total)}
                    icon={HardDrive}
                    color="purple"
                  />
                  <MetricCard
                    title="Network In"
                    value={formatBytes(masterMetrics.network?.bytes_recv)}
                    icon={Network}
                    color="orange"
                  />
                  <MetricCard
                    title="Network Out"
                    value={formatBytes(masterMetrics.network?.bytes_sent)}
                    icon={Globe}
                    color="red"
                  />
                  <MetricCard
                    title="Load Average"
                    value={
                      masterMetrics.cpu?.load_average?.[0]?.toFixed(2) || '0.00'
                    }
                    icon={Activity}
                    color="blue"
                  />
                </>
              )}
            </div>
          </div>
        )}

        {/* Detailed Metrics Tab */}
        {activeTab === 'metrics' && (
          <div className="space-y-6">
            {/* CPU Metrics */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  CPU Performance
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Cpu className="h-4 w-4" />
                  <span>Real-time</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {formatPercent(masterMetrics?.cpu?.usage_percent)}
                  </div>
                  <div className="text-sm text-gray-500">CPU Usage</div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${masterMetrics?.cpu?.usage_percent || 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {masterMetrics?.cpu?.core_count || 0}
                  </div>
                  <div className="text-sm text-gray-500">CPU Cores</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {masterMetrics?.cpu?.load_average?.[0]?.toFixed(2) ||
                      '0.00'}
                  </div>
                  <div className="text-sm text-gray-500">Load Average (1m)</div>
                </div>
              </div>
            </div>

            {/* Memory Metrics */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Memory Performance
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Database className="h-4 w-4" />
                  <span>Real-time</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {formatPercent(masterMetrics?.memory?.usage_percent)}
                  </div>
                  <div className="text-sm text-gray-500">Memory Usage</div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-orange-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${masterMetrics?.memory?.usage_percent || 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {formatBytes(masterMetrics?.memory?.total)}
                  </div>
                  <div className="text-sm text-gray-500">Total Memory</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {formatBytes(masterMetrics?.memory?.used)}
                  </div>
                  <div className="text-sm text-gray-500">Used Memory</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {formatBytes(masterMetrics?.memory?.free)}
                  </div>
                  <div className="text-sm text-gray-500">Free Memory</div>
                </div>
              </div>
            </div>

            {/* Disk Metrics */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Disk Performance
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <HardDrive className="h-4 w-4" />
                  <span>Real-time</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {formatPercent(masterMetrics?.disk?.usage_percent)}
                  </div>
                  <div className="text-sm text-gray-500">Disk Usage</div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-red-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${masterMetrics?.disk?.usage_percent || 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {formatBytes(masterMetrics?.disk?.total)}
                  </div>
                  <div className="text-sm text-gray-500">Total Disk</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {formatBytes(masterMetrics?.disk?.used)}
                  </div>
                  <div className="text-sm text-gray-500">Used Disk</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {formatBytes(masterMetrics?.disk?.free)}
                  </div>
                  <div className="text-sm text-gray-500">Free Disk</div>
                </div>
              </div>
            </div>

            {/* Network Metrics */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Network Performance
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Network className="h-4 w-4" />
                  <span>Real-time</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {formatBytes(masterMetrics?.network?.bytes_recv)}
                  </div>
                  <div className="text-sm text-gray-500">Bytes Received</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {formatBytes(masterMetrics?.network?.bytes_sent)}
                  </div>
                  <div className="text-sm text-gray-500">Bytes Sent</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {masterMetrics?.network?.packets_recv || 0}
                  </div>
                  <div className="text-sm text-gray-500">Packets Received</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {masterMetrics?.network?.packets_sent || 0}
                  </div>
                  <div className="text-sm text-gray-500">Packets Sent</div>
                </div>
              </div>
            </div>

            {/* System Information */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  System Information
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Server className="h-4 w-4" />
                  <span>System Details</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-800">
                    {masterMetrics?.system?.os || 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-500">Operating System</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-800">
                    {masterMetrics?.system?.arch || 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-500">Architecture</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-800">
                    {masterMetrics?.system?.hostname || 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-500">Hostname</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-800">
                    {masterMetrics?.system?.uptime
                      ? `${Math.floor(masterMetrics.system.uptime / 3600)}h`
                      : 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-500">System Uptime</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Tab */}
        {activeTab === 'analysis' && (
          <div className="space-y-6">
            {/* Performance Summary */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Performance Summary
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <TrendingUp className="h-4 w-4" />
                  <span>Analysis</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {masterMetrics?.cpu?.usage_percent > 80
                      ? 'High'
                      : masterMetrics?.cpu?.usage_percent > 60
                      ? 'Medium'
                      : 'Low'}
                  </div>
                  <div className="text-sm text-gray-500">CPU Load</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">
                    {masterMetrics?.memory?.usage_percent > 80
                      ? 'High'
                      : masterMetrics?.memory?.usage_percent > 60
                      ? 'Medium'
                      : 'Low'}
                  </div>
                  <div className="text-sm text-gray-500">Memory Usage</div>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {masterMetrics?.disk?.usage_percent > 80
                      ? 'High'
                      : masterMetrics?.disk?.usage_percent > 60
                      ? 'Medium'
                      : 'Low'}
                  </div>
                  <div className="text-sm text-gray-500">Disk Usage</div>
                </div>
              </div>
            </div>

            {/* Resource Utilization */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Resource Utilization
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Activity className="h-4 w-4" />
                  <span>Current Status</span>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>CPU Utilization</span>
                    <span>
                      {formatPercent(masterMetrics?.cpu?.usage_percent)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all duration-300 ${
                        masterMetrics?.cpu?.usage_percent > 80
                          ? 'bg-red-500'
                          : masterMetrics?.cpu?.usage_percent > 60
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                      }`}
                      style={{
                        width: `${masterMetrics?.cpu?.usage_percent || 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Memory Utilization</span>
                    <span>
                      {formatPercent(masterMetrics?.memory?.usage_percent)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all duration-300 ${
                        masterMetrics?.memory?.usage_percent > 80
                          ? 'bg-red-500'
                          : masterMetrics?.memory?.usage_percent > 60
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                      }`}
                      style={{
                        width: `${masterMetrics?.memory?.usage_percent || 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Disk Utilization</span>
                    <span>
                      {formatPercent(masterMetrics?.disk?.usage_percent)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all duration-300 ${
                        masterMetrics?.disk?.usage_percent > 80
                          ? 'bg-red-500'
                          : masterMetrics?.disk?.usage_percent > 60
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                      }`}
                      style={{
                        width: `${masterMetrics?.disk?.usage_percent || 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Performance Insights */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Performance Insights
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Info className="h-4 w-4" />
                  <span>Recommendations</span>
                </div>
              </div>
              <div className="space-y-4">
                {/* CPU Insights */}
                {masterMetrics?.cpu?.usage_percent > 80 ? (
                  <div className="flex items-start space-x-3 p-3 bg-red-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-red-800">
                        Critical CPU Usage
                      </div>
                      <div className="text-sm text-red-600">
                        CPU usage is above 80%. Consider optimizing processes or
                        scaling resources immediately.
                      </div>
                    </div>
                  </div>
                ) : masterMetrics?.cpu?.usage_percent > 60 ? (
                  <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-yellow-800">
                        Moderate CPU Usage
                      </div>
                      <div className="text-sm text-yellow-600">
                        CPU usage is above 60%. Monitor for potential
                        performance issues.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-green-800">
                        CPU Usage Normal
                      </div>
                      <div className="text-sm text-green-600">
                        CPU usage is within healthy range (
                        {formatPercent(masterMetrics?.cpu?.usage_percent)}).
                      </div>
                    </div>
                  </div>
                )}

                {/* Memory Insights */}
                {masterMetrics?.memory?.usage_percent > 80 ? (
                  <div className="flex items-start space-x-3 p-3 bg-red-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-red-800">
                        Critical Memory Usage
                      </div>
                      <div className="text-sm text-red-600">
                        Memory usage is above 80%. Consider freeing up memory or
                        adding more RAM immediately.
                      </div>
                    </div>
                  </div>
                ) : masterMetrics?.memory?.usage_percent > 60 ? (
                  <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-yellow-800">
                        Moderate Memory Usage
                      </div>
                      <div className="text-sm text-yellow-600">
                        Memory usage is above 60%. Consider monitoring
                        memory-intensive processes.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-green-800">
                        Memory Usage Normal
                      </div>
                      <div className="text-sm text-green-600">
                        Memory usage is within healthy range (
                        {formatPercent(masterMetrics?.memory?.usage_percent)}).
                      </div>
                    </div>
                  </div>
                )}

                {/* Disk Insights */}
                {masterMetrics?.disk?.usage_percent > 80 ? (
                  <div className="flex items-start space-x-3 p-3 bg-red-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-red-800">
                        Critical Disk Usage
                      </div>
                      <div className="text-sm text-red-600">
                        Disk usage is above 80%. Consider cleaning up files or
                        expanding storage immediately.
                      </div>
                    </div>
                  </div>
                ) : masterMetrics?.disk?.usage_percent > 60 ? (
                  <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-yellow-800">
                        Moderate Disk Usage
                      </div>
                      <div className="text-sm text-yellow-600">
                        Disk usage is above 60%. Consider cleaning up
                        unnecessary files.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium text-green-800">
                        Disk Usage Normal
                      </div>
                      <div className="text-sm text-green-600">
                        Disk usage is within healthy range (
                        {formatPercent(masterMetrics?.disk?.usage_percent)}).
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* System Comparison */}
            {agentMetrics && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-800">
                    Master vs Agent Comparison
                  </h3>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <Globe className="h-4 w-4" />
                    <span>System Comparison</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-800">Master System</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>CPU:</span>
                        <span className="font-medium">
                          {formatPercent(masterMetrics?.cpu?.usage_percent)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Memory:</span>
                        <span className="font-medium">
                          {formatPercent(masterMetrics?.memory?.usage_percent)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Disk:</span>
                        <span className="font-medium">
                          {formatPercent(masterMetrics?.disk?.usage_percent)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-800">Agent System</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>CPU:</span>
                        <span className="font-medium">
                          {formatPercent(agentMetrics?.cpu?.usage_percent)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Memory:</span>
                        <span className="font-medium">
                          {formatPercent(agentMetrics?.memory?.usage_percent)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Disk:</span>
                        <span className="font-medium">
                          {formatPercent(agentMetrics?.disk?.usage_percent)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Container Metrics Tab */}
        {activeTab === 'containers' && (
          <div className="space-y-6">
            {/* Container Summary */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Container Overview
                </h3>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Box className="h-4 w-4" />
                  <span>{containers.length} Total Containers</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {
                      containers.filter(
                        (c) =>
                          c.state === 'running' ||
                          (c.status && c.status.toLowerCase().includes('up'))
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-500">Running</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-600">
                    {
                      containers.filter(
                        (c) => c.state === 'exited' || c.state === 'stopped'
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-500">Stopped</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {Object.keys(containerMetrics).length}
                  </div>
                  <div className="text-sm text-gray-500">With Metrics</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {containers.filter((c) => c.state === 'paused').length}
                  </div>
                  <div className="text-sm text-gray-500">Paused</div>
                </div>
              </div>
            </div>

            {/* Container Filters and Sorting */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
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
                      <option value="uptime">Uptime</option>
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

            {/* Individual Container Metrics */}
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
                        <div
                          className={`p-2 rounded-lg ${
                            isRunning ? 'bg-green-50' : 'bg-red-50'
                          }`}
                        >
                          <Box
                            className={`h-5 w-5 ${
                              isRunning ? 'text-green-600' : 'text-red-600'
                            }`}
                          />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-800">
                            {container.name}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {container.image}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            isRunning
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {isRunning ? 'Running' : 'Stopped'}
                        </div>
                        <div
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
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
                        </div>
                      </div>
                    </div>

                    {metrics && isRunning ? (
                      <div className="space-y-4">
                        {/* CPU Usage */}
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>CPU Usage</span>
                            <span className="font-medium">
                              {formatPercent(metrics.cpu_percent)}
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${
                                metrics.cpu_percent > 80
                                  ? 'bg-red-500'
                                  : metrics.cpu_percent > 60
                                  ? 'bg-yellow-500'
                                  : 'bg-green-500'
                              }`}
                              style={{
                                width: `${Math.min(
                                  metrics.cpu_percent || 0,
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Memory Usage */}
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>Memory Usage</span>
                            <span className="font-medium">
                              {formatBytes(metrics.memory_mb * 1024 * 1024)}
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${
                                metrics.memory_mb > 1000
                                  ? 'bg-red-500'
                                  : metrics.memory_mb > 500
                                  ? 'bg-yellow-500'
                                  : 'bg-green-500'
                              }`}
                              style={{
                                width: `${Math.min(
                                  (metrics.memory_mb / 2000) * 100,
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Uptime */}
                        <div className="flex justify-between text-sm">
                          <span>Uptime</span>
                          <span className="font-medium">
                            {metrics.uptime || 'Unknown'}
                          </span>
                        </div>

                        {/* Restart Count */}
                        <div className="flex justify-between text-sm">
                          <span>Restarts</span>
                          <span className="font-medium">
                            {metrics.restart_count || '0'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Box className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>
                          {isRunning
                            ? 'Metrics not available'
                            : 'Container is stopped'}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Container Performance Summary */}
            {Object.keys(containerMetrics).length > 0 && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-800">
                    Performance Summary
                  </h3>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <Activity className="h-4 w-4" />
                    <span>Running Containers</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {formatPercent(
                        Object.values(containerMetrics).reduce(
                          (sum, m) => sum + (m.cpu_percent || 0),
                          0
                        ) / Object.keys(containerMetrics).length
                      )}
                    </div>
                    <div className="text-sm text-gray-500">Avg CPU Usage</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {formatBytes(
                        Object.values(containerMetrics).reduce(
                          (sum, m) => sum + (m.memory_mb || 0) * 1024 * 1024,
                          0
                        )
                      )}
                    </div>
                    <div className="text-sm text-gray-500">Total Memory</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {Object.values(containerMetrics).reduce(
                        (sum, m) => sum + (parseInt(m.restart_count) || 0),
                        0
                      )}
                    </div>
                    <div className="text-sm text-gray-500">Total Restarts</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PerformanceNew;
