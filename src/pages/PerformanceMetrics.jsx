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
} from 'lucide-react';
import { systemAPI } from '../services/api';
import SystemMetricsChart from '../components/SystemMetricsChart';

const PerformanceMetrics = () => {
  const [masterMetrics, setMasterMetrics] = useState(null);
  const [agentMetrics, setAgentMetrics] = useState(null);
  const [masterHistory, setMasterHistory] = useState([]);
  const [agentHistory, setAgentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedHost, setSelectedHost] = useState('master');
  const [timeRange, setTimeRange] = useState('1h');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchMetrics = useCallback(async () => {
    try {
      setError(null);

      // Fetch current metrics
      const [masterCurrent, agentCurrent] = await Promise.all([
        systemAPI.getSystemMetrics('master').catch((err) => {
          console.error('Master metrics error:', err);
          throw new Error('Backend server is not available');
        }),
        systemAPI.getSystemMetrics('agent').catch(() => null), // Agent might not be available
      ]);

      console.log('Master metrics response:', masterCurrent);
      console.log('Agent metrics response:', agentCurrent);

      setMasterMetrics(masterCurrent?.data || masterCurrent);
      setAgentMetrics(agentCurrent?.data || agentCurrent);

      // Fetch historical data
      const [masterHist, agentHist] = await Promise.all([
        systemAPI.getSystemMetricsHistory('master', timeRange).catch((err) => {
          console.error('Master history error:', err);
          throw new Error('Backend server is not available');
        }),
        systemAPI
          .getSystemMetricsHistory('agent', timeRange)
          .catch(() => ({ data: { metrics: [] } })),
      ]);

      console.log('Master history response:', masterHist);
      console.log('Agent history response:', agentHist);

      setMasterHistory(masterHist?.data?.metrics || masterHist?.metrics || []);
      setAgentHistory(agentHist?.data?.metrics || agentHist?.metrics || []);
    } catch (err) {
      console.error('Error fetching metrics:', err);
      setError(err.message || 'Failed to fetch system metrics');
      // Set default values when backend is down
      setMasterMetrics(null);
      setAgentMetrics(null);
      setMasterHistory([]);
      setAgentHistory([]);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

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

  const getStatusBgColor = (percent) => {
    if (percent < 50) return 'bg-green-100';
    if (percent < 80) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const MetricCard = ({
    title,
    value,
    icon: Icon,
    color,
    subtitle,
    className = '',
  }) => (
    <div
      className={`bg-white rounded-lg border border-gray-200 p-4 sm:p-6 ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-600 truncate">{title}</p>
          <p className={`text-2xl sm:text-3xl font-bold ${color} mt-1`}>
            {value}
          </p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div
          className={`p-2 sm:p-3 rounded-lg ${color
            .replace('text-', 'bg-')
            .replace('-600', '-100')} ml-3 flex-shrink-0`}
        >
          <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${color}`} />
        </div>
      </div>
    </div>
  );

  const SystemOverview = ({ title, metrics, icon: Icon }) => {
    if (!metrics) return null;

    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
        <div className="flex items-center mb-4">
          <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 mr-2 sm:mr-3" />
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900">
            {title}
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <MetricCard
            title="CPU Usage"
            value={formatPercent(metrics.cpu?.usage_percent || 0)}
            icon={Cpu}
            color={getStatusColor(metrics.cpu?.usage_percent || 0)}
            subtitle={`${metrics.cpu?.core_count || 0} cores`}
            className="col-span-2 sm:col-span-1"
          />

          <MetricCard
            title="Memory Usage"
            value={formatPercent(metrics.memory?.usage_percent || 0)}
            icon={Database}
            color={getStatusColor(metrics.memory?.usage_percent || 0)}
            subtitle={formatBytes(metrics.memory?.used || 0)}
            className="col-span-2 sm:col-span-1"
          />

          <MetricCard
            title="Disk Usage"
            value={formatPercent(metrics.disk?.usage_percent || 0)}
            icon={HardDrive}
            color={getStatusColor(metrics.disk?.usage_percent || 0)}
            subtitle={formatBytes(metrics.disk?.used || 0)}
            className="col-span-2 sm:col-span-1"
          />

          <MetricCard
            title="Network I/O"
            value={formatBytes(metrics.network?.bytes_sent || 0)}
            icon={Network}
            color="text-blue-600"
            subtitle={`${metrics.network?.packets_sent || 0} packets`}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Performance Metrics
            </h1>
            <p className="text-gray-600 mt-1">
              Real-time system performance monitoring
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-16"></div>
                </div>
                <div className="w-10 h-10 bg-gray-200 rounded-lg ml-3"></div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 animate-pulse"
            >
              <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
              <div className="grid grid-cols-2 gap-4">
                {[...Array(4)].map((_, j) => (
                  <div
                    key={j}
                    className="h-20 bg-gray-200 rounded"
                  ></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Performance Metrics
            </h1>
            <p className="text-gray-600 mt-1">
              Real-time system performance monitoring
            </p>
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4 sm:p-6">
          <div className="flex items-center">
            <Activity className="h-5 w-5 text-red-400 mr-3" />
            <div>
              <h3 className="text-sm font-medium text-red-800">
                Backend Connection Error
              </h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
              <p className="text-sm text-red-600 mt-2">
                Please ensure the backend server is running and try again.
              </p>
            </div>
          </div>
          <button
            onClick={fetchMetrics}
            className="mt-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const hasData = masterMetrics || agentMetrics;
  const hasHistory = masterHistory.length > 0 || agentHistory.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Performance Metrics
          </h1>
          <p className="text-gray-600 mt-1">
            Real-time system performance monitoring
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          {/* Time Range Selector */}
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="1h">Last Hour</option>
            <option value="6h">Last 6 Hours</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
          </select>

          {/* Auto Refresh Toggle */}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              autoRefresh
                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <div className="flex items-center">
              <RefreshCw
                className={`h-4 w-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`}
              />
              Auto Refresh
            </div>
          </button>

          {/* Manual Refresh */}
          <button
            onClick={fetchMetrics}
            className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {!hasData ? (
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
      ) : (
        <>
          {/* System Overview Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SystemOverview
              title="Master System"
              metrics={masterMetrics}
              icon={Server}
            />
            <SystemOverview
              title="Agent System"
              metrics={agentMetrics}
              icon={Box}
            />
          </div>

          {/* Performance Charts */}
          {hasHistory && (
            <div className="space-y-6">
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900">
                Performance Trends
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    CPU Usage
                  </h3>
                  <SystemMetricsChart
                    data={{
                      master: masterHistory,
                      agent: agentHistory,
                    }}
                    metric="cpu"
                    height={300}
                  />
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Memory Usage
                  </h3>
                  <SystemMetricsChart
                    data={{
                      master: masterHistory,
                      agent: agentHistory,
                    }}
                    metric="memory"
                    height={300}
                  />
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Disk Usage
                  </h3>
                  <SystemMetricsChart
                    data={{
                      master: masterHistory,
                      agent: agentHistory,
                    }}
                    metric="disk"
                    height={300}
                  />
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Network I/O
                  </h3>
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
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PerformanceMetrics;
