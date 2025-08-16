import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const MetricCard = ({
  title,
  value,
  icon: Icon,
  color,
  change,
  changeType,
  subtitle,
}) => {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    orange: 'bg-orange-100 text-orange-600',
    purple: 'bg-purple-100 text-purple-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    red: 'bg-red-100 text-red-600',
  };

  return (
    <div className="metric-card">
      <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
        <div
          className={`p-2 sm:p-3 rounded-lg flex-shrink-0 ${
            colorClasses[color] || colorClasses.blue
          }`}
      >
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="leading-tight">
            {title}
          </p>
          <p className="leading-tight mt-1">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 leading-tight">
              {subtitle}
            </p>
          )}
        </div>
        {change && (
          <div className="flex items-center mt-2 sm:mt-0 flex-shrink-0">
            {changeType === 'positive' ? (
              <TrendingUp className="h-4 w-4 text-green-600" />
            ) : changeType === 'negative' ? (
              <TrendingDown className="h-4 w-4 text-red-600" />
            ) : (
              <div className="h-4 w-4 text-gray-400" />
            )}
            <span
              className={`ml-1 text-xs font-medium ${
                changeType === 'positive'
                  ? 'text-green-600'
                  : changeType === 'negative'
                  ? 'text-red-600'
                  : 'text-gray-500'
              }`}
            >
              {change}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default MetricCard;
