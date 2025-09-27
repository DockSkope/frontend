import React, { useMemo } from 'react';
import {
  Gauge,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
} from 'lucide-react';

const CapacityUtilization = ({ data }) => {
  const utilizationData = useMemo(() => {
    if (!data || data.length === 0) return null;

    const latest = data[data.length - 1];
    const historical = data.slice(-24); // Last 24 data points

    // Calculate current utilization
    const cpuUtil = latest.cpu?.usage_percent || 0;
    const memoryUtil = latest.memory?.usage_percent || 0;
    const diskUtil = latest.disk?.usage_percent || 0;

    // Calculate average utilization over time
    const avgCpu =
      historical.reduce((sum, d) => sum + (d.cpu?.usage_percent || 0), 0) /
      historical.length;
    const avgMemory =
      historical.reduce((sum, d) => sum + (d.memory?.usage_percent || 0), 0) /
      historical.length;
    const avgDisk =
      historical.reduce((sum, d) => sum + (d.disk?.usage_percent || 0), 0) /
      historical.length;

    // Calculate peak utilization
    const peakCpu = Math.max(
      ...historical.map((d) => d.cpu?.usage_percent || 0)
    );
    const peakMemory = Math.max(
      ...historical.map((d) => d.memory?.usage_percent || 0)
    );
    const peakDisk = Math.max(
      ...historical.map((d) => d.disk?.usage_percent || 0)
    );

    // Calculate efficiency scores
    const cpuEfficiency = calculateEfficiency(cpuUtil, avgCpu, peakCpu);
    const memoryEfficiency = calculateEfficiency(
      memoryUtil,
      avgMemory,
      peakMemory
    );
    const diskEfficiency = calculateEfficiency(diskUtil, avgDisk, peakDisk);

    // Overall capacity score
    const overallScore =
      (cpuEfficiency + memoryEfficiency + diskEfficiency) / 3;

    // Capacity recommendations
    const recommendations = generateRecommendations(
      cpuUtil,
      memoryUtil,
      diskUtil,
      avgCpu,
      avgMemory,
      avgDisk
    );

    return {
      current: { cpu: cpuUtil, memory: memoryUtil, disk: diskUtil },
      average: { cpu: avgCpu, memory: avgMemory, disk: avgDisk },
      peak: { cpu: peakCpu, memory: peakMemory, disk: peakDisk },
      efficiency: {
        cpu: cpuEfficiency,
        memory: memoryEfficiency,
        disk: diskEfficiency,
      },
      overallScore,
      recommendations,
    };
  }, [data]);

  const calculateEfficiency = (current, average, peak) => {
    // Efficiency based on how well resources are utilized
    // Higher efficiency = better utilization without waste
    const utilizationScore = Math.min(current / 80, 1) * 40; // Up to 40 points for good utilization
    const stabilityScore = Math.max(0, 30 - Math.abs(current - average) / 2); // Up to 30 points for stability
    const headroomScore = Math.max(0, 30 - (peak - current) / 2); // Up to 30 points for appropriate headroom

    return Math.min(100, utilizationScore + stabilityScore + headroomScore);
  };

  const generateRecommendations = (
    cpu,
    memory,
    disk,
    avgCpu,
    avgMemory,
    avgDisk
  ) => {
    const recommendations = [];

    // CPU recommendations
    if (cpu > 90) {
      recommendations.push({
        type: 'critical',
        resource: 'CPU',
        message:
          'CPU usage is critically high. Consider scaling up or optimizing processes.',
        action: 'Scale up CPU resources immediately',
      });
    } else if (cpu > 80) {
      recommendations.push({
        type: 'warning',
        resource: 'CPU',
        message:
          'CPU usage is high. Monitor closely and consider optimization.',
        action: 'Monitor and prepare for scaling',
      });
    } else if (cpu < 20 && avgCpu < 30) {
      recommendations.push({
        type: 'info',
        resource: 'CPU',
        message: 'CPU usage is low. Consider downsizing to save costs.',
        action: 'Evaluate downsizing options',
      });
    }

    // Memory recommendations
    if (memory > 90) {
      recommendations.push({
        type: 'critical',
        resource: 'Memory',
        message: 'Memory usage is critically high. Consider adding more RAM.',
        action: 'Scale up memory resources immediately',
      });
    } else if (memory > 80) {
      recommendations.push({
        type: 'warning',
        resource: 'Memory',
        message: 'Memory usage is high. Monitor for memory leaks.',
        action: 'Monitor memory usage and check for leaks',
      });
    }

    // Disk recommendations
    if (disk > 90) {
      recommendations.push({
        type: 'critical',
        resource: 'Disk',
        message: 'Disk usage is critically high. Clean up or expand storage.',
        action: 'Clean up disk space or expand storage',
      });
    } else if (disk > 80) {
      recommendations.push({
        type: 'warning',
        resource: 'Disk',
        message: 'Disk usage is high. Consider cleanup or expansion.',
        action: 'Plan for disk cleanup or expansion',
      });
    }

    return recommendations;
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getRecommendationIcon = (type) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
    }
  };

  const getRecommendationColor = (type) => {
    switch (type) {
      case 'critical':
        return 'border-red-200 bg-red-50';
      case 'warning':
        return 'border-yellow-200 bg-yellow-50';
      default:
        return 'border-blue-200 bg-blue-50';
    }
  };

  if (!utilizationData) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-lg">
        <div className="text-center text-gray-500">
          <Gauge className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>No data available for capacity analysis</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-white to-orange-50 rounded-2xl p-8 border border-orange-200 shadow-lg">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg">
          <Gauge className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Capacity Utilization
          </h3>
          <p className="text-sm text-gray-600">Resource efficiency analysis</p>
        </div>
      </div>

      {/* Overall Score */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-lg font-semibold text-gray-800">
            Overall Efficiency Score
          </h4>
          <div
            className={`px-4 py-2 rounded-full ${getScoreBgColor(
              utilizationData.overallScore
            )}`}
          >
            <span
              className={`text-2xl font-bold ${getScoreColor(
                utilizationData.overallScore
              )}`}
            >
              {utilizationData.overallScore.toFixed(0)}
            </span>
            <span className="text-sm text-gray-600 ml-1">/100</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-500 ${
              utilizationData.overallScore >= 80
                ? 'bg-green-500'
                : utilizationData.overallScore >= 60
                ? 'bg-yellow-500'
                : 'bg-red-500'
            }`}
            style={{ width: `${utilizationData.overallScore}%` }}
          />
        </div>
      </div>

      {/* Resource Utilization Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {['cpu', 'memory', 'disk'].map((resource) => {
          const current = utilizationData.current[resource];
          const average = utilizationData.average[resource];
          const peak = utilizationData.peak[resource];
          const efficiency = utilizationData.efficiency[resource];

          return (
            <div
              key={resource}
              className="bg-white rounded-xl p-4 border border-gray-200"
            >
              <div className="flex items-center justify-between mb-3">
                <h5 className="text-sm font-semibold text-gray-700 capitalize">
                  {resource}
                </h5>
                <div
                  className={`px-2 py-1 rounded-full ${getScoreBgColor(
                    efficiency
                  )}`}
                >
                  <span
                    className={`text-sm font-bold ${getScoreColor(efficiency)}`}
                  >
                    {efficiency.toFixed(0)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Current</span>
                  <span className="font-medium">{current.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Average</span>
                  <span className="font-medium">{average.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Peak</span>
                  <span className="font-medium">{peak.toFixed(1)}%</span>
                </div>
              </div>

              {/* Mini progress bar */}
              <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-500 ${
                    current >= 90
                      ? 'bg-red-500'
                      : current >= 80
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
                  }`}
                  style={{ width: `${current}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recommendations */}
      {utilizationData.recommendations.length > 0 && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h4 className="text-lg font-semibold text-gray-800 mb-4">
            Recommendations
          </h4>
          <div className="space-y-3">
            {utilizationData.recommendations.map((rec, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl border ${getRecommendationColor(
                  rec.type
                )}`}
              >
                <div className="flex items-start space-x-3">
                  {getRecommendationIcon(rec.type)}
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-sm font-semibold text-gray-800">
                        {rec.resource}
                      </span>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          rec.type === 'critical'
                            ? 'bg-red-100 text-red-800'
                            : rec.type === 'warning'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {rec.type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{rec.message}</p>
                    <div className="flex items-center space-x-2">
                      <Clock className="h-3 w-3 text-gray-500" />
                      <span className="text-xs text-gray-600">
                        {rec.action}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CapacityUtilization;
