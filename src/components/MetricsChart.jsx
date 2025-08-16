import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const MetricsChart = ({ containers }) => {
  // Prepare data for the chart
  const chartData = containers.slice(0, 10).map((container) => ({
    name:
      container.name.length > 15
        ? container.name.substring(0, 15) + '...'
        : container.name,
    cpu: container.cpu_percent || 0,
    memory: container.memory_mb || 0,
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2 sm:p-3 border border-gray-200 rounded-lg shadow-lg text-xs sm:text-sm">
          <p className="font-medium text-gray-900 truncate">{label}</p>
          <p className="text-blue-600">CPU: {payload[0]?.value?.toFixed(1)}%</p>
          <p className="text-green-600">
            Memory: {payload[1]?.value?.toFixed(1)} MB
          </p>
        </div>
      );
    }
    return null;
  };

  if (containers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <div className="mx-auto h-16 w-16 text-gray-300 mb-4">
          <BarChart className="h-16 w-16" />
        </div>
        <h3 className="text-lg font-medium text-gray-400 mb-2">
          No container data available
        </h3>
        <p className="text-gray-500 text-sm text-center max-w-md">
          Start some containers to see CPU and memory metrics here
        </p>
        <div className="mt-4 text-xs text-gray-400">
          <p>
            💡 Try running:{' '}
            <code className="bg-gray-100 px-2 py-1 rounded">
              docker run nginx
            </code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-48 sm:h-64">
      <ResponsiveContainer
        width="100%"
        height="100%"
    >
        <BarChart
          data={chartData}
          margin={{ top: 20, right: 20, left: 10, bottom: 60 }}
      >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="name"
            angle={-45}
            textAnchor="end"
            height={80}
            fontSize={10}
            tick={{ fontSize: 10 }}
          />
          <YAxis fontSize={10} />
          <Tooltip content={<CustomTooltip />} />
          <Bar
            dataKey="cpu"
            fill="#3b82f6"
            name="CPU %"
            radius={[2, 2, 0, 0]}
          />
          <Bar
            dataKey="memory"
            fill="#10b981"
            name="Memory MB"
            radius={[2, 2, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MetricsChart;
