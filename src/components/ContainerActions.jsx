import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Square,
  RotateCcw,
  Trash2,
  Pause,
  Play as Unpause,
  MoreHorizontal,
  FileText,
} from 'lucide-react';
import { containerAPI } from '../services/api';
import Notification from './Notification';

const ContainerActions = ({ container, onAction }) => {
  const [loading, setLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'success',
  });
  const navigate = useNavigate();
  const menuRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const handleAction = async (action) => {
    setLoading(true);
    try {
      const response = await containerAPI.containerAction(container.id, action);

      if (response.data.success) {
        setNotification({
          visible: true,
          message: response.data.message,
          type: 'success',
        });

        // Call parent callback to update container state
        if (onAction) {
          onAction(action, container.id);
        }
      } else {
        setNotification({
          visible: true,
          message: response.data.error || 'Action failed',
          type: 'error',
        });
      }
    } catch (error) {
      setNotification({
        visible: true,
        message: `Failed to ${action} container: ${error.message}`,
        type: 'error',
      });
    } finally {
      setLoading(false);
      setShowMenu(false);

      setTimeout(() => {
        setNotification({ visible: false, message: '', type: 'success' });
      }, 3000);
    }
  };

  const handleViewLogs = () => {
    // Navigate to logs page with container ID
    console.log(
      'View Logs clicked for container:',
      container.id,
      container.name
    );
    navigate(`/logs?id=${container.id}`);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'running':
        return 'text-green-600';
      case 'stopped':
        return 'text-red-600';
      case 'paused':
        return 'text-yellow-600';
      default:
        return 'text-gray-600';
    }
  };

  const getActionButton = (
    action,
    icon,
    label,
    disabled = false,
    onClick = null
  ) => (
    <button
      onClick={onClick || (() => handleAction(action))}
      disabled={loading || disabled}
      className={`flex items-center px-3 py-2 text-sm rounded-lg transition-colors ${
        disabled
          ? 'text-gray-400 cursor-not-allowed'
          : 'text-gray-700 hover:bg-gray-100'
      }`}
      title={label}
    >
      {icon}
      <span className="ml-2">{label}</span>
    </button>
  );

  return (
    <>
      <Notification
        message={notification.message}
        type={notification.type}
        visible={notification.visible}
        onClose={() =>
          setNotification({ visible: false, message: '', type: 'success' })
        }
      />

      <div className="relative">
        {/* Quick Actions - Only View Logs visible */}
        <div className="flex items-center space-x-1">
          {/* View Logs Button - Always visible */}
          <button
            onClick={handleViewLogs}
            disabled={loading}
            className="p-2 sm:p-2.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors font-bold touch-manipulation"
            title="View Logs"
          >
            <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <div
            className="relative inline-block"
            ref={menuRef}
          >
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {/* Dropdown Menu with all actions */}
            {showMenu && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50 transform origin-top-right dropdown-menu">
                <div className="py-1">
                  {/* Container Control Actions */}
                  {container.status === 'running' ? (
                    <>
                      {getActionButton(
                        'pause',
                        <Pause className="h-4 w-4" />,
                        'Pause'
                      )}
                      {getActionButton(
                        'stop',
                        <Square className="h-4 w-4" />,
                        'Stop'
                      )}
                    </>
                  ) : (
                    <>
                      {getActionButton(
                        'start',
                        <Play className="h-4 w-4" />,
                        'Start'
                      )}
                      {getActionButton(
                        'restart',
                        <RotateCcw className="h-4 w-4" />,
                        'Restart'
                      )}
                    </>
                  )}

                  {container.status === 'paused' &&
                    getActionButton(
                      'unpause',
                      <Unpause className="h-4 w-4" />,
                      'Unpause'
                    )}

                  <hr className="my-2 border-gray-200" />

                  {/* Additional Actions */}
                  {getActionButton(
                    'restart',
                    <RotateCcw className="h-4 w-4" />,
                    'Restart'
                  )}
                  {getActionButton(
                    'remove',
                    <Trash2 className="h-4 w-4" />,
                    'Remove',
                    false
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default ContainerActions;
