import React, { useRef, useEffect, useMemo } from 'react';

const SystemMetricsChart = ({ data, metric, height = 300 }) => {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const chartConfig = useMemo(() => {
    const configs = {
      cpu: {
        title: 'CPU Usage (%)',
        color: '#3B82F6',
        maxValue: 100,
        formatValue: (value) => `${value.toFixed(1)}%`
      },
      memory: {
        title: 'Memory Usage (%)',
        color: '#10B981',
        maxValue: 100,
        formatValue: (value) => `${value.toFixed(1)}%`
      },
      disk: {
        title: 'Disk Usage (%)',
        color: '#8B5CF6',
        maxValue: 100,
        formatValue: (value) => `${value.toFixed(1)}%`
      },
      network: {
        title: 'Network Traffic (MB)',
        color: '#F59E0B',
        maxValue: null, // Will be calculated dynamically
        formatValue: (value) => `${(value / (1024 * 1024)).toFixed(2)} MB`
      }
    };
    return configs[metric] || configs.cpu;
  }, [metric]);

  const processedData = useMemo(() => {
    const masterData = data.master || [];
    const agentData = data.agent || [];
    
    // Combine and sort data by timestamp
    const allData = [...masterData, ...agentData].sort((a, b) => 
      new Date(a.timestamp) - new Date(b.timestamp)
    );

    if (allData.length === 0) return { master: [], agent: [] };

    // Calculate max value for network if needed
    if (metric === 'network' && !chartConfig.maxValue) {
      const maxNetwork = Math.max(
        ...allData.map(d => Math.max(
          d.network?.bytes_recv || 0,
          d.network?.bytes_sent || 0
        ))
      );
      chartConfig.maxValue = maxNetwork * 1.1; // Add 10% padding
    }

    return {
      master: masterData.map(d => ({
        timestamp: new Date(d.timestamp),
        value: getMetricValue(d, metric)
      })),
      agent: agentData.map(d => ({
        timestamp: new Date(d.timestamp),
        value: getMetricValue(d, metric)
      }))
    };
  }, [data, metric, chartConfig]);

  const getMetricValue = (data, metric) => {
    switch (metric) {
      case 'cpu':
        return data.cpu?.usage_percent || 0;
      case 'memory':
        return data.memory?.usage_percent || 0;
      case 'disk':
        return data.disk?.usage_percent || 0;
      case 'network':
        return (data.network?.bytes_recv || 0) + (data.network?.bytes_sent || 0);
      default:
        return 0;
    }
  };

  const drawChart = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    
    // Set canvas size
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Clear canvas
    ctx.clearRect(0, 0, rect.width, height);

    const padding = { top: 40, right: 60, bottom: 40, left: 60 };
    const chartWidth = rect.width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    if (chartWidth <= 0 || chartHeight <= 0) return;

    // Find data range
    const allData = [...processedData.master, ...processedData.agent];
    if (allData.length === 0) return;

    const timeRange = {
      min: Math.min(...allData.map(d => d.timestamp.getTime())),
      max: Math.max(...allData.map(d => d.timestamp.getTime()))
    };

    const valueRange = {
      min: 0,
      max: chartConfig.maxValue || Math.max(...allData.map(d => d.value)) * 1.1
    };

    // Draw grid
    drawGrid(ctx, padding, chartWidth, chartHeight, timeRange, valueRange);

    // Draw data lines
    if (processedData.master.length > 0) {
      drawLine(ctx, processedData.master, padding, chartWidth, chartHeight, timeRange, valueRange, '#3B82F6', 'Master');
    }
    
    if (processedData.agent.length > 0) {
      drawLine(ctx, processedData.agent, padding, chartWidth, chartHeight, timeRange, valueRange, '#10B981', 'Agent');
    }

    // Draw legend
    drawLegend(ctx, rect.width, height, processedData.master.length > 0, processedData.agent.length > 0);
  };

  const drawGrid = (ctx, padding, chartWidth, chartHeight, timeRange, valueRange) => {
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);

    // Vertical grid lines (time)
    const timeSteps = 5;
    for (let i = 0; i <= timeSteps; i++) {
      const x = padding.left + (chartWidth * i) / timeSteps;
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, padding.top + chartHeight);
      ctx.stroke();

      // Time labels
      const time = new Date(timeRange.min + (timeRange.max - timeRange.min) * i / timeSteps);
      ctx.fillStyle = '#6B7280';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(time.toLocaleTimeString(), x, padding.top + chartHeight + 20);
    }

    // Horizontal grid lines (values)
    const valueSteps = 5;
    for (let i = 0; i <= valueSteps; i++) {
      const y = padding.top + chartHeight - (chartHeight * i) / valueSteps;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + chartWidth, y);
      ctx.stroke();

      // Value labels
      const value = valueRange.min + (valueRange.max - valueRange.min) * i / valueSteps;
      ctx.fillStyle = '#6B7280';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'right';
      ctx.fillText(chartConfig.formatValue(value), padding.left - 10, y + 4);
    }

    ctx.setLineDash([]);
  };

  const drawLine = (ctx, data, padding, chartWidth, chartHeight, timeRange, valueRange, color, label) => {
    if (data.length === 0) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Create gradient
    const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartHeight);
    gradient.addColorStop(0, color + '40');
    gradient.addColorStop(1, color + '10');

    // Draw line
    ctx.beginPath();
    data.forEach((point, index) => {
      const x = padding.left + (chartWidth * (point.timestamp.getTime() - timeRange.min)) / (timeRange.max - timeRange.min);
      const y = padding.top + chartHeight - (chartHeight * (point.value - valueRange.min)) / (valueRange.max - valueRange.min);
      
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    // Draw area fill
    ctx.fillStyle = gradient;
    ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
    ctx.lineTo(padding.left, padding.top + chartHeight);
    ctx.closePath();
    ctx.fill();

    // Draw data points
    ctx.fillStyle = color;
    data.forEach(point => {
      const x = padding.left + (chartWidth * (point.timestamp.getTime() - timeRange.min)) / (timeRange.max - timeRange.min);
      const y = padding.top + chartHeight - (chartHeight * (point.value - valueRange.min)) / (valueRange.max - valueRange.min);
      
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fill();
    });
  };

  const drawLegend = (ctx, width, height, hasMaster, hasAgent) => {
    const legendY = height - 20;
    let legendX = 60;

    ctx.font = '14px system-ui';
    ctx.textAlign = 'left';

    if (hasMaster) {
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(legendX, legendY - 8, 16, 3);
      ctx.fillStyle = '#374151';
      ctx.fillText('Master', legendX + 25, legendY);
      legendX += 100;
    }

    if (hasAgent) {
      ctx.fillStyle = '#10B981';
      ctx.fillRect(legendX, legendY - 8, 16, 3);
      ctx.fillStyle = '#374151';
      ctx.fillText('Agent', legendX + 25, legendY);
    }
  };

  useEffect(() => {
    drawChart();
  }, [processedData, chartConfig]);

  useEffect(() => {
    const handleResize = () => {
      drawChart();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: `${height}px` }}
      />
      {processedData.master.length === 0 && processedData.agent.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-gray-500">No data available</p>
        </div>
      )}
    </div>
  );
};

export default SystemMetricsChart; 