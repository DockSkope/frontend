import React, { useEffect, useRef } from 'react';
import { Activity, Cpu, Database, HardDrive } from 'lucide-react';

const EnhancedChart = ({
  data,
  title = 'Resource Usage',
  height = 300,
  type = 'bar',
}) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;

    const drawChart = () => {
      const ctx = canvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);

      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';

      // Improve text rendering quality
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = rect.width;
      const height = rect.height;
      const padding = 40;

      // Chart area
      const chartWidth = width - 2 * padding;
      const chartHeight = height - 2 * padding;

      // Colors
      const colors = {
        cpu: '#0ea5e9',
        memory: '#10b981',
        disk: '#f59e0b',
        network: '#8b5cf6',
      };

      // Draw background gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#f8fafc');
      gradient.addColorStop(1, '#f1f5f9');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Draw grid
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.lineWidth = 1;

      // Horizontal grid lines
      for (let i = 0; i <= 5; i++) {
        const y = padding + (i * chartHeight) / 5;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
      }

      // Vertical grid lines
      for (let i = 0; i <= 10; i++) {
        const x = padding + (i * chartWidth) / 10;
        ctx.beginPath();
        ctx.moveTo(x, padding);
        ctx.lineTo(x, height - padding);
        ctx.stroke();
      }

      // Draw Y-axis labels
      ctx.fillStyle = '#64748b';
      ctx.font =
        'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 5; i++) {
        const y = padding + (i * chartHeight) / 5;
        const value = 100 - i * 20;
        ctx.fillText(`${value}%`, padding - 10, y);
      }

      // Draw X-axis labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const containerNames = data.map((item) => item.name);
      containerNames.forEach((name, i) => {
        const x = padding + (i * chartWidth) / (containerNames.length - 1);
        // Truncate long names
        const displayName =
          name.length > 8 ? name.substring(0, 8) + '...' : name;
        ctx.fillText(displayName, x, height - padding + 20);
      });

      if (type === 'bar') {
        // Draw bars with gradient and glow effect
        const barWidth = chartWidth / (containerNames.length * 3);
        const spacing = barWidth / 2;

        data.forEach((item, i) => {
          const x = padding + (i * chartWidth) / (containerNames.length - 1);

          // Validate and sanitize data
          const cpuPercent = Number(item.cpu_percent) || 0;
          const memoryMB = Number(item.memory_mb) || 0;
          
          // Ensure values are finite and within reasonable bounds
          const safeCpuPercent = isFinite(cpuPercent) ? Math.max(0, Math.min(100, cpuPercent)) : 0;
          const safeMemoryMB = isFinite(memoryMB) ? Math.max(0, memoryMB) : 0;

          // CPU Bar
          const cpuHeight = safeCpuPercent * (chartHeight / 100);
          const cpuY = height - padding - cpuHeight;

          // CPU gradient
          const cpuGradient = ctx.createLinearGradient(
            0,
            cpuY,
            0,
            height - padding
          );
          cpuGradient.addColorStop(0, colors.cpu);
          cpuGradient.addColorStop(1, '#0284c7');

          // CPU glow
          ctx.shadowColor = colors.cpu;
          ctx.shadowBlur = 2;
          ctx.fillStyle = cpuGradient;
          ctx.fillRect(x - barWidth - spacing, cpuY, barWidth, cpuHeight);

          // Memory Bar
          const memoryHeight = (safeMemoryMB / 100) * (chartHeight / 100); // Normalize to percentage
          const memoryY = height - padding - memoryHeight;

          // Memory gradient
          const memoryGradient = ctx.createLinearGradient(
            0,
            memoryY,
            0,
            height - padding
          );
          memoryGradient.addColorStop(0, colors.memory);
          memoryGradient.addColorStop(1, '#059669');

          // Memory glow
          ctx.shadowColor = colors.memory;
          ctx.shadowBlur = 2;
          ctx.fillStyle = memoryGradient;
          ctx.fillRect(x, memoryY, barWidth, memoryHeight);

          // Disk Bar (simulated)
          const diskHeight = Math.random() * 0.3 * (chartHeight / 100);
          const diskY = height - padding - diskHeight;

          // Disk gradient
          const diskGradient = ctx.createLinearGradient(
            0,
            diskY,
            0,
            height - padding
          );
          diskGradient.addColorStop(0, colors.disk);
          diskGradient.addColorStop(1, '#d97706');

          // Disk glow
          ctx.shadowColor = colors.disk;
          ctx.shadowBlur = 2;
          ctx.fillStyle = diskGradient;
          ctx.fillRect(x + barWidth + spacing, diskY, barWidth, diskHeight);

          // Reset shadow
          ctx.shadowBlur = 0;

          // Draw values on bars
          ctx.fillStyle = '#1e293b';
          ctx.font =
            'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';

          // CPU value
          if (cpuHeight > 20) {
            ctx.fillText(
              `${safeCpuPercent.toFixed(1)}%`,
              x - barWidth - spacing + barWidth / 2,
              cpuY - 5
            );
          }

          // Memory value
          if (memoryHeight > 20) {
            ctx.fillText(
              `${safeMemoryMB.toFixed(1)}MB`,
              x + barWidth / 2,
              memoryY - 5
            );
          }

          // Disk value
          if (diskHeight > 20) {
            ctx.fillText(
              `${(diskHeight * 100).toFixed(1)}%`,
              x + barWidth + spacing + barWidth / 2,
              diskY - 5
            );
          }
        });
      } else if (type === 'line') {
        // Draw line chart
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // CPU Line
        ctx.strokeStyle = colors.cpu;
        ctx.shadowColor = colors.cpu;
        ctx.shadowBlur = 2;
        ctx.beginPath();
        data.forEach((item, i) => {
          const x = padding + (i * chartWidth) / (containerNames.length - 1);
          const y =
            height - padding - item.cpu_percent * 100 * (chartHeight / 100);
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });
        ctx.stroke();

        // Memory Line
        ctx.strokeStyle = colors.memory;
        ctx.shadowColor = colors.memory;
        ctx.shadowBlur = 2;
        ctx.beginPath();
        data.forEach((item, i) => {
          const x = padding + (i * chartWidth) / (containerNames.length - 1);
          const y =
            height - padding - (item.memory_mb / 100) * (chartHeight / 100);
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });
        ctx.stroke();

        // Reset shadow
        ctx.shadowBlur = 0;

        // Draw points
        data.forEach((item, i) => {
          const x = padding + (i * chartWidth) / (containerNames.length - 1);

          // CPU point
          const cpuY =
            height - padding - item.cpu_percent * 100 * (chartHeight / 100);
          ctx.fillStyle = colors.cpu;
          ctx.beginPath();
          ctx.arc(x, cpuY, 4, 0, 2 * Math.PI);
          ctx.fill();

          // Memory point
          const memoryY =
            height - padding - (item.memory_mb / 100) * (chartHeight / 100);
          ctx.fillStyle = colors.memory;
          ctx.beginPath();
          ctx.arc(x, memoryY, 4, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
    };

    drawChart();

    // Add resize listener
    const handleResize = () => {
      drawChart();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data, height, type]);

  return (
    <div className="enhanced-chart-container">
      <div className="chart-header">
        <div className="chart-title">{title}</div>
        <div className="chart-legend">
          <div className="legend-item">
            <div className="legend-color cpu"></div>
            <Cpu className="legend-icon" />
            CPU
          </div>
          <div className="legend-item">
            <div className="legend-color memory"></div>
            <Database className="legend-icon" />
            Memory
          </div>
          <div className="legend-item">
            <div className="legend-color disk"></div>
            <HardDrive className="legend-icon" />
            Disk
          </div>
        </div>
      </div>
      <div
        className="chart-area"
        style={{ height: `${height}px` }}
      >
        <canvas
          ref={canvasRef}
          className="chart-canvas"
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '12px',
          }}
        />
      </div>
    </div>
  );
};

export default EnhancedChart;
