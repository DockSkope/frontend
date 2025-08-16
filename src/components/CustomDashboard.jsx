import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import {
  BarChart3,
  Activity,
  Server,
  AlertTriangle,
  Users,
  Database,
  Settings,
  Plus,
  X,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const CustomDashboard = () => {
  const [widgets, setWidgets] = useState([
    {
      id: 'cpu-chart',
      type: 'chart',
      title: 'CPU Usage',
      size: 'medium',
      position: 0,
      data: [
        { time: '00:00', value: 45 },
        { time: '02:00', value: 52 },
        { time: '04:00', value: 38 },
        { time: '06:00', value: 67 },
        { time: '08:00', value: 89 },
        { time: '10:00', value: 76 },
        { time: '12:00', value: 82 },
      ],
    },
    {
      id: 'memory-chart',
      type: 'chart',
      title: 'Memory Usage',
      size: 'medium',
      position: 1,
      data: [
        { time: '00:00', value: 60 },
        { time: '02:00', value: 65 },
        { time: '04:00', value: 58 },
        { time: '06:00', value: 72 },
        { time: '08:00', value: 85 },
        { time: '10:00', value: 78 },
        { time: '12:00', value: 81 },
      ],
    },
    {
      id: 'container-stats',
      type: 'stats',
      title: 'Container Statistics',
      size: 'small',
      position: 2,
      data: {
        total: 12,
        running: 8,
        stopped: 3,
        paused: 1,
      },
    },
    {
      id: 'alerts-widget',
      type: 'alerts',
      title: 'Recent Alerts',
      size: 'small',
      position: 3,
      data: [
        {
          id: 1,
          message: 'High CPU usage detected',
          severity: 'warning',
          time: '2 min ago',
        },
        {
          id: 2,
          message: 'Container nginx stopped',
          severity: 'error',
          time: '5 min ago',
        },
        {
          id: 3,
          message: 'Memory usage above 80%',
          severity: 'warning',
          time: '10 min ago',
        },
      ],
    },
    {
      id: 'network-chart',
      type: 'chart',
      title: 'Network Traffic',
      size: 'large',
      position: 4,
      data: [
        { time: '00:00', incoming: 120, outgoing: 80 },
        { time: '02:00', incoming: 150, outgoing: 95 },
        { time: '04:00', incoming: 90, outgoing: 60 },
        { time: '06:00', incoming: 200, outgoing: 140 },
        { time: '08:00', incoming: 280, outgoing: 200 },
        { time: '10:00', incoming: 240, outgoing: 180 },
        { time: '12:00', incoming: 260, outgoing: 190 },
      ],
    },
    {
      id: 'disk-usage',
      type: 'pie',
      title: 'Disk Usage',
      size: 'small',
      position: 5,
      data: [
        { name: 'Used', value: 65, color: '#ef4444' },
        { name: 'Free', value: 35, color: '#10b981' },
      ],
    },
  ]);

  const [showWidgetMenu, setShowWidgetMenu] = useState(false);
  const [editingWidget, setEditingWidget] = useState(null);

  const widgetTypes = [
    { id: 'chart', name: 'Line Chart', icon: BarChart3 },
    { id: 'stats', name: 'Statistics', icon: Activity },
    { id: 'alerts', name: 'Alerts', icon: AlertTriangle },
    { id: 'pie', name: 'Pie Chart', icon: BarChart3 },
  ];

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(widgets);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setWidgets(items.map((widget, index) => ({ ...widget, position: index })));
  };

  const addWidget = (type) => {
    const newWidget = {
      id: `${type}-${Date.now()}`,
      type,
      title: `New ${widgetTypes.find((t) => t.id === type)?.name}`,
      size: 'medium',
      position: widgets.length,
      data:
        type === 'chart'
          ? []
          : type === 'stats'
          ? { total: 0, running: 0, stopped: 0, paused: 0 }
          : [],
    };
    setWidgets([...widgets, newWidget]);
    setShowWidgetMenu(false);
  };

  const removeWidget = (widgetId) => {
    setWidgets(widgets.filter((widget) => widget.id !== widgetId));
  };

  const renderWidget = (widget) => {
    switch (widget.type) {
      case 'chart':
        return (
          <ResponsiveContainer
            width="100%"
            height={200}
        >
            <LineChart data={widget.data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'stats':
        return (
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {widget.data.total}
              </div>
              <div className="text-sm text-gray-600">Total</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {widget.data.running}
              </div>
              <div className="text-sm text-gray-600">Running</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {widget.data.stopped}
              </div>
              <div className="text-sm text-gray-600">Stopped</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {widget.data.paused}
              </div>
              <div className="text-sm text-gray-600">Paused</div>
            </div>
          </div>
        );

      case 'alerts':
        return (
          <div className="space-y-2">
            {widget.data.map((alert) => (
              <div
                key={alert.id}
                className="rounded"
            >
                <div className="flex items-center space-x-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      alert.severity === 'error'
                        ? 'bg-red-500'
                        : 'bg-yellow-500'
                    }`}
                  />
                  <span className="text-sm">{alert.message}</span>
                </div>
                <span className="text-xs text-gray-500">{alert.time}</span>
              </div>
            ))}
          </div>
        );

      case 'pie':
        return (
          <ResponsiveContainer
            width="100%"
            height={200}
        >
            <PieChart>
              <Pie
                data={widget.data}
                cx="50%"
                cy="50%"
                outerRadius={60}
                dataKey="value"
            >
                {widget.data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        );

      default:
        return <div>Unknown widget type</div>;
    }
  };

  const getWidgetSize = (size) => {
    switch (size) {
      case 'small':
        return 'col-span-1 row-span-1';
      case 'medium':
        return 'col-span-2 row-span-1';
      case 'large':
        return 'col-span-2 row-span-2';
      default:
        return 'col-span-1 row-span-1';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Custom Dashboard</h2>
          <p className="text-gray-600">
            Drag and drop widgets to customize your dashboard
          </p>
        </div>
        <button
          onClick={() => setShowWidgetMenu(true)}
          className="btn-primary flex items-center"
      >
          <Plus className="h-4 w-4 mr-2" />
          Add Widget
        </button>
      </div>

      {/* Widget Grid */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="dashboard">
          {(provided) => (
            <div
              {...provided.droppableProps}
              ref={provided.innerRef}
              className="grid grid-cols-4 gap-4"
          >
              {widgets.map((widget, index) => (
                <Draggable
                  key={widget.id}
                  draggableId={widget.id}
                  index={index}
              >
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      className={`${getWidgetSize(widget.size)} card ${
                        snapshot.isDragging ? 'shadow-lg' : ''
                      }`}
                  >
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-medium text-gray-900">
                          {widget.title}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setEditingWidget(widget)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <Settings className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => removeWidget(widget.id)}
                            className="text-red-400 hover:text-red-600"
                        >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {renderWidget(widget)}
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {/* Add Widget Modal */}
      {showWidgetMenu && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="rounded-lg shadow-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className=""
                Add Widget
              </h3>
              <button
                onClick={() => setShowWidgetMenu(false)}
                className="text-gray-400 hover:text-gray-600"
            >
                ×
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {widgetTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => addWidget(type.id)}
                  className="transition-colors"
              >
                  <div className="flex items-center space-x-3">
                    <type.icon className="h-6 w-6 text-primary-600" />
                    <span className=""
                      {type.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomDashboard;
