import React, { useState, useEffect } from 'react';
import { Terminal, Trash2, Clock, Server, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { containerAPI } from '../services/api';
import ContainerActions from './ContainerActions';

const ContainerList = ({ containers, loading }) => {
  const [selectedContainer, setSelectedContainer] = useState(null);
  const [loadingStates, setLoadingStates] = useState({});
  const [containerMetrics, setContainerMetrics] = useState({});
  const navigate = useNavigate();

  // Fetch metrics for running containers
  useEffect(() => {
    const fetchMetrics = async () => {
      const runningContainers = containers.filter(
        (c) =>
          c.state === 'running' ||
          (c.status && c.status.toLowerCase().includes('up'))
      );

      for (const container of runningContainers) {
        try {
          const metrics = await containerAPI.getContainerMetrics(
            container.id,
            container.host_id
          );
          setContainerMetrics((prev) => ({
            ...prev,
            [container.id]: metrics.data || metrics,
          }));
        } catch (error) {
          console.error(
            `Failed to fetch metrics for ${container.name}:`,
            error
          );
        }
      }
    };

    if (containers.length > 0) {
      fetchMetrics();
      // Refresh metrics every 30 seconds
      const interval = setInterval(fetchMetrics, 30000);
      return () => clearInterval(interval);
    }
  }, [containers]);

  const getStatusColor = (status) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'running':
        return 'bg-green-500';
      case 'stopped':
      case 'exited':
        return 'bg-gray-400';
      case 'paused':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-400';
    }
  };

  const getStatusText = (status) => {
    if (!status) return 'Unknown';

    // Handle different status formats
    const statusLower = status.toLowerCase();
    if (statusLower === 'running') return 'Running';
    if (statusLower === 'stopped') return 'Stopped';
    if (statusLower === 'paused') return 'Paused';
    if (statusLower === 'created') return 'Created';
    if (statusLower === 'exited') return 'Stopped';

    // Handle Docker's "Up X time" format
    if (statusLower.includes('up')) return 'Running';

    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getContainerStatus = (container) => {
    // Use the state field first, then fall back to status parsing
    if (container.state) {
      return getStatusText(container.state);
    }

    // Check if we have metrics data for this container
    if (containerMetrics[container.id]) {
      return 'Running';
    }

    // Fall back to container status
    return getStatusText(container.status);
  };

  const formatUptime = (startedAt, finishedAt, status, state) => {
    // Handle Docker's status format for stopped containers
    if (status && status.toLowerCase().includes('exited')) {
      // Extract time from status like "Exited (0) 24 hours ago"
      const timeMatch = status.match(/(\d+)\s+(hours?|days?|minutes?)\s+ago/);
      if (timeMatch) {
        const amount = parseInt(timeMatch[1]);
        const unit = timeMatch[2];
        if (unit.includes('day')) return `${amount}d ago`;
        if (unit.includes('hour')) return `${amount}h ago`;
        if (unit.includes('minute')) return `${amount}m ago`;
      }
      return 'Stopped';
    }

    if (!startedAt) return 'Unknown';

    // Handle running containers
    if (state === 'running' || (status && status.toLowerCase().includes('up'))) {
      const startTime = new Date(startedAt);
      const now = new Date();
      const diff = now - startTime;

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) return `${days}d ${hours}h`;
      if (hours > 0) return `${hours}h ${minutes}m`;
      return `${minutes}m`;
    } else if (finishedAt) {
      const finishTime = new Date(finishedAt);
      const now = new Date();
      const diff = now - finishTime;

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) return `${days}d ago`;
      if (hours > 0) return `${hours}h ago`;
      return `${minutes}m ago`;
    }

    return 'Unknown';
  };

  const getHostStatus = (hostId) => {
    if (!hostId || hostId === 'master') {
      return {
        status: 'local',
        color: 'bg-green-100 text-green-800',
        text: 'Local',
      };
    }
    return {
      status: 'remote',
      color: 'bg-blue-100 text-blue-800',
      text: 'Remote',
    };
  };

  // Handle container logs
  const handleLogs = async (containerId, containerName) => {
    setLoadingStates((prev) => ({ ...prev, [`logs-${containerId}`]: true }));

    try {
      // Redirect to the logs page with the container ID
      navigate(`/logs?id=${containerId}`);
    } catch (error) {
      console.error('Error navigating to logs:', error);
      alert('Error navigating to logs page');
    } finally {
      setLoadingStates((prev) => ({ ...prev, [`logs-${containerId}`]: false }));
    }
  };

  // Handle container shell
  const handleShell = async (containerId, containerName) => {
    setLoadingStates((prev) => ({ ...prev, [`shell-${containerId}`]: true }));

    try {
      // Redirect to the shell page with the container ID
      navigate(`/shell?id=${containerId}`);
    } catch (error) {
      console.error('Error navigating to shell:', error);
      alert('Error navigating to shell page');
    } finally {
      setLoadingStates((prev) => ({
        ...prev,
        [`shell-${containerId}`]: false,
      }));
    }
  };

  // Handle container stop
  const handleStop = async (containerId, containerName) => {
    setLoadingStates((prev) => ({ ...prev, [`stop-${containerId}`]: true }));

    try {
      const response = await fetch(
        `http://localhost:9448/containers/${containerId}/stop`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        alert(`Container "${containerName}" stopped successfully`);
        // Refresh the page or trigger a re-fetch
        window.location.reload();
      } else {
        const error = await response.text();
        alert(`Failed to stop container: ${error}`);
      }
    } catch (error) {
      console.error('Error stopping container:', error);
      alert('Error stopping container');
    } finally {
      setLoadingStates((prev) => ({
        ...prev,
        [`stop-${containerId}`]: false,
      }));
    }
  };

  // Handle container start
  const handleStart = async (containerId, containerName) => {
    setLoadingStates((prev) => ({ ...prev, [`start-${containerId}`]: true }));

    try {
      const response = await fetch(
        `http://localhost:9448/containers/${containerId}/start`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        alert(`Container "${containerName}" started successfully`);
        // Refresh the page or trigger a re-fetch
        window.location.reload();
      } else {
        const error = await response.text();
        alert(`Failed to start container: ${error}`);
      }
    } catch (error) {
      console.error('Error starting container:', error);
      alert('Error starting container');
    } finally {
      setLoadingStates((prev) => ({
        ...prev,
        [`start-${containerId}`]: false,
      }));
    }
  };

  // Handle container remove
  const handleRemove = async (containerId, containerName) => {
    if (
      !confirm(`Are you sure you want to remove container "${containerName}"?`)
    ) {
      return;
    }

    setLoadingStates((prev) => ({ ...prev, [`remove-${containerId}`]: true }));

    try {
      const response = await fetch(
        `http://localhost:9448/containers/${containerId}/remove`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        alert(`Container "${containerName}" removed successfully`);
        // Refresh the page or trigger a re-fetch
        window.location.reload();
      } else {
        const error = await response.text();
        alert(`Failed to remove container: ${error}`);
      }
    } catch (error) {
      console.error('Error removing container:', error);
      alert('Error removing container');
    } finally {
      setLoadingStates((prev) => ({
        ...prev,
        [`remove-${containerId}`]: false,
      }));
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(4)].map((_, index) => (
          <div
            key={index}
            className="bg-white border border-gray-200 rounded-lg p-3 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 animate-pulse"
          >
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-5 bg-gray-200 rounded w-32 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-80"></div>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <div className="h-8 bg-gray-200 rounded w-16"></div>
              <div className="h-8 bg-gray-200 rounded w-16"></div>
              <div className="h-8 bg-gray-200 rounded w-16"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!containers || containers.length === 0) {
    return (
      <div className="text-center py-8 sm:py-12 px-4">
        <div className="mb-4 flex justify-center">
          <Activity className="h-16 w-16 sm:h-24 sm:w-24 text-gray-400" />
        </div>
        <h3 className="mb-2 text-lg sm:text-xl font-semibold">
          No containers found
        </h3>
        <p className="mb-4 max-w-md mx-auto text-sm sm:text-base text-gray-600">
          {loading
            ? 'Loading containers...'
            : 'No Docker containers are currently running or available. Start some containers to see them here.'}
        </p>
        {!loading && (
          <div className="text-sm">
            <p className="mb-2">
              💡 Try running:{' '}
              <code className="px-2 py-1 rounded bg-gray-100 text-sm">
                docker run nginx
              </code>
            </p>
            <p className="text-gray-500">
              Or check if Docker is running on your system
            </p>
          </div>
        )}
      </div>
    );
  }

  // Ensure containers is always an array
  const containerArray = Array.isArray(containers) ? containers : [];

  return (
    <div className="space-y-3">
      {containerArray.map((container) => (
        <div
          key={container.id}
          className="bg-white border border-gray-200 rounded-lg p-3 sm:p-5 hover:border-blue-500 hover:shadow-md transition-all duration-200"
        >
          {/* Mobile Layout */}
          <div className="block sm:hidden">
            {/* Header with status and name */}
            <div className="flex items-center gap-3 mb-3">
              <div
                className={`w-3 h-3 rounded-full ${getStatusColor(
                  container.status
                )} ${container.status === 'running' ? 'animate-pulse' : ''}`}
              ></div>
              <div className="font-semibold text-gray-800 text-base truncate flex-1">
                {container.name}
              </div>
            </div>

            {/* Container details - stacked for mobile */}
            <div className="space-y-2 mb-4">
              <div className="text-sm text-gray-600">
                <span className="font-medium text-gray-700">Image:</span>
                <span className="text-blue-600 font-mono ml-2 break-all">
                  {container.image}
                </span>
              </div>

              <div className="text-sm text-gray-600">
                <span className="font-medium text-gray-700">Port:</span>
                <span className="text-purple-600 font-mono ml-2">
                  {container.ports
                    ? Array.isArray(container.ports)
                      ? container.ports[0].split('/')[0]
                      : container.ports.split('/')[0]
                    : 'No ports'}
                </span>
              </div>

              <div className="text-sm text-gray-600">
                <span className="font-medium text-gray-700">Host:</span>
                <span className="text-green-600 font-medium ml-2">
                  {container.host_id || 'master'}
                </span>
              </div>

              <div className="text-sm text-gray-600">
                <span className="font-medium text-gray-700">CPU:</span>
                <span className="text-orange-600 font-mono ml-2">
                  {containerMetrics[container.id]?.cpu_percent !== undefined
                    ? containerMetrics[container.id].cpu_percent.toFixed(1) +
                      '%'
                    : '0.0%'}
                </span>
              </div>

              <div className="text-sm text-gray-600">
                <span className="font-medium text-gray-700">Memory:</span>
                <span className="text-red-600 font-mono ml-2">
                  {containerMetrics[container.id]?.memory_mb !== undefined
                    ? containerMetrics[container.id].memory_mb.toFixed(1) +
                      ' MB'
                    : '0.0 MB'}
                </span>
              </div>

              <div className="text-sm text-gray-600">
                <span className="font-medium text-gray-700">
                  {getContainerStatus(container) === 'Running'
                    ? 'Uptime'
                    : 'Stopped'}
                  :
                </span>
                <span className="text-indigo-600 font-medium ml-2">
                  {containerMetrics[container.id]?.uptime ||
                    formatUptime(
                      container.started_at,
                      container.finished_at,
                      container.status,
                      container.state
                    )}
                </span>
              </div>
            </div>

            {/* Action buttons - stacked for mobile */}
            <div className="flex flex-wrap gap-2">
              <button
                className="flex-1 px-3 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-blue-500 hover:text-blue-500 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => handleLogs(container.id, container.name)}
                disabled={loadingStates[`logs-${container.id}`]}
              >
                {loadingStates[`logs-${container.id}`] ? '...' : 'Logs'}
              </button>

              <button
                className="flex-1 px-3 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-blue-500 hover:text-blue-500 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => handleShell(container.id, container.name)}
                disabled={loadingStates[`shell-${container.id}`]}
              >
                {loadingStates[`shell-${container.id}`] ? '...' : 'Shell'}
              </button>

              {container.status === 'running' ? (
                <button
                  className="flex-1 px-3 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-red-500 hover:text-red-500 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleStop(container.id, container.name)}
                  disabled={loadingStates[`stop-${container.id}`]}
                >
                  {loadingStates[`stop-${container.id}`] ? '...' : 'Stop'}
                </button>
              ) : (
                <button
                  className="flex-1 px-3 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-green-500 hover:text-green-500 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleStart(container.id, container.name)}
                  disabled={loadingStates[`start-${container.id}`]}
                >
                  {loadingStates[`start-${container.id}`] ? '...' : 'Start'}
                </button>
              )}

              {/* Remove button for stopped containers */}
              {container.status === 'stopped' && (
                <button
                  className="flex-1 px-3 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-red-500 hover:text-red-500 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleRemove(container.id, container.name)}
                  disabled={loadingStates[`remove-${container.id}`]}
                >
                  {loadingStates[`remove-${container.id}`] ? '...' : 'Remove'}
                </button>
              )}
            </div>
          </div>

          {/* Desktop Layout */}
          <div className="hidden sm:flex sm:items-center sm:gap-5">
            {/* Status indicator */}
            <div
              className={`w-3 h-3 rounded-full ${getStatusColor(
                getContainerStatus(container)
              )} ${
                getContainerStatus(container) === 'Running'
                  ? 'animate-pulse'
                  : ''
              }`}
            ></div>

            {/* Container info */}
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-800 text-base mb-1">
                {container.name}
              </div>

              <div className="text-sm text-gray-600 leading-relaxed flex items-center gap-x-4 mb-1 flex-wrap">
                <span className="flex items-center min-w-0">
                  <span className="font-medium text-gray-700 w-12 flex-shrink-0">
                    Image:
                  </span>
                  <span className="text-blue-600 font-mono ml-1 truncate">
                    {container.image}
                  </span>
                </span>

                <span className="flex items-center min-w-0">
                  <span className="font-medium text-gray-700 w-8 flex-shrink-0">
                    Port:
                  </span>
                  <span className="text-purple-600 font-mono ml-1">
                    {container.ports
                      ? Array.isArray(container.ports)
                        ? container.ports[0].split('/')[0]
                        : container.ports.split('/')[0]
                      : 'No ports'}
                  </span>
                </span>

                <span className="flex items-center min-w-0">
                  <span className="font-medium text-gray-700 w-10 flex-shrink-0">
                    Host:
                  </span>
                  <span className="text-green-600 font-medium ml-1">
                    {container.host_id || 'master'}
                  </span>
                </span>
              </div>

              <div className="text-sm text-gray-600 leading-relaxed flex items-center gap-x-4 flex-wrap">
                <span className="flex items-center min-w-0">
                  <span className="font-medium text-gray-700 w-8 flex-shrink-0">
                    CPU:
                  </span>
                  <span className="text-orange-600 font-mono ml-1">
                    {containerMetrics[container.id]?.cpu_percent !== undefined
                      ? containerMetrics[container.id].cpu_percent.toFixed(1) +
                        '%'
                      : '0.0%'}
                  </span>
                </span>

                <span className="flex items-center min-w-0">
                  <span className="font-medium text-gray-700 w-16 flex-shrink-0">
                    Memory:
                  </span>
                  <span className="text-red-600 font-mono ml-1">
                    {containerMetrics[container.id]?.memory_mb !== undefined
                      ? containerMetrics[container.id].memory_mb.toFixed(1) +
                        ' MB'
                      : '0.0 MB'}
                  </span>
                </span>

                <span className="flex items-center min-w-0">
                  <span className="font-medium text-gray-700 w-16 flex-shrink-0">
                    {getContainerStatus(container) === 'Running'
                      ? 'Uptime'
                      : 'Stopped'}
                    :
                  </span>
                  <span className="text-indigo-600 font-medium ml-1">
                    {containerMetrics[container.id]?.uptime ||
                      formatUptime(
                        container.started_at,
                        container.finished_at,
                        container.status,
                        container.state
                      )}
                  </span>
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 flex-shrink-0">
              <button
                className="px-4 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-blue-500 hover:text-blue-500 font-medium min-w-[60px] disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => handleLogs(container.id, container.name)}
                disabled={loadingStates[`logs-${container.id}`]}
              >
                {loadingStates[`logs-${container.id}`] ? '...' : 'Logs'}
              </button>

              <button
                className="px-4 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-blue-500 hover:text-blue-500 font-medium min-w-[60px] disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => handleShell(container.id, container.name)}
                disabled={loadingStates[`shell-${container.id}`]}
              >
                {loadingStates[`shell-${container.id}`] ? '...' : 'Shell'}
              </button>

              {container.status === 'running' ? (
                <button
                  className="px-4 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-red-500 hover:text-red-500 font-medium min-w-[60px] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleStop(container.id, container.name)}
                  disabled={loadingStates[`stop-${container.id}`]}
                >
                  {loadingStates[`stop-${container.id}`] ? '...' : 'Stop'}
                </button>
              ) : (
                <button
                  className="px-4 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-green-500 hover:text-green-500 font-medium min-w-[60px] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleStart(container.id, container.name)}
                  disabled={loadingStates[`start-${container.id}`]}
                >
                  {loadingStates[`start-${container.id}`] ? '...' : 'Start'}
                </button>
              )}

              {/* Remove button for stopped containers */}
              {container.status === 'stopped' && (
                <button
                  className="px-4 py-2 border border-gray-300 bg-white rounded-md text-sm cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-red-500 hover:text-red-500 font-medium min-w-[80px] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleRemove(container.id, container.name)}
                  disabled={loadingStates[`remove-${container.id}`]}
                >
                  {loadingStates[`remove-${container.id}`] ? '...' : 'Remove'}
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ContainerList;
