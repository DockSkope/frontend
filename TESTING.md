# 🧪 Frontend Testing Guide

## 🚀 Quick Start

Your DockScope frontend is now running with **mock data** for testing!

### Access the Application

- **URL**: http://localhost:3001
- **Status**: ✅ Running with mock data
- **Backend**: Not required (using mock data)

## 📊 What You Can Test

### 🏠 Dashboard

- View container overview with realistic metrics
- See resource usage charts
- Check system status indicators
- Real-time data simulation

### 📦 Containers Page

- Browse 8 mock containers with different statuses
- Filter by status, host, name
- Sort by CPU, memory, name
- Export container lists
- Container actions (visual only)

### 📝 Logs Page

- View realistic container logs
- Real-time log streaming simulation
- Log filtering and search
- Log level detection (INFO, WARN, ERROR, DEBUG)
- Export log files

### 🔔 Alerts Page

- View 4 mock alert rules
- Create new alert rules
- Edit existing rules
- Configure email/Slack notifications
- Alert status tracking

### ⚙️ Settings Page

- System information display
- Application configuration
- User preferences
- About section

## 🎯 Mock Data Features

### Realistic Container Data

- **8 containers** with different statuses (running, stopped)
- **Multiple hosts** (master, agent-1, agent-2)
- **Realistic metrics** (CPU, memory, uptime)
- **Popular images** (nginx, postgres, redis, nodejs, etc.)

### Simulated Real-time Updates

- Metrics change every 5 seconds
- WebSocket simulation for live data
- Log streaming simulation
- Alert event simulation

### Export Functionality

- Download container lists as JSON
- Export logs as text files
- All export features work with mock data

## 🔧 Configuration

### Enable/Disable Mock Data

Edit `src/config.js`:

```javascript
export const config = {
  USE_MOCK_DATA: true, // Set to false to use real backend
  // ... other config
};
```

### Customize Mock Data

Edit `src/services/mockData.js` to:

- Add more containers
- Change metrics values
- Modify log messages
- Update alert rules

## 🎨 UI Features to Test

### Responsive Design

- ✅ Desktop layout
- ✅ Tablet layout
- ✅ Mobile layout
- ✅ Sidebar navigation

### Interactive Elements

- ✅ Hover effects
- ✅ Loading states
- ✅ Error handling
- ✅ Modal dialogs
- ✅ Form validation

### Data Visualization

- ✅ Charts and graphs
- ✅ Status indicators
- ✅ Progress bars
- ✅ Color-coded elements

## 🚀 Next Steps

### When Backend is Ready

1. Set `USE_MOCK_DATA: false` in `src/config.js`
2. Start your Go backend on port 9448
3. The frontend will automatically connect to real APIs

### Production Deployment

1. Run `npm run build`
2. Deploy the `dist/` folder
3. Configure your backend to serve the frontend

## 🐛 Troubleshooting

### Common Issues

- **Port 3000 in use**: Server automatically uses port 3001
- **Icon errors**: All icons are from lucide-react
- **Mock data not loading**: Check browser console for errors

### Development Tips

- Use browser dev tools to inspect components
- Check Network tab to see API calls (mock)
- Use React DevTools for component debugging

## 📱 Browser Support

- ✅ Chrome/Chromium
- ✅ Firefox
- ✅ Safari
- ✅ Edge

---

**🎉 Your DockScope frontend is ready for testing!**

Visit http://localhost:3001 to explore the full application with realistic mock data.
