import React, { useMemo, useState, useEffect } from 'react'
import { 
  DocumentArrowDownIcon, 
  UserIcon, 
  FolderIcon, 
  CurrencyDollarIcon,
  CalendarIcon 
} from '@heroicons/react/24/outline'
import { reportApi, employeeApi, projectApi } from '../services/api'

function Reports() {
  const [reportData, setReportData] = useState({
    employees: [],
    projects: [],
    payroll: null
  })
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    employeeId: '',
    projectId: ''
  })
  const [activeReport, setActiveReport] = useState('dashboard')
  const [employeeBreakdownSort, setEmployeeBreakdownSort] = useState({ key: 'projectName', direction: 'asc' })
  const [payrollSort, setPayrollSort] = useState({ key: 'firstName', direction: 'asc' })

  const requestEmployeeBreakdownSort = (key) => {
    setEmployeeBreakdownSort((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const requestPayrollSort = (key) => {
    setPayrollSort((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const indicator = (sortState, key) => {
    if (sortState.key !== key) return ''
    return sortState.direction === 'asc' ? ' ▲' : ' ▼'
  }

  useEffect(() => {
    fetchReportData()
  }, [filters, activeReport])

  const fetchReportData = async () => {
    try {
      setLoading(true)
      
      switch (activeReport) {
        case 'employee':
          if (filters.employeeId) {
            const data = await reportApi.getEmployeeReport(
              filters.employeeId, 
              filters.startDate, 
              filters.endDate
            )
            setReportData(prev => ({ ...prev, employees: [data] }))
          }
          break
        case 'project':
          if (filters.projectId) {
            const data = await reportApi.getProjectReport(
              filters.projectId, 
              filters.startDate, 
              filters.endDate
            )
            setReportData(prev => ({ ...prev, projects: [data] }))
          }
          break
        case 'payroll':
          const payrollData = await reportApi.getPayrollReport(
            filters.startDate, 
            filters.endDate
          )
          setReportData(prev => ({ ...prev, payroll: payrollData }))
          break
        default:
          // Dashboard view
          break
      }
    } catch (error) {
      console.error('Error fetching report data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEmployees()
    fetchProjects()
  }, [])

  const [employees, setEmployees] = useState([])
  const [projects, setProjects] = useState([])

  const fetchEmployees = async () => {
    try {
      const data = await employeeApi.getAll()
      setEmployees(data.filter(emp => emp.is_active))
    } catch (error) {
      console.error('Error fetching employees:', error)
    }
  }

  const fetchProjects = async () => {
    try {
      const data = await projectApi.getActive()
      setProjects(data)
    } catch (error) {
      console.error('Error fetching projects:', error)
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0)
  }

  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) return

    const headers = Object.keys(data[0])
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => row[header] || '').join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const getSortedProjectBreakdown = (projectBreakdown = []) => {
    const sorted = [...projectBreakdown]
    sorted.sort((a, b) => {
      const key = employeeBreakdownSort.key
      const aVal = a[key]
      const bVal = b[key]

      if (aVal == null && bVal == null) return 0
      if (aVal == null) return 1
      if (bVal == null) return -1

      if (['hours', 'cost', 'entries'].includes(key)) {
        const left = Number(aVal)
        const right = Number(bVal)
        return employeeBreakdownSort.direction === 'asc' ? left - right : right - left
      }

      const left = String(aVal).toLowerCase()
      const right = String(bVal).toLowerCase()
      if (left < right) return employeeBreakdownSort.direction === 'asc' ? -1 : 1
      if (left > right) return employeeBreakdownSort.direction === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }

  const sortedPayrollEmployees = useMemo(() => {
    if (!reportData.payroll?.employees) return []
    const sorted = [...reportData.payroll.employees]
    sorted.sort((a, b) => {
      const key = payrollSort.key
      const aVal = a[key]
      const bVal = b[key]

      if (aVal == null && bVal == null) return 0
      if (aVal == null) return 1
      if (bVal == null) return -1

      if (['regularHours', 'overtimeHours', 'regularPay', 'overtimePay', 'grossPay'].includes(key)) {
        const left = Number(aVal)
        const right = Number(bVal)
        return payrollSort.direction === 'asc' ? left - right : right - left
      }

      const left = String(aVal).toLowerCase()
      const right = String(bVal).toLowerCase()
      if (left < right) return payrollSort.direction === 'asc' ? -1 : 1
      if (left > right) return payrollSort.direction === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [reportData.payroll, payrollSort])

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <div className="flex space-x-2">
          <button
            onClick={() => exportToCSV(reportData.employees, 'employee-report.csv')}
            className="btn btn-secondary flex items-center"
            disabled={!reportData.employees.length}
          >
            <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="card mb-6">
        <div className="flex space-x-4">
          <button
            onClick={() => setActiveReport('dashboard')}
            className={`px-4 py-2 rounded-md font-medium transition-colors ${
              activeReport === 'dashboard'
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveReport('employee')}
            className={`px-4 py-2 rounded-md font-medium transition-colors flex items-center ${
              activeReport === 'employee'
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <UserIcon className="h-4 w-4 mr-2" />
            Employee Report
          </button>
          <button
            onClick={() => setActiveReport('project')}
            className={`px-4 py-2 rounded-md font-medium transition-colors flex items-center ${
              activeReport === 'project'
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <FolderIcon className="h-4 w-4 mr-2" />
            Project Report
          </button>
          <button
            onClick={() => setActiveReport('payroll')}
            className={`px-4 py-2 rounded-md font-medium transition-colors flex items-center ${
              activeReport === 'payroll'
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <CurrencyDollarIcon className="h-4 w-4 mr-2" />
            Payroll Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="label">Start Date</label>
            <input
              type="date"
              className="input"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className="label">End Date</label>
            <input
              type="date"
              className="input"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            />
          </div>
          {activeReport === 'employee' && (
            <div>
              <label className="label">Employee</label>
              <select
                className="input"
                value={filters.employeeId}
                onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })}
              >
                <option value="">Select Employee</option>
                {employees.map((emp) => (
                  <option key={emp.employee_id} value={emp.employee_id}>
                    {emp.first_name} {emp.last_name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {activeReport === 'project' && (
            <div>
              <label className="label">Project</label>
              <select
                className="input"
                value={filters.projectId}
                onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}
              >
                <option value="">Select Project</option>
                {projects.map((proj) => (
                  <option key={proj.project_id} value={proj.project_id}>
                    {proj.project_name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Report Content */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <>
            {activeReport === 'dashboard' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Dashboard</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-6 bg-primary-50 rounded-lg">
                    <UserIcon className="h-12 w-12 text-primary-600 mx-auto mb-2" />
                    <h4 className="text-lg font-medium text-gray-900">Employee Reports</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Individual timesheet and productivity reports
                    </p>
                  </div>
                  <div className="text-center p-6 bg-success-50 rounded-lg">
                    <FolderIcon className="h-12 w-12 text-success-600 mx-auto mb-2" />
                    <h4 className="text-lg font-medium text-gray-900">Project Reports</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Project utilization and cost analysis
                    </p>
                  </div>
                  <div className="text-center p-6 bg-warning-50 rounded-lg">
                    <CurrencyDollarIcon className="h-12 w-12 text-warning-600 mx-auto mb-2" />
                    <h4 className="text-lg font-medium text-gray-900">Payroll Reports</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Payroll calculations and compensation summaries
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeReport === 'employee' && reportData.employees.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Employee Timesheet Report</h3>
                {reportData.employees.map((report) => (
                  <div key={report.employeeId} className="space-y-6">
                    {/* Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900">{report.summary.totalHours.toFixed(1)}</div>
                        <div className="text-sm text-gray-600">Total Hours</div>
                      </div>
                      <div className="text-center p-4 bg-primary-50 rounded-lg">
                        <div className="text-2xl font-bold text-primary-600">{formatCurrency(report.summary.totalCost)}</div>
                        <div className="text-sm text-gray-600">Total Cost</div>
                      </div>
                      <div className="text-center p-4 bg-success-50 rounded-lg">
                        <div className="text-2xl font-bold text-success-600">{report.summary.billableHours.toFixed(1)}</div>
                        <div className="text-sm text-gray-600">Billable Hours</div>
                      </div>
                      <div className="text-center p-4 bg-warning-50 rounded-lg">
                        <div className="text-2xl font-bold text-warning-600">{report.summary.totalEntries}</div>
                        <div className="text-sm text-gray-600">Total Entries</div>
                      </div>
                    </div>

                    {/* Project Breakdown */}
                    <div>
                      <h4 className="text-md font-semibold text-gray-900 mb-3">Project Breakdown</h4>
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th onClick={() => requestEmployeeBreakdownSort('projectName')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Project{indicator(employeeBreakdownSort, 'projectName')}</th>
                              <th onClick={() => requestEmployeeBreakdownSort('hours')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Hours{indicator(employeeBreakdownSort, 'hours')}</th>
                              <th onClick={() => requestEmployeeBreakdownSort('cost')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Cost{indicator(employeeBreakdownSort, 'cost')}</th>
                              <th onClick={() => requestEmployeeBreakdownSort('entries')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Entries{indicator(employeeBreakdownSort, 'entries')}</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {getSortedProjectBreakdown(report.projectBreakdown).map((project, index) => (
                              <tr key={index}>
                                <td className="px-4 py-2 text-sm text-gray-900">{project.projectName}</td>
                                <td className="px-4 py-2 text-sm text-gray-900">{project.hours.toFixed(1)}</td>
                                <td className="px-4 py-2 text-sm text-gray-900">{formatCurrency(project.cost)}</td>
                                <td className="px-4 py-2 text-sm text-gray-900">{project.entries}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeReport === 'payroll' && reportData.payroll && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Payroll Report</h3>
                
                {/* Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-gray-900">{reportData.payroll.summary.totalEmployees}</div>
                    <div className="text-sm text-gray-600">Employees</div>
                  </div>
                  <div className="text-center p-4 bg-primary-50 rounded-lg">
                    <div className="text-2xl font-bold text-primary-600">{reportData.payroll.summary.totalHours.toFixed(1)}</div>
                    <div className="text-sm text-gray-600">Total Hours</div>
                  </div>
                  <div className="text-center p-4 bg-success-50 rounded-lg">
                    <div className="text-2xl font-bold text-success-600">{reportData.payroll.summary.totalOvertimeHours.toFixed(1)}</div>
                    <div className="text-sm text-gray-600">Overtime Hours</div>
                  </div>
                  <div className="text-center p-4 bg-warning-50 rounded-lg">
                    <div className="text-2xl font-bold text-warning-600">{formatCurrency(reportData.payroll.summary.totalGrossPay)}</div>
                    <div className="text-sm text-gray-600">Total Gross Pay</div>
                  </div>
                </div>

                {/* Employee Details */}
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th onClick={() => requestPayrollSort('firstName')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Employee{indicator(payrollSort, 'firstName')}</th>
                        <th onClick={() => requestPayrollSort('regularHours')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Regular Hours{indicator(payrollSort, 'regularHours')}</th>
                        <th onClick={() => requestPayrollSort('overtimeHours')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Overtime Hours{indicator(payrollSort, 'overtimeHours')}</th>
                        <th onClick={() => requestPayrollSort('regularPay')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Regular Pay{indicator(payrollSort, 'regularPay')}</th>
                        <th onClick={() => requestPayrollSort('overtimePay')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Overtime Pay{indicator(payrollSort, 'overtimePay')}</th>
                        <th onClick={() => requestPayrollSort('grossPay')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Gross Pay{indicator(payrollSort, 'grossPay')}</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {sortedPayrollEmployees.map((emp, index) => (
                        <tr key={index}>
                          <td className="px-4 py-2 text-sm text-gray-900">
                            {emp.firstName} {emp.lastName}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">{emp.regularHours.toFixed(1)}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{emp.overtimeHours.toFixed(1)}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{formatCurrency(emp.regularPay)}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{formatCurrency(emp.overtimePay)}</td>
                          <td className="px-4 py-2 text-sm font-medium text-gray-900">{formatCurrency(emp.grossPay)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Reports
