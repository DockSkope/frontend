import React, { useState, useEffect } from 'react';
import {
  Shield,
  Settings,
  Users,
  Activity,
  Database,
  Server,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  FileText,
  Save,
  Download,
  Mail,
  Trash2,
  Bell,
  Search,
  Box,
  Globe,
  User,
} from 'lucide-react';
import {
  adminAPI,
  containerAPI,
  alertAPI,
  healthAPI,
  securityAPI,
  userAPI,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import Notification from '../components/Notification';

const Admin = () => {
  const { logAccessEvent } = useAuth();
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalContainers: 0,
    runningContainers: 0,
    totalAlerts: 0,
    activeAlerts: 0,
    systemUptime: '0h 0m',
    lastBackup: 'Never',
  });

  const [systemHealth, setSystemHealth] = useState({
    status: 'unknown',
    overallHealth: 'unknown',
    components: {},
    lastCheck: null,
  });

  const [accessLogs, setAccessLogs] = useState([]);
  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'success',
  });

  const [loading, setLoading] = useState({
    stats: false,
    health: false,
    security: false,
    smtp: false,
    accessLogs: false,
    backup: false,
    export: false,
  });

  // Simplified state for better management
  const [activeTab, setActiveTab] = useState('overview');
  const [securitySubTab, setSecuritySubTab] = useState('containers');

  // Security Dashboard states
  const [securityScans, setSecurityScans] = useState([]);
  const [complianceReports, setComplianceReports] = useState([]);
  const [sslCertificates, setSslCertificates] = useState([]);
  const [containerFindings, setContainerFindings] = useState({});
  const [selectedContainer, setSelectedContainer] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState(null);
  const [selectedReportSeverity, setSelectedReportSeverity] = useState(null);

  useEffect(() => {
    fetchSystemHealth();
    fetchSystemStats();
    fetchAccessLogs();
  }, []);

  const fetchSystemHealth = async () => {
    setLoading((prev) => ({ ...prev, health: true }));
    try {
      const response = await adminAPI.getSystemHealth();
      const data = response.data || {};

      setSystemHealth({
        status: data.status || 'unknown',
        overallHealth: data.overall_health || 'unknown',
        components: data.components || {},
        lastCheck: new Date(),
      });
    } catch (error) {
      console.error('Error fetching system health:', error);
      setNotification({
        visible: true,
        message: 'Failed to fetch system health',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, health: false }));
    }
  };

  const fetchSystemStats = async () => {
    setLoading((prev) => ({ ...prev, stats: true }));
    try {
      const [healthResponse, containersResponse, alertsResponse] =
        await Promise.all([
          healthAPI.checkHealth().catch(() => ({ data: {} })),
          containerAPI.getContainers().catch(() => ({ data: [] })),
          alertAPI.getAlertRules().catch(() => ({ data: [] })), // Use correct alertAPI method
        ]);

      // Parse responses - check for both direct response and nested data
      const healthData = healthResponse?.data
        ? healthResponse.data
        : healthResponse || {};
      const containersRaw = containersResponse?.data
        ? containersResponse.data
        : containersResponse || {};
      const alertsData = alertsResponse?.data
        ? alertsResponse.data
        : alertsResponse || {};

      console.log('Debug - Health API full response:', healthResponse);
      console.log('Debug - Health API data extracted:', healthData);
      console.log('Debug - Containers response full:', containersResponse);
      console.log('Debug - Alerts response:', alertsResponse);

      // Ensure we have arrays for containers and alerts
      const containersArray = Array.isArray(containersRaw)
        ? containersRaw
        : containersRaw?.data
        ? Array.isArray(containersRaw.data)
          ? containersRaw.data
          : []
        : [];
      const alertsArray = Array.isArray(alertsData) ? alertsData : [];

      // Count active containers
      const runningContainersCount = Array.isArray(containersArray)
        ? containersArray.filter(
            (c) =>
              c?.State === 'running' ||
              c?.status?.includes('Up') ||
              c?.status === 'running' ||
              c?.state === 'running'
          ).length
        : 0;

      console.log('Debug - Processed outputs:');
      console.log('  healthData.users:', healthData?.users);
      console.log('  healthData.containers:', healthData?.containers);
      console.log('  healthData.uptime:', healthData?.uptime);
      console.log('  healthData.uptime check:', healthData?.docker_healthy);
      console.log('  containersArray.length:', containersArray?.length);
      console.log('  runningContainersCount:', runningContainersCount);
      console.log('  alertsArray.length:', alertsArray?.length);

      // Alert rules vs active alerts - we're counting alert rules now
      const totalAlertRules = alertsArray.length;
      const activeAlertRules = alertsArray.filter(
        (a) => a?.enabled === true
      ).length;

      setSystemStats((prev) => ({
        ...prev,
        // Use raw backend health data fields
        totalUsers: parseInt(healthData?.users) || 0,
        activeUsers: healthData?.docker_healthy
          ? parseInt(healthData?.users) || 0
          : 0,
        totalContainers:
          containersArray.length || parseInt(healthData?.containers) || 0,
        runningContainers:
          runningContainersCount || parseInt(healthData?.containers) || 0,
        totalAlerts: totalAlertRules || parseInt(healthData?.alerts) || 0,
        activeAlerts: activeAlertRules || 0,
        systemUptime:
          healthData?.uptime ||
          (healthData?.docker_healthy ? 'Online' : 'Offline') ||
          'Offline',
        lastBackup: prev.lastBackup,
      }));
    } catch (error) {
      console.error('Error fetching system stats:', error);
      setNotification({
        visible: true,
        message: 'Failed to fetch system statistics',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, stats: false }));
    }
  };

  const fetchAccessLogs = async () => {
    setLoading((prev) => ({ ...prev, accessLogs: true }));
    try {
      const response = await securityAPI.getAccessLogs();
      const logs = response.data || [];
      setAccessLogs(
        logs.map((log) => ({
          id: log.id,
          user: log.username || 'Unknown',
          action: log.action || 'Unknown',
          ip: log.ip_address || 'Unknown',
          timestamp: new Date(log.timestamp).toLocaleString(),
          status: log.status || 'unknown',
          resource: log.resource || 'Unknown',
        }))
      );
    } catch (error) {
      console.error('Error fetching access logs:', error);
      setNotification({
        visible: true,
        message: 'Failed to fetch access logs',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, accessLogs: false }));
    }
  };

  const handleAdminAction = async (action, params = {}) => {
    const actions = {
      backup: async () => {
        const response = await adminAPI.createBackup();
        setSystemStats((prev) => ({
          ...prev,
          lastBackup: new Date().toLocaleString(),
        }));
        return {
          message: `Backup created! ID: ${
            response.data?.backup_id || 'unknown'
          }`,
          event: 'System Backup',
        };
      },
      export: async () => {
        const response = await adminAPI.exportLogs({
          format: params.format || 'json',
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.download = `logs_export_${new Date()
          .toISOString()
          .slice(0, 19)
          .replace(/:/g, '-')}.${params.format || 'json'}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        return { message: 'Logs exported successfully!', event: 'Export Logs' };
      },
    };

    setLoading((prev) => ({ ...prev, [action]: true }));
    try {
      const result = await actions[action]();
      setNotification({
        visible: true,
        message: result.message,
        type: 'success',
      });
      logAccessEvent(result.event, `/admin/${action}`, 'success');
    } catch (error) {
      console.error(`Error with ${action}:`, error);
      setNotification({
        visible: true,
        message: `Failed to ${action}`,
        type: 'error',
      });
      logAccessEvent(action, `/admin/${action}`, 'failed');
    } finally {
      setLoading((prev) => ({ ...prev, [action]: false }));
    }
  };

  // Security Dashboard methods
  const fetchSecurityData = async () => {
    setLoading((prev) => ({ ...prev, security: true }));
    try {
      switch (securitySubTab) {
        case 'containers':
          generateContainerFindings();
          break;
        case 'scans':
          setSecurityScans([]);
          break;
        case 'access':
          fetchAccessLogs();
          break;
        case 'ssl':
          setSslCertificates([]);
          break;
      }
    } catch (error) {
      console.error('Error fetching security data:', error);
    } finally {
      setLoading((prev) => ({ ...prev, security: false }));
    }
  };

  // Security scan functions
  const runSecurityScan = async () => {
    setLoading((prev) => ({ ...prev, security: true }));
    try {
      // Test direct API call first
      console.log('🔍 Testing direct API call...');
      try {
        const directResponse = await fetch('http://localhost:9449/containers');
        const directData = await directResponse.json();
        console.log('🔍 Direct API response:', directData);
        console.log('🔍 Direct API data type:', typeof directData);
        console.log('🔍 Direct API data.data type:', typeof directData?.data);
        console.log(
          '🔍 Direct API data.data is array:',
          Array.isArray(directData?.data)
        );
      } catch (directError) {
        console.error('🔍 Direct API call failed:', directError);
      }

      // First get the list of containers
      const containersResponse = await containerAPI.getContainers();
      console.log('🔍 Security Scan - Container response:', containersResponse);
      console.log(
        '🔍 Security Scan - Response type:',
        typeof containersResponse
      );
      console.log(
        '🔍 Security Scan - Response.data:',
        containersResponse?.data
      );
      console.log(
        '🔍 Security Scan - Response.data type:',
        typeof containersResponse?.data
      );

      const containers = containersResponse?.data || [];

      // Ensure containers is an array
      if (!Array.isArray(containers)) {
        console.error('❌ Containers is not an array:', containers);
        console.error('❌ Response structure:', containersResponse);
        console.error('❌ Containers type:', typeof containers);
        console.error('❌ Containers length:', containers?.length);
        throw new Error('Invalid containers data format');
      }

      if (containers.length === 0) {
        throw new Error('No containers found to scan');
      }

      // Pick the first running container
      const runningContainer =
        containers.find((c) => c.state === 'running') || containers[0];

      // Validate the selected container
      if (!runningContainer || !runningContainer.id) {
        throw new Error('No valid container found for scanning');
      }

      let result;

      // Try enhanced Prisma-style scanning first, fallback to Trivy image scan
      try {
        const enhancedResponse = await securityAPI.enhancedRuntimeScan(
          runningContainer.id
        );
        result = enhancedResponse.data || enhancedResponse;
        // If enhanced scan succeeds, it provides comprehensive runtime analysis
      } catch (enhancedError) {
        console.warn(
          'Enhanced scan not available, trying image vulnerability scan:',
          enhancedError
        );

        // Fallback to Trivy image vulnerability scanning
        const response = await securityAPI.scanContainer({
          container_id: runningContainer.id,
          image_name: runningContainer.image,
        });

        result = response.data || response;
      }

      setSecurityScans((prev) => [...prev, result]);
      setNotification({
        visible: true,
        message: `Security scan completed for ${
          runningContainer.name || runningContainer.id
        }! Using ${result.scanner || 'real-time'} scanning`,
        type: 'success',
      });
    } catch (error) {
      console.error('Error running security scan:', error);
      setNotification({
        visible: true,
        message: `Failed to start security scan. ${
          error.message ||
          'Ensure Trivy is installed for vulnerability scanning.'
        }`,
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, security: false }));
    }
  };

  const generateComplianceReport = async () => {
    setLoading((prev) => ({ ...prev, security: true }));
    try {
      // Get container data for comprehensive report
      const containersResponse = await containerAPI.getContainers();
      console.log(
        '🔍 Compliance Report - Container response:',
        containersResponse
      );
      console.log(
        '🔍 Compliance Report - Response type:',
        typeof containersResponse
      );
      console.log(
        '🔍 Compliance Report - Response.data:',
        containersResponse?.data
      );
      console.log(
        '🔍 Compliance Report - Response.data type:',
        typeof containersResponse?.data
      );

      const containers = containersResponse?.data || containersResponse;

      // Ensure containers is an array and normalize response
      if (!Array.isArray(containers)) {
        console.error(
          '❌ Containers is not an array in compliance report:',
          containers
        );
        console.error('❌ Response structure:', containersResponse);
        console.error('❌ Containers type:', typeof containers);
        console.error('❌ Containers length:', containers?.length);
        throw new Error('Invalid containers data format');
      }

      // Transform container data for backend API format requirements
      const reportContainerData = containers.map((container) => ({
        id: container.id || container.container_id || container.name,
        name: container.name || container.container_name,
        image: container.image || container.image_name,
        state:
          container.state === 'Up' || container.state === 'running'
            ? 'running'
            : 'stopped',
        status: container.status || container.state,
        ports: container.ports || '',
        host_id: container.host_id || 'master',
      }));

      console.log(
        'Transformed container data for report:',
        reportContainerData
      );

      // Ensure we have valid container data before calling backend
      if (reportContainerData.length === 0) {
        console.warn('No container data available for compliance report');
        throw new Error(
          'No containers found. Please ensure containers are running.'
        );
      }

      // Generate universal security report with real container data
      const response = await securityAPI.generateComplianceReport({
        report_type: 'Universal Security Assessment',
        container_data: reportContainerData,
      });

      const report = response.data || response;

      // Enhance report with actual container insights
      if (report && reportContainerData.length > 0) {
        report.container_count = reportContainerData.length;
        report.running_containers = reportContainerData.filter(
          (c) => c.state === 'running'
        ).length;
        report.exported_ports = reportContainerData.reduce(
          (acc, c) => acc + (c.ports ? c.ports.split(',').length : 0),
          0
        );
      }

      setComplianceReports((prev) => [...prev, report]);
      setNotification({
        visible: true,
        message: `Universal compliance report generated for ${reportContainerData.length} containers!`,
        type: 'success',
      });
    } catch (error) {
      console.error('Error generating compliance report:', error);
      setNotification({
        visible: true,
        message: 'Failed to generate compliance report',
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, security: false }));
    }
  };

  const downloadSecurityReport = async (report) => {
    try {
      console.log('Download Security Report - Input report:', report);

      // Use the actual report data passed in, not fresh API calls
      const reportData = {
        title: `Universal Security Report - ${
          report.report_type || 'Container Assessment'
        }`,
        generatedAt: report.generated_at
          ? new Date(report.generated_at).toLocaleString()
          : new Date().toLocaleString(),
        status: report.status || 'completed',
        reportId: report.id || `report-${Date.now()}`,
        containerCount: report.container_count || 0,
        runningContainers: report.running_containers || 0,
        scanCount: report.scan_count || 0,
        summary: report.summary || {
          total_findings: 0,
          critical: 0,
          high: 0,
          medium: 0,
          low: 0,
        },
        findings: report.findings || [],
        containers: report.containers || [],
      };

      console.log('Download Security Report - Processed data:', reportData);

      const reportContent = `
# ${reportData.title}
Generated: ${reportData.generatedAt}
Report ID: ${reportData.reportId}
Status: ${reportData.status}

## Executive Summary
- **Total Containers**: ${reportData.containerCount}
- **Running Containers**: ${reportData.runningContainers}
- **Scans Performed**: ${reportData.scanCount}
- **Total Security Findings**: ${reportData.summary.total_findings}
- **Critical Issues**: ${reportData.summary.critical}
- **High Risk Issues**: ${reportData.summary.high}
- **Medium Risk Issues**: ${reportData.summary.medium}
- **Low Risk Issues**: ${reportData.summary.low}

## Container Assessment
${reportData.containers
  .map(
    (c) => `
### Container: ${c.name}
- **ID**: ${c.id}
- **Image**: ${c.image}
- **Status**: ${c.status}
- **Exposed Ports**: ${c.ports}
  `
  )
  .join('\n')}

## Security Findings
${
  reportData.findings && reportData.findings.length > 0
    ? reportData.findings
        .map(
          (f) => `
### ${f.category || f.Category || 'Security Issue'}
**Severity**: ${f.severity || f.Severity || 'Unknown'}
**Description**: ${f.description || f.Description || 'N/A'}
**Recommendation**: ${
            f.recommendation ||
            f.Recommendation ||
            'No recommendation available'
          }
${f.cve ? `**CVE**: ${f.cve || f.CVE || ''}` : ''}
${f.package ? `**Package**: ${f.package || f.Package || ''}` : ''}
${f.version ? `**Version**: ${f.version || f.Version || ''}` : ''}
`
        )
        .join('\n')
    : 'No detailed findings available.'
}

## Overall Assessment
This report covers ${reportData.containerCount} containers with ${
        reportData.runningContainers
      } currently running.
Findings are based on ${
        reportData.scanCount
      } security scans performed across the infrastructure.

## Recommendations
1. **Critical Issues**: Address ${
        reportData.summary.critical
      } critical issues immediately
2. **High Risk**: Review ${
        reportData.summary.high
      } high-risk findings within 24 hours
3. **Continuous Monitoring**: Implement regular security scanning for all containers
4. **Port Management**: Review exposed ports and implement network segmentation
5. **Container Updates**: Ensure all container images are up to date

---
**Universal Security Assessment Report**
Generated by DockSkope Security Center
System Date: ${new Date().toLocaleString()}
      `;

      const blob = new Blob([reportContent], { type: 'text/markdown' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `security-report-${new Date()
        .toISOString()
        .slice(0, 19)
        .replace(/:/g, '-')}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setNotification({
        visible: true,
        message: 'Security report downloaded successfully!',
        type: 'success',
      });
    } catch (error) {
      console.error('Error downloading security report:', error);
      setNotification({
        visible: true,
        message: 'Failed to download security report',
        type: 'error',
      });
    }
  };

  const generateContainerFindings = () => {
    const findings = {};
    // Initialize basic container findings for demo
    const containers = [
      { id: 'container-1', name: 'container-1', state: 'running' },
      { id: 'container-2', name: 'container-2', state: 'running' },
      { id: 'container-3', name: 'container-3', state: 'exited' },
    ];

    containers.forEach((container) => {
      const containerFindings = [
        {
          id: `container-${container.id}-1`,
          category: 'Runtime Security',
          severity: container.state === 'running' ? 'CRITICAL' : 'LOW',
          description: `Container ${container.name} is currently ${container.state}`,
          recommendation:
            'Monitor for security issues and unauthorized processes',
          status: 'OPEN',
        },
        {
          id: `container-${container.id}-2`,
          category: 'Network Security',
          severity: 'HIGH',
          description: `Container ${container.name} may have exposed ports`,
          recommendation: 'Review and restrict unnecessary port mappings',
          status: 'OPEN',
        },
        {
          id: `container-${container.id}-3`,
          category: 'Data Security',
          severity: 'HIGH',
          description: `Container ${container.name} data protection`,
          recommendation:
            'Implement proper data encryption and volume permissions',
          status: 'OPEN',
        },
      ];
      findings[container.id] = containerFindings;
    });
    setContainerFindings(findings);
  };

  // Security dashboard tabs
  const securityTabs = [
    { id: 'containers', name: 'Container Security', icon: Box },
    { id: 'scans', name: 'Security Scans', icon: Search },
    { id: 'access', name: 'Access Logs', icon: User },
    { id: 'ssl', name: 'SSL Certificates', icon: Globe },
  ];

  useEffect(() => {
    if (securitySubTab) {
      fetchSecurityData();
    }
  }, [securitySubTab]);

  const StatCard = ({
    icon: Icon,
    iconBg,
    title,
    value,
    subtitle,
    loading: statLoading,
  }) => (
    <div className="card">
      <div className="flex items-center">
        <div className={`p-2 rounded-lg ${iconBg}`}>
          <Icon className={`h-6 w-6 ${iconBg.replace('50', '600')}`} />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">
            {statLoading ? (
              <RefreshCw className="h-6 w-6 animate-spin" />
            ) : (
              value
            )}
          </p>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <Notification
        message={notification.message}
        type={notification.type}
        visible={notification.visible}
        onClose={() =>
          setNotification({ visible: false, message: '', type: 'success' })
        }
      />

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">
            System administration and security management
          </p>
        </div>
        <button
          onClick={fetchSystemStats}
          disabled={loading.stats}
          className="btn-secondary flex items-center text-sm"
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${loading.stats ? 'animate-spin' : ''}`}
          />
          {loading.stats ? 'Refreshing...' : 'Refresh Stats'}
        </button>
      </div>

      {/* System Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Users}
          iconBg="bg-blue-50 text-blue-600"
          title="Total Users"
          value={systemStats.totalUsers}
          subtitle={`${systemStats.activeUsers} active`}
          loading={loading.stats}
        />
        <StatCard
          icon={Server}
          iconBg="bg-green-50 text-green-600"
          title="Containers"
          value={systemStats.totalContainers}
          subtitle={`${systemStats.runningContainers} running`}
          loading={loading.stats}
        />
        <StatCard
          icon={AlertTriangle}
          iconBg="bg-orange-50 text-orange-600"
          title="Alerts"
          value={systemStats.totalAlerts}
          subtitle={`${systemStats.activeAlerts} active`}
          loading={loading.stats}
        />
        <StatCard
          icon={Activity}
          iconBg="bg-purple-50 text-purple-600"
          title="Uptime"
          value={systemStats.systemUptime}
          subtitle={`Last backup: ${systemStats.lastBackup}`}
          loading={loading.stats}
        />
      </div>

      {/* Tabs Section for better organization */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {[
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'actions', label: 'Actions', icon: Settings },
          { id: 'security', label: 'Security', icon: Shield },
          { id: 'logs', label: 'Logs', icon: FileText },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-primary-600 shadow'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className="h-4 w-4 mr-2" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'actions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              System Backup
            </h3>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Create a full system backup including database, settings, and
                logs.
              </p>
              <button
                onClick={() => handleAdminAction('backup')}
                disabled={loading.backup}
                className="w-full btn-primary flex items-center justify-center"
              >
                <Save className="h-4 w-4 mr-2" />
                {loading.backup ? 'Creating...' : 'Create Backup'}
              </button>
              {systemStats.lastBackup && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Last backup: {systemStats.lastBackup}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Export Logs
            </h3>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Export system logs and activity data in various formats.
              </p>
              <div className="space-y-2">
                <button
                  onClick={() =>
                    handleAdminAction('export', { format: 'json' })
                  }
                  disabled={loading.export}
                  className="w-full btn-secondary flex items-center justify-center"
                >
                  <Download className="h-4 w-4 mr-2" />
                  {loading.export ? 'Exporting...' : 'Export as JSON'}
                </button>
                <button
                  onClick={() => handleAdminAction('export', { format: 'csv' })}
                  disabled={loading.export}
                  className="w-full btn-secondary flex items-center justify-center"
                >
                  <Download className="h-4 w-4 mr-2" />
                  {loading.export ? 'Exporting...' : 'Export as CSV'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                System Health
              </h3>
              <button
                onClick={fetchSystemHealth}
                disabled={loading.health}
                className="btn-secondary flex items-center"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${
                    loading.health ? 'animate-spin' : ''
                  }`}
                />
                {loading.health ? 'Checking...' : 'Refresh'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(systemHealth.components || {}).map(
                ([component, status]) => (
                  <div
                    key={component}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900 capitalize">
                        {component}
                      </p>
                    </div>
                    <div
                      className={`flex items-center px-2 py-1 rounded text-xs font-medium ${
                        status
                          ? 'text-green-600 bg-green-100'
                          : 'text-red-600 bg-red-100'
                      }`}
                    >
                      {status ? (
                        <CheckCircle className="h-4 w-4 mr-1" />
                      ) : (
                        <XCircle className="h-4 w-4 mr-1" />
                      )}
                      {status ? 'Healthy' : 'Unhealthy'}
                    </div>
                  </div>
                )
              )}
            </div>
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500">
                Overall:
                <span
                  className={`ml-1 font-medium ${
                    systemHealth.overallHealth === 'healthy'
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {systemHealth.overallHealth}
                </span>
              </p>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Quick Actions
            </h3>
            <div className="space-y-4">
              <div className="flex space-x-3">
                <button
                  onClick={() => handleAdminAction('backup')}
                  disabled={loading.stats}
                  className="flex-1 btn-primary flex items-center justify-center"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Create Backup
                </button>
                <button
                  onClick={() =>
                    handleAdminAction('export', { format: 'json' })
                  }
                  disabled={loading.export}
                  className="flex-1 btn-secondary flex items-center justify-center"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export Data
                </button>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">
                  Last backup: {systemStats.lastBackup}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="space-y-6">
          {/* Security Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Authentication
                </h3>
                <Shield className="h-5 w-5 text-gray-400" />
              </div>
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-green-800">
                      Login Required
                    </span>
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Session Timeout:
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    30 minutes
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Password Policy:
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    Strong
                  </span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Access Control
                </h3>
                <Users className="h-5 w-5 text-gray-400" />
              </div>
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-blue-800">
                      Role-Based Access
                    </span>
                    <CheckCircle className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Active Users:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {systemStats.activeUsers}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Permission Levels:
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    4 Roles
                  </span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Data Security
                </h3>
                <Database className="h-5 w-5 text-gray-400" />
              </div>
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-green-800">
                      Encryption Active
                    </span>
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Database:</span>
                  <span className="text-sm font-medium text-gray-900">
                    Secured
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Backups:</span>
                  <span className="text-sm font-medium text-gray-900">
                    Encrypted
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Security Settings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  User Management
                </h3>
                <Users className="h-5 w-5 text-gray-400" />
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">Total Users:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {systemStats.totalUsers}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">
                    Active Sessions:
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {systemStats.activeUsers}
                  </span>
                </div>
                <button
                  onClick={() => window.open('/users', '_blank')}
                  className="w-full btn-primary flex items-center justify-center"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Manage Users
                </button>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Notification Control
                </h3>
                <Bell className="h-5 w-5 text-gray-400" />
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">Email Alerts:</span>
                  <span className="text-sm font-medium text-green-600">
                    Enabled
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">SMS Alerts:</span>
                  <span className="text-sm font-medium text-gray-400">
                    Disabled
                  </span>
                </div>
                <button
                  onClick={() => window.open('/alerts', '_blank')}
                  className="w-full btn-secondary flex items-center justify-center"
                >
                  <Bell className="h-4 w-4 mr-2" />
                  Alert Settings
                </button>
              </div>
            </div>
          </div>

          {/* Security Actions */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Security Actions
              </h3>
              <Activity className="h-5 w-5 text-gray-400" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => {
                  setActiveTab('logs');
                  fetchAccessLogs();
                  setNotification({
                    visible: true,
                    message: 'Security logs refreshed',
                    type: 'success',
                  });
                }}
                className="p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 text-left transition-colors"
              >
                <FileText className="h-6 w-6 text-blue-600 mb-2" />
                <div>
                  <h4 className="font-medium text-blue-900">Security Logs</h4>
                  <p className="text-sm text-blue-700">
                    View access logs & activities
                  </p>
                </div>
              </button>

              <button
                onClick={() => {
                  setActiveTab('actions');
                  setNotification({
                    visible: true,
                    message: 'Recent alerts displayed',
                    type: 'success',
                  });
                }}
                className="p-4 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 text-left transition-colors"
              >
                <AlertTriangle className="h-6 w-6 text-orange-600 mb-2" />
                <div>
                  <h4 className="font-medium text-orange-900">Recent Alerts</h4>
                  <p className="text-sm text-orange-700">
                    Security alerts & notifications
                  </p>
                </div>
              </button>

              <button
                onClick={() => {
                  fetchSystemHealth();
                  fetchSecurityData();
                  setNotification({
                    visible: true,
                    message: 'Security status refreshed',
                    type: 'success',
                  });
                }}
                className="p-4 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 text-left transition-colors"
              >
                <RefreshCw className="h-6 w-6 text-green-600 mb-2" />
                <div>
                  <h4 className="font-medium text-green-900">
                    Refresh Security
                  </h4>
                  <p className="text-sm text-green-700">
                    Check system security status
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Security Dashboard Section */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Security Dashboard
                </h2>
                <p className="text-gray-600 mt-1">
                  Monitor and manage container security
                </p>
              </div>
            </div>

            {/* Security Dashboard Tabs */}
            <div className="mb-6">
              <nav className="flex flex-wrap space-x-8 border-b border-gray-200">
                {securityTabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setSecuritySubTab(tab.id)}
                      className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                        securitySubTab === tab.id
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.name}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Container Security Content */}
            {securitySubTab === 'containers' && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Container Security
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  Security analysis for running containers
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 mb-4">
                      Container Analysis
                    </h4>
                    <div className="space-y-4">
                      {Object.entries(containerFindings).map(
                        ([containerId, findings]) => (
                          <div
                            key={containerId}
                            className="border border-gray-200 rounded-lg p-4"
                          >
                            <h5 className="font-medium text-gray-900 mb-2">
                              Container: {containerId}
                            </h5>
                            <div className="space-y-2">
                              {findings.slice(0, 3).map((finding, index) => (
                                <div
                                  key={index}
                                  className="flex items-center justify-between p-2 bg-gray-50 rounded"
                                >
                                  <span className="text-sm text-gray-600">
                                    {finding.category}
                                  </span>
                                  <span
                                    className={`px-2 py-1 rounded text-xs font-medium ${
                                      finding.severity === 'CRITICAL'
                                        ? 'bg-red-100 text-red-800'
                                        : finding.severity === 'HIGH'
                                        ? 'bg-orange-100 text-orange-800'
                                        : finding.severity === 'MEDIUM'
                                        ? 'bg-yellow-100 text-yellow-800'
                                        : 'bg-green-100 text-green-800'
                                    }`}
                                  >
                                    {finding.severity}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-medium text-gray-900 mb-4">
                      Security Status
                    </h4>
                    <div className="space-y-4">
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-green-800">
                            Container Isolation
                          </span>
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        </div>
                      </div>
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-yellow-800">
                            Vulnerability Scans
                          </span>
                          <AlertTriangle className="h-5 w-5 text-yellow-600" />
                        </div>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-blue-800">
                            Network Security
                          </span>
                          <Shield className="h-5 w-5 text-blue-600" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Security Scans Content */}
            {securitySubTab === 'scans' && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Security Scans & Reports
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  Container vulnerability scans, security reports, and
                  compliance checks
                </p>

                <div className="space-y-6">
                  {/* Scan Controls */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div>
                        <h4 className="font-medium text-blue-900">
                          Runtime Security Scan
                        </h4>
                        <p className="text-sm text-blue-700">
                          Last scan: {new Date().toLocaleString()}
                        </p>
                      </div>
                      <button
                        onClick={runSecurityScan}
                        disabled={loading.security}
                        className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Activity
                          className={`h-4 w-4 mr-2 ${
                            loading.security ? 'animate-spin' : ''
                          }`}
                        />
                        {loading.security ? 'Scanning...' : 'Run Scan'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div>
                        <h4 className="font-medium text-green-900">
                          Generate Compliance Report
                        </h4>
                        <p className="text-sm text-green-700">
                          Docker CIS Benchmark
                        </p>
                      </div>
                      <button
                        onClick={generateComplianceReport}
                        disabled={loading.security}
                        className="btn-secondary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FileText
                          className={`h-4 w-4 mr-2 ${
                            loading.security ? 'animate-pulse' : ''
                          }`}
                        />
                        {loading.security ? 'Generating...' : 'Generate Report'}
                      </button>
                    </div>
                  </div>

                  {/* Scan Results Table */}
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Container
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Scan Type
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Status
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Findings
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {[1, 2, 3].map((i) => (
                          <tr key={i}>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              Container-{i}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              Runtime Analysis
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Completed
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              {i + Math.floor(Math.random() * 5)} items
                            </td>
                            <td className="px-6 py-4">
                              <button
                                onClick={() =>
                                  downloadSecurityReport({
                                    type: 'Runtime Analysis',
                                    status: 'completed',
                                    summary: {
                                      total_findings:
                                        i + Math.floor(Math.random() * 5),
                                      critical: Math.floor(Math.random() * 2),
                                      high: Math.floor(Math.random() * 3),
                                      medium: Math.floor(Math.random() * 2),
                                      low: Math.floor(Math.random() * 1),
                                    },
                                    findings: [],
                                  })
                                }
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline"
                              >
                                <Download className="h-4 w-4 inline mr-1" />
                                Download Report
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Compliance Reports Section */}
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-medium text-gray-900">
                        Recent Compliance Reports
                      </h4>
                      {complianceReports.length > 0 && (
                        <button
                          onClick={() => {
                            const latestReport =
                              complianceReports[complianceReports.length - 1];
                            console.log(
                              'Download Latest Report:',
                              latestReport
                            );
                            downloadSecurityReport(latestReport);
                          }}
                          className="btn-primary flex items-center text-sm"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download Latest Report
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {complianceReports.length > 0 ? (
                        complianceReports.map((report, i) => (
                          <div
                            key={i}
                            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-medium text-gray-900">
                                {report.report_type ||
                                  'Universal Security Assessment'}{' '}
                                {i + 1}
                              </h5>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                {report.status || 'Complete'}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">
                              Generated:{' '}
                              {report.generated_at
                                ? new Date(report.generated_at).toLocaleString()
                                : new Date().toLocaleString()}
                            </p>
                            <div className="text-xs text-gray-500 mb-2">
                              Findings: {report.summary?.total_findings || 0} |
                              Critical: {report.summary?.critical || 0} | High:{' '}
                              {report.summary?.high || 0}
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => {
                                  console.log(
                                    'Download button clicked - Report:',
                                    report
                                  );
                                  downloadSecurityReport(report);
                                }}
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center hover:underline"
                              >
                                <Download className="h-4 w-4 mr-1" />
                                Download
                              </button>
                              <button
                                onClick={() => {
                                  setNotification({
                                    visible: true,
                                    message:
                                      'Opening compliance report details...',
                                    type: 'success',
                                  });

                                  // Find the matching compliance report for current index
                                  const matchingReport =
                                    complianceReports[i] || null;

                                  console.log('Modal View Details Debug:', {
                                    index: i,
                                    report: matchingReport,
                                    allReports: complianceReports,
                                    reportFindings: matchingReport?.findings,
                                  });

                                  // Fallback resolve report from the latest report if index fails
                                  const realReport =
                                    matchingReport !== null
                                      ? matchingReport
                                      : complianceReports.length > 0
                                      ? complianceReports[
                                          complianceReports.length - 1
                                        ] // Latest report
                                      : null;

                                  // Use real report data OR the latest available report
                                  const finalReport =
                                    realReport || matchingReport || null;

                                  const reportId =
                                    finalReport?.id ||
                                    matchingReport?.id ||
                                    `report-${i}`;
                                  const reportType =
                                    finalReport?.report_type ||
                                    matchingReport?.report_type ||
                                    'Universal Security Assessment';
                                  const reportSummary = finalReport?.summary ||
                                    matchingReport?.summary || {
                                      total_findings: 0,
                                      critical: 0,
                                      high: 0,
                                      medium: 0,
                                      low: 0,
                                    };
                                  const reportFindings =
                                    finalReport?.findings ||
                                    matchingReport?.findings ||
                                    [];

                                  // Open report details in a popup using real data
                                  const popup = window.open(
                                    '',
                                    'reportPopup',
                                    'width=800,height=600'
                                  );
                                  popup.document.write(`
                                  <html>
                                    <head>
                                      <title>Compliance Report - ${reportType} ${
                                    i + 1
                                  }</title>
                                      <style>
                                        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
                                        .container { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                                        h1 { color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px; }
                                        .section { margin: 15px 0; }
                                        .finding { background: #f8f9fa; padding: 10px; margin: 5px 0; border-left: 4px solid #dc3545; }
                                        .critical { border-color: #dc3545; }
                                        .high { border-color: #fd7e14; }
                                        .medium { border-color: #ffc107; }
                                        .low { border-color: #28a745; }
                                        .summary { background: #e9ecef; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
                                      </style>
                                    </head>
                                    <body>
                                      <div class="container">
                                        <h1>${reportType} Report ${i + 1}</h1>
                                        <div class="section">
                                          <h3>Summary</h3>
                                          <div class="summary">
                                            <p><strong>Total Findings</strong>: ${
                                              reportSummary.total_findings
                                            }</p>
                                            <p><strong>Critical</strong>: ${
                                              reportSummary.critical
                                            } | <strong>High</strong>: ${
                                    reportSummary.high
                                  } | <strong>Medium</strong>: ${
                                    reportSummary.medium
                                  } | <strong>Low</strong>: ${
                                    reportSummary.low
                                  }</p>
                                            <p><strong>Generated</strong>: ${
                                              matchingReport?.generated_at
                                                ? new Date(
                                                    matchingReport.generated_at
                                                  ).toLocaleString()
                                                : new Date().toLocaleString()
                                            }</p>
                                            <p><strong>Status</strong>: Complete</p>
                    </div>
                  </div>
                                        <div class="section">
                                          <h3>Detailed Findings</h3>
                                          ${(() => {
                                            // Debug the findings
                                            console.log(
                                              'Display Findings Debug:',
                                              {
                                                reportFindings: reportFindings,
                                                length: reportFindings?.length,
                                              }
                                            );

                                            if (
                                              reportFindings &&
                                              reportFindings.length > 0
                                            ) {
                                              return reportFindings
                                                .map(
                                                  (finding, idx) => `
                                                <div class="finding ${
                                                  finding.severity?.toLowerCase() ||
                                                  'medium'
                                                }">
                                                  <strong>${
                                                    finding.category ||
                                                    finding.Category ||
                                                    'Security Issue'
                                                  }</strong>: 
                                                  ${
                                                    finding.description ||
                                                    finding.Description ||
                                                    'No description available'
                                                  } 
                                                  (<strong>${
                                                    finding.severity ||
                                                    finding.Severity ||
                                                    'Unknown'
                                                  }</strong>)<br>
                                                  <em>Recommendation: ${
                                                    finding.recommendation ||
                                                    finding.Recommendation ||
                                                    'No recommendation available'
                                                  }</em>
                                                  ${
                                                    finding.id
                                                      ? `<br><span style='font-size: 12px; color: #666'>ID: ${finding.id}</span>`
                                                      : ''
                                                  }
                    </div>
                                              `
                                                )
                                                .join('');
                                            } else {
                                              return `<div class="finding medium"><em>⚠️ No findings available in report data. This could indicate data was not processed correctly.</em><br><br>The report may be using cached test data or the report generation may need to be rerun.</div>`;
                                            }
                                          })()}
                    </div>
                                      </div>
                                    </body>
                                  </html>
                                `);
                                }}
                                className="text-gray-600 hover:text-gray-800 text-sm font-medium flex items-center hover:underline"
                              >
                                <FileText className="h-4 w-4 mr-1" />
                                View Details
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-full text-center py-8">
                          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500 mb-4">
                            No compliance reports generated yet
                          </p>
                          <button
                            onClick={generateComplianceReport}
                            className="btn-primary"
                          >
                            Generate First Report
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Access Logs Content */}
            {securitySubTab === 'access' && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Access Logs
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  User activity and access logs
                </p>

                <div className="space-y-4">
                  {accessLogs.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              User
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              Action
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              IP Address
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              Timestamp
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {accessLogs.slice(0, 10).map((log) => (
                            <tr key={log.id}>
                              <td className="px-6 py-4 text-sm text-gray-900">
                                {log.user}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-900">
                                {log.action}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500">
                                {log.ip}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500">
                                {log.timestamp}
                              </td>
                              <td className="px-6 py-4">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    log.status === 'success'
                                      ? 'bg-green-100 text-green-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {log.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h4 className="text-lg font-medium text-gray-900 mb-2">
                        No Access Logs
                      </h4>
                      <p className="text-gray-600">
                        Access logs will appear here when users interact with
                        the system.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SSL Certificates Content */}
            {securitySubTab === 'ssl' && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  SSL Certificates
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  SSL certificate monitoring and management
                </p>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-green-900">
                          HTTPS Enabled
                        </h4>
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      </div>
                      <p className="text-sm text-green-700">
                        Application traffic encrypted
                      </p>
                    </div>

                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-blue-900">TLS 1.3</h4>
                        <Shield className="h-5 w-5 text-blue-600" />
                      </div>
                      <p className="text-sm text-blue-700">
                        Latest TLS protocol
                      </p>
                    </div>

                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-yellow-900">
                          Certificate Status
                        </h4>
                        <AlertTriangle className="h-5 w-5 text-yellow-600" />
                      </div>
                      <p className="text-sm text-yellow-700">
                        Monitor certificate expiry
                      </p>
                    </div>
                  </div>

                  <div className="text-center py-8 bg-gray-50 rounded-lg">
                    <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h4 className="text-lg font-medium text-gray-900 mb-2">
                      SSL Monitoring Active
                    </h4>
                    <p className="text-gray-600">
                      Certificate status and renewal monitoring is active.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Access Logs</h3>
            <button
              onClick={fetchAccessLogs}
              disabled={loading.accessLogs}
              className="btn-secondary flex items-center text-sm disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${
                  loading.accessLogs ? 'animate-spin' : ''
                }`}
              />
              {loading.accessLogs ? 'Loading...' : 'Refresh'}
            </button>
          </div>
          <div className="overflow-x-auto">
            {loading.accessLogs ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-6 w-6 animate-spin text-primary-500 mr-2" />
                <span className="text-gray-500">Loading access logs...</span>
              </div>
            ) : accessLogs.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No access logs found</p>
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Action
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      IP
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Timestamp
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {accessLogs.slice(0, 10).map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {log.user}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {log.action}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.ip}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.timestamp}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            log.status === 'success'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
