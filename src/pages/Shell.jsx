import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Terminal,
  Play,
  Square,
  RotateCcw,
  Settings,
  Send,
  Download,
  Upload,
  Monitor,
  HardDrive,
  Cpu,
  Database,
} from 'lucide-react';
import { containerAPI } from '../services/api';

const Shell = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [containers, setContainers] = useState([]);
  const [selectedContainer, setSelectedContainer] = useState(null);
  const [command, setCommand] = useState('');
  const [output, setOutput] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [containerStats, setContainerStats] = useState(null);
  const [executing, setExecuting] = useState(false);
  const outputEndRef = useRef(null);
  const commandInputRef = useRef(null);

  // Get container ID from URL
  const containerId = searchParams.get('id');

  useEffect(() => {
    fetchContainers();
    const interval = setInterval(() => fetchContainers(false), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (containerId && containers.length > 0) {
      const container = containers.find((c) => c.id === containerId);
      if (container) {
        setSelectedContainer(container);
        initializeShell(container);
      }
    }
  }, [containerId, containers]);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [output]);

  const fetchContainers = async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const response = await containerAPI.getContainers();
      const newContainers = response.data || [];
      setContainers(newContainers);
    } catch (err) {
      console.error('Error fetching containers:', err);
      setError('Failed to fetch containers');
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const initializeShell = (container) => {
    setOutput([
      {
        type: 'system',
        content: `Connected to container: ${container.name}`,
        timestamp: new Date().toISOString(),
      },
      {
        type: 'system',
        content: `Container ID: ${container.id}`,
        timestamp: new Date().toISOString(),
      },
      {
        type: 'system',
        content: `Status: ${container.status}`,
        timestamp: new Date().toISOString(),
      },
      {
        type: 'system',
        content: `Image: ${container.image}`,
        timestamp: new Date().toISOString(),
      },
      {
        type: 'system',
        content: 'Type "help" for available commands',
        timestamp: new Date().toISOString(),
      },
      {
        type: 'prompt',
        content: '$ ',
        timestamp: new Date().toISOString(),
      },
    ]);
    setIsConnected(true);
    fetchContainerStats(container.id);
  };

  const fetchContainerStats = async (containerId) => {
    try {
      const response = await containerAPI.getContainerMetrics();
      const container = response.data?.find((c) => c.id === containerId);
      if (container) {
        setContainerStats(container);
      }
    } catch (err) {
      console.error('Error fetching container stats:', err);
    }
  };

  const executeCommand = async (cmd) => {
    if (!cmd.trim()) return;

    const newOutput = [
      ...output,
      {
        type: 'command',
        content: cmd,
        timestamp: new Date().toISOString(),
      },
    ];

    setOutput(newOutput);
    setCommand('');

    // Handle special commands
    if (cmd.toLowerCase() === 'help') {
      const helpOutput = [
        ...newOutput,
        {
          type: 'output',
          content: `Available commands:
• help - Show this help message
• clear - Clear the terminal
• stats - Show container statistics
• logs - Show container logs
• exit - Disconnect from container
• Any other command will be executed in the container`,
          timestamp: new Date().toISOString(),
        },
        {
          type: 'prompt',
          content: '$ ',
          timestamp: new Date().toISOString(),
        },
      ];
      setOutput(helpOutput);
      return;
    }

    if (cmd.toLowerCase() === 'clear') {
      setOutput([
        {
          type: 'system',
          content: `Connected to container: ${selectedContainer.name}`,
          timestamp: new Date().toISOString(),
        },
        {
          type: 'prompt',
          content: '$ ',
          timestamp: new Date().toISOString(),
        },
      ]);
      return;
    }

    if (cmd.toLowerCase() === 'exit') {
      setIsConnected(false);
      setOutput([
        ...newOutput,
        {
          type: 'system',
          content: 'Disconnected from container',
          timestamp: new Date().toISOString(),
        },
      ]);
      return;
    }

    if (cmd.toLowerCase() === 'stats') {
      if (containerStats) {
        const statsOutput = [
          ...newOutput,
          {
            type: 'output',
            content: `Container Statistics:
• CPU Usage: ${(containerStats.cpu_percent * 100).toFixed(2)}%
• Memory Usage: ${containerStats.memory_mb.toFixed(2)} MB
• Status: ${containerStats.status}
• Image: ${containerStats.image}
• Host: ${containerStats.host_id}`,
            timestamp: new Date().toISOString(),
          },
          {
            type: 'prompt',
            content: '$ ',
            timestamp: new Date().toISOString(),
          },
        ];
        setOutput(statsOutput);
      } else {
        const errorOutput = [
          ...newOutput,
          {
            type: 'error',
            content: 'Unable to fetch container statistics',
            timestamp: new Date().toISOString(),
          },
          {
            type: 'prompt',
            content: '$ ',
            timestamp: new Date().toISOString(),
          },
        ];
        setOutput(errorOutput);
      }
      return;
    }

    // Execute real command in container
    try {
      setExecuting(true);
      const response = await fetch(`http://localhost:9448/containers/${selectedContainer.id}/exec`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ command: cmd }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      const commandOutput = [
        ...newOutput,
        {
          type: 'output',
          content: result.output || 'Command executed successfully',
          timestamp: new Date().toISOString(),
        },
      ];

      // Add exit code if not 0
      if (result.exitCode !== 0) {
        commandOutput.push({
          type: 'error',
          content: `Command exited with code ${result.exitCode}`,
          timestamp: new Date().toISOString(),
        });
      }

      commandOutput.push({
        type: 'prompt',
        content: '$ ',
        timestamp: new Date().toISOString(),
      });

      setOutput(commandOutput);
    } catch (error) {
      console.error('Error executing command:', error);
      const errorOutput = [
        ...newOutput,
        {
          type: 'error',
          content: `Error executing command: ${error.message}`,
          timestamp: new Date().toISOString(),
        },
        {
          type: 'prompt',
          content: '$ ',
          timestamp: new Date().toISOString(),
        },
      ];
      setOutput(errorOutput);
    } finally {
      setExecuting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (command.trim() && isConnected) {
      executeCommand(command);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  const getOutputClass = (type) => {
    switch (type) {
      case 'command':
        return 'text-green-400 font-mono';
      case 'output':
        return 'text-white font-mono';
      case 'error':
        return 'text-red-400 font-mono';
      case 'system':
        return 'text-blue-400 font-mono';
      case 'prompt':
        return 'text-yellow-400 font-mono';
      default:
        return 'text-white font-mono';
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded mb-4"></div>
            <div className="h-96 bg-gray-800 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Terminal className="h-8 w-8 text-green-400" />
            <h1 className="text-2xl font-bold">Container Shell</h1>
          </div>
          <div className="flex items-center space-x-4">
            {selectedContainer && (
              <div className="flex items-center space-x-2">
                <div
                  className={`w-3 h-3 rounded-full ${
                    isConnected ? 'bg-green-400' : 'bg-red-400'
                  }`}
                ></div>
                <span className="text-sm">
                  {selectedContainer.name} (
                  {selectedContainer.id.substring(0, 12)})
                </span>
              </div>
            )}
            <button
              onClick={() => window.history.back()}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-md text-sm transition-colors"
            >
              Back
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Container List */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg p-4">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <Monitor className="h-5 w-5 mr-2" />
                Containers
              </h2>
              <div className="space-y-2">
                {containers.map((container) => (
                  <button
                    key={container.id}
                    onClick={() => {
                      setSearchParams({ id: container.id });
                    }}
                    className={`w-full text-left p-3 rounded-md transition-colors ${
                      selectedContainer?.id === container.id
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium truncate">
                        {container.name}
                      </span>
                      <div
                        className={`w-2 h-2 rounded-full ${
                          container.status === 'running'
                            ? 'bg-green-400'
                            : 'bg-red-400'
                        }`}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {container.image}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Container Stats */}
            {containerStats && (
              <div className="bg-gray-800 rounded-lg p-4 mt-4">
                <h2 className="text-lg font-semibold mb-4 flex items-center">
                  <HardDrive className="h-5 w-5 mr-2" />
                  Statistics
                </h2>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">CPU</span>
                    <div className="flex items-center">
                      <Cpu className="h-4 w-4 mr-1" />
                      <span className="text-sm">
                        {(containerStats.cpu_percent * 100).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Memory</span>
                    <div className="flex items-center">
                      <Database className="h-4 w-4 mr-1" />
                      <span className="text-sm">
                        {containerStats.memory_mb.toFixed(2)} MB
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Status</span>
                    <span
                      className={`text-sm px-2 py-1 rounded ${
                        containerStats.status === 'running'
                          ? 'bg-green-600'
                          : 'bg-red-600'
                      }`}
                    >
                      {containerStats.status}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Terminal */}
          <div className="lg:col-span-3">
            <div className="bg-gray-800 rounded-lg overflow-hidden">
              {/* Terminal Header */}
              <div className="bg-gray-700 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-400">
                    {selectedContainer
                      ? `${selectedContainer.name} - Shell`
                      : 'No container selected'}
                  </span>
                  {executing && (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin h-3 w-3 border-2 border-green-400 border-t-transparent rounded-full"></div>
                      <span className="text-xs text-green-400">Executing...</span>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
                    <span className="text-xs text-gray-400">
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Terminal Output */}
              <div className="h-[600px] overflow-y-auto p-6 font-mono text-base leading-relaxed">
                {output.map((line, index) => (
                  <div
                    key={index}
                    className="mb-2"
                  >
                    {line.type === 'prompt' ? (
                      <div className="flex items-center">
                        <span className={getOutputClass(line.type)}>
                          {line.content}
                        </span>
                        {index === output.length - 1 && (
                          <span className="animate-pulse bg-white w-3 h-5 ml-1"></span>
                        )}
                      </div>
                    ) : (
                      <div className={getOutputClass(line.type)}>
                        {line.content}
                      </div>
                    )}
                  </div>
                ))}
                <div ref={outputEndRef} />
              </div>

              {/* Command Input */}
              {isConnected && (
                <form
                  onSubmit={handleSubmit}
                  className="border-t border-gray-700 p-6"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-green-400 font-mono text-lg">$</span>
                    <input
                      ref={commandInputRef}
                      type="text"
                      value={command}
                      onChange={(e) => setCommand(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder={executing ? "Executing command..." : "Enter command..."}
                      className="flex-1 bg-transparent text-white font-mono text-base outline-none border-none"
                      autoFocus
                      disabled={executing}
                    />
                    <button
                      type="submit"
                      disabled={executing}
                      className={`p-3 rounded-md transition-colors ${
                        executing 
                          ? 'bg-gray-600 cursor-not-allowed' 
                          : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {executing ? (
                        <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                      ) : (
                        <Send className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </form>
              )}

              {!isConnected && (
                <div className="border-t border-gray-700 p-6 text-center text-gray-400 text-lg">
                  Select a container to start shell session
                </div>
              )}
            </div>

            {/* Quick Actions */}
            {isConnected && (
              <div className="mt-4 flex space-x-3">
                <button
                  onClick={() => executeCommand('clear')}
                  className="px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-md text-sm transition-colors flex items-center"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Clear
                </button>
                <button
                  onClick={() => executeCommand('stats')}
                  className="px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-md text-sm transition-colors flex items-center"
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  Stats
                </button>
                <button
                  onClick={() => executeCommand('help')}
                  className="px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-md text-sm transition-colors flex items-center"
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Help
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shell;
