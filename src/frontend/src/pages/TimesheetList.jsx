import React from 'react'
import { Link } from 'react-router-dom'
import { PlusIcon, EyeIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline'

function TimesheetList() {
  // Static data for now - will be replaced with API calls later
  const timesheets = [
    {
      entry_id: '1',
      first_name: 'John',
      last_name: 'Smith',
      project_name: 'Website Redesign',
      project_code: 'PROJ001',
      work_date: '2024-03-22',
      hours_worked: 8.5,
      task_type: 'Development',
      status: 'Submitted'
    },
    {
      entry_id: '2',
      first_name: 'Jane',
      last_name: 'Doe',
      project_name: 'Mobile App Development',
      project_code: 'PROJ002',
      work_date: '2024-03-22',
      hours_worked: 7.0,
      task_type: 'Testing',
      status: 'Approved'
    },
    {
      entry_id: '3',
      first_name: 'Bob',
      last_name: 'Johnson',
      project_name: 'Website Redesign',
      project_code: 'PROJ001',
      work_date: '2024-03-21',
      hours_worked: 6.5,
      task_type: 'Design',
      status: 'Draft'
    }
  ]

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Draft': return 'status-draft'
      case 'Submitted': return 'status-submitted'
      case 'Approved': return 'status-approved'
      case 'Rejected': return 'status-rejected'
      case 'Billed': return 'status-billed'
      default: return 'status-draft'
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Timesheets</h1>
        <Link
          to="/timesheets/new"
          className="btn btn-primary flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Timesheet Entry
        </Link>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="label">Status</label>
            <select className="input" defaultValue="">
              <option value="">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Billed">Billed</option>
            </select>
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" className="input" />
          </div>
          <div>
            <label className="label">End Date</label>
            <input type="date" className="input" />
          </div>
          <div className="flex items-end">
            <button className="btn btn-secondary w-full">
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Timesheet Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Hours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Task Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {timesheets.map((timesheet) => (
                <tr key={timesheet.entry_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {timesheet.first_name} {timesheet.last_name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{timesheet.project_name}</div>
                    <div className="text-sm text-gray-500">{timesheet.project_code}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(timesheet.work_date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {timesheet.hours_worked}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {timesheet.task_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`status-badge ${getStatusBadgeClass(timesheet.status)}`}>
                      {timesheet.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <Link
                        to={`/timesheets/${timesheet.entry_id}`}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </Link>
                      {timesheet.status === 'Submitted' && (
                        <>
                          <button className="text-success-600 hover:text-success-900">
                            <CheckCircleIcon className="h-5 w-5" />
                          </button>
                          <button className="text-error-600 hover:text-error-900">
                            <XCircleIcon className="h-5 w-5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default TimesheetList
