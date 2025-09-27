// Mock data for testing the frontend without backend

export const mockContainers = [
  {
    id: 'abc123def456',
    name: 'nginx-web-server',
    image: 'nginx:latest',
    status: 'running',
    cpu_percent: 12.5,
    memory_mb: 45.2,
    host_id: 'master',
    uptime: '2d 5h 32m',
    restart_count: 0,
    ports: ['80:80/tcp', '443:443/tcp'],
    started_at: '2024-01-13T05:30:00Z',
    finished_at: null,
    state: 'running',
  },
  {
    id: 'def789ghi012',
    name: 'postgres-database',
    image: 'postgres:13',
    status: 'running',
    cpu_percent: 8.3,
    memory_mb: 156.7,
    host_id: 'master',
    uptime: '1d 12h 45m',
    restart_count: 1,
    ports: ['5432:5432/tcp'],
    started_at: '2024-01-14T12:15:00Z',
    finished_at: null,
    state: 'running',
  },
  {
    id: 'ghi345jkl678',
    name: 'redis-cache',
    image: 'redis:6',
    status: 'running',
    cpu_percent: 3.1,
    memory_mb: 23.8,
    host_id: 'master',
    uptime: '3d 8h 15m',
    restart_count: 0,
    ports: ['6379:6379/tcp'],
    started_at: '2024-01-12T15:45:00Z',
    finished_at: null,
    state: 'running',
  },
  {
    id: 'jkl901mno234',
    name: 'backup-service',
    image: 'backup:latest',
    status: 'stopped',
    cpu_percent: 0,
    memory_mb: 0,
    host_id: 'agent-1',
    uptime: '0h 0m',
    restart_count: 5,
    ports: ['8080:8080/tcp'],
    started_at: '2024-01-14T10:00:00Z',
    finished_at: '2024-01-15T08:30:00Z',
    state: 'exited',
  },
  {
    id: 'mno567pqr890',
    name: 'elasticsearch',
    image: 'elasticsearch:7.17',
    status: 'running',
    cpu_percent: 25.4,
    memory_mb: 1024.8,
    host_id: 'agent-2',
    uptime: '5d 2h 18m',
    restart_count: 1,
    ports: ['9200:9200/tcp', '9300:9300/tcp'],
    started_at: '2024-01-10T21:42:00Z',
    finished_at: null,
    state: 'running',
  },
  {
    id: 'pqr123stu456',
    name: 'kibana-dashboard',
    image: 'kibana:7.17',
    status: 'running',
    cpu_percent: 15.2,
    memory_mb: 234.6,
    host_id: 'agent-2',
    uptime: '4d 18h 33m',
    restart_count: 0,
    ports: ['5601:5601/tcp'],
    started_at: '2024-01-11T05:27:00Z',
    finished_at: null,
    state: 'running',
  },
  {
    id: 'stu789vwx012',
    name: 'prometheus-metrics',
    image: 'prom/prometheus:latest',
    status: 'running',
    cpu_percent: 6.8,
    memory_mb: 67.3,
    host_id: 'master',
    uptime: '1w 2d 7h 45m',
    restart_count: 0,
    ports: ['9090:9090/tcp'],
    started_at: '2024-01-08T16:15:00Z',
    finished_at: null,
    state: 'running',
  },
  {
    id: 'vwx345yza678',
    name: 'grafana-dashboard',
    image: 'grafana/grafana:latest',
    status: 'running',
    cpu_percent: 4.2,
    memory_mb: 89.1,
    host_id: 'master',
    uptime: '2d 14h 22m',
    restart_count: 0,
    ports: ['3000:3000/tcp'],
    started_at: '2024-01-13T09:38:00Z',
    finished_at: null,
    state: 'running',
  },
];

export const mockLogs = [
  '2024-01-15T10:30:15.123Z [INFO] Server started on port 8080',
  '2024-01-15T10:30:16.456Z [INFO] Connected to database successfully',
  '2024-01-15T10:30:17.789Z [INFO] Redis cache initialized',
  '2024-01-15T10:30:18.012Z [WARN] High memory usage detected: 85%',
  '2024-01-15T10:30:19.345Z [ERROR] Failed to connect to external service',
  '2024-01-15T10:30:20.678Z [INFO] Request processed successfully',
  '2024-01-15T10:30:21.901Z [DEBUG] Processing user request: /api/users',
  '2024-01-15T10:30:22.234Z [INFO] Cache hit ratio: 92%',
  '2024-01-15T10:30:23.567Z [WARN] Slow query detected: 2.5s',
  '2024-01-15T10:30:24.890Z [ERROR] Database connection timeout',
  '2024-01-15T10:30:25.123Z [INFO] Health check passed',
  '2024-01-15T10:30:26.456Z [DEBUG] Memory usage: 156MB',
  '2024-01-15T10:30:27.789Z [INFO] Backup completed successfully',
  '2024-01-15T10:30:28.012Z [WARN] Disk space low: 15% remaining',
  '2024-01-15T10:30:29.345Z [INFO] New user registered: user123',
  '2024-01-15T10:30:30.678Z [ERROR] Authentication failed for user: admin',
  '2024-01-15T10:30:31.901Z [INFO] API rate limit exceeded for IP: 192.168.1.100',
  '2024-01-15T10:30:32.234Z [DEBUG] Request headers: Content-Type=application/json',
  '2024-01-15T10:30:33.567Z [INFO] SSL certificate renewed',
  '2024-01-15T10:30:34.890Z [WARN] High CPU usage: 78%',
];

export const mockAlertRules = [
  {
    id: 'cpu-alert-1',
    host_id: 'master',
    type: 'high_cpu',
    threshold: 80,
    pattern: '',
    container_id: 'abc123def456',
    enabled: true,
    email: 'admin@example.com',
    slack_webhook: '',
    auto_restart: false,
    auto_stop: false,
  },
  {
    id: 'memory-alert-1',
    host_id: 'master',
    type: 'high_memory',
    threshold: 85,
    pattern: '',
    container_id: 'def789ghi012',
    enabled: true,
    email: 'devops@example.com',
    slack_webhook: 'https://hooks.slack.com/services/xxx/yyy/zzz',
    auto_restart: false,
    auto_stop: false,
  },
  {
    id: 'log-pattern-alert',
    host_id: 'agent-1',
    type: 'log_pattern',
    threshold: 0,
    pattern: 'ERROR',
    container_id: 'ghi345jkl678',
    enabled: true,
    email: 'alerts@example.com',
    slack_webhook: '',
    auto_restart: true,
    auto_stop: false,
  },
  {
    id: 'disk-space-alert',
    host_id: 'agent-2',
    type: 'high_cpu',
    threshold: 90,
    pattern: '',
    container_id: 'pqr123stu456',
    enabled: false,
    email: 'admin@example.com',
    slack_webhook: '',
    auto_restart: false,
    auto_stop: true,
  },
];

export const mockAlertEvents = [
  {
    alert_id: 'cpu-alert-1',
    host_id: 'master',
    container_id: 'abc123def456',
    type: 'high_cpu',
    message: 'CPU usage exceeded threshold: 85%',
    timestamp: new Date(Date.now() - 300000), // 5 minutes ago
    restarted: false,
  },
  {
    alert_id: 'memory-alert-1',
    host_id: 'master',
    container_id: 'def789ghi012',
    type: 'high_memory',
    message: 'Memory usage exceeded threshold: 87%',
    timestamp: new Date(Date.now() - 600000), // 10 minutes ago
    restarted: false,
  },
  {
    alert_id: 'log-pattern-alert',
    host_id: 'agent-1',
    container_id: 'ghi345jkl678',
    type: 'log_pattern',
    message: "Log pattern 'ERROR' detected",
    timestamp: new Date(Date.now() - 900000), // 15 minutes ago
    restarted: true,
  },
];

export const mockMetrics = {
  cpu_history: [12.5, 15.2, 18.7, 14.3, 16.8, 13.1, 19.4, 17.2, 11.9, 20.1],
  memory_history: [45.2, 48.7, 52.3, 49.1, 55.8, 51.4, 58.2, 54.7, 47.9, 61.3],
  network_rx: 1024000,
  network_tx: 512000,
  disk_read: 2048000,
  disk_write: 1024000,
};

export const mockSystemInfo = {
  status: 'online',
  version: '1.0.0',
  uptime: '5d 12h 34m',
  containers: 8,
  alerts: 3,
  total_cpu: 45.2,
  total_memory: 2048.7,
  hosts: 3,
};

// Mock API responses
export const mockAPI = {
  getContainers: () => Promise.resolve({ data: mockContainers }),
  getContainerMetrics: () => Promise.resolve({ data: mockMetrics }),
  getContainerLogs: () => Promise.resolve({ data: mockLogs.join('\n') }),
  getAlertRules: () => Promise.resolve({ data: mockAlertRules }),
  createAlertRule: (alertRule) =>
    Promise.resolve({ data: { message: 'Alert rule created successfully' } }),
  updateAlertRule: (alertId, alertRule) =>
    Promise.resolve({ data: { message: 'Alert rule updated successfully' } }),
  deleteAlertRule: (alertId) =>
    Promise.resolve({ data: { message: 'Alert rule deleted successfully' } }),
  checkHealth: () => Promise.resolve({ data: mockSystemInfo }),
  exportContainers: () =>
    Promise.resolve({ data: JSON.stringify(mockContainers, null, 2) }),
  exportLogs: () => Promise.resolve({ data: mockLogs.join('\n') }),
  containerAction: (containerId, action) => {
    return Promise.resolve({
      data: {
        success: true,
        message: `Container ${action} action completed successfully`,
      },
    });
  },

  // Admin mock functions
  createBackup: () => {
    return Promise.resolve({
      data: {
        success: true,
        message: 'Backup created successfully with 3 files',
        backup_id: `backup_${Date.now()}`,
        timestamp: new Date().toISOString(),
        size: 1024000,
      },
    });
  },

  exportLogs: () => {
    return Promise.resolve({
      data: new Blob(['Mock log data'], { type: 'text/plain' }),
    });
  },

  getSystemHealth: () => {
    return Promise.resolve({
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
        overall_health: 'healthy',
        components: {
          database: {
            status: 'healthy',
            message: 'Database connection successful',
            last_check: new Date().toISOString(),
          },
          docker: {
            status: 'healthy',
            message: 'Docker daemon responding',
            last_check: new Date().toISOString(),
          },
          disk: {
            status: 'healthy',
            message: 'Disk space adequate',
            last_check: new Date().toISOString(),
          },
          memory: {
            status: 'healthy',
            message: 'Memory usage normal',
            last_check: new Date().toISOString(),
          },
          network: {
            status: 'healthy',
            message: 'Network connectivity good',
            last_check: new Date().toISOString(),
          },
        },
      },
    });
  },

  // Security mock functions
  getAccessLogs: () => {
    return Promise.resolve({
      data: [
        {
          id: 'log-1',
          user_id: 'user-1',
          username: 'admin@dockscope.com',
          action: 'Login',
          resource: '/auth/login',
          ip_address: '192.168.1.100',
          user_agent:
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          status: 'success',
        },
        {
          id: 'log-2',
          user_id: 'user-2',
          username: 'john@company.com',
          action: 'View Containers',
          resource: '/containers',
          ip_address: '192.168.1.101',
          user_agent:
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
          status: 'success',
        },
        {
          id: 'log-3',
          user_id: 'user-3',
          username: 'unknown@external.com',
          action: 'Login Attempt',
          resource: '/auth/login',
          ip_address: '203.0.113.50',
          user_agent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          status: 'failed',
        },
        {
          id: 'log-4',
          user_id: 'user-4',
          username: 'sarah@company.com',
          action: 'Create Alert',
          resource: '/alerts',
          ip_address: '192.168.1.102',
          user_agent:
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          status: 'success',
        },
        {
          id: 'log-5',
          user_id: 'user-1',
          username: 'admin@dockscope.com',
          action: 'System Backup',
          resource: '/admin/backup',
          ip_address: '192.168.1.100',
          user_agent:
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
          status: 'success',
        },
        {
          id: 'log-6',
          user_id: 'user-2',
          username: 'john@company.com',
          action: 'Export Logs',
          resource: '/admin/export-logs',
          ip_address: '192.168.1.101',
          user_agent:
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          status: 'success',
        },
      ],
    });
  },

  // User management mock functions
  getUsers: () => {
    return Promise.resolve({
      data: [
        {
          id: 'user-1',
          name: 'Admin User',
          email: 'admin@dockscope.com',
          role: 'admin',
          status: 'active',
          permissions:
            '{"dashboard":true,"containers":true,"logs":true,"alerts":true,"users":true,"admin":true}',
          created_at: new Date(
            Date.now() - 30 * 24 * 60 * 60 * 1000
          ).toISOString(),
          updated_at: new Date().toISOString(),
          last_login: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'user-2',
          name: 'John Developer',
          email: 'john@company.com',
          role: 'developer',
          status: 'active',
          permissions:
            '{"dashboard":true,"containers":true,"logs":true,"alerts":true,"users":false,"admin":false}',
          created_at: new Date(
            Date.now() - 60 * 24 * 60 * 60 * 1000
          ).toISOString(),
          updated_at: new Date().toISOString(),
          last_login: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'user-3',
          name: 'Sarah Operator',
          email: 'sarah@company.com',
          role: 'operator',
          status: 'active',
          permissions:
            '{"dashboard":true,"containers":true,"logs":false,"alerts":true,"users":false,"admin":false}',
          created_at: new Date(
            Date.now() - 35 * 24 * 60 * 60 * 1000
          ).toISOString(),
          updated_at: new Date().toISOString(),
          last_login: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        },
        {
          id: 'user-4',
          name: 'Mike Viewer',
          email: 'mike@company.com',
          role: 'viewer',
          status: 'inactive',
          permissions:
            '{"dashboard":true,"containers":false,"logs":false,"alerts":false,"users":false,"admin":false}',
          created_at: new Date(
            Date.now() - 90 * 24 * 60 * 60 * 1000
          ).toISOString(),
          updated_at: new Date().toISOString(),
          last_login: null,
        },
      ],
    });
  },

  createUser: (userData) => {
    return Promise.resolve({
      data: {
        id: `user-${Date.now()}`,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        status: userData.status || 'active',
        permissions: JSON.stringify(userData.permissions || {}),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  },

  updateUser: (userId, userData) => {
    return Promise.resolve({
      data: {
        id: userId,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        status: userData.status,
        permissions: JSON.stringify(userData.permissions || {}),
        updated_at: new Date().toISOString(),
      },
    });
  },

  deleteUser: (userId) => {
    return Promise.resolve({
      data: { message: 'User deleted successfully' },
    });
  },

  getUser: (userId) => {
    return Promise.resolve({
      data: {
        id: userId,
        name: 'Sample User',
        email: 'sample@example.com',
        role: 'user',
        status: 'active',
        permissions:
          '{"dashboard":true,"containers":false,"logs":false,"alerts":false,"users":false,"admin":false}',
        created_at: new Date(
          Date.now() - 30 * 24 * 60 * 60 * 1000
        ).toISOString(),
        updated_at: new Date().toISOString(),
        last_login: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
    });
  },

  // Activity mock data
  getActivities: () => {
    return Promise.resolve({
      data: [
        {
          id: 'activity-1',
          type: 'container_start',
          title: 'nginx container started',
          description: 'Container nginx is now running',
          timestamp: new Date(Date.now() - 2 * 60 * 1000),
          container_id: 'nginx-1',
          severity: 'info',
        },
        {
          id: 'activity-2',
          type: 'resource_alert',
          title: 'High CPU usage on db-influxdb-1',
          description: '85.2% CPU usage detected',
          timestamp: new Date(Date.now() - 5 * 60 * 1000),
          container_id: 'db-influxdb-1',
          severity: 'warning',
        },
        {
          id: 'activity-3',
          type: 'user_action',
          title: 'User logged in',
          description: 'Admin user accessed the dashboard',
          timestamp: new Date(Date.now() - 10 * 60 * 1000),
          user_id: 'user-1',
          severity: 'info',
        },
        {
          id: 'activity-4',
          type: 'system_event',
          title: 'System backup completed',
          description:
            'Automatic backup of container data completed successfully',
          timestamp: new Date(Date.now() - 15 * 60 * 1000),
          severity: 'info',
        },
        {
          id: 'activity-5',
          type: 'container_stop',
          title: 'demo_alpine container stopped',
          description: 'Container demo_alpine has been stopped',
          timestamp: new Date(Date.now() - 20 * 60 * 1000),
          container_id: 'demo_alpine',
          severity: 'info',
        },
      ],
    });
  },

  logActivity: (activity) => {
    return Promise.resolve({
      data: {
        message: 'Activity logged successfully',
        id: activity.id || `activity-${Date.now()}`,
      },
    });
  },

  // SMTP Configuration mock data
  getSmtpSettings: () => {
    return Promise.resolve({
      data: {
        enabled: false,
        host: '',
        port: 587,
        username: '',
        password: '',
        fromEmail: '',
        fromName: 'DockScope Alerts',
        useTLS: true,
        useSSL: false,
      },
    });
  },

  saveSmtpSettings: (settings) => {
    return Promise.resolve({
      data: {
        message: 'SMTP settings saved successfully',
        settings: settings,
      },
    });
  },

  testSmtpConnection: (settings) => {
    // Simulate connection test
    return new Promise((resolve) => {
      setTimeout(() => {
        if (settings.host && settings.username && settings.password) {
          resolve({
            data: {
              success: true,
              message: 'SMTP connection test successful',
            },
          });
        } else {
          resolve({
            data: {
              success: false,
              message: 'SMTP connection test failed: Invalid credentials',
            },
          });
        }
      }, 1000);
    });
  },

  sendEmailAlert: (alertEvent) => {
    return Promise.resolve({
      data: {
        success: true,
        message: 'Email alert sent successfully',
        email: alertEvent.email || 'test@example.com',
      },
    });
  },

  testEmailAlert: (testAlert) => {
    return Promise.resolve({
      data: {
        success: true,
        message: 'Test email alert sent successfully',
        email: testAlert.email || 'test@example.com',
      },
    });
  },

  // Security scan mock functions
  scanContainer: (scanData) => {
    return Promise.resolve({
      data: {
        id: `scan-${Date.now()}`,
        container_id: scanData.container_id || 'unknown',
        image_name: scanData.image_name || 'unknown',
        scan_date: new Date().toISOString(),
        risk_level: 'MEDIUM',
        status: 'COMPLETED',
        vulnerabilities: [
          {
            cve: 'CVE-2023-1234',
            severity: 'HIGH',
            description: 'SQL injection vulnerability detected',
            package: 'mysql-connector',
            version: '8.0.28',
            fixed_in: '8.0.32',
            score: 8.5,
          },
          {
            cve: 'CVE-2023-5678',
            severity: 'MEDIUM',
            description: 'Cross-site scripting vulnerability',
            package: 'express',
            version: '4.17.1',
            fixed_in: '4.18.2',
            score: 6.2,
          },
        ],
      },
    });
  },

  getSecurityScans: () => {
    return Promise.resolve({
      data: [
        {
          id: 'scan-1',
          container_id: '017eb38a8e2d',
          image_name: 'redis:alpine',
          scan_date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          risk_level: 'LOW',
          status: 'COMPLETED',
        },
        {
          id: 'scan-2',
          container_id: 'cb9d390ac375',
          image_name: 'nginx:alpine',
          scan_date: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
          risk_level: 'MEDIUM',
          status: 'COMPLETED',
        },
      ],
    });
  },

  generateComplianceReport: (reportData) => {
    return Promise.resolve({
      data: {
        id: `report-${Date.now()}`,
        report_type: reportData.report_type || 'Universal Security Assessment',
        generated_at: new Date().toISOString(),
        status: 'COMPLETED',
        findings: [
          {
            category: 'Container Runtime',
            severity: 'Critical',
            description: 'Container running as root user',
            recommendation: 'Run container with non-root user',
            cve: null,
            package: null,
            version: null,
          },
          {
            category: 'Network Security',
            severity: 'High',
            description: 'Too many ports exposed',
            recommendation: 'Minimize exposed ports and use reverse proxy',
            cve: null,
            package: null,
            version: null,
          },
          {
            category: 'Data Security',
            severity: 'Medium',
            description: 'Missing volume encryption',
            recommendation: 'Implement volume encryption for sensitive data',
            cve: null,
            package: null,
            version: null,
          },
        ],
        summary: {
          total_findings: 3,
          critical: 1,
          high: 1,
          medium: 1,
          low: 0,
        },
      },
    });
  },

  getComplianceReports: () => {
    return Promise.resolve({
      data: [
        {
          id: 'report-1',
          report_type: 'Universal Security Assessment',
          generated_at: new Date(
            Date.now() - 1 * 24 * 60 * 60 * 1000
          ).toISOString(),
          status: 'COMPLETED',
        },
        {
          id: 'report-2',
          report_type: 'Docker CIS Benchmark',
          generated_at: new Date(
            Date.now() - 3 * 24 * 60 * 60 * 1000
          ).toISOString(),
          status: 'COMPLETED',
        },
      ],
    });
  },

  // Settings mock functions
  getSettings: () => {
    return Promise.resolve({
      data: [
        {
          id: 1,
          key: 'refreshInterval',
          value: '10',
          category: 'general',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: 2,
          key: 'autoRefresh',
          value: 'true',
          category: 'general',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: 3,
          key: 'notifications',
          value: 'true',
          category: 'system',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
    });
  },

  saveSetting: (key, value, category = 'general') => {
    return Promise.resolve({
      data: {
        success: true,
        message: 'Setting saved successfully',
        key: key,
        value: value,
        category: category,
      },
    });
  },

  saveSettings: (settings) => {
    return Promise.resolve({
      data: {
        success: true,
        message: 'Settings saved successfully',
        settings: settings,
      },
    });
  },

  deleteSetting: (key) => {
    return Promise.resolve({
      data: {
        success: true,
        message: 'Setting deleted successfully',
        key: key,
      },
    });
  },
};

// Simulate real-time data updates
export const simulateRealTimeData = (callback, interval = 5000) => {
  const intervalId = setInterval(() => {
    // Simulate random metric changes
    const updatedContainers = mockContainers.map((container) => ({
      ...container,
      cpu_percent: Math.max(
        0,
        Math.min(100, container.cpu_percent + (Math.random() - 0.5) * 10)
      ),
      memory_mb: Math.max(0, container.memory_mb + (Math.random() - 0.5) * 20),
    }));

    callback(updatedContainers);
  }, interval);

  return () => clearInterval(intervalId);
};

// Simulate WebSocket messages
export const simulateWebSocketMessages = (callback, containerId) => {
  const messages = [
    {
      type: 'metrics',
      data: { cpu: 15.2, memory: 48.7, timestamp: Date.now() },
    },
    {
      type: 'log',
      data: `[${new Date().toISOString()}] [INFO] Processing request...`,
    },
    {
      type: 'metrics',
      data: { cpu: 18.7, memory: 52.3, timestamp: Date.now() },
    },
    {
      type: 'log',
      data: `[${new Date().toISOString()}] [DEBUG] Cache hit: 94%`,
    },
    {
      type: 'metrics',
      data: { cpu: 14.3, memory: 49.1, timestamp: Date.now() },
    },
  ];

  let messageIndex = 0;
  const intervalId = setInterval(() => {
    const message = messages[messageIndex % messages.length];
    callback(message);
    messageIndex++;
  }, 2000);

  return () => clearInterval(intervalId);
};
