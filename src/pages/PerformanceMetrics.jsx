import React, { useState, useEffect, useCallback } from 'react';
import { 
  Cpu, 
  Memory, 
  HardDrive, 
  Network, 
  RefreshCw, 
  Clock,
  Server,
  Activity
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
        systemAPI.getSystemMetrics('master'),
        systemAPI.getSystemMetrics('agent').catch(() => null) // Agent might not be available
      ]);

      setMasterMetrics(masterCurrent);
      setAgentMetrics(agentCurrent);

      // Fetch historical data
      const [masterHist, agentHist] = await Promise.all([
        systemAPI.getSystemMetricsHistory('master', timeRange),
        systemAPI.getSystemMetricsHistory('agent', timeRange).catch(() => ({ metrics: [] }))
      ]);

      setMasterHistory(masterHist.metrics || []);
      setAgentHistory(agentHist.metrics || []);

    } catch (err) {
      console.error('Error fetching metrics:', err);
      setError('Failed to fetch system metrics');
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

  const MetricCard = ({ title, value, subtitle, icon: Icon, color = 'blue' }) => (
    <div className="bg-white rounded-lg p-6 border border-gray-200 hover:border-blue-300 transition-all duration-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className={`text-2xl font-bold text-${color}-600 mt-1`}>{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-full bg-${color}-100`}>
          <Icon className={`h-6 w-6 text-${color}-600`} />
        </div>
      </div>
    </div>
  );

  const SystemOverview = ({ metrics, hostName, isOnline = true }) => {
    if (!metrics) {
      return (
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <div className="flex items-center space-x-3 mb-4">
            <Server className="h-5 w-5 text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-700">{hostName}</h3>
            <div className="w-2 h-2 rounded-full bg-red-500"></div>
            <span className="text-sm text-gray-500">Offline</span>
          </div>
          <p className="text-gray-500">System metrics unavailable</p>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <div className="flex items-center space-x-3 mb-6">
          <Server className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-700">{hostName}</h3>
          <div className="w-2 h-2 rounded-full bg-green-500"></div>
          <span className="text-sm text-gray-500">Online</span>
        </div>
        
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="CPU Usage"
            value={formatPercent(metrics.cpu?.usage_percent || 0)}
            subtitle={`${metrics.cpu?.core_count || 0} cores`}
            icon={Cpu}
            color={getStatusColor(metrics.cpu?.usage_percent || 0).includes('green') ? 'green' : 
                   getStatusColor(metrics.cpu?.usage_percent || 0).includes('yellow') ? 'yellow' : 'red'}
          />
          
          <MetricCard
            title="Memory Usage"
            value={formatPercent(metrics.memory?.usage_percent || 0)}
            subtitle={formatBytes(metrics.memory?.used || 0)}
            icon={Memory}
            color={getStatusColor(metrics.memory?.usage_percent || 0).includes('green') ? 'green' : 
                   getStatusColor(metrics.memory?.usage_percent || 0).includes('yellow') ? 'yellow' : 'red'}
          />
          
          <MetricCard
            title="Disk Usage"
            value={formatPercent(metrics.disk?.usage_percent || 0)}
            subtitle={formatBytes(metrics.disk?.used || 0)}
            icon={HardDrive}
            color={getStatusColor(metrics.disk?.usage_percent || 0).includes('green') ? 'green' : 
                   getStatusColor(metrics.disk?.usage_percent || 0).includes('yellow') ? 'yellow' : 'red'}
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

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-3 mb-6">
          <Activity className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-800">Performance Metrics</h1>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white rounded-lg p-6 border border-gray-200 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="h-20 bg-gray-200 rounded"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Activity className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-800">Performance Metrics</h1>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Time Range Selector */}
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="30m">Last 30 minutes</option>
            <option value="1h">Last hour</option>
            <option value="6h">Last 6 hours</option>
            <option value="24h">Last 24 hours</option>
          </select>
          
          {/* Auto Refresh Toggle */}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              autoRefresh 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <RefreshCw className={`h-4 w-4 inline mr-1 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto Refresh
          </button>
          
          {/* Manual Refresh */}
          <button
            onClick={fetchMetrics}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* System Overview Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <SystemOverview 
          metrics={masterMetrics} 
          hostName="Master System" 
          isOnline={true}
        />
        <SystemOverview 
          metrics={agentMetrics} 
          hostName="Agent System" 
          isOnline={!!agentMetrics}
        />
      </div>

      {/* Charts Section */}
      <div className="space-y-6">
        {/* CPU Usage Chart */}
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
            <Cpu className="h-5 w-5 text-blue-600 mr-2" />
            CPU Usage Over Time
          </h3>
          <SystemMetricsChart
            data={{
              master: masterHistory,
              agent: agentHistory
            }}
            metric="cpu"
            height={300}
          />
        </div>

        {/* Memory Usage Chart */}
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
            <Memory className="h-5 w-5 text-green-600 mr-2" />
            Memory Usage Over Time
          </h3>
          <SystemMetricsChart
            data={{
              master: masterHistory,
              agent: agentHistory
            }}
            metric="memory"
            height={300}
          />
        </div>

        {/* Disk Usage Chart */}
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
            <HardDrive className="h-5 w-5 text-purple-600 mr-2" />
            Disk Usage Over Time
          </h3>
          <SystemMetricsChart
            data={{
              master: masterHistory,
              agent: agentHistory
            }}
            metric="disk"
            height={300}
          />
        </div>

        {/* Network Traffic Chart */}
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
            <Network className="h-5 w-5 text-orange-600 mr-2" />
            Network Traffic Over Time
          </h3>
          <SystemMetricsChart
            data={{
              master: masterHistory,
              agent: agentHistory
            }}
            metric="network"
            height={300}
          />
        </div>
      </div>
    </div>
  );
};

export default PerformanceMetrics; 