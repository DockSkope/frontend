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
} from 'lucide-react';
import { systemAPI } from '../services/api';
import SystemMetricsChart from '../components/SystemMetricsChart';

const MultiAgentPerformanceMetrics = () => {
  const [multiAgentData, setMultiAgentData] = useState(null);
  const [availableAgents, setAvailableAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('1h');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [selectedAgents, setSelectedAgents] = useState([
    'master',
    'agent1',
    'agent2',
  ]);

  const fetchMultiAgentData = useCallback(async () => {
    try {
      setError(null);

      // Fetch multi-agent metrics
      const multiAgentResponse = await systemAPI.getMultiAgentMetrics();
      console.log('Multi-agent response:', multiAgentResponse);

      setMultiAgentData(multiAgentResponse?.data || multiAgentResponse);

      // Fetch available agents
      const agentsResponse = await systemAPI.getAvailableAgents();
      setAvailableAgents(agentsResponse?.data || []);
    } catch (err) {
      console.error('Error fetching multi-agent data:', err);
      setError(err.message || 'Failed to fetch multi-agent metrics');
      setMultiAgentData(null);
      setAvailableAgents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMultiAgentData();
  }, [fetchMultiAgentData]);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(fetchMultiAgentData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [fetchMultiAgentData, autoRefresh]);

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

  const MetricCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    color = 'blue',
  }) => {
    const colorClasses = {
      blue: 'bg-gradient-to-br from-blue-500 to-blue-600',
      green: 'bg-gradient-to-br from-green-500 to-green-600',
      purple: 'bg-gradient-to-br from-purple-500 to-purple-600',
      orange: 'bg-gradient-to-br from-orange-500 to-orange-600',
      red: 'bg-gradient-to-br from-red-500 to-red-600',
      indigo: 'bg-gradient-to-br from-indigo-500 to-indigo-600',
      yellow: 'bg-gradient-to-br from-yellow-500 to-yellow-600',
    };

    return (
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs font-medium text-gray-600 mb-1">{title}</p>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
            <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
          </div>
          <div className={`p-3 rounded-xl ${colorClasses[color]} shadow-lg`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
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

  const SystemOverview = ({ metrics, hostName, isOnline = true }) => {
    if (!metrics) {
      return (
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-8 border-2 border-gray-200 shadow-lg">
          <div className="flex items-center space-x-4 mb-6">
            <div className="p-3 bg-gray-200 rounded-xl">
              <Server className="h-6 w-6 text-gray-500" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-700">{hostName}</h3>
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
      <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-8 border-2 border-gray-100 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
              <Server className="h-7 w-7 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-800">{hostName}</h3>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-sm font-semibold text-green-600">
                  Online
                </span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Last updated</p>
            <p className="text-sm font-medium text-gray-700">
              {new Date().toLocaleTimeString()}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <MetricCard
            title="CPU Usage"
            value={formatPercent(metrics.cpu?.usage_percent || 0)}
            subtitle={`${metrics.cpu?.core_count || 0} cores`}
            icon={Cpu}
            color={
              getStatusColor(metrics.cpu?.usage_percent || 0).includes('green')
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
              getStatusColor(metrics.disk?.usage_percent || 0).includes('green')
                ? 'green'
                : getStatusColor(metrics.disk?.usage_percent || 0).includes(
                    'yellow'
                  )
                ? 'yellow'
                : 'red'
            }
          />

          <MetricCard
            title="Network"
            value={formatBytes(metrics.network?.bytes_recv || 0)}
            subtitle="Received"
            icon={Network}
            color="blue"
          />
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto relative">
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
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
              <Globe className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">
                Multi-Agent Performance Metrics
              </h1>
              <p className="text-gray-600 mt-1">
                Monitor all your distributed systems in one place
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Time Range Selector */}
            <div className="relative">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-6 py-3 border-2 border-gray-200 rounded-xl text-sm font-semibold bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 appearance-none pr-10"
              >
                <option value="30m">Last 30 minutes</option>
                <option value="1h">Last hour</option>
                <option value="6h">Last 6 hours</option>
                <option value="24h">Last 24 hours</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <Clock className="h-4 w-4 text-gray-400" />
              </div>
            </div>

            {/* Auto Refresh Toggle */}
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-6 py-3 rounded-xl text-sm font-semibold transition-all duration-300 flex items-center space-x-2 ${
                autoRefresh
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-2 border-gray-200'
              }`}
            >
              <RefreshCw
                className={`h-4 w-4 ${autoRefresh ? 'animate-spin' : ''}`}
              />
              <span>Auto Refresh</span>
            </button>

            {/* Manual Refresh */}
            <button
              onClick={fetchMultiAgentData}
              disabled={loading}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl text-sm font-semibold hover:from-blue-600 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh Now</span>
            </button>
          </div>
        </div>

        {error && (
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
                onClick={fetchMultiAgentData}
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
        )}

        {/* Loading State */}
        {loading && (
          <div className="mb-6 p-8 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl shadow-lg">
            <div className="flex items-center justify-center space-x-3">
              <RefreshCw className="h-6 w-6 text-blue-600 animate-spin" />
              <span className="text-lg font-semibold text-blue-800">
                Loading multi-agent metrics...
              </span>
            </div>
          </div>
        )}

        {/* No Data State */}
        {!loading && !error && !multiAgentData && (
          <div className="mb-6 p-8 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-xl shadow-lg">
            <div className="flex items-center justify-center space-x-3">
              <div className="p-2 bg-yellow-500 rounded-lg">
                <Server className="h-5 w-5 text-white" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-semibold text-yellow-800">
                  No Data Available
                </h3>
                <p className="text-yellow-700 mt-1">
                  Multi-agent metrics are not available at the moment.
                </p>
                <p className="text-yellow-600 text-sm mt-2">
                  This could be because the backend is starting up or no agents
                  are connected.
                </p>
                <button
                  onClick={fetchMultiAgentData}
                  disabled={loading}
                  className="mt-4 px-4 py-2 bg-yellow-500 text-white rounded-lg text-sm font-medium hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 mx-auto"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  />
                  <span>Try Again</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Available Agents Section */}
        {!loading && !error && availableAgents.length > 0 && (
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
        {!loading && !error && multiAgentData && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
            {/* Master System */}
            <SystemOverview
              metrics={multiAgentData.master}
              hostName="Master System"
              isOnline={!!multiAgentData.master}
            />

            {/* Agent Systems - Show first available agent */}
            {multiAgentData.agents && multiAgentData.agents.length > 0 && (
              <SystemOverview
                metrics={multiAgentData.agents[0]}
                hostName={`${multiAgentData.agents[0].host_id} System`}
                isOnline={!!multiAgentData.agents[0]}
              />
            )}
          </div>
        )}

        {/* Summary Metrics */}
        {!loading && !error && multiAgentData && multiAgentData.summary && (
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

        {/* Charts Section - Placeholder for now */}
        {!loading && !error && multiAgentData && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl p-8 border-2 border-blue-100 shadow-xl hover:shadow-2xl transition-all duration-300">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                    <Cpu className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-800">
                    Multi-Agent CPU Usage Over Time
                  </h3>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Real-time monitoring</p>
                  <p className="text-sm font-medium text-blue-600">Live data</p>
                </div>
              </div>
              <div className="h-64 bg-gray-50 rounded-xl flex items-center justify-center">
                <p className="text-gray-500">
                  Multi-agent charts coming soon...
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MultiAgentPerformanceMetrics;
