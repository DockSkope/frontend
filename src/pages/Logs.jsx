import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Download,
  Play,
  Square,
  RotateCcw,
  Settings,
  FileText,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import { containerAPI, createLogsWebSocket } from '../services/api';

const Logs = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [containers, setContainers] = useState([]);
  const [selectedContainer, setSelectedContainer] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    level: '',
    since: '',
    until: '',
    limit: '5000', // Increased from 1000 to 5000
  });
  const [isStreaming, setIsStreaming] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true); // Changed from false to true
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const logsEndRef = useRef(null);
  const wsRef = useRef(null);
  const logsSectionRef = useRef(null);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [hasMoreLogs, setHasMoreLogs] = useState(true);

  // Get container ID from URL (for backward compatibility) or sessionStorage
  const containerId =
    searchParams.get('id') || sessionStorage.getItem('selectedContainerId');

  useEffect(() => {
    fetchContainers();
    // Soft refresh containers list every 30s without clearing selection/logs
    const interval = setInterval(() => fetchContainers(false), 30000);
    return () => clearInterval(interval);
  }, []);

  // Clear sessionStorage if no container is explicitly selected via URL
  useEffect(() => {
    if (!searchParams.get('id')) {
      // No explicit container selection in URL, clear sessionStorage
      sessionStorage.removeItem('selectedContainerId');
    }
  }, [searchParams]);

  useEffect(() => {
    if (autoScroll) {
      logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const fetchContainers = async (showSpinner = true) => {
    try {
      if (showSpinner && containers.length === 0) setLoading(true);
      const response = await containerAPI.getContainers();
      // Handle new API response format: {data: [...], status: "ok", total: 1}
      const newContainers = response.data?.data || response.data || [];
      setContainers(newContainers);
      setLastRefreshed(new Date());

      // Only process container selection if this is the initial load (containers.length === 0)
      // or if we have a URL parameter (explicit selection)
      const shouldProcessSelection =
        containers.length === 0 || searchParams.get('id');

      if (shouldProcessSelection) {
        // If we have a containerId from URL or sessionStorage, try to resolve it
        if (containerId && newContainers.length > 0) {
          // First try to find by ID
          let container = newContainers.find((c) => c.id === containerId);

          // If not found by ID, try to find by name
          if (!container) {
            container = newContainers.find((c) => c.name === containerId);
          }

          if (container) {
            setSelectedContainer(container.id);
            // Store in sessionStorage for persistence
            sessionStorage.setItem('selectedContainerId', container.id);
            fetchLogs(container.id);
          } else {
            // Container not found, clear selection
            setSelectedContainer(null);
            sessionStorage.removeItem('selectedContainerId');
            setLogs([]);
            setIsStreaming(false);
            if (wsRef.current) {
              wsRef.current.close();
              wsRef.current = null;
            }
          }
        } else if (containers.length === 0 && newContainers.length > 0) {
          // Only auto-select first container on initial load if no container is specified
          const firstContainer = newContainers[0];
          if (firstContainer) {
            setSelectedContainer(firstContainer.id);
            sessionStorage.setItem('selectedContainerId', firstContainer.id);
            fetchLogs(firstContainer.id);
          }
        }
      }

      // If we have a selected container but it's not in the new list, keep the selection
      // This prevents auto-selecting the first container during background refreshes
      if (selectedContainer && newContainers.length > 0) {
        const containerStillExists = newContainers.find(
          (c) => c.id === selectedContainer
        );
        if (!containerStillExists) {
          // Container no longer exists, clear selection
          setSelectedContainer(null);
          sessionStorage.removeItem('selectedContainerId');
          setLogs([]);
          setIsStreaming(false);
          if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
          }
        } else {
          // Container still exists, ensure streaming continues if it was active
          if (isStreaming && !wsRef.current) {
            // Restart streaming if it was active but connection was lost
            setTimeout(() => {
              startStreaming(selectedContainer);
            }, 100);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching containers:', err);
    } finally {
      if (showSpinner && containers.length === 0) setLoading(false);
    }
  };

  const fetchLogs = async (containerId, loadMore = false) => {
    if (!containerId) return;

    try {
      if (!loadMore) setLoading(true);
      setError(null);

      const response = await containerAPI.getContainerLogs(
        containerId,
        filters
      );

      if (response.data) {
        const logLines = response.data
          .split('\n')
          .filter((line) => line.trim());

        if (loadMore) {
          setLogs((prev) => [...prev, ...logLines]);
        } else {
          setLogs(logLines);
        }

        // If we got fewer logs than requested, there might be more
        setHasMoreLogs(logLines.length >= parseInt(filters.limit));
      } else {
        if (!loadMore) setLogs([]);
        setHasMoreLogs(false);
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
      setError(`Failed to fetch logs: ${err.response?.data || err.message}`);
    } finally {
      if (!loadMore) setLoading(false);
    }
  };

  const startStreaming = (containerId) => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    setIsStreaming(true);
    console.log('Starting WebSocket connection for container:', containerId);

    const ws = createLogsWebSocket(containerId, filters.search);

    ws.onopen = () => {
      console.log('WebSocket connected for logs');
    };

    ws.onmessage = (event) => {
      const newLog = event.data;
      if (newLog.trim()) {
        setLogs((prev) => [...prev, newLog]);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsStreaming(false);
      setError('WebSocket connection failed. Please try again.');
    };

    ws.onclose = (event) => {
      console.log('WebSocket disconnected:', event.code, event.reason);
      setIsStreaming(false);

      // Only show error if it wasn't a normal closure
      if (event.code !== 1000 && event.code !== 1001) {
        setError('WebSocket connection lost. Please try reconnecting.');
      } else {
        // Clear any previous connection errors on normal closure
        setError(null);
      }
    };

    wsRef.current = ws;
  };

  const stopStreaming = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsStreaming(false);
  };

  const handleRefresh = () => {
    if (selectedContainer) {
      fetchLogs(selectedContainer);
    }
  };

  const handleClearLogs = () => {
    setLogs([]);
    setError(null);
  };

  const handleLoadMore = () => {
    if (selectedContainer) {
      const newLimit = parseInt(filters.limit) + 5000;
      setFilters((prev) => ({ ...prev, limit: newLimit.toString() }));
      fetchLogs(selectedContainer, true);
    }
  };

  const handleContainerChange = (containerId) => {
    setSelectedContainer(containerId);
    // Store in sessionStorage for persistence
    if (containerId) {
      sessionStorage.setItem('selectedContainerId', containerId);
      // Clean the URL by removing the id parameter
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('id');
      setSearchParams(newSearchParams);
    } else {
      sessionStorage.removeItem('selectedContainerId');
    }

    if (containerId) {
      fetchLogs(containerId);

      // Auto-scroll to logs section after a short delay to ensure it's rendered
      setIsAutoScrolling(true);
      setTimeout(() => {
        logsSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        // Reset the auto-scrolling state after animation completes
        setTimeout(() => {
          setIsAutoScrolling(false);
        }, 800);
      }, 100);

      // Auto-start streaming when container is selected
      setTimeout(() => {
        if (!isStreaming) {
          startStreaming(containerId);
        }
      }, 500); // Small delay to ensure logs are loaded first
    } else {
      // Clear logs and stop streaming when no container is selected
      setLogs([]);
      setIsStreaming(false);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    }
  };

  const handleStreamingToggle = () => {
    if (isStreaming) {
      stopStreaming();
    } else if (selectedContainer) {
      startStreaming(selectedContainer);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleExport = async () => {
    if (!selectedContainer) return;

    try {
      const container = containers.find((c) => c.id === selectedContainer);
      const response = await containerAPI.exportLogs(
        selectedContainer,
        container?.name || 'container'
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `${container?.name || 'container'}_logs.txt`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const formatTimestamp = (logLine) => {
    // Extract timestamp from log line if present
    const timestampMatch = logLine.match(
      /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d+Z)\s/
    );
    if (timestampMatch) {
      const timestamp = new Date(timestampMatch[1]);
      return timestamp.toLocaleString();
    }
    return new Date().toLocaleString();
  };

  const getLogLevel = (logLine) => {
    const lowerLine = logLine.toLowerCase();
    if (lowerLine.includes('error')) return 'error';
    if (lowerLine.includes('warn')) return 'warn';
    if (lowerLine.includes('info')) return 'info';
    if (lowerLine.includes('debug')) return 'debug';
    return 'info';
  };

  const getLogLevelColor = (level) => {
    switch (level) {
      case 'error':
        return 'text-red-600 bg-red-50';
      case 'warn':
        return 'text-yellow-600 bg-yellow-50';
      case 'info':
        return 'text-blue-600 bg-blue-50';
      case 'debug':
        return 'text-gray-600 bg-gray-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Container Logs
          </h1>
          <div className="flex items-center space-x-4">
            <p className="text-gray-600">
              Real-time logs for{' '}
              {selectedContainer
                ? containers.find((c) => c.id === selectedContainer)?.name ||
                  selectedContainer
                : 'selected container'}
            </p>
            {lastRefreshed && (
              <span className="text-xs text-gray-500">
                Last refreshed: {lastRefreshed.toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>

        {/* Container Selection */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Select Container
            </h3>
            {selectedContainer && (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">
                  Currently viewing:
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {containers.find((c) => c.id === selectedContainer)?.name ||
                    selectedContainer}
                </span>
                <button
                  onClick={() => handleContainerChange(null)}
                  className="text-xs text-red-600 hover:text-red-800 underline"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
          {containers.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No containers available
              </h3>
              <p className="text-gray-600 mb-4">
                No Docker containers are currently running or available.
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.isArray(containers) &&
                containers.map((container) => (
                  <div
                    key={container.id}
                    onClick={() => handleContainerChange(container.id)}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedContainer === container.id
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {container.name}
                        </h4>
                        <p className="text-sm text-gray-500">
                          {container.image}
                        </p>
                        <p className="text-xs text-gray-400">
                          {container.status}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            container.status === 'running'
                              ? 'bg-green-500'
                              : container.status === 'paused'
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                          }`}
                        />
                        {selectedContainer === container.id && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {selectedContainer && (
          <>
            {/* Filters */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4 relative">
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Search
                </label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) =>
                    setFilters({ ...filters, search: e.target.value })
                  }
                  placeholder="Filter logs..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lines
                </label>
                <input
                  type="number"
                  value={filters.lines}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      lines: parseInt(e.target.value) || 5000,
                    })
                  }
                  min="1"
                  max="10000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  💡 Increase this number to see more logs (max 10,000)
                </p>
              </div>
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Since
                </label>
                <input
                  type="datetime-local"
                  value={filters.since}
                  onChange={(e) =>
                    setFilters({ ...filters, since: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 relative z-10"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={handleRefresh}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Loading...' : 'Refresh'}
                </button>
              </div>
            </div>

            {/* Logs Display */}
            <div
              className={`bg-white rounded-lg shadow-lg overflow-hidden transition-all duration-300 ${
                isAutoScrolling ? 'ring-2 ring-blue-500 ring-opacity-50' : ''
              }`}
              ref={logsSectionRef}
            >
              {/* Logs Header */}
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <h3 className="text-lg font-semibold text-gray-900">Logs</h3>
                  {isStreaming && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <span className="w-2 h-2 bg-green-400 rounded-full mr-1 animate-pulse"></span>
                      Live
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setAutoScroll(!autoScroll)}
                    className={`px-3 py-1 text-sm rounded-md ${
                      autoScroll
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    Auto-scroll {autoScroll ? 'ON' : 'OFF'}
                  </button>
                  <button
                    onClick={handleClearLogs}
                    className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200"
                  >
                    Clear
                  </button>
                  {hasMoreLogs && !isStreaming && (
                    <button
                      onClick={handleLoadMore}
                      className="px-3 py-1 text-sm bg-purple-100 text-purple-700 rounded-md hover:bg-purple-200"
                    >
                      Load More
                    </button>
                  )}
                  <button
                    onClick={handleStreamingToggle}
                    disabled={!selectedContainer}
                    className={`px-3 py-1 text-sm rounded-md ${
                      isStreaming
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-green-100 text-green-700'
                    } ${
                      !selectedContainer ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {isStreaming ? 'Stop' : 'Start'} Streaming
                  </button>
                </div>
              </div>

              {/* Logs Content */}
              <div className="h-screen bg-black text-green-400 font-mono text-sm overflow-auto p-4">
                {error && (
                  <div className="text-red-400 mb-4 p-3 bg-red-900 bg-opacity-20 rounded">
                    Error: {error}
                  </div>
                )}

                {loading && (
                  <div className="text-yellow-400 mb-4">Loading logs...</div>
                )}

                {logs.length === 0 && !loading && !error && (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-300 mb-2">
                      No logs available
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {selectedContainer
                        ? "This container doesn't have any logs yet. Try starting the streaming or refreshing."
                        : 'Select a container to view its logs.'}
                    </p>
                    {selectedContainer && (
                      <div className="mt-4 space-y-2 text-xs text-gray-600">
                        <p>
                          💡 Try clicking "Start Streaming" to see real-time
                          logs
                        </p>
                        <p>Or click "Refresh" to fetch recent logs</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1">
                  {logs.map((log, index) => (
                    <div
                      key={index}
                      className="whitespace-pre-wrap break-all"
                    >
                      {log}
                    </div>
                  ))}
                  <div ref={logsEndRef} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Logs;
