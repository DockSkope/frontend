import React, { useMemo, useRef, useEffect } from 'react';
import { Calendar, Clock, Activity } from 'lucide-react';

const ResourceHeatmap = ({ data, metric = 'cpu' }) => {
  const canvasRef = useRef(null);

  const heatmapData = useMemo(() => {
    if (!data || data.length === 0) return null;

    // Group data by hour and day
    const hourlyData = {};

    data.forEach((item) => {
      const date = new Date(item.timestamp);
      const day = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const hour = date.getHours();

      if (!hourlyData[day]) {
        hourlyData[day] = {};
      }

      if (!hourlyData[day][hour]) {
        hourlyData[day][hour] = [];
      }

      let value = 0;
      switch (metric) {
        case 'cpu':
          value = item.cpu?.usage_percent || 0;
          break;
        case 'memory':
          value = item.memory?.usage_percent || 0;
          break;
        case 'disk':
          value = item.disk?.usage_percent || 0;
          break;
        case 'network':
          value =
            ((item.network?.bytes_recv || 0) +
              (item.network?.bytes_sent || 0)) /
            (1024 * 1024); // Convert to MB
          break;
        case 'containers':
          value = item.containers || 0;
          break;
        default:
          value = 0;
      }

      hourlyData[day][hour].push(value);
    });

    // Calculate average values for each hour
    const averages = {};
    const maxValue = { value: 0 };

    Object.keys(hourlyData).forEach((day) => {
      averages[day] = {};
      Object.keys(hourlyData[day]).forEach((hour) => {
        const values = hourlyData[day][hour];
        const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
        averages[day][hour] = avg;
        maxValue.value = Math.max(maxValue.value, avg);
      });
    });

    return { averages, maxValue: maxValue.value };
  }, [data, metric]);

  const drawHeatmap = () => {
    const canvas = canvasRef.current;
    if (!canvas || !heatmapData) return;

    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();

    // Set canvas size
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const cellWidth = rect.width / 24; // 24 hours
    const cellHeight = rect.height / 7; // 7 days
    const padding = 2;

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Clear canvas
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Draw heatmap cells
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        const value = heatmapData.averages[day]?.[hour] || 0;
        const intensity =
          heatmapData.maxValue > 0 ? value / heatmapData.maxValue : 0;

        // Color based on intensity
        const color = getHeatmapColor(intensity);

        const x = hour * cellWidth;
        const y = day * cellHeight;

        ctx.fillStyle = color;
        ctx.fillRect(
          x + padding,
          y + padding,
          cellWidth - padding * 2,
          cellHeight - padding * 2
        );

        // Add border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          x + padding,
          y + padding,
          cellWidth - padding * 2,
          cellHeight - padding * 2
        );
      }
    }

    // Draw labels
    ctx.fillStyle = '#374151';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'center';

    // Day labels
    for (let day = 0; day < 7; day++) {
      const y = day * cellHeight + cellHeight / 2 + 4;
      ctx.fillText(days[day], -20, y);
    }

    // Hour labels (every 4 hours)
    ctx.font = '10px system-ui';
    for (let hour = 0; hour < 24; hour += 4) {
      const x = hour * cellWidth + cellWidth / 2;
      ctx.fillText(hour.toString().padStart(2, '0'), x, rect.height + 15);
    }
  };

  const getHeatmapColor = (intensity) => {
    // Create a color gradient from light to dark
    const colors = [
      '#f0f9ff', // Very light blue
      '#e0f2fe', // Light blue
      '#bae6fd', // Blue
      '#7dd3fc', // Medium blue
      '#38bdf8', // Blue
      '#0ea5e9', // Dark blue
      '#0284c7', // Darker blue
      '#0369a1', // Very dark blue
      '#075985', // Darkest blue
      '#0c4a6e', // Very darkest blue
    ];

    const index = Math.floor(intensity * (colors.length - 1));
    return colors[index] || colors[0];
  };

  useEffect(() => {
    drawHeatmap();
  }, [heatmapData]);

  useEffect(() => {
    const handleResize = () => {
      drawHeatmap();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!heatmapData) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-lg">
        <div className="text-center text-gray-500">
          <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>No data available for heatmap</p>
        </div>
      </div>
    );
  }

  const getMetricLabel = () => {
    switch (metric) {
      case 'cpu':
        return 'CPU Usage (%)';
      case 'memory':
        return 'Memory Usage (%)';
      case 'disk':
        return 'Disk Usage (%)';
      case 'network':
        return 'Network Traffic (MB)';
      case 'containers':
        return 'Container Count';
      default:
        return 'Usage';
    }
  };

  return (
    <div className="bg-gradient-to-br from-white to-green-50 rounded-2xl p-8 border border-green-200 shadow-lg">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg">
          <Calendar className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Resource Usage Heatmap
          </h3>
          <p className="text-sm text-gray-600">{getMetricLabel()}</p>
        </div>
      </div>

      {/* Heatmap Canvas */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 mb-6">
        <div className="relative">
          <canvas
            ref={canvasRef}
            className="w-full h-64 rounded-lg"
            style={{ minHeight: '256px' }}
          />

          {/* Legend */}
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">Less</span>
              <div className="flex space-x-1">
                {[0, 0.2, 0.4, 0.6, 0.8, 1].map((intensity, index) => (
                  <div
                    key={index}
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: getHeatmapColor(intensity) }}
                  />
                ))}
              </div>
              <span className="text-sm text-gray-600">More</span>
            </div>
            <div className="text-sm text-gray-500">
              Max: {heatmapData.maxValue.toFixed(1)}
            </div>
          </div>
        </div>
      </div>

      {/* Usage Patterns */}
      <div className="bg-white rounded-xl p-4 border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">
          Usage Patterns
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-blue-500" />
              <span className="text-sm text-gray-700">Peak Hours</span>
            </div>
            <div className="text-xs text-gray-600">
              {(() => {
                let maxHour = 0;
                let maxValue = 0;

                for (let day = 0; day < 7; day++) {
                  for (let hour = 0; hour < 24; hour++) {
                    const value = heatmapData.averages[day]?.[hour] || 0;
                    if (value > maxValue) {
                      maxValue = value;
                      maxHour = hour;
                    }
                  }
                }

                return `${maxHour}:00 - ${maxHour + 1}:00`;
              })()}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Activity className="h-4 w-4 text-green-500" />
              <span className="text-sm text-gray-700">Average Usage</span>
            </div>
            <div className="text-xs text-gray-600">
              {(() => {
                let total = 0;
                let count = 0;

                for (let day = 0; day < 7; day++) {
                  for (let hour = 0; hour < 24; hour++) {
                    const value = heatmapData.averages[day]?.[hour] || 0;
                    total += value;
                    count++;
                  }
                }

                return count > 0 ? (total / count).toFixed(1) : '0.0';
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResourceHeatmap;
