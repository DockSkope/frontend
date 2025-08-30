import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  HardDrive,
  Server,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Database,
  Play,
  Square,
  RefreshCw,
  User,
  Shield,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { containerAPI } from '../services/api';
import { infrastructureAPI } from '../services/api';
import MetricCard from '../components/MetricCard';
import ContainerList from '../components/ContainerList';
import MetricsChart from '../components/MetricsChart';
import EnhancedChart from '../components/EnhancedChart';
import ActivityLog from '../components/ActivityLog';

const Dashboard = () => {
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chartType, setChartType] = useState('bar');
  const [stats, setStats] = useState({
    total: 0,
    running: 0,
    stopped: 0,
    totalCpu: 0,
    totalMemory: 0,
    hosts: 0,
  });
  const [previousStats, setPreviousStats] = useState(null);
  const [hosts, setHosts] = useState([]);
  const [backendStatus, setBackendStatus] = useState('checking');

  useEffect(() => {
    fetchContainers();
    fetchHosts();
    // Trigger immediate system status check when dashboard loads
    window.dispatchEvent(new CustomEvent('checkSystemStatus'));

    // Only set up interval if we have data or no error
    let interval;
    if (!error) {
      interval = setInterval(() => {
        // Only refresh if we have existing data (lazy loading)
        if (containers.length > 0) {
          fetchContainers();
          fetchHosts();
        }
      }, 30000); // Refresh every 30 seconds instead of 10
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [error, containers.length]);

  const fetchContainers = async () => {
    try {
      // Only show loading on first load or manual refresh
      if (containers.length === 0) {
        setLoading(true);
      }
      const response = await containerAPI.getContainers();
      const containersData = response.data || [];
      setContainers(containersData);

      // Calculate stats
      const running = containersData.filter(
        (c) => c.status === 'running'
      ).length;
      const stopped = containersData.filter(
        (c) => c.status === 'stopped'
      ).length;
      const totalCpu = containersData.reduce(
        (sum, c) => sum + (c.cpu_percent || 0),
        0
      );
      const totalMemory = containersData.reduce(
        (sum, c) => sum + (c.memory_mb || 0),
        0
      );

      // Calculate unique hosts
      const uniqueHosts = new Set(
        containersData.map((c) => c.host_id || 'master')
      );
      const hosts = uniqueHosts.size;

      setPreviousStats(stats);
      setStats({
        total: containersData.length,
        running,
        stopped,
        totalCpu: totalCpu * 100, // Convert to percentage
        totalMemory,
        hosts,
      });
      setError(null); // Clear any previous errors
      setBackendStatus('connected');
    } catch (error) {
      console.error('Error fetching containers:', error);
      setBackendStatus('disconnected');
      // Don't set error immediately, let the UI show with cached data
      if (containers.length === 0) {
        setError(
          'Unable to connect to DockSkope master server. Please check if the server is running.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchHosts = async () => {
    try {
      const response = await infrastructureAPI.getHosts();
      const hostsData = response.data || [];
      setHosts(hostsData);
    } catch (error) {
      console.error('Error fetching hosts:', error);
      // Don't set error for hosts as it's not critical
    }
  };

  const getCpuTrend = () => {
    if (!previousStats) return 'neutral';
    return stats.totalCpu > previousStats.totalCpu
      ? 'up'
      : stats.totalCpu < previousStats.totalCpu
      ? 'down'
      : 'neutral';
  };

  const getMemoryTrend = () => {
    if (!previousStats) return 'neutral';
    return stats.totalMemory > previousStats.totalMemory
      ? 'up'
      : stats.totalMemory < previousStats.totalMemory
      ? 'down'
      : 'neutral';
  };

  // Don't return early on error, show error banner instead

  return (
    <div className="container mx-auto px-4 py-4 sm:py-8">
      {/* Error Banner */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-3" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-red-800">
                Connection Error
              </h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
            <button
              onClick={() => {
                setError(null);
                fetchContainers();
                // Also trigger a system status check
                window.dispatchEvent(new CustomEvent('checkSystemStatus'));
              }}
              className="ml-4 text-sm text-red-600 hover:text-red-800 font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <div className="mb-6 sm:mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Dashboard
            </h1>
            <div className="flex items-center space-x-4">
              <p className="text-sm sm:text-base text-gray-600 mt-2">
                Overview of your Docker containers and system metrics
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {/* Connection Status */}
            <div className="flex items-center space-x-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  backendStatus === 'connected'
                    ? 'bg-green-500'
                    : backendStatus === 'disconnected'
                    ? 'bg-red-500'
                    : 'bg-yellow-500'
                }`}
              ></div>
              <span className="text-sm text-gray-600">
                {backendStatus === 'connected'
                  ? 'Connected'
                  : backendStatus === 'disconnected'
                  ? 'Disconnected'
                  : 'Checking...'}
              </span>
            </div>

            <button
              onClick={() => {
                setLoading(true);
                fetchContainers();
                fetchHosts();
              }}
              disabled={loading}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <MetricCard
          title="Total Containers"
          value={error ? '--' : stats.total}
          icon={Server}
          color="blue"
        />
        <MetricCard
          title="Running Containers"
          value={error ? '--' : stats.running}
          icon={Play}
          color="green"
        />
        <MetricCard
          title="CPU Usage"
          value={error ? '--' : `${stats.totalCpu.toFixed(2)}%`}
          icon={Cpu}
          color="orange"
          change={
            error
              ? ''
              : getCpuTrend() === 'up'
              ? '+'
              : getCpuTrend() === 'down'
              ? '-'
              : ''
          }
          changeType={
            error
              ? 'neutral'
              : getCpuTrend() === 'up'
              ? 'positive'
              : getCpuTrend() === 'down'
              ? 'negative'
              : 'neutral'
          }
        />
        <MetricCard
          title="Memory Usage"
          value={error ? '--' : `${stats.totalMemory.toFixed(1)} MB`}
          icon={HardDrive}
          color="purple"
          change={
            error
              ? ''
              : getMemoryTrend() === 'up'
              ? '+'
              : getMemoryTrend() === 'down'
              ? '-'
              : ''
          }
          changeType={
            error
              ? 'neutral'
              : getMemoryTrend() === 'up'
              ? 'positive'
              : getMemoryTrend() === 'down'
              ? 'negative'
              : 'neutral'
          }
        />
        <MetricCard
          title="Active Hosts"
          value={error ? '--' : stats.hosts}
          icon={Database}
          color="indigo"
          subtitle={
            error
              ? 'Server offline'
              : hosts.length > 0
              ? `${hosts.filter((h) => h.status === 'online').length} online`
              : ''
          }
        />
      </div>

      {/* Top Row: Graph Only */}
      <div className="mb-6 sm:mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
            System Metrics
          </h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setChartType('bar')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                chartType === 'bar'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Bar Chart
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                chartType === 'line'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Line Chart
            </button>
          </div>
        </div>
        <EnhancedChart
          data={containers}
          title="Resource Usage"
          height={300}
          type={chartType}
        />
      </div>

      {/* Bottom Row: Containers - Full width, no scroll */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 sm:p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
              Containers
            </h2>
            <button
              onClick={fetchContainers}
              disabled={loading}
              className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-800 disabled:opacity-50 rounded-md hover:bg-gray-100"
            >
              <RefreshCw
                className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12">
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="text-gray-600">Loading containers...</span>
              </div>
            </div>
          ) : containers.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto h-20 w-20 text-gray-300 mb-4">
                <Server className="h-20 w-20" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {error ? 'Server Connection Issue' : 'Welcome to DockSkope!'}
              </h3>
              <p className="text-gray-600 mb-4 max-w-md mx-auto">
                {error
                  ? 'Unable to connect to the DockSkope master server. Please check if the server is running and try again.'
                  : 'No containers are currently running. Start some containers to begin monitoring your Docker environment.'}
              </p>
              {!error && (
                <div className="space-y-2 text-sm text-gray-500">
                  <p>
                    💡 Try running:{' '}
                    <code className="bg-gray-100 px-2 py-1 rounded">
                      docker run nginx
                    </code>
                  </p>
                  <p>Or check if Docker is running on your system</p>
                </div>
              )}
            </div>
          ) : (
            <ContainerList
              containers={containers}
              loading={loading}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
