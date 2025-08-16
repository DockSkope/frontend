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
import ActivityLog from '../components/ActivityLog';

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

  useEffect(() => {
    fetchContainers();
    fetchHosts();
    const interval = setInterval(() => {
      // Avoid setting loading to true during background refresh
      fetchContainers();
      fetchHosts();
    }, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchContainers = async () => {
    try {
      // Only show loading spinner on first load
      if (loading === true && containers.length === 0) {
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
    } catch (error) {
      console.error('Error fetching containers:', error);
      setError('Failed to load containers');
    } finally {
      if (containers.length === 0) setLoading(false);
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

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-4 sm:py-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Dashboard
        </h1>
        <div className="flex items-center space-x-4">
          <p className="text-sm sm:text-base text-gray-600 mt-2">
            Overview of your Docker containers and system metrics
          </p>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <MetricCard
          title="Total Containers"
          value={stats.total}
          icon={Server}
          color="blue"
        />
        <MetricCard
          title="Running Containers"
          value={stats.running}
          icon={Play}
          color="green"
        />
        <MetricCard
          title="CPU Usage"
          value={`${stats.totalCpu.toFixed(2)}%`}
          icon={Cpu}
          color="orange"
          change={
            getCpuTrend() === 'up' ? '+' : getCpuTrend() === 'down' ? '-' : ''
          }
          changeType={
            getCpuTrend() === 'up'
              ? 'positive'
              : getCpuTrend() === 'down'
              ? 'negative'
              : 'neutral'
          }
        />
        <MetricCard
          title="Memory Usage"
          value={`${stats.totalMemory.toFixed(1)} MB`}
          icon={HardDrive}
          color="purple"
          change={
            getMemoryTrend() === 'up'
              ? '+'
              : getMemoryTrend() === 'down'
              ? '-'
              : ''
          }
          changeType={
            getMemoryTrend() === 'up'
              ? 'positive'
              : getMemoryTrend() === 'down'
              ? 'negative'
              : 'neutral'
          }
        />
        <MetricCard
          title="Active Hosts"
          value={stats.hosts}
          icon={Database}
          color="indigo"
          subtitle={
            hosts.length > 0
              ? `${hosts.filter((h) => h.status === 'online').length} online`
              : ''
          }
        />
      </div>

      {/* Top Row: Graph Only */}
      <div className="mb-6 sm:mb-8">
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 sm:p-6 border-b border-gray-200">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
              System Metrics
            </h2>
          </div>
          <div className="p-4 sm:p-6">
            <MetricsChart containers={containers} />
          </div>
        </div>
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
          {containers.length === 0 && !loading ? (
            <div className="text-center py-12">
              <div className="mx-auto h-20 w-20 text-gray-300 mb-4">
                <Server className="h-20 w-20" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Welcome to DockScope!
              </h3>
              <p className="text-gray-600 mb-4 max-w-md mx-auto">
                No containers are currently running. Start some containers to
                begin monitoring your Docker environment.
              </p>
              <div className="space-y-2 text-sm text-gray-500">
                <p>
                  💡 Try running:{' '}
                  <code className="bg-gray-100 px-2 py-1 rounded">
                    docker run nginx
                  </code>
                </p>
                <p>Or check if Docker is running on your system</p>
              </div>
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
