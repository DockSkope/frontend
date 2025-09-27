import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Download,
  RefreshCw,
  Play,
  Square,
  Trash2,
  Settings,
} from 'lucide-react';
import { containerAPI } from '../services/api';
import ContainerList from '../components/ContainerList';

const Containers = () => {
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    host: '',
    sortBy: 'name',
    order: 'asc',
  });
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  useEffect(() => {
    fetchContainers();
    const interval = setInterval(fetchContainers, 15000); // Refresh every 15 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchContainers = async () => {
    try {
      if (isInitialLoad) setLoading(true);
      const response = await containerAPI.getContainers(filters);
      // Handle API response format: {data: null or [...], status: "ok", total: 0}
      let containersData = [];
      if (response && response.data) {
        if (Array.isArray(response.data)) {
          containersData = response.data;
        } else if (Array.isArray(response.data.data)) {
          containersData = response.data.data;
        } else {
          containersData = []; // Handle null or undefined data
        }
      }
      setContainers(containersData);
      setLastRefreshed(new Date());
    } catch (err) {
      setError('Failed to fetch containers');
      console.error('Error fetching containers:', err);
    } finally {
      if (isInitialLoad) {
        setLoading(false);
        setIsInitialLoad(false);
      }
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleExport = async () => {
    try {
      const response = await containerAPI.exportContainers();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'containers.json');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const containerArray = Array.isArray(containers) ? containers : [];
  const filteredContainers = containerArray.filter((container) => {
    const matchesSearch =
      container.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      container.image.toLowerCase().includes(filters.search.toLowerCase());

    // Use state field for status filtering, with fallback to status parsing
    let containerStatus = 'unknown';
    if (container.state) {
      containerStatus = container.state;
    } else if (container.status) {
      if (container.status.toLowerCase().includes('up')) {
        containerStatus = 'running';
      } else if (container.status.toLowerCase().includes('exited')) {
        containerStatus = 'exited';
      }
    }

    const matchesStatus = !filters.status || containerStatus === filters.status;
    const matchesHost = !filters.host || container.host_id === filters.host;

    return matchesSearch && matchesStatus && matchesHost;
  });

  const sortedContainers = [...filteredContainers].sort((a, b) => {
    let aVal, bVal;

    switch (filters.sortBy) {
      case 'cpu':
        aVal = a.cpu_percent || 0;
        bVal = b.cpu_percent || 0;
        break;
      case 'memory':
        aVal = a.memory_mb || 0;
        bVal = b.memory_mb || 0;
        break;
      case 'name':
      default:
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
        break;
    }

    if (filters.order === 'desc') {
      return aVal < bVal ? 1 : -1;
    }
    return aVal > bVal ? 1 : -1;
  });

  const uniqueHosts = [
    ...new Set(containerArray.map((c) => c.host_id || 'master')),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Containers</h1>
          <div className="flex items-center space-x-4">
            <p className="text-gray-600">
              Manage and monitor your Docker containers
            </p>
            {lastRefreshed && (
              <span className="text-xs text-gray-500">
                Last refreshed: {lastRefreshed.toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleExport}
            className="btn-secondary flex items-center"
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
          <button
            onClick={fetchContainers}
            className="btn-primary flex items-center"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card relative">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Filters</h3>
          <Filter className="h-5 w-5 text-gray-400" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search containers..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 relative z-10"
            >
              <option value="">All Status</option>
              <option value="running">Running</option>
              <option value="exited">Stopped</option>
              <option value="paused">Paused</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Host
            </label>
            <select
              value={filters.host}
              onChange={(e) => handleFilterChange('host', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 relative z-10"
            >
              <option value="">All Hosts</option>
              {uniqueHosts.map((host) => (
                <option
                  key={host}
                  value={host}
                >
                  {host}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sort By
            </label>
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 relative z-10"
            >
              <option value="name">Name</option>
              <option value="cpu">CPU Usage</option>
              <option value="memory">Memory Usage</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center space-x-4">
          <label className="flex items-center">
            <input
              type="radio"
              name="order"
              value="asc"
              checked={filters.order === 'asc'}
              onChange={(e) => handleFilterChange('order', e.target.value)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700">Ascending</span>
          </label>
          <label className="flex items-center">
            <input
              type="radio"
              name="order"
              value="desc"
              checked={filters.order === 'desc'}
              onChange={(e) => handleFilterChange('order', e.target.value)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700">Descending</span>
          </label>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-blue-50">
              <Settings className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">
                {containerArray.length}
              </p>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-green-50">
              <Play className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Running</p>
              <p className="text-2xl font-bold text-gray-900">
                {
                  containerArray.filter(
                    (c) =>
                      c.state === 'running' ||
                      (c.status && c.status.toLowerCase().includes('up'))
                  ).length
                }
              </p>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-red-50">
              <Square className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Stopped</p>
              <p className="text-2xl font-bold text-gray-900">
                {
                  containerArray.filter(
                    (c) =>
                      c.state === 'exited' ||
                      c.state === 'stopped' ||
                      (c.status && c.status.toLowerCase().includes('exited'))
                  ).length
                }
              </p>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-yellow-50">
              <RefreshCw className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Hosts</p>
              <p className="text-2xl font-bold text-gray-900">
                {uniqueHosts.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Container List */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            Containers ({sortedContainers.length})
          </h3>
          {loading && (
            <div className="flex items-center text-sm text-gray-500">
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Refreshing...
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <ContainerList
          containers={sortedContainers}
          loading={loading}
        />
      </div>
    </div>
  );
};

export default Containers;
