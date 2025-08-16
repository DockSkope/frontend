# DockScope Frontend

A modern React-based dashboard for Docker container monitoring and management.

## 🚀 Features

### 📊 Dashboard

- Real-time container metrics overview
- Resource usage charts and graphs
- System status indicators
- Quick container actions

### 📦 Container Management

- List and filter containers by status, host, name
- Real-time metrics monitoring
- Container actions (start, stop, restart)
- Export container lists

### 📝 Log Management

- Real-time log streaming via WebSocket
- Log filtering and search
- Log level detection and highlighting
- Export container logs

### 🔔 Alert System

- Create and manage alert rules
- Configure CPU, memory, and log pattern alerts
- Email and Slack notifications
- Alert status tracking

### ⚙️ Settings

- Application configuration
- System information display
- User preferences
- About section

## 🛠️ Tech Stack

- **React 18** - Modern UI framework
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **Recharts** - Chart library for data visualization
- **Lucide React** - Beautiful icons
- **WebSocket** - Real-time communication

## 📦 Installation

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start development server:**

   ```bash
   npm run dev
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

## 🔧 Configuration

The frontend is configured to proxy API requests to the backend server running on port 9448. You can modify this in `vite.config.js`:

```javascript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:9448',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, '')
    }
  }
}
```

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.jsx      # Main layout with sidebar
│   ├── MetricCard.jsx  # Metric display cards
│   ├── ContainerList.jsx # Container table component
│   └── MetricsChart.jsx # Chart components
├── pages/              # Page components
│   ├── Dashboard.jsx   # Main dashboard
│   ├── Containers.jsx  # Container management
│   ├── Logs.jsx        # Log viewing
│   ├── Alerts.jsx      # Alert management
│   └── Settings.jsx    # Application settings
├── services/           # API and utility services
│   └── api.js         # API client and endpoints
├── App.jsx            # Main app component
├── main.jsx           # React entry point
└── index.css          # Global styles
```

## 🎨 Design System

The frontend uses a consistent design system with:

- **Colors**: Primary blue theme with semantic colors
- **Typography**: Inter font family
- **Components**: Reusable card, button, and form components
- **Icons**: Lucide React icon set
- **Responsive**: Mobile-first responsive design

## 🔌 API Integration

The frontend communicates with the DockScope backend through:

- **REST APIs**: Container management, alerts, settings
- **WebSocket**: Real-time metrics and log streaming
- **Proxy**: Development proxy for seamless API calls

### Key Endpoints

- `GET /api/containers` - List containers
- `GET /api/metrics` - Get container metrics
- `GET /api/logs` - Get container logs
- `GET /api/alerts` - Get alert rules
- `POST /api/alerts` - Create alert rule
- `WS /api/wsmetrics` - Real-time metrics
- `WS /api/wslogs` - Real-time logs

## 🚀 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Development Workflow

1. Start the backend server first
2. Run `npm run dev` to start the frontend
3. Access the app at `http://localhost:3000`
4. The frontend will proxy API calls to the backend

## 🎯 Features in Detail

### Real-time Monitoring

- Live container metrics updates
- WebSocket-based data streaming
- Auto-refresh capabilities
- Real-time status indicators

### Container Management

- Comprehensive container listing
- Advanced filtering and sorting
- Container action buttons
- Export functionality

### Log Management

- Real-time log streaming
- Log level detection
- Search and filter capabilities
- Export log files

### Alert System

- Visual alert rule management
- Multiple alert types (CPU, Memory, Logs)
- Email and Slack integration
- Alert status tracking

### Settings & Configuration

- Application preferences
- System information display
- User interface customization
- About and help information

## 🔒 Security

- CORS handling for cross-origin requests
- Input validation and sanitization
- Secure WebSocket connections
- API error handling

## 📱 Responsive Design

The frontend is fully responsive and works on:

- Desktop computers
- Tablets
- Mobile phones

## 🎨 Customization

You can customize the appearance by modifying:

- `tailwind.config.js` - Color scheme and design tokens
- `src/index.css` - Global styles and component classes
- Component files - Individual component styling

## 🚀 Deployment

### Production Build

```bash
npm run build
```

The built files will be in the `dist/` directory, ready for deployment to any static hosting service.

### Docker Deployment

The frontend is included in the main Docker build and served by the backend server.

## 🤝 Contributing

1. Follow the existing code style
2. Add proper error handling
3. Test on different screen sizes
4. Update documentation as needed

## 📄 License

MIT License - see the main project LICENSE file for details.

---

Built with ❤️ for Docker monitoring and management.
