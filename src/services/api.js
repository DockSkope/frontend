import axios from 'axios';
import {
  mockAPI,
  simulateRealTimeData,
  simulateWebSocketMessages,
} from './mockData';
import { shouldUseMockData, config } from '../config';

const API_BASE_URL = config.API_BASE_URL;

// Check if we should use mock data (when backend is not available)
const USE_MOCK_DATA = shouldUseMockData();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Debounce utility
let containersRequestTimeout = null;
let lastContainersRequest = 0;

// Container APIs
export const containerAPI = {
  // Get all containers with debouncing
  getContainers: async (params = {}) => {
    if (USE_MOCK_DATA) {
      return mockAPI.getContainers();
    }

    // Debounce rapid requests
    const now = Date.now();
    if (now - lastContainersRequest < 2000) {
      // 2 second debounce
      return new Promise((resolve, reject) => {
        if (containersRequestTimeout) {
          clearTimeout(containersRequestTimeout);
        }
        containersRequestTimeout = setTimeout(() => {
          containerAPI.getContainers(params).then(resolve).catch(reject);
        }, 2000);
      });
    }
    lastContainersRequest = now;

    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          queryParams.append(key, value);
        }
      });

      const response = await api.get(`/containers?${queryParams.toString()}`);
      return response;
    } catch (error) {
      console.error('Error fetching containers:', error);
      throw error;
    }
  },

  // Get container metrics
  getContainerMetrics: (containerId, hostId = 'master') => {
    if (USE_MOCK_DATA) {
      return mockAPI.getContainerMetrics();
    }
    return api.get(`/metrics?id=${containerId}&host_id=${hostId}`);
  },

  // Get container logs
  getContainerLogs: (containerId, params = {}) => {
    if (USE_MOCK_DATA) {
      return mockAPI.getContainerLogs();
    }
    const queryParams = new URLSearchParams({ id: containerId });
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        queryParams.append(key, value);
      }
    });
    return api.get(`/logs?${queryParams.toString()}`);
  },

  // Export container list
  exportContainers: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.exportContainers();
    }
    return api.get('/export/containers', { responseType: 'blob' });
  },

  // Export container logs
  exportLogs: (containerId, containerName) => {
    if (USE_MOCK_DATA) {
      return mockAPI.exportLogs();
    }
    return api.get(`/export/logs?id=${containerId}&name=${containerName}`, {
      responseType: 'blob',
    });
  },

  // Container actions (start, stop, restart, pause, unpause, remove)
  containerAction: (containerId, action) => {
    if (USE_MOCK_DATA) {
      return mockAPI.containerAction(containerId, action);
    }
    return api.post('/containers/actions', {
      container_id: containerId,
      action: action,
    });
  },
};

// Alert APIs
export const alertAPI = {
  // Get all alert rules
  getAlertRules: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.getAlertRules();
    }
    return api.get('/alerts');
  },

  // Create new alert rule
  createAlertRule: (alertRule) => {
    if (USE_MOCK_DATA) {
      return mockAPI.createAlertRule(alertRule);
    }
    return api.post('/alerts/create', alertRule);
  },

  // Update alert rule
  updateAlertRule: (alertId, alertRule) => {
    if (USE_MOCK_DATA) {
      return mockAPI.updateAlertRule(alertId, alertRule);
    }
    return api.post('/alerts/update', alertRule);
  },

  // Delete alert rule
  deleteAlertRule: (alertId) => {
    if (USE_MOCK_DATA) {
      return mockAPI.deleteAlertRule(alertId);
    }
    return api.post(`/alerts/delete?id=${alertId}`);
  },
};

// Health check
export const healthAPI = {
  checkHealth: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.checkHealth();
    }
    return api.get('/health');
  },
};

// Security APIs
export const securityAPI = {
  // Get access logs
  getAccessLogs: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.getAccessLogs();
    }
    return api.get('/security/access/logs');
  },
};

// User management APIs
export const userAPI = {
  // Get all users
  getUsers: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.getUsers();
    }
    return api.get('/users');
  },

  // Create a new user
  createUser: (userData) => {
    if (USE_MOCK_DATA) {
      return mockAPI.createUser(userData);
    }
    return api.post('/users/create', userData);
  },

  // Update a user
  updateUser: (userId, userData) => {
    if (USE_MOCK_DATA) {
      return mockAPI.updateUser(userId, userData);
    }
    return api.put(`/users/update?id=${userId}`, userData);
  },

  // Delete a user
  deleteUser: (userId) => {
    if (USE_MOCK_DATA) {
      return mockAPI.deleteUser(userId);
    }
    return api.delete(`/users/delete?id=${userId}`);
  },

  // Get a specific user
  getUser: (userId) => {
    if (USE_MOCK_DATA) {
      return mockAPI.getUser(userId);
    }
    return api.get(`/users/get?id=${userId}`);
  },
};

// Admin APIs
export const adminAPI = {
  // Create system backup
  createBackup: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.createBackup();
    }
    return api.post('/admin/backup');
  },

  // Export system logs
  exportLogs: (params = {}) => {
    if (USE_MOCK_DATA) {
      return mockAPI.exportLogs();
    }
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        queryParams.append(key, value);
      }
    });
    return api.get(`/admin/export-logs?${queryParams.toString()}`, {
      responseType: 'blob',
    });
  },

  // Get system health
  getSystemHealth: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.getSystemHealth();
    }
    return api.get('/admin/health');
  },

  // Export logs
  exportLogs: (format = 'json') => {
    if (USE_MOCK_DATA) {
      return mockAPI.exportLogs();
    }
    return api.get(`/admin/export-logs?format=${format}`, {
      responseType: 'blob',
    });
  },

  // SMTP Configuration
  getSmtpSettings: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.getSmtpSettings();
    }
    return api.get('/admin/smtp/settings');
  },

  saveSmtpSettings: (settings) => {
    if (USE_MOCK_DATA) {
      return mockAPI.saveSmtpSettings(settings);
    }
    return api.post('/admin/smtp/settings', settings);
  },

  testSmtpConnection: (settings) => {
    if (USE_MOCK_DATA) {
      return mockAPI.testSmtpConnection(settings);
    }
    return api.post('/admin/smtp/test', settings);
  },
};

// Activity APIs
export const activityAPI = {
  // Get recent activities
  getActivities: () => {
    if (USE_MOCK_DATA) {
      return mockAPI.getActivities();
    }
    return api.get('/activities');
  },

  // Log a new activity
  logActivity: (activity) => {
    if (USE_MOCK_DATA) {
      return mockAPI.logActivity(activity);
    }
    return api.post('/activities/log', activity);
  },
};

// Email Alert APIs
export const emailAlertAPI = {
  sendEmailAlert: (alertEvent) => {
    if (USE_MOCK_DATA) {
      return mockAPI.sendEmailAlert();
    }
    return api.post('/alerts/email', alertEvent);
  },

  testEmailAlert: (testAlert) => {
    if (USE_MOCK_DATA) {
      return mockAPI.testEmailAlert();
    }
    return api.post('/alerts/email/test', testAlert);
  },
};

// System Metrics APIs
export const systemAPI = {
  // Get current system metrics
  getSystemMetrics: async (hostId = 'master') => {
    if (USE_MOCK_DATA) {
      return {
        data: {
          timestamp: new Date().toISOString(),
          host_id: hostId,
          cpu: {
            usage_percent: Math.random() * 100,
            core_count: 8,
            load_average: [Math.random() * 2, Math.random() * 2, Math.random() * 2]
          },
          memory: {
            total: 16777216 * 1024, // 16GB
            used: Math.random() * 16777216 * 1024,
            free: Math.random() * 16777216 * 1024,
            usage_percent: Math.random() * 100
          },
          disk: {
            total: 107374182400, // 100GB
            used: Math.random() * 107374182400,
            free: Math.random() * 107374182400,
            usage_percent: Math.random() * 100,
            read_bytes: Math.random() * 1000000000,
            write_bytes: Math.random() * 1000000000
          },
          network: {
            bytes_sent: Math.random() * 1000000000,
            bytes_recv: Math.random() * 1000000000,
            packets_sent: Math.random() * 1000000,
            packets_recv: Math.random() * 1000000
          }
        }
      };
    }
    return api.get(`/system/metrics?host_id=${hostId}`);
  },

  // Get historical system metrics
  getSystemMetricsHistory: async (hostId = 'master', duration = '1h') => {
    if (USE_MOCK_DATA) {
      const metrics = [];
      const now = new Date();
      for (let i = 10; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - i * 6 * 60 * 1000); // 6 minutes apart
        metrics.push({
          timestamp: timestamp.toISOString(),
          host_id: hostId,
          cpu: {
            usage_percent: 20 + Math.random() * 60,
            core_count: 8,
            load_average: [Math.random() * 2, Math.random() * 2, Math.random() * 2]
          },
          memory: {
            total: 16777216 * 1024,
            used: (0.3 + Math.random() * 0.4) * 16777216 * 1024,
            free: (0.3 + Math.random() * 0.4) * 16777216 * 1024,
            usage_percent: 30 + Math.random() * 50
          },
          disk: {
            total: 107374182400,
            used: (0.2 + Math.random() * 0.3) * 107374182400,
            free: (0.5 + Math.random() * 0.3) * 107374182400,
            usage_percent: 20 + Math.random() * 40,
            read_bytes: Math.random() * 1000000000,
            write_bytes: Math.random() * 1000000000
          },
          network: {
            bytes_sent: Math.random() * 1000000000,
            bytes_recv: Math.random() * 1000000000,
            packets_sent: Math.random() * 1000000,
            packets_recv: Math.random() * 1000000
          }
        });
      }
      return { data: { host_id: hostId, duration, metrics } };
    }
    return api.get(`/system/metrics/history?host_id=${hostId}&duration=${duration}`);
  },

  // Send agent system metrics
  sendAgentSystemMetrics: async (metrics) => {
    if (USE_MOCK_DATA) {
      return { data: { status: 'received' } };
    }
    return api.post('/agent/system-metrics', metrics);
  }
};

// Infrastructure APIs
export const infrastructureAPI = {
  // Get all hosts
  getHosts: async () => {
    if (USE_MOCK_DATA) {
      return {
        data: [
          {
            id: 'master',
            name: 'Master Host',
            ip_address: '127.0.0.1',
            status: 'online',
            version: 'Docker 24.0.7',
            os: 'Linux',
            architecture: 'x86_64',
            cpu_count: 8,
            memory_total: 16777216,
            disk_total: 107374182400,
            last_seen: new Date().toISOString(),
          },
        ],
      };
    }
    return api.get('/infrastructure/hosts');
  },

  // Get host health metrics
  getHostHealth: async (hostId) => {
    if (USE_MOCK_DATA) {
      return {
        data: {
          id: hostId,
          host_id: hostId,
          cpu_usage: 25.5,
          memory_usage: 45.2,
          disk_usage: 30.1,
          network_in: 1024000,
          network_out: 512000,
          load_average: [1.2, 1.1, 0.9],
          temperature: 45.0,
          timestamp: new Date().toISOString(),
        },
      };
    }
    return api.get(`/infrastructure/hosts/${hostId}/health`);
  },
};

// WebSocket connections
export const createWebSocket = (endpoint, params = {}) => {
  if (USE_MOCK_DATA) {
    // Create a mock WebSocket that simulates real-time data
    const mockWs = {
      onopen: null,
      onmessage: null,
      onerror: null,
      onclose: null,
      close: () => {},
      send: () => {},
    };

    // Simulate connection opening
    setTimeout(() => {
      if (mockWs.onopen) mockWs.onopen();
    }, 100);

    // Simulate real-time messages
    const stopSimulation = simulateWebSocketMessages((message) => {
      if (mockWs.onmessage) {
        mockWs.onmessage({ data: JSON.stringify(message) });
      }
    }, params.id);

    // Store the cleanup function
    mockWs._cleanup = stopSimulation;

    return mockWs;
  }

  const queryParams = new URLSearchParams(params);
  const wsUrl = `${config.WS_BASE_URL}${endpoint}?${queryParams.toString()}`;
  return new WebSocket(wsUrl);
};

// Metrics WebSocket
export const createMetricsWebSocket = (containerId, hostId = 'master') => {
  return createWebSocket('/wsmetrics', { id: containerId, host_id: hostId });
};

// Logs WebSocket
export const createLogsWebSocket = (containerId, filter = '') => {
  const params = { id: containerId };
  if (filter) params.filter = filter;
  return createWebSocket('/wslogs', params);
};

export default api;
