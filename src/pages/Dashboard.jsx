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

const Dashboard = () => {
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
      }, 10000); // Refresh every 10 seconds for better real-time updates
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
      // Handle new API response format: {data: [...], status: "ok", total: 1}
      let containersData = [];

      if (response && response.data) {
        // Check for both legacy format and new format
        if (Array.isArray(response.data)) {
          // Legacy format: response.data is directly an array
          containersData = response.data;
        } else if (response.data && Array.isArray(response.data.data)) {
          // New format: response.data.data is an array
          containersData = response.data.data;
        } else {
          // Fallback: set empty array to prevent runtime errors
          containersData = [];
        }
      }

      console.log('Received containers data:', containersData);
      console.log('First container details:', containersData[0]);
      if (containersData.length > 0) {
        console.log('Container status:', containersData[0]?.status);
        console.log('Container started_at:', containersData[0]?.started_at);
      }
      setContainers(containersData);

      // Calculate stats - always ensure containersData is array
      const running = containersData.filter(
        (c) => c && c.status && c.status.toLowerCase() === 'running'
      ).length;
      const stopped = containersData.filter(
        (c) => c && c.status && c.status.toLowerCase() === 'stopped'
      ).length;
      const totalCpu = containersData.reduce(
        (sum, c) => sum + (c?.cpu_percent || 0),
        0
      );
      const totalMemory = containersData.reduce(
        (sum, c) => sum + (c?.memory_mb || 0),
        0
      );

      // Calculate unique hosts
      const uniqueHosts = new Set(
        containersData.map((c) => c?.host_id || 'master')
      );
      const hosts = uniqueHosts.size;

      setPreviousStats(stats);
      setStats({
        total: containersData.length,
        running,
        stopped,
        totalCpu,
        totalMemory,
        hosts,
      });
      setError(null);
    } catch (err) {
      console.error('Error fetching containers:', err);
      setError('Failed to fetch containers');
      setBackendStatus('offline');
    } finally {
      setLoading(false);
    }
  };

  const fetchHosts = async () => {
    try {
      const response = await infrastructureAPI.getHosts();
      setHosts(response.data || []);
    } catch (err) {
      console.error('Error fetching hosts:', err);
      // Don't set error for hosts, as it's not critical
    }
  };

  const handleManualRefresh = () => {
    fetchContainers();
    fetchHosts();
    window.dispatchEvent(new CustomEvent('checkSystemStatus'));
  };

  const getChangeIndicator = (current, previous) => {
    if (!previous) return null;
    const change = current - previous;
    if (change > 0) {
      return (
        <div className="flex items-center text-green-600 text-xs">
          <TrendingUp className="h-3 w-3 mr-1" />+{change}
        </div>
      );
    } else if (change < 0) {
      return (
        <div className="flex items-center text-red-600 text-xs">
          <TrendingDown className="h-3 w-3 mr-1" />
          {change}
        </div>
      );
    }
    return null;
  };

  const getBackendStatusColor = () => {
    switch (backendStatus) {
      case 'online':
        return 'text-green-600';
      case 'offline':
        return 'text-red-600';
      default:
        return 'text-yellow-600';
    }
  };

  const getBackendStatusText = () => {
    switch (backendStatus) {
      case 'online':
        return 'Online';
      case 'offline':
        return 'Offline';
      default:
        return 'Checking...';
    }
  };

  // Listen for system status updates
  useEffect(() => {
    const handleStatusUpdate = (event) => {
      setBackendStatus(event.detail.status);
    };

    window.addEventListener('systemStatusUpdate', handleStatusUpdate);
    return () => {
      window.removeEventListener('systemStatusUpdate', handleStatusUpdate);
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Docker container management overview
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          {/* Backend Status */}
          <div
            className={`flex items-center text-sm font-medium ${getBackendStatusColor()}`}
          >
            <Activity className="h-4 w-4 mr-2" />
            {getBackendStatusText()}
          </div>

          {/* Manual Refresh */}
          <button
            onClick={handleManualRefresh}
            disabled={loading}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 sm:p-6">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-3" />
            <div>
              <h3 className="text-sm font-medium text-red-800">
                Connection Error
              </h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
              <p className="text-sm text-red-600 mt-2">
                Please check if the backend server is running.
              </p>
            </div>
          </div>
          <button
            onClick={handleManualRefresh}
            className="mt-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <MetricCard
          title="Total Containers"
          value={stats.total}
          icon={Server}
          color="blue"
          change={getChangeIndicator(stats.total, previousStats?.total)}
        />
        <MetricCard
          title="Running"
          value={stats.running}
          icon={Play}
          color="green"
          change={getChangeIndicator(stats.running, previousStats?.running)}
        />
        <MetricCard
          title="Stopped"
          value={stats.stopped}
          icon={Square}
          color="red"
          change={getChangeIndicator(stats.stopped, previousStats?.stopped)}
        />
        <MetricCard
          title="Hosts"
          value={stats.hosts}
          icon={Database}
          color="purple"
          change={getChangeIndicator(stats.hosts, previousStats?.hosts)}
        />
      </div>

      {/* Containers Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
              Containers
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {loading
                ? 'Loading containers...'
                : `${containers.length} containers found`}
            </p>
          </div>

          {!loading && containers.length > 0 && (
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                {stats.running} Running
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-gray-400 rounded-full mr-2"></div>
                {stats.stopped} Stopped
              </div>
            </div>
          )}
        </div>

        <ContainerList
          containers={containers}
          loading={loading}
        />
      </div>
    </div>
  );
};

export default Dashboard;
