import React, { useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PlusIcon, EyeIcon, PencilIcon, TrashIcon, UserGroupIcon, BuildingOfficeIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { employeeApi, companyApi } from '../services/api'

function Employees() {
  const [employees, setEmployees] = useState([])
  const [companies, setCompanies] = useState([])
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [showSubordinates, setShowSubordinates] = useState({})
  const [sortConfig, setSortConfig] = useState({ key: 'company_name', direction: 'asc' })

  useEffect(() => {
    fetchPageData()
  }, [])

  const fetchPageData = async () => {
    try {
      setLoading(true)
      const [employeeData, companyData] = await Promise.all([
        employeeApi.getWithRoleCompanies(),
        companyApi.getAll()
      ])
      setEmployees(employeeData.filter((employee) => employee.employee_type !== 'Contractor'))
      setCompanies(companyData)
    } catch (error) {
      toast.error('Failed to fetch employee data')
      console.error('Error fetching employee page data:', error)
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
        fetchPageData()
      } catch (error) {
        const message = error.response?.data?.error || 'Failed to delete employee'
        toast.error(message)
        console.error('Error deleting employee:', error)
      }
    }
  }

  const filteredEmployees = selectedCompanyId
    ? employees.filter((employee) => employee.company_id === selectedCompanyId)
    : employees

  const requestSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const sortIndicator = (key) => {
    if (sortConfig.key !== key) return ''
    return sortConfig.direction === 'asc' ? ' ▲' : ' ▼'
  }

  const groupedEmployees = useMemo(() => {
    const sorted = [...filteredEmployees]
    sorted.sort((a, b) => {
      const aVal = a[sortConfig.key]
      const bVal = b[sortConfig.key]

      if (aVal == null && bVal == null) return 0
      if (aVal == null) return 1
      if (bVal == null) return -1

      if (sortConfig.key === 'is_active') {
        const left = aVal ? 1 : 0
        const right = bVal ? 1 : 0
        return sortConfig.direction === 'asc' ? left - right : right - left
      }

      const left = String(aVal).toLowerCase()
      const right = String(bVal).toLowerCase()
      if (left < right) return sortConfig.direction === 'asc' ? -1 : 1
      if (left > right) return sortConfig.direction === 'asc' ? 1 : -1

      const nameLeft = `${a.last_name || ''} ${a.first_name || ''}`.toLowerCase()
      const nameRight = `${b.last_name || ''} ${b.first_name || ''}`.toLowerCase()
      if (nameLeft < nameRight) return -1
      if (nameLeft > nameRight) return 1
      return 0
    })
    return sorted
  }, [filteredEmployees, sortConfig])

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
        <div className="flex items-center gap-3">
          <div className="min-w-64">
            <label htmlFor="companyFilter" className="sr-only">Filter by company</label>
            <select
              id="companyFilter"
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="w-full rounded-md border-gray-300 text-sm"
            >
              <option value="">All Companies</option>
              {companies.map((company) => (
                <option key={company.company_id} value={company.company_id}>
                  {company.company_name}
                </option>
              ))}
            </select>
          </div>
          <Link to="/employees/new" className="btn btn-primary flex items-center">
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Employee
          </Link>
        </div>
      </div>

      {/* Employees Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
                <th onClick={() => requestSort('first_name')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Employee{sortIndicator('first_name')}</th>
                <th onClick={() => requestSort('employee_number')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Employee Number{sortIndicator('employee_number')}</th>
                <th onClick={() => requestSort('company_name')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Company{sortIndicator('company_name')}</th>
                <th onClick={() => requestSort('department')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Department{sortIndicator('department')}</th>
                <th onClick={() => requestSort('role')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Role{sortIndicator('role')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role Companies</th>
                <th onClick={() => requestSort('is_active')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Status{sortIndicator('is_active')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {groupedEmployees.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                    {selectedCompanyId ? 'No employees found for selected company' : 'No employees found'}
                  </td>
                </tr>
              ) : (
                groupedEmployees.map((employee, index, list) => (
                  <React.Fragment key={employee.employee_id}>
                    {(index === 0 || list[index - 1].company_id !== employee.company_id) && (
                      <tr className="bg-slate-100">
                        <td colSpan="8" className="px-6 py-2 text-xs font-semibold uppercase tracking-wider text-slate-700">
                          {employee.company_name || 'No Company'}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-white hover:bg-slate-50">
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
                        {employee.department || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {employee.role || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {employee.role === 'Timesheet Submitter' && employee.role_companies && employee.role_companies.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {employee.role_companies.map((rc) => (
                              <span key={rc.company_id} className="inline-block px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800">
                                {rc.company_name}
                              </span>
                            ))}
                          </div>
                        ) : employee.role === 'Timesheet Submitter' ? (
                          <span className="text-gray-400 text-xs">None assigned</span>
                        ) : (
                          <span className="text-gray-300 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`status-badge ${employee.is_active ? 'status-approved' : 'status-draft'}`}>
                          {employee.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                    {showSubordinates[employee.employee_id] && (
                      <tr className="bg-gray-50">
                        <td colSpan="8" className="px-6 py-4">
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
