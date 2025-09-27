import React, { useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Minus,
  Calculator,
} from 'lucide-react';

const StatisticalAnalysis = ({ data, metric }) => {
  const statistics = useMemo(() => {
    if (!data || data.length === 0) return null;

    const values = data
      .map((d) => {
        switch (metric) {
          case 'cpu':
            return d.cpu?.usage_percent || 0;
          case 'memory':
            return d.memory?.usage_percent || 0;
          case 'disk':
            return d.disk?.usage_percent || 0;
          case 'network':
            return (d.network?.bytes_recv || 0) + (d.network?.bytes_sent || 0);
          case 'containers':
            return d.containers || 0;
          default:
            return 0;
        }
      })
      .filter((v) => !isNaN(v));

    if (values.length === 0) return null;

    // Sort values for percentile calculations
    const sortedValues = [...values].sort((a, b) => a - b);
    const n = sortedValues.length;

    // Calculate statistics
    const mean = values.reduce((sum, val) => sum + val, 0) / n;
    const median =
      n % 2 === 0
        ? (sortedValues[n / 2 - 1] + sortedValues[n / 2]) / 2
        : sortedValues[Math.floor(n / 2)];

    const variance =
      values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);

    const p25 = sortedValues[Math.floor(n * 0.25)];
    const p75 = sortedValues[Math.floor(n * 0.75)];
    const p95 = sortedValues[Math.floor(n * 0.95)];
    const p99 = sortedValues[Math.floor(n * 0.99)];

    const min = Math.min(...values);
    const max = Math.max(...values);

    // Calculate trend
    const firstHalf = values.slice(0, Math.floor(n / 2));
    const secondHalf = values.slice(Math.floor(n / 2));
    const firstHalfAvg =
      firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondHalfAvg =
      secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
    const trend = secondHalfAvg - firstHalfAvg;

    return {
      mean: mean.toFixed(2),
      median: median.toFixed(2),
      stdDev: stdDev.toFixed(2),
      p25: p25.toFixed(2),
      p75: p75.toFixed(2),
      p95: p95.toFixed(2),
      p99: p99.toFixed(2),
      min: min.toFixed(2),
      max: max.toFixed(2),
      trend: trend.toFixed(2),
      trendDirection: trend > 0 ? 'up' : trend < 0 ? 'down' : 'stable',
      sampleSize: n,
    };
  }, [data, metric]);

  if (!statistics) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-lg">
        <div className="text-center text-gray-500">
          <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>No data available for statistical analysis</p>
        </div>
      </div>
    );
  }

  const getTrendIcon = () => {
    switch (statistics.trendDirection) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-red-500" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-green-500" />;
      default:
        return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTrendColor = () => {
    switch (statistics.trendDirection) {
      case 'up':
        return 'text-red-600';
      case 'down':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl p-8 border border-blue-200 shadow-lg">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
          <BarChart3 className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Statistical Analysis
          </h3>
          <p className="text-sm text-gray-600 capitalize">{metric} metrics</p>
        </div>
      </div>

      {/* Trend Indicator */}
      <div className="mb-6 p-4 bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {getTrendIcon()}
            <span className="text-sm font-medium text-gray-700">Trend</span>
          </div>
          <span className={`text-lg font-bold ${getTrendColor()}`}>
            {statistics.trend > 0 ? '+' : ''}
            {statistics.trend}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Based on {statistics.sampleSize} data points
        </p>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Central Tendency */}
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">
            Central Tendency
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">Mean</span>
              <span className="text-sm font-bold text-blue-600">
                {statistics.mean}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">Median</span>
              <span className="text-sm font-bold text-blue-600">
                {statistics.median}
              </span>
            </div>
          </div>
        </div>

        {/* Variability */}
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">
            Variability
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">Std Dev</span>
              <span className="text-sm font-bold text-orange-600">
                {statistics.stdDev}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">Range</span>
              <span className="text-sm font-bold text-orange-600">
                {statistics.min} - {statistics.max}
              </span>
            </div>
          </div>
        </div>

        {/* Percentiles */}
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">
            Percentiles
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">P95</span>
              <span className="text-sm font-bold text-purple-600">
                {statistics.p95}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">P99</span>
              <span className="text-sm font-bold text-purple-600">
                {statistics.p99}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Percentiles */}
      <div className="mt-4 bg-white rounded-xl p-4 border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">
          Detailed Percentiles
        </h4>
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-800">
              {statistics.p25}
            </div>
            <div className="text-xs text-gray-600">P25</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-800">
              {statistics.median}
            </div>
            <div className="text-xs text-gray-600">P50</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-800">
              {statistics.p75}
            </div>
            <div className="text-xs text-gray-600">P75</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-800">
              {statistics.p95}
            </div>
            <div className="text-xs text-gray-600">P95</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatisticalAnalysis;
