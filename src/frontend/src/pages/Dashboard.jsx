import React from 'react'
import { 
  UsersIcon, 
  FolderIcon, 
  ClockIcon, 
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/outline'

function Dashboard() {
  // Static data for now - will be replaced with API calls later
  const stats = {
    activeProjects: 3,
    activeEmployees: 6,
    totalHours: 156.5,
    pendingApprovals: 2,
    approvedEntries: 12,
    submittedEntries: 5,
    totalEntries: 17
  }

  const topProjects = [
    { projectName: 'Website Redesign', hours: 45.5 },
    { projectName: 'Mobile App Development', hours: 67.0 },
    { projectName: 'Database Migration', hours: 44.0 }
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-primary-100 rounded-lg p-3">
              <FolderIcon className="h-6 w-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Projects</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeProjects}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-success-100 rounded-lg p-3">
              <UsersIcon className="h-6 w-6 text-success-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Employees</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeEmployees}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-warning-100 rounded-lg p-3">
              <ClockIcon className="h-6 w-6 text-warning-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Hours</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalHours}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-error-100 rounded-lg p-3">
              <ExclamationTriangleIcon className="h-6 w-6 text-error-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Approvals</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pendingApprovals}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Timesheet Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <CheckCircleIcon className="h-5 w-5 text-success-500 mr-2" />
                <span className="text-sm font-medium text-gray-700">Approved</span>
              </div>
              <span className="text-sm font-bold text-gray-900">{stats.approvedEntries}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <ExclamationTriangleIcon className="h-5 w-5 text-warning-500 mr-2" />
                <span className="text-sm font-medium text-gray-700">Submitted</span>
              </div>
              <span className="text-sm font-bold text-gray-900">{stats.submittedEntries}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <ClockIcon className="h-5 w-5 text-gray-500 mr-2" />
                <span className="text-sm font-medium text-gray-700">Total Entries</span>
              </div>
              <span className="text-sm font-bold text-gray-900">{stats.totalEntries}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Projects by Hours</h3>
          <div className="space-y-3">
            {topProjects.map((project, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center">
                  <ArrowTrendingUpIcon className="h-5 w-5 text-primary-500 mr-2" />
                  <span className="text-sm font-medium text-gray-700 truncate max-w-xs">
                    {project.projectName}
                  </span>
                </div>
                <span className="text-sm font-bold text-gray-900">{project.hours}h</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Welcome Message */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Welcome to ANCHours</h3>
            <p className="text-sm text-gray-600 mt-1">
              Complete timesheet management system with employee, contractor, and trade management capabilities.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs font-medium rounded-full">
                Employee Management
              </span>
              <span className="px-2 py-1 bg-success-100 text-success-800 text-xs font-medium rounded-full">
                Contractor Tracking
              </span>
              <span className="px-2 py-1 bg-warning-100 text-warning-800 text-xs font-medium rounded-full">
                Trade Classes
              </span>
              <span className="px-2 py-1 bg-error-100 text-error-800 text-xs font-medium rounded-full">
                Asset Management
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
