import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PlusIcon, EyeIcon, PencilIcon, TrashIcon, UserGroupIcon, BuildingOfficeIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { employeeApi, companyApi } from '../services/api'

function Employees() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showSubordinates, setShowSubordinates] = useState({})

  useEffect(() => {
    fetchEmployees()
  }, [])

  const fetchEmployees = async () => {
    try {
      setLoading(true)
      const data = await employeeApi.getSummary()
      setEmployees(data)
    } catch (error) {
      toast.error('Failed to fetch employees')
      console.error('Error fetching employees:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchSubordinates = async (managerId) => {
    try {
      const subordinates = await employeeApi.getSubordinates(managerId)
      setShowSubordinates(prev => ({
        ...prev,
        [managerId]: subordinates
      }))
    } catch (error) {
      toast.error('Failed to fetch subordinates')
      console.error('Error fetching subordinates:', error)
    }
  }

  const toggleSubordinates = (managerId) => {
    if (showSubordinates[managerId]) {
      setShowSubordinates(prev => {
        const newState = { ...prev }
        delete newState[managerId]
        return newState
      })
    } else {
      fetchSubordinates(managerId)
    }
  }

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await employeeApi.delete(id)
        toast.success('Employee deleted successfully')
        fetchEmployees()
      } catch (error) {
        toast.error('Failed to delete employee')
        console.error('Error deleting employee:', error)
      }
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
        <button className="btn btn-primary flex items-center">
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Employee
        </button>
      </div>

      {/* Employees Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Company
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Hourly Rate
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Hours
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
              {employees.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                    No employees found
                  </td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <React.Fragment key={employee.employee_id}>
                    <tr className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-primary-600">
                                {employee.first_name[0]}{employee.last_name[0]}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {employee.first_name} {employee.last_name}
                            </div>
                            <div className="text-sm text-gray-500">{employee.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {employee.employee_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {employee.department || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {employee.company_name ? (
                          <div className="flex items-center">
                            <BuildingOfficeIcon className="h-4 w-4 mr-1 text-gray-400" />
                            {employee.company_name}
                          </div>
                        ) : (
                          <span className="text-gray-400">No Company</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${employee.hourly_rate}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {employee.total_hours?.toFixed(1) || '0'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`status-badge ${employee.is_active ? 'status-approved' : 'status-draft'}`}>
                          {employee.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <Link
                            to={`/employees/${employee.employee_id}`}
                            className="text-primary-600 hover:text-primary-900"
                          >
                            <EyeIcon className="h-5 w-5" />
                          </Link>
                          <Link
                            to={`/employees/${employee.employee_id}/edit`}
                            className="text-warning-600 hover:text-warning-900"
                          >
                            <PencilIcon className="h-5 w-5" />
                          </Link>
                          <button
                            onClick={() => handleDelete(employee.employee_id, `${employee.first_name} ${employee.last_name}`)}
                            className="text-error-600 hover:text-error-900"
                          >
                            <TrashIcon className="h-5 w-5" />
                          </button>
                          {showSubordinates[employee.employee_id] === undefined && (
                            <button
                              onClick={() => toggleSubordinates(employee.employee_id)}
                              className="text-gray-600 hover:text-gray-900"
                              title="View Subordinates"
                            >
                              <UserGroupIcon className="h-5 w-5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {showSubordinates[employee.employee_id] && (
                      <tr className="bg-gray-50">
                        <td colSpan="7" className="px-6 py-4">
                          <div className="mb-2 flex items-center justify-between">
                            <h4 className="text-sm font-semibold text-gray-700">Subordinates</h4>
                            <button
                              onClick={() => toggleSubordinates(employee.employee_id)}
                              className="text-sm text-gray-500 hover:text-gray-700"
                            >
                              Hide
                            </button>
                          </div>
                          {showSubordinates[employee.employee_id].length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {showSubordinates[employee.employee_id].map((subordinate) => (
                                <div key={subordinate.employee_id} className="bg-white p-3 rounded border border-gray-200">
                                  <div className="flex items-center">
                                    <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center mr-3">
                                      <span className="text-xs font-medium text-gray-600">
                                        {subordinate.first_name[0]}{subordinate.last_name[0]}
                                      </span>
                                    </div>
                                    <div>
                                      <div className="text-sm font-medium text-gray-900">
                                        {subordinate.first_name} {subordinate.last_name}
                                      </div>
                                      <div className="text-xs text-gray-500">{subordinate.employee_number}</div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500">No subordinates found</p>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Employees
