import React from 'react';
import SimpleNotificationPreferences from '../components/SimpleNotificationPreferences';

const Notifications = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
        <p className="text-gray-600 mt-2">
          Configure notification preferences and alert channels
        </p>
      </div>

      <SimpleNotificationPreferences />
    </div>
  );
};

export default Notifications;
