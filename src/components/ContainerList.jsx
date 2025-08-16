import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Square,
  Eye,
  FileText,
  Activity,
  MoreVertical,
  ExternalLink,
  Database,
} from 'lucide-react';
import ContainerActions from './ContainerActions';

const ContainerList = ({ containers, loading }) => {
  const [selectedContainer, setSelectedContainer] = useState(null);

  const getStatusColor = (status) => {
    switch (status) {
      case 'running':
        return 'bg-green-100 text-green-800';
      case 'stopped':
        return 'bg-red-100 text-red-800';
      case 'paused':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status) => {
    return status
      ? status.charAt(0).toUpperCase() + status.slice(1)
      : 'Unknown';
  };

  const getHostStatus = (hostId) => {
    if (!hostId || hostId === 'master') {
      return {
        status: 'local',
        color: 'bg-green-100 text-green-800',
        text: 'Local',
      };
    }
    return {
      status: 'remote',
      color: 'bg-blue-100 text-blue-800',
      text: 'Remote',
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!containers || containers.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mb-4">
          <Activity className="h-24 w-24" />
        </div>
        <h3 className="mb-2">No containers found</h3>
        <p className="mb-4 max-w-md mx-auto">
          {loading
            ? 'Loading containers...'
            : 'No Docker containers are currently running or available. Start some containers to see them here.'}
        </p>
        {!loading && (
          <div className="">
            <p>
              💡 Try running:{' '}
              <code className="px-2 py-1 rounded">docker run nginx</code>
            </p>
            <p>Or check if Docker is running on your system</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto overflow-y-visible">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Container
              </th>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Host
              </th>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                CPU
              </th>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Memory
              </th>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {containers.map((container) => (
              <tr
                key={container.id}
                className="hover:bg-gray-50"
              >
                <td className="px-3 sm:px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-8 w-8">
                      <div className="flex items-center justify-center">
                        <Activity className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <div className="ml-3 min-w-0">
                      <div className="truncate max-w-24 sm:max-w-32">
                        {container.name}
                      </div>
                      <div className="truncate max-w-24 sm:max-w-32">
                        {container.image}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 sm:px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-6 w-6">
                      <div className="flex items-center justify-center">
                        <Database className="h-4 w-4 text-gray-600" />
                      </div>
                    </div>
                    <div className="ml-2 min-w-0">
                      <div className="truncate max-w-16 sm:max-w-24">
                        {container.host_id || 'master'}
                      </div>
                      <span
                        className={`inline-flex px-1.5 py-0.5 text-xs font-semibold rounded-full ${
                          getHostStatus(container.host_id).color
                        }`}
                      >
                        {getHostStatus(container.host_id).text}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-3 sm:px-4 py-3 whitespace-nowrap">
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      container.status
                    )}`}
                  >
                    {getStatusText(container.status)}
                  </span>
                </td>
                <td className="px-3 sm:px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                  {(container.cpu_percent || 0).toFixed(1)}%
                </td>
                <td className="px-3 sm:px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                  {(container.memory_mb || 0).toFixed(1)} MB
                </td>
                <td className="px-3 sm:px-4 py-3 whitespace-nowrap text-center text-sm font-medium relative overflow-visible">
                  <ContainerActions container={container} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ContainerList;
