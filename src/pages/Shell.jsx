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
      // Handle new API response format: {data: [...], status: "ok", total: 1}
      const newContainers = response.data?.data || response.data || [];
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
  };

  const executeCommand = async (cmd) => {
    if (!selectedContainer || !cmd.trim()) return;

    setExecuting(true);
    const newOutput = [...output];

    // Add command to output
    newOutput.push({
      type: 'command',
      content: cmd,
      timestamp: new Date().toISOString(),
    });

    setOutput(newOutput);
    setCommand('');

    try {
      // Check for simulated commands first
      const simulatedResult = handleSimulatedCommand(cmd);
      if (simulatedResult) {
        newOutput.push({
          type: 'output',
          content: simulatedResult,
          timestamp: new Date().toISOString(),
        });
        setOutput([...newOutput]);
        return;
      }

      // Real Docker exec command
      const response = await fetch(
        `http://localhost:9448/containers/${selectedContainer.id}/exec`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            command: cmd,
          }),
        }
      );

      if (response.ok) {
        const result = await response.text();
        newOutput.push({
          type: 'output',
          content: result || 'Command executed successfully',
          timestamp: new Date().toISOString(),
        });
      } else {
        const errorText = await response.text();
        newOutput.push({
          type: 'error',
          content: `Error: ${errorText}`,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.error('Error executing command:', err);
      newOutput.push({
        type: 'error',
        content: `Error: ${err.message}`,
        timestamp: new Date().toISOString(),
      });
    } finally {
      newOutput.push({
        type: 'prompt',
        content: '$ ',
        timestamp: new Date().toISOString(),
      });
      setOutput([...newOutput]);
      setExecuting(false);
    }
  };

  const handleSimulatedCommand = (cmd) => {
    const command = cmd.toLowerCase().trim();

    switch (command) {
      case 'help':
        return `Available commands:
• help - Show this help message
• clear - Clear the terminal
• stats - Show container statistics
• exit - Exit the shell
• pwd - Print working directory
• ls - List directory contents
• date - Show current date/time
• whoami - Show current user
• ps - Show running processes
• top - Show system resources

For real Docker commands, use the input field below.`;

      case 'clear':
        setOutput([
          {
            type: 'prompt',
            content: '$ ',
            timestamp: new Date().toISOString(),
          },
        ]);
        return null;

      case 'stats':
        return `Container Statistics:
• Name: ${selectedContainer?.name}
• Status: ${selectedContainer?.status}
• CPU Usage: ${selectedContainer?.cpu_percent?.toFixed(2)}%
• Memory Usage: ${selectedContainer?.memory_mb?.toFixed(2)} MB
• Image: ${selectedContainer?.image}
• Started: ${
          selectedContainer?.started_at
            ? new Date(selectedContainer.started_at).toLocaleString()
            : 'Unknown'
        }`;

      case 'exit':
        setOutput([
          {
            type: 'system',
            content: 'Shell session ended.',
            timestamp: new Date().toISOString(),
          },
        ]);
        setIsConnected(false);
        return null;

      case 'pwd':
        return '/';

      case 'ls':
        return `bin  boot  dev  etc  home  lib  lib64  media  mnt  opt  proc  root  run  sbin  srv  sys  tmp  usr  var`;

      case 'date':
        return new Date().toString();

      case 'whoami':
        return 'root';

      case 'ps':
        return `  PID TTY          TIME CMD
    1 ?        00:00:00 /bin/bash
   15 ?        00:00:00 ps`;

      case 'top':
        return `top - ${new Date().toLocaleTimeString()}
Tasks:   2 total,   0 running,   2 sleeping,   0 stopped,   0 zombie
%Cpu(s):  0.0 us,  0.0 sy,  0.0 ni,100.0 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st
MiB Mem :  12355.8 total,  12184.6 free,    171.2 used,      0.0 buff/cache
MiB Swap:      0.0 total,      0.0 free,      0.0 used.  12184.6 avail Mem`;

      default:
        return null;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (command.trim() && !executing) {
      executeCommand(command);
    }
  };

  const handleContainerChange = (container) => {
    setSelectedContainer(container);
    setSearchParams({ id: container.id });
    initializeShell(container);
  };

  const getOutputLineClass = (line) => {
    switch (line.type) {
      case 'command':
        return 'text-blue-600 font-mono';
      case 'output':
        return 'text-gray-800 font-mono';
      case 'error':
        return 'text-red-600 font-mono';
      case 'system':
        return 'text-green-600 font-mono';
      case 'prompt':
        return 'text-gray-600 font-mono';
      default:
        return 'text-gray-800 font-mono';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Interactive Shell
            </h1>
            <p className="text-gray-600 mt-1">
              Execute commands in Docker containers
            </p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Loading containers...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Interactive Shell
          </h1>
          <p className="text-gray-600 mt-1">
            Execute commands in Docker containers
          </p>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 sm:p-6">
          <div className="flex items-center">
            <Terminal className="h-5 w-5 text-red-400 mr-3" />
            <div>
              <h3 className="text-sm font-medium text-red-800">
                Connection Error
              </h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Container Selection - Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Select Container
            </h2>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {!containers ||
              !Array.isArray(containers) ||
              containers.length === 0 ? (
                <p className="text-sm text-gray-500">No containers available</p>
              ) : (
                containers.map((container) => (
                  <button
                    key={container.id}
                    onClick={() => handleContainerChange(container)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      selectedContainer?.id === container.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {container.name}
                        </p>
                        <p className="text-sm text-gray-600 truncate">
                          {container.image}
                        </p>
                      </div>
                      <div
                        className={`w-2 h-2 rounded-full ml-2 flex-shrink-0 ${
                          container.status === 'running'
                            ? 'bg-green-500'
                            : 'bg-gray-400'
                        }`}
                      ></div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Quick Actions */}
          {selectedContainer && (
            <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 mt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Quick Actions
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => executeCommand('pwd')}
                  className="flex items-center justify-center px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                >
                  <HardDrive className="h-3 w-3 mr-1" />
                  pwd
                </button>
                <button
                  onClick={() => executeCommand('ls')}
                  className="flex items-center justify-center px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                >
                  <Database className="h-3 w-3 mr-1" />
                  ls
                </button>
                <button
                  onClick={() => executeCommand('ps')}
                  className="flex items-center justify-center px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                >
                  <Cpu className="h-3 w-3 mr-1" />
                  ps
                </button>
                <button
                  onClick={() => executeCommand('stats')}
                  className="flex items-center justify-center px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                >
                  <Monitor className="h-3 w-3 mr-1" />
                  stats
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Terminal - Main Area */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            {/* Terminal Header */}
            <div className="bg-gray-900 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center">
                <Terminal className="h-4 w-4 text-green-400 mr-2" />
                <span className="text-white text-sm font-medium">
                  {selectedContainer
                    ? selectedContainer.name
                    : 'No container selected'}
                </span>
                {isConnected && (
                  <div className="ml-3 flex items-center">
                    <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                    <span className="text-green-400 text-xs">Connected</span>
                  </div>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() =>
                    setOutput([
                      {
                        type: 'prompt',
                        content: '$ ',
                        timestamp: new Date().toISOString(),
                      },
                    ])
                  }
                  className="text-gray-400 hover:text-white transition-colors"
                  title="Clear terminal"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Terminal Output */}
            <div className="bg-black text-green-400 p-4 h-96 sm:h-80 overflow-y-auto font-mono text-sm">
              {!selectedContainer ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Terminal className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">
                      Select a container to start the shell session
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  {output.map((line, index) => (
                    <div
                      key={index}
                      className={getOutputLineClass(line)}
                    >
                      {line.content}
                    </div>
                  ))}
                  <div ref={outputEndRef} />
                </div>
              )}
            </div>

            {/* Command Input */}
            {selectedContainer && (
              <div className="bg-gray-900 px-4 py-3">
                <form
                  onSubmit={handleSubmit}
                  className="flex items-center"
                >
                  <span className="text-green-400 mr-2">$</span>
                  <input
                    ref={commandInputRef}
                    type="text"
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    placeholder="Enter command..."
                    disabled={executing}
                    className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none border-none"
                  />
                  <button
                    type="submit"
                    disabled={!command.trim() || executing}
                    className="ml-2 p-1 text-green-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shell;
