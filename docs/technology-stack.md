# ANCHours Technology Stack

## Backend (Node.js)

### Core Technologies
- **Node.js 18+** - JavaScript runtime
- **Express.js 4.18** - Web framework
- **SQL Server** - Database (mssql package)

### Dependencies
```json
{
  "express": "^4.18.2",           // Web framework
  "cors": "^2.8.5",               // Cross-origin resource sharing
  "helmet": "^7.1.0",             // Security middleware
  "dotenv": "^16.3.1",            // Environment variables
  "mssql": "^9.1.1",              // SQL Server driver
  "bcryptjs": "^2.4.3",           // Password hashing
  "jsonwebtoken": "^9.0.2",        // JWT authentication
  "express-validator": "^7.0.1",   // Input validation
  "morgan": "^1.10.0"              // HTTP request logger
}
```

### API Architecture
- RESTful API design
- Parameterized queries for SQL injection protection
- Error handling middleware
- Request validation
- CORS configuration

## Frontend (React)

### Core Technologies
- **React 18** - UI library
- **React Router 6** - Client-side routing
- **Tailwind CSS 3** - Utility-first CSS framework
- **Vite** - Build tool and dev server

### Dependencies
```json
{
  "react": "^18.2.0",              // UI library
  "react-dom": "^18.2.0",          // DOM renderer
  "react-router-dom": "^6.20.1",   // Routing
  "axios": "^1.6.2",               // HTTP client
  "date-fns": "^2.30.0",           // Date utilities
  "react-hook-form": "^7.48.2",    // Form handling
  "react-hot-toast": "^2.4.1",     // Toast notifications
  "@headlessui/react": "^1.7.17",  // Unstyled UI components
  "@heroicons/react": "^2.0.18",   // SVG icon library
  "clsx": "^2.0.0",                // Conditional classes
  "tailwind-merge": "^2.0.0"        // Tailwind class merging
}
```

### Component Architecture
- Functional components with hooks
- Custom hooks for API calls
- Reusable UI components
- Responsive design with Tailwind

## Database (SQL Server)

### Features
- **Stored Procedures** for business logic
- **Triggers** for automated updates
- **Views** for complex queries
- **Indexes** for performance
- **Constraints** for data integrity

### Schema Design
- Normalized tables following DBML model
- Foreign key relationships
- Computed columns (hours_worked)
- Check constraints for validation

## Development Tools

### Backend Development
- **Nodemon** - Auto-restart on file changes
- **Jest** - Testing framework
- **Supertest** - HTTP testing

### Frontend Development
- **Vite** - Fast dev server and HMR
- **ESLint** - Code linting
- **PostCSS** - CSS processing

## Security Features

### Backend Security
- SQL injection prevention (parameterized queries)
- XSS protection (Helmet)
- CORS configuration
- Input validation and sanitization
- JWT authentication ready

### Frontend Security
- HTTPS enforcement in production
- Secure cookie handling
- Input sanitization
- XSS prevention

## Performance Optimizations

### Database
- Connection pooling
- Optimized indexes
- Stored procedures for complex operations
- Efficient query design

### Frontend
- Code splitting with Vite
- Lazy loading components
- Optimized bundle size
- Efficient re-renders

## Scalability Considerations

### Backend
- Stateless API design
- Database connection pooling
- Horizontal scaling ready
- Load balancer compatible

### Frontend
- Component-based architecture
- Efficient state management
- Progressive web app ready
- CDN deployment friendly

## Development Workflow

### Model-Driven Development
1. **BLML** defines business logic and rules
2. **DBML** defines data model and relationships
3. Code generation transforms models to working application
4. Manual implementation for custom features

### Git Workflow
- Feature branches for new development
- Pull requests for code review
- Automated testing on CI/CD
- Semantic versioning

## Monitoring & Debugging

### Backend
- Morgan request logging
- Error handling middleware
- Database query logging
- Health check endpoints

### Frontend
- React DevTools support
- Error boundary components
- Performance monitoring ready
- User activity tracking

## Deployment Options

### Backend Deployment
- **Docker** containers
- **Azure App Service**
- **AWS EC2/ECS**
- **On-premise IIS**

### Frontend Deployment
- **Static hosting** (Vercel, Netlify)
- **CDN distribution**
- **Server-side rendering** ready
- **Progressive Web App**
