import React, { useMemo } from 'react';
import { Network, TrendingUp, TrendingDown, Minus } from 'lucide-react';

const CorrelationMatrix = ({ data }) => {
  const correlationData = useMemo(() => {
    if (!data || data.length < 2) return null;

    const metrics = ['cpu', 'memory', 'disk', 'network', 'containers'];
    const matrix = {};

    // Calculate correlation between each pair of metrics
    metrics.forEach((metric1) => {
      matrix[metric1] = {};
      metrics.forEach((metric2) => {
        if (metric1 === metric2) {
          matrix[metric1][metric2] = 1.0;
        } else {
          matrix[metric1][metric2] = calculateCorrelation(
            data,
            metric1,
            metric2
          );
        }
      });
    });

    return matrix;
  }, [data]);

  const calculateCorrelation = (data, metric1, metric2) => {
    const values1 = data
      .map((d) => getMetricValue(d, metric1))
      .filter((v) => !isNaN(v));
    const values2 = data
      .map((d) => getMetricValue(d, metric2))
      .filter((v) => !isNaN(v));

    if (values1.length !== values2.length || values1.length < 2) return 0;

    const n = values1.length;
    const sum1 = values1.reduce((sum, val) => sum + val, 0);
    const sum2 = values2.reduce((sum, val) => sum + val, 0);
    const sum1Sq = values1.reduce((sum, val) => sum + val * val, 0);
    const sum2Sq = values2.reduce((sum, val) => sum + val * val, 0);
    const pSum = values1.reduce((sum, val, i) => sum + val * values2[i], 0);

    const num = pSum - (sum1 * sum2) / n;
    const den = Math.sqrt(
      (sum1Sq - (sum1 * sum1) / n) * (sum2Sq - (sum2 * sum2) / n)
    );

    return den === 0 ? 0 : num / den;
  };

  const getMetricValue = (data, metric) => {
    switch (metric) {
      case 'cpu':
        return data.cpu?.usage_percent || 0;
      case 'memory':
        return data.memory?.usage_percent || 0;
      case 'disk':
        return data.disk?.usage_percent || 0;
      case 'network':
        return (
          (data.network?.bytes_recv || 0) + (data.network?.bytes_sent || 0)
        );
      case 'containers':
        return data.containers || 0;
      default:
        return 0;
    }
  };

  const getCorrelationColor = (correlation) => {
    const abs = Math.abs(correlation);
    if (abs >= 0.8) return 'bg-red-500';
    if (abs >= 0.6) return 'bg-orange-500';
    if (abs >= 0.4) return 'bg-yellow-500';
    if (abs >= 0.2) return 'bg-green-500';
    return 'bg-gray-300';
  };

  const getCorrelationStrength = (correlation) => {
    const abs = Math.abs(correlation);
    if (abs >= 0.8) return 'Very Strong';
    if (abs >= 0.6) return 'Strong';
    if (abs >= 0.4) return 'Moderate';
    if (abs >= 0.2) return 'Weak';
    return 'Very Weak';
  };

  const getCorrelationDirection = (correlation) => {
    if (correlation > 0.1) return 'positive';
    if (correlation < -0.1) return 'negative';
    return 'neutral';
  };

  const getCorrelationIcon = (correlation) => {
    const direction = getCorrelationDirection(correlation);
    switch (direction) {
      case 'positive':
        return <TrendingUp className="h-3 w-3 text-green-600" />;
      case 'negative':
        return <TrendingDown className="h-3 w-3 text-red-600" />;
      default:
        return <Minus className="h-3 w-3 text-gray-500" />;
    }
  };

  if (!correlationData) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-lg">
        <div className="text-center text-gray-500">
          <Network className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>Insufficient data for correlation analysis</p>
        </div>
      </div>
    );
  }

  const metrics = ['cpu', 'memory', 'disk', 'network', 'containers'];
  const metricLabels = {
    cpu: 'CPU',
    memory: 'Memory',
    disk: 'Disk',
    network: 'Network',
    containers: 'Containers',
  };

  return (
    <div className="bg-gradient-to-br from-white to-purple-50 rounded-2xl p-8 border border-purple-200 shadow-lg">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
          <Network className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Correlation Matrix
          </h3>
          <p className="text-sm text-gray-600">Relationships between metrics</p>
        </div>
      </div>

      {/* Correlation Matrix Table */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 mb-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left text-sm font-semibold text-gray-700 p-2"></th>
                {metrics.map((metric) => (
                  <th
                    key={metric}
                    className="text-center text-sm font-semibold text-gray-700 p-2"
                  >
                    {metricLabels[metric]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric1) => (
                <tr key={metric1}>
                  <td className="text-sm font-medium text-gray-700 p-2">
                    {metricLabels[metric1]}
                  </td>
                  {metrics.map((metric2) => {
                    const correlation = correlationData[metric1][metric2];
                    const isDiagonal = metric1 === metric2;

                    return (
                      <td
                        key={metric2}
                        className="text-center p-2"
                      >
                        {isDiagonal ? (
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs font-bold">
                              1
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center space-y-1">
                            <div
                              className={`w-8 h-8 ${getCorrelationColor(
                                correlation
                              )} rounded-full flex items-center justify-center`}
                            >
                              <span className="text-white text-xs font-bold">
                                {Math.abs(correlation).toFixed(1)}
                              </span>
                            </div>
                            {getCorrelationIcon(correlation)}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white rounded-xl p-4 border border-gray-200 mb-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">
          Correlation Strength
        </h4>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            <span className="text-xs text-gray-600">Very Strong (0.8+)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-orange-500 rounded"></div>
            <span className="text-xs text-gray-600">Strong (0.6+)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-yellow-500 rounded"></div>
            <span className="text-xs text-gray-600">Moderate (0.4+)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-xs text-gray-600">Weak (0.2+)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-gray-300 rounded"></div>
            <span className="text-xs text-gray-600">Very Weak (&lt;0.2)</span>
          </div>
        </div>
      </div>

      {/* Key Insights */}
      <div className="bg-white rounded-xl p-4 border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">
          Key Insights
        </h4>
        <div className="space-y-2">
          {(() => {
            const insights = [];
            const processed = new Set();

            metrics.forEach((metric1) => {
              metrics.forEach((metric2) => {
                if (
                  metric1 !== metric2 &&
                  !processed.has(`${metric2}-${metric1}`)
                ) {
                  const correlation = correlationData[metric1][metric2];
                  const abs = Math.abs(correlation);

                  if (abs >= 0.6) {
                    const direction = getCorrelationDirection(correlation);
                    const strength = getCorrelationStrength(correlation);

                    insights.push({
                      metric1: metricLabels[metric1],
                      metric2: metricLabels[metric2],
                      correlation: correlation.toFixed(2),
                      strength,
                      direction,
                    });
                  }

                  processed.add(`${metric1}-${metric2}`);
                }
              });
            });

            return insights.slice(0, 3).map((insight, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-2">
                  {getCorrelationIcon(parseFloat(insight.correlation))}
                  <span className="text-sm text-gray-700">
                    <strong>{insight.metric1}</strong> &{' '}
                    <strong>{insight.metric2}</strong>
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-gray-800">
                    {insight.correlation}
                  </div>
                  <div className="text-xs text-gray-600">
                    {insight.strength}
                  </div>
                </div>
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
};

export default CorrelationMatrix;
