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
} from 'lucide-react';
import { systemAPI } from '../services/api';
import SystemMetricsChart from '../components/SystemMetricsChart';
import StatisticalAnalysis from '../components/StatisticalAnalysis';
import CorrelationMatrix from '../components/CorrelationMatrix';
import ResourceHeatmap from '../components/ResourceHeatmap';
import CapacityUtilization from '../components/CapacityUtilization';

const Performance = () => {
  // Core state
  const [masterMetrics, setMasterMetrics] = useState(null);
  const [agentMetrics, setAgentMetrics] = useState(null);
  const [multiAgentData, setMultiAgentData] = useState(null);
  const [availableAgents, setAvailableAgents] = useState([]);
  const [masterHistory, setMasterHistory] = useState([]);
  const [agentHistory, setAgentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // View mode and controls
  const [viewMode, setViewMode] = useState('auto'); // 'single', 'multi', 'auto'
  const [selectedAgents, setSelectedAgents] = useState(['master']);
  const [timeRange, setTimeRange] = useState('1h');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Auto-detect available agents and set appropriate mode
  useEffect(() => {
    const detectViewMode = async () => {
      try {
        const agentsResponse = await systemAPI.getAvailableAgents();
        const agents = agentsResponse?.data || [];
        setAvailableAgents(agents);

        // Auto-set view mode based on available agents
        if (agents.length > 1) {
          setViewMode('multi');
          setSelectedAgents([
            'master',
            ...agents.slice(0, 2).map((a) => a.host_id),
          ]);
        } else {
          setViewMode('single');
          setSelectedAgents(['master']);
        }
      } catch (err) {
        console.error('Error detecting agents:', err);
        setViewMode('single');
        setSelectedAgents(['master']);
      }
    };

    detectViewMode();
  }, []);

  const fetchMetrics = useCallback(async () => {
    try {
      setError(null);

      if (viewMode === 'single') {
        // Single system mode - fetch master and first agent
        const [masterCurrent, agentCurrent] = await Promise.all([
          systemAPI.getSystemMetrics('master').catch((err) => {
            console.error('Master metrics error:', err);
            throw new Error('Backend server is not available');
          }),
          systemAPI.getSystemMetrics('agent').catch(() => null),
        ]);

        setMasterMetrics(masterCurrent?.data || masterCurrent);
        setAgentMetrics(agentCurrent?.data || agentCurrent);

        // Fetch historical data
        const [masterHist, agentHist] = await Promise.all([
          systemAPI
            .getSystemMetricsHistory('master', timeRange)
            .catch((err) => {
              console.error('Master history error:', err);
              throw new Error('Backend server is not available');
            }),
          systemAPI
            .getSystemMetricsHistory('agent', timeRange)
            .catch(() => ({ data: { metrics: [] } })),
        ]);

        setMasterHistory(
          masterHist?.data?.metrics || masterHist?.metrics || []
        );
        setAgentHistory(agentHist?.data?.metrics || agentHist?.metrics || []);
      } else {
        // Multi-agent mode
        const multiAgentResponse = await systemAPI.getMultiAgentMetrics();
        setMultiAgentData(multiAgentResponse?.data || multiAgentResponse);

        // For multi-agent, we'll use the same historical data approach
        const [masterHist, agentHist] = await Promise.all([
          systemAPI
            .getSystemMetricsHistory('master', timeRange)
            .catch(() => ({ data: { metrics: [] } })),
          systemAPI
            .getSystemMetricsHistory('agent', timeRange)
            .catch(() => ({ data: { metrics: [] } })),
        ]);

        setMasterHistory(
          masterHist?.data?.metrics || masterHist?.metrics || []
        );
        setAgentHistory(agentHist?.data?.metrics || agentHist?.metrics || []);
      }
    } catch (err) {
      console.error('Error fetching metrics:', err);
      setError(err.message || 'Failed to fetch system metrics');
      setMasterMetrics(null);
      setAgentMetrics(null);
      setMultiAgentData(null);
      setMasterHistory([]);
      setAgentHistory([]);
    } finally {
      setLoading(false);
    }
  }, [viewMode, timeRange]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(fetchMetrics, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [fetchMetrics, autoRefresh]);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatPercent = (value) => {
    return `${value.toFixed(1)}%`;
  };

  const getStatusColor = (percent) => {
    if (percent < 50) return 'text-green-600';
    if (percent < 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'online':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'offline':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'error':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const calculateSystemHealth = (metrics) => {
    if (!metrics) return '0%';

    const cpuHealth = Math.max(0, 100 - (metrics.cpu?.usage_percent || 0));
    const memoryHealth = Math.max(
      0,
      100 - (metrics.memory?.usage_percent || 0)
    );
    const diskHealth = Math.max(0, 100 - (metrics.disk?.usage_percent || 0));

    const avgHealth = (cpuHealth + memoryHealth + diskHealth) / 3;
    return `${avgHealth.toFixed(0)}%`;
  };

  const getSystemHealthColor = (healthStr) => {
    const health = parseFloat(healthStr);
    if (health >= 80) return 'green';
    if (health >= 60) return 'yellow';
    return 'red';
  };

  const MetricCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    color = 'blue',
    trend = null,
  }) => {
    const colorClasses = {
      blue: {
        bg: 'bg-gradient-to-br from-blue-50 to-blue-100',
        icon: 'bg-gradient-to-br from-blue-500 to-blue-600',
        accent: 'text-blue-600',
        border: 'border-blue-200',
      },
      green: {
        bg: 'bg-gradient-to-br from-green-50 to-green-100',
        icon: 'bg-gradient-to-br from-green-500 to-green-600',
        accent: 'text-green-600',
        border: 'border-green-200',
      },
      purple: {
        bg: 'bg-gradient-to-br from-purple-50 to-purple-100',
        icon: 'bg-gradient-to-br from-purple-500 to-purple-600',
        accent: 'text-purple-600',
        border: 'border-purple-200',
      },
      orange: {
        bg: 'bg-gradient-to-br from-orange-50 to-orange-100',
        icon: 'bg-gradient-to-br from-orange-500 to-orange-600',
        accent: 'text-orange-600',
        border: 'border-orange-200',
      },
      red: {
        bg: 'bg-gradient-to-br from-red-50 to-red-100',
        icon: 'bg-gradient-to-br from-red-500 to-red-600',
        accent: 'text-red-600',
        border: 'border-red-200',
      },
      indigo: {
        bg: 'bg-gradient-to-br from-indigo-50 to-indigo-100',
        icon: 'bg-gradient-to-br from-indigo-500 to-indigo-600',
        accent: 'text-indigo-600',
        border: 'border-indigo-200',
      },
      yellow: {
        bg: 'bg-gradient-to-br from-yellow-50 to-yellow-100',
        icon: 'bg-gradient-to-br from-yellow-500 to-yellow-600',
        accent: 'text-yellow-600',
        border: 'border-yellow-200',
      },
    };

    const colors = colorClasses[color];

    return (
      <div
        className={`${colors.bg} rounded-2xl p-3 md:p-4 lg:p-6 border-2 ${colors.border} shadow-lg hover:shadow-xl transition-all duration-500 min-h-[100px] md:min-h-[120px] lg:min-h-[140px] group`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between mb-3 md:mb-4 lg:mb-6">
            <div className="flex items-center space-x-2 md:space-x-3">
              <div
                className={`p-2 md:p-3 rounded-lg md:rounded-xl ${colors.icon} shadow-lg group-hover:scale-110 transition-transform duration-300`}
              >
                <Icon className="h-4 w-4 md:h-5 md:w-5 lg:h-6 lg:w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xs md:text-sm font-semibold text-gray-700 uppercase tracking-wide">
                  {title}
                </h3>
                {trend && (
                  <div className="flex items-center space-x-1 mt-1">
                    <TrendingUp className="h-3 w-3 text-green-500" />
                    <span className="text-xs text-green-600 font-medium">
                      {trend}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Value */}
          <div className="flex-1 flex flex-col justify-center">
            <div
              className={`text-2xl md:text-3xl lg:text-4xl font-bold ${colors.accent} mb-2`}
            >
              {value}
            </div>
            <p className="text-xs md:text-sm text-gray-600 font-medium">
              {subtitle}
            </p>
          </div>

          {/* Bottom accent */}
          <div
            className={`h-1 ${colors.icon} rounded-full mt-4 opacity-60`}
          ></div>
        </div>
      </div>
    );
  };

  const AgentCard = ({ agent, isSelected, onToggle }) => {
    return (
      <div
        className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-300 ${
          isSelected
            ? 'border-blue-500 bg-blue-50 shadow-lg'
            : 'border-gray-200 bg-white hover:border-gray-300'
        }`}
        onClick={() => onToggle(agent.host_id)}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
              <Server className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">{agent.name}</h3>
              <p className="text-sm text-gray-500">{agent.ip_address}</p>
            </div>
          </div>
          <div
            className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadgeColor(
              agent.status
            )}`}
          >
            {agent.status}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-gray-500">Version:</span>
            <span className="ml-1 font-medium">{agent.version}</span>
          </div>
          <div>
            <span className="text-gray-500">Last seen:</span>
            <span className="ml-1 font-medium">
              {new Date(agent.last_seen).toLocaleTimeString()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const SystemOverview = ({ title, metrics, icon: Icon, isOnline = true }) => {
    if (!metrics) {
      return (
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-gray-200 shadow-lg">
          <div className="flex items-center space-x-4 mb-6">
            <div className="p-3 bg-gray-200 rounded-xl">
              <Icon className="h-6 w-6 text-gray-500" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-700">{title}</h3>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                <span className="text-sm font-medium text-red-600">
                  Offline
                </span>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <p className="text-gray-500 text-center font-medium">
              System metrics unavailable
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-gradient-to-br from-white via-gray-50 to-white rounded-2xl md:rounded-3xl p-4 md:p-6 lg:p-8 border border-gray-200 shadow-2xl hover:shadow-3xl transition-all duration-500 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full -translate-y-16 translate-x-16 opacity-50"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-green-100 to-blue-100 rounded-full translate-y-12 -translate-x-12 opacity-50"></div>

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 md:mb-8 lg:mb-12">
            <div className="flex items-center space-x-4 md:space-x-6">
              <div className="p-3 md:p-4 lg:p-5 bg-gradient-to-br from-blue-500 via-blue-600 to-purple-600 rounded-2xl md:rounded-3xl shadow-xl">
                <Icon className="h-6 w-6 md:h-7 md:w-7 lg:h-8 lg:w-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-800 mb-2">
                  {title}
                </h3>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2 px-3 py-1 bg-green-100 rounded-full">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    <span className="text-sm font-semibold text-green-700">
                      Online
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">
                    Last updated: {new Date().toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6">
            <MetricCard
              title="CPU Usage"
              value={formatPercent(metrics.cpu?.usage_percent || 0)}
              subtitle={`${metrics.cpu?.core_count || 0} cores`}
              icon={Cpu}
              color={
                getStatusColor(metrics.cpu?.usage_percent || 0).includes(
                  'green'
                )
                  ? 'green'
                  : getStatusColor(metrics.cpu?.usage_percent || 0).includes(
                      'yellow'
                    )
                  ? 'yellow'
                  : 'red'
              }
            />

            <MetricCard
              title="Memory Usage"
              value={formatPercent(metrics.memory?.usage_percent || 0)}
              subtitle={formatBytes(metrics.memory?.used || 0)}
              icon={Database}
              color={
                getStatusColor(metrics.memory?.usage_percent || 0).includes(
                  'green'
                )
                  ? 'green'
                  : getStatusColor(metrics.memory?.usage_percent || 0).includes(
                      'yellow'
                    )
                  ? 'yellow'
                  : 'red'
              }
            />

            <MetricCard
              title="Disk Usage"
              value={formatPercent(metrics.disk?.usage_percent || 0)}
              subtitle={formatBytes(metrics.disk?.used || 0)}
              icon={HardDrive}
              color={
                getStatusColor(metrics.disk?.usage_percent || 0).includes(
                  'green'
                )
                  ? 'green'
                  : getStatusColor(metrics.disk?.usage_percent || 0).includes(
                      'yellow'
                    )
                  ? 'yellow'
                  : 'red'
              }
            />

            <MetricCard
              title="Network In"
              value={formatBytes(metrics.network?.bytes_recv || 0)}
              subtitle={`${(
                metrics.network?.packets_recv || 0
              ).toLocaleString()} packets`}
              icon={Network}
              color="blue"
            />

            <MetricCard
              title="Network Out"
              value={formatBytes(metrics.network?.bytes_sent || 0)}
              subtitle={`${(
                metrics.network?.packets_sent || 0
              ).toLocaleString()} packets`}
              icon={Network}
              color="indigo"
            />

            <MetricCard
              title="Containers"
              value={metrics.containers?.toString() || '0'}
              subtitle="Running"
              icon={Box}
              color="purple"
            />
          </div>

          {/* Additional Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4 lg:gap-6 mt-4 md:mt-6 lg:mt-8">
            <MetricCard
              title="Load Average"
              value={metrics.cpu?.load_average?.[0]?.toFixed(2) || '0.00'}
              subtitle={`1m avg`}
              icon={Activity}
              color="orange"
            />

            <MetricCard
              title="Memory Free"
              value={formatBytes(metrics.memory?.free || 0)}
              subtitle="Available"
              icon={Database}
              color="green"
            />

            <MetricCard
              title="Disk Free"
              value={formatBytes(metrics.disk?.free || 0)}
              subtitle="Available space"
              icon={HardDrive}
              color="green"
            />

            <MetricCard
              title="System Health"
              value={calculateSystemHealth(metrics)}
              subtitle="Overall status"
              icon={Activity}
              color={getSystemHealthColor(calculateSystemHealth(metrics))}
            />
          </div>
        </div>
      </div>
    );
  };

  const handleAgentToggle = (agentId) => {
    setSelectedAgents((prev) =>
      prev.includes(agentId)
        ? prev.filter((id) => id !== agentId)
        : [...prev, agentId]
    );
  };

  const handleViewModeToggle = () => {
    const newMode = viewMode === 'single' ? 'multi' : 'single';
    setViewMode(newMode);

    if (newMode === 'single') {
      setSelectedAgents(['master']);
    } else {
      setSelectedAgents([
        'master',
        ...availableAgents.slice(0, 2).map((a) => a.host_id),
      ]);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center space-x-3 mb-8">
            <RefreshCw className="h-6 w-6 text-blue-600 animate-spin" />
            <span className="text-lg font-semibold text-blue-800">
              Loading performance metrics...
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-gray-200 shadow-lg animate-pulse"
              >
                <div className="h-6 bg-gray-200 rounded w-32 mb-6"></div>
                <div className="grid grid-cols-2 gap-4">
                  {[...Array(4)].map((_, j) => (
                    <div
                      key={j}
                      className="h-20 bg-gray-200 rounded-xl"
                    ></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 p-6 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-200 rounded-xl shadow-lg">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-500 rounded-lg">
                <Server className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-red-800">
                  Backend Connection Error
                </h3>
                <p className="text-red-700 mt-1">{error}</p>
                <p className="text-red-600 text-sm mt-2">
                  Please ensure the backend server is running and try again.
                </p>
              </div>
              <button
                onClick={fetchMetrics}
                disabled={loading}
                className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                />
                <span>Retry</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const hasData = masterMetrics || agentMetrics || multiAgentData;
  const hasHistory = masterHistory.length > 0 || agentHistory.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-2 md:p-4 lg:p-6">
      <div className="max-w-6xl mx-auto relative w-full">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
          <div
            className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"
            style={{ animationDelay: '2s' }}
          ></div>
          <div
            className="absolute top-40 left-40 w-80 h-80 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"
            style={{ animationDelay: '4s' }}
          ></div>
        </div>

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 md:gap-6 lg:gap-8 mb-8 md:mb-12 lg:mb-16">
          <div className="flex items-center space-x-3 md:space-x-6">
            <div className="p-3 md:p-4 bg-gradient-to-br from-blue-500 via-blue-600 to-purple-600 rounded-2xl md:rounded-3xl shadow-xl">
              <Activity className="h-6 w-6 md:h-8 md:w-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-800 mb-1 md:mb-2">
                Performance Metrics
              </h1>
              <p className="text-sm md:text-base lg:text-lg text-gray-600">
                {viewMode === 'single'
                  ? 'Monitor your system performance'
                  : 'Monitor all your distributed systems in one place'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 md:gap-6 flex-wrap">
            {/* View Mode Toggle */}
            <div className="flex items-center space-x-4 bg-white/80 backdrop-blur-sm rounded-2xl p-4 border border-gray-200 shadow-lg">
              <Monitor className="h-5 w-5 text-gray-600" />
              <span className="text-sm font-semibold text-gray-700">
                Single
              </span>
              <button
                onClick={handleViewModeToggle}
                className="relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 shadow-inner"
                style={{
                  backgroundColor: viewMode === 'multi' ? '#3B82F6' : '#E5E7EB',
                }}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                    viewMode === 'multi' ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-sm font-semibold text-gray-700">
                Multi-Agent
              </span>
              <Layers className="h-5 w-5 text-gray-600" />
            </div>

            {/* Time Range Selector */}
            <div className="relative">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-6 py-4 border-2 border-gray-200 rounded-2xl text-sm font-semibold bg-white/80 backdrop-blur-sm hover:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 appearance-none pr-12 shadow-lg"
              >
                <option value="30m">Last 30 minutes</option>
                <option value="1h">Last hour</option>
                <option value="6h">Last 6 hours</option>
                <option value="24h">Last 24 hours</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                <Clock className="h-5 w-5 text-gray-400" />
              </div>
            </div>

            {/* Auto Refresh Toggle */}
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-6 py-4 rounded-2xl text-sm font-semibold transition-all duration-300 flex items-center space-x-3 shadow-lg ${
                autoRefresh
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700'
                  : 'bg-white/80 backdrop-blur-sm text-gray-700 hover:bg-white border-2 border-gray-200'
              }`}
            >
              <RefreshCw
                className={`h-5 w-5 ${autoRefresh ? 'animate-spin' : ''}`}
              />
              <span>Auto Refresh</span>
            </button>

            {/* Manual Refresh */}
            <button
              onClick={fetchMetrics}
              disabled={loading}
              className="px-6 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl text-sm font-semibold hover:from-blue-600 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-3 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <RefreshCw
                className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh Now</span>
            </button>
          </div>
        </div>

        {/* Available Agents Section (Multi-Agent Mode) */}
        {viewMode === 'multi' && availableAgents.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <Users className="h-6 w-6 text-blue-600" />
              <h2 className="text-xl font-bold text-gray-800">
                Available Agents
              </h2>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                {availableAgents.length} agents
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableAgents.map((agent) => (
                <AgentCard
                  key={agent.host_id}
                  agent={agent}
                  isSelected={selectedAgents.includes(agent.host_id)}
                  onToggle={handleAgentToggle}
                />
              ))}
            </div>
          </div>
        )}

        {/* System Overview Cards */}
        {hasData && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8 lg:gap-12 mb-8 md:mb-12 lg:mb-20">
            {viewMode === 'single' ? (
              <>
                <SystemOverview
                  title="Master System"
                  metrics={masterMetrics}
                  icon={Server}
                  isOnline={!!masterMetrics}
                />
                <SystemOverview
                  title="Agent System"
                  metrics={agentMetrics}
                  icon={Box}
                  isOnline={!!agentMetrics}
                />
              </>
            ) : (
              <>
                <SystemOverview
                  title="Master System"
                  metrics={multiAgentData?.master}
                  icon={Server}
                  isOnline={!!multiAgentData?.master}
                />
                {multiAgentData?.agents && multiAgentData.agents.length > 0 && (
                  <SystemOverview
                    title={`${multiAgentData.agents[0].host_id} System`}
                    metrics={multiAgentData.agents[0]}
                    icon={Box}
                    isOnline={!!multiAgentData.agents[0]}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* Summary Metrics (Multi-Agent Mode) */}
        {viewMode === 'multi' && multiAgentData?.summary && (
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <TrendingUp className="h-6 w-6 text-green-600" />
              <h2 className="text-xl font-bold text-gray-800">
                System Summary
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricCard
                title="Total Agents"
                value={multiAgentData.summary.total_agents.toString()}
                subtitle="Connected agents"
                icon={Users}
                color="blue"
              />
              <MetricCard
                title="Online Agents"
                value={multiAgentData.summary.online_agents.toString()}
                subtitle="Active systems"
                icon={Activity}
                color="green"
              />
              <MetricCard
                title="Total Containers"
                value={multiAgentData.summary.total_containers.toString()}
                subtitle="Running containers"
                icon={Box}
                color="purple"
              />
              <MetricCard
                title="Avg CPU Usage"
                value={formatPercent(multiAgentData.summary.avg_cpu_usage)}
                subtitle="Across all systems"
                icon={Cpu}
                color="orange"
              />
            </div>
          </div>
        )}

        {/* System Comparison View */}
        {hasData && (masterMetrics || agentMetrics) && (
          <div className="mb-8 md:mb-12 lg:mb-16">
            <div className="flex items-center space-x-3 md:space-x-4 mb-6 md:mb-8 lg:mb-10">
              <div className="p-2 md:p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl md:rounded-2xl shadow-lg">
                <Globe className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-800">
                System Comparison
              </h2>
            </div>
            <div className="bg-gradient-to-br from-white via-purple-50 to-white rounded-2xl md:rounded-3xl p-6 md:p-8 lg:p-10 border border-purple-200 shadow-2xl relative overflow-hidden">
              {/* Background decoration */}
              <div className="absolute top-0 right-0 w-32 h-32 md:w-40 md:h-40 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full -translate-y-16 translate-x-16 md:-translate-y-20 md:translate-x-20 opacity-50"></div>
              <div className="relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 lg:gap-12">
                  {/* Master System Comparison */}
                  {masterMetrics && (
                    <div className="space-y-6">
                      <div className="flex items-center space-x-4 mb-6">
                        <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
                          <Server className="h-6 w-6 text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800">
                          Master System
                        </h3>
                      </div>
                      <div className="space-y-5">
                        <div className="flex justify-between items-center p-5 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300">
                          <span className="text-sm font-medium text-gray-600">
                            CPU Usage
                          </span>
                          <span
                            className={`text-sm font-bold ${getStatusColor(
                              masterMetrics.cpu?.usage_percent || 0
                            )}`}
                          >
                            {formatPercent(
                              masterMetrics.cpu?.usage_percent || 0
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                          <span className="text-sm font-medium text-gray-600">
                            Memory Usage
                          </span>
                          <span
                            className={`text-sm font-bold ${getStatusColor(
                              masterMetrics.memory?.usage_percent || 0
                            )}`}
                          >
                            {formatPercent(
                              masterMetrics.memory?.usage_percent || 0
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                          <span className="text-sm font-medium text-gray-600">
                            Disk Usage
                          </span>
                          <span
                            className={`text-sm font-bold ${getStatusColor(
                              masterMetrics.disk?.usage_percent || 0
                            )}`}
                          >
                            {formatPercent(
                              masterMetrics.disk?.usage_percent || 0
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                          <span className="text-sm font-medium text-gray-600">
                            Containers
                          </span>
                          <span className="text-sm font-bold text-gray-800">
                            {masterMetrics.containers || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Agent System Comparison */}
                  {agentMetrics && (
                    <div className="space-y-6">
                      <div className="flex items-center space-x-4 mb-6">
                        <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg">
                          <Box className="h-6 w-6 text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800">
                          Agent System
                        </h3>
                      </div>
                      <div className="space-y-5">
                        <div className="flex justify-between items-center p-5 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300">
                          <span className="text-sm font-medium text-gray-600">
                            CPU Usage
                          </span>
                          <span
                            className={`text-sm font-bold ${getStatusColor(
                              agentMetrics.cpu?.usage_percent || 0
                            )}`}
                          >
                            {formatPercent(
                              agentMetrics.cpu?.usage_percent || 0
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                          <span className="text-sm font-medium text-gray-600">
                            Memory Usage
                          </span>
                          <span
                            className={`text-sm font-bold ${getStatusColor(
                              agentMetrics.memory?.usage_percent || 0
                            )}`}
                          >
                            {formatPercent(
                              agentMetrics.memory?.usage_percent || 0
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                          <span className="text-sm font-medium text-gray-600">
                            Disk Usage
                          </span>
                          <span
                            className={`text-sm font-bold ${getStatusColor(
                              agentMetrics.disk?.usage_percent || 0
                            )}`}
                          >
                            {formatPercent(
                              agentMetrics.disk?.usage_percent || 0
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                          <span className="text-sm font-medium text-gray-600">
                            Containers
                          </span>
                          <span className="text-sm font-bold text-gray-800">
                            {agentMetrics.containers || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Performance Charts */}
        {hasHistory && (
          <div className="space-y-6 md:space-y-8 lg:space-y-12">
            <div className="flex items-center space-x-3 md:space-x-4 mb-6 md:mb-8 lg:mb-10">
              <div className="p-2 md:p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl md:rounded-2xl shadow-lg">
                <TrendingUp className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-800">
                Performance Trends
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
              <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-blue-100 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                      <Cpu className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">
                      CPU Usage Over Time
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">
                      Real-time monitoring
                    </p>
                    <p className="text-sm font-medium text-blue-600">
                      Live data
                    </p>
                  </div>
                </div>
                <SystemMetricsChart
                  data={{
                    master: masterHistory,
                    agent: agentHistory,
                  }}
                  metric="cpu"
                  height={300}
                />
              </div>

              <div className="bg-gradient-to-br from-white to-green-50 rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-green-100 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg">
                      <Database className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">
                      Memory Usage Over Time
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">
                      Real-time monitoring
                    </p>
                    <p className="text-sm font-medium text-green-600">
                      Live data
                    </p>
                  </div>
                </div>
                <SystemMetricsChart
                  data={{
                    master: masterHistory,
                    agent: agentHistory,
                  }}
                  metric="memory"
                  height={300}
                />
              </div>

              <div className="bg-gradient-to-br from-white to-purple-50 rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-purple-100 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                      <HardDrive className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">
                      Disk Usage Over Time
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">
                      Real-time monitoring
                    </p>
                    <p className="text-sm font-medium text-purple-600">
                      Live data
                    </p>
                  </div>
                </div>
                <SystemMetricsChart
                  data={{
                    master: masterHistory,
                    agent: agentHistory,
                  }}
                  metric="disk"
                  height={300}
                />
              </div>

              <div className="bg-gradient-to-br from-white to-orange-50 rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-orange-100 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg">
                      <Network className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">
                      Network I/O Over Time
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">
                      Real-time monitoring
                    </p>
                    <p className="text-sm font-medium text-orange-600">
                      Live data
                    </p>
                  </div>
                </div>
                <SystemMetricsChart
                  data={{
                    master: masterHistory,
                    agent: agentHistory,
                  }}
                  metric="network"
                  height={300}
                />
              </div>
            </div>

            {/* Additional Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 lg:gap-8 mt-6 md:mt-8 lg:mt-12">
              <div className="bg-gradient-to-br from-white to-indigo-50 rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-indigo-100 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl shadow-lg">
                      <Activity className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">
                      Load Average Over Time
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">System load</p>
                    <p className="text-sm font-medium text-indigo-600">
                      Live data
                    </p>
                  </div>
                </div>
                <SystemMetricsChart
                  data={{
                    master: masterHistory,
                    agent: agentHistory,
                  }}
                  metric="load"
                  height={300}
                />
              </div>

              <div className="bg-gradient-to-br from-white to-pink-50 rounded-2xl p-4 md:p-6 lg:p-8 border-2 border-pink-100 shadow-xl hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl shadow-lg">
                      <Box className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">
                      Container Count Over Time
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Running containers</p>
                    <p className="text-sm font-medium text-pink-600">
                      Live data
                    </p>
                  </div>
                </div>
                <SystemMetricsChart
                  data={{
                    master: masterHistory,
                    agent: agentHistory,
                  }}
                  metric="containers"
                  height={300}
                />
              </div>
            </div>
          </div>
        )}

        {/* Advanced Analytics Section */}
        {hasHistory ? (
          <div className="space-y-6 md:space-y-8 lg:space-y-12">
            <div className="flex items-center space-x-3 md:space-x-4 mb-4 md:mb-6">
              <div className="p-2 md:p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl md:rounded-2xl shadow-lg">
                <TrendingUp className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-800">
                Advanced Analytics
              </h2>
            </div>

            {/* Statistical Analysis and Correlation Matrix */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
              <StatisticalAnalysis
                data={masterHistory}
                metric="cpu"
              />
              <CorrelationMatrix data={masterHistory} />
            </div>

            {/* Heatmap and Capacity Utilization */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
              <ResourceHeatmap
                data={masterHistory}
                metric="cpu"
              />
              <CapacityUtilization data={masterHistory} />
            </div>

            {/* Additional Analytics Row */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
              <StatisticalAnalysis
                data={masterHistory}
                metric="memory"
              />
              <ResourceHeatmap
                data={masterHistory}
                metric="memory"
              />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-lg">
            <div className="text-center">
              <div className="mb-4 flex justify-center">
                <TrendingUp className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                Advanced Analytics Coming Soon
              </h3>
              <p className="text-gray-600">
                Historical data is being collected. Advanced analytics will
                appear here once enough data is available.
              </p>
              <div className="mt-4 text-sm text-gray-500">
                Data points collected:{' '}
                {masterHistory.length + agentHistory.length}
              </div>
            </div>
          </div>
        )}

        {/* No Data State */}
        {!hasData && (
          <div className="text-center py-12">
            <div className="mb-4 flex justify-center">
              <Activity className="h-16 w-16 sm:h-24 sm:w-24 text-gray-400" />
            </div>
            <h3 className="mb-2 text-lg sm:text-xl font-semibold">
              No Data Available
            </h3>
            <p className="mb-4 max-w-md mx-auto text-sm sm:text-base text-gray-600">
              System metrics are not available. Please check your backend
              connection.
            </p>
            <button
              onClick={fetchMetrics}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Performance;
