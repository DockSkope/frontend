// Configuration for the frontend application

// Get environment variables with fallbacks
const getEnvVar = (key, defaultValue) => {
  // In Vite, environment variables are available as import.meta.env
  if (import.meta.env[key]) {
    return import.meta.env[key];
  }
  // Fallback for development
  return defaultValue;
};

export const config = {
  // Set to true to use mock data instead of real API calls
  USE_MOCK_DATA: getEnvVar('VITE_USE_MOCK_DATA', 'false') === 'true',

  // Backend API configuration
  API_BASE_URL: getEnvVar('VITE_API_BASE_URL', 'http://localhost:9448'),
  BACKEND_URL: getEnvVar('VITE_BACKEND_URL', 'http://localhost:9448'),

  // WebSocket configuration
  WS_BASE_URL: getEnvVar('VITE_WS_BASE_URL', 'ws://localhost:9448'),

  // Development settings
  DEV_MODE: import.meta.env.DEV,

  // Refresh intervals (in seconds)
  REFRESH_INTERVALS: {
    CONTAINERS: 10,
    METRICS: 5,
    LOGS: 2,
    ALERTS: 30,
  },

  // UI Configuration
  UI: {
    THEME: getEnvVar('VITE_UI_THEME', 'light'), // 'light' or 'dark'
    LANGUAGE: getEnvVar('VITE_UI_LANGUAGE', 'en'),
    AUTO_REFRESH: getEnvVar('VITE_AUTO_REFRESH', 'true') === 'true',
    NOTIFICATIONS: getEnvVar('VITE_NOTIFICATIONS', 'true') === 'true',
  },
};

// Helper function to check if mock data should be used
export const shouldUseMockData = () => {
  return config.USE_MOCK_DATA;
};
