import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PlusIcon, EyeIcon, PencilIcon, TrashIcon, UserGroupIcon, ChartBarIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { projectApi, companyApi } from '../services/api'

const emptyForm = () => ({
  project_name: '',
  project_code: '',
  company_id: '',
  description: '',
  start_date: new Date().toISOString().slice(0, 10),
  end_date: '',
  budget: '',
  client_name: '',
  is_active: true
})

function Projects() {
  const [projects, setProjects] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAssignments, setShowAssignments] = useState({})
  const [sortConfig, setSortConfig] = useState({ key: 'project_name', direction: 'asc' })
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())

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

  const sortedProjects = useMemo(() => {
    const sorted = [...projects]
    sorted.sort((a, b) => {
      const aVal = a[sortConfig.key]
      const bVal = b[sortConfig.key]

      if (aVal == null && bVal == null) return 0
      if (aVal == null) return 1
      if (bVal == null) return -1

      if (sortConfig.key === 'start_date' || sortConfig.key === 'end_date') {
        const left = new Date(aVal).getTime()
        const right = new Date(bVal).getTime()
        return sortConfig.direction === 'asc' ? left - right : right - left
      }

      if (['budget', 'total_cost', 'assigned_employees', 'is_active'].includes(sortConfig.key)) {
        const left = Number(aVal)
        const right = Number(bVal)
        return sortConfig.direction === 'asc' ? left - right : right - left
      }

      const left = String(aVal).toLowerCase()
      const right = String(bVal).toLowerCase()
      if (left < right) return sortConfig.direction === 'asc' ? -1 : 1
      if (left > right) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [projects, sortConfig])

  useEffect(() => {
    fetchProjects()
    companyApi.getAll().then(setCompanies).catch(() => {})
  }, [])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      const data = await projectApi.getSummary()
      setProjects(data)
    } catch (error) {
      toast.error('Failed to fetch projects')
      console.error('Error fetching projects:', error)
    } finally {
      setLoading(false)
    }
  }

  const openNew = () => {
    setEditing(null)
    setForm(emptyForm())
    setShowModal(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      project_name: row.project_name || '',
      project_code: row.project_code || '',
      company_id: row.company_id || '',
      description: row.description || '',
      start_date: row.start_date ? String(row.start_date).slice(0, 10) : '',
      end_date: row.end_date ? String(row.end_date).slice(0, 10) : '',
      budget: row.budget != null ? row.budget : '',
      client_name: row.client_name || '',
      is_active: row.is_active !== false
    })
    setShowModal(true)
  }

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const payload = {
      ...form,
      budget: form.budget !== '' ? Number(form.budget) : null,
      end_date: form.end_date || null,
      company_id: form.company_id || null
    }
    try {
      if (editing) {
        await projectApi.update(editing.project_id, payload)
        toast.success('Project updated')
      } else {
        await projectApi.create(payload)
        toast.success('Project created')
      }
      setShowModal(false)
      await fetchProjects()
    } catch (error) {
      const message = error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || 'Failed to save project'
      toast.error(message)
      console.error(error)
    }
  }

  const fetchAssignments = async (projectId) => {
    try {
      const assignments = await projectApi.getAssignments(projectId)
      setShowAssignments(prev => ({
        ...prev,
        [projectId]: assignments
      }))
    } catch (error) {
      toast.error('Failed to fetch project assignments')
      console.error('Error fetching assignments:', error)
    }
  }

  const toggleAssignments = (projectId) => {
    if (showAssignments[projectId]) {
      setShowAssignments(prev => {
        const newState = { ...prev }
        delete newState[projectId]
        return newState
      })
    } else {
      fetchAssignments(projectId)
    }
  }

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete project "${name}"?`)) {
      try {
        await projectApi.delete(id)
        toast.success('Project deleted successfully')
        fetchProjects()
      } catch (error) {
        toast.error('Failed to delete project')
        console.error('Error deleting project:', error)
      }
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0)
  }

  const getBudgetStatus = (budget, cost) => {
    if (!budget) return 'N/A'
    const percentage = (cost / budget) * 100
    if (percentage >= 100) return { text: 'Over Budget', class: 'status-rejected' }
    if (percentage >= 80) return { text: 'Near Limit', class: 'status-submitted' }
    return { text: 'On Track', class: 'status-approved' }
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
        <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
        <button onClick={openNew} className="btn btn-primary flex items-center">
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Project
        </button>
      </div>

      {/* Projects Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
                <th onClick={() => requestSort('company_name')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Company{sortIndicator('company_name')}</th>
                <th onClick={() => requestSort('project_name')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Project{sortIndicator('project_name')}</th>
                <th onClick={() => requestSort('client_name')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Client{sortIndicator('client_name')}</th>
                <th onClick={() => requestSort('start_date')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Period{sortIndicator('start_date')}</th>
                <th onClick={() => requestSort('budget')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Budget{sortIndicator('budget')}</th>
                <th onClick={() => requestSort('total_cost')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Cost{sortIndicator('total_cost')}</th>
                <th onClick={() => requestSort('assigned_employees')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Team Size{sortIndicator('assigned_employees')}</th>
                <th onClick={() => requestSort('is_active')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Status{sortIndicator('is_active')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedProjects.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-gray-500">
                    No projects found
                  </td>
                </tr>
              ) : (
                sortedProjects.map((project) => {
                  const budgetStatus = getBudgetStatus(project.budget, project.total_cost)
                  return (
                    <React.Fragment key={project.project_id}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => openEdit(project)}
                              className="text-warning-600 hover:text-warning-900"
                              title="Edit"
                            >
                              <PencilIcon className="h-5 w-5" />
                            </button>
                            <button
                              onClick={() => handleDelete(project.project_id, project.project_name)}
                              className="text-error-600 hover:text-error-900"
                            >
                              <TrashIcon className="h-5 w-5" />
                            </button>
                            <Link
                              to={`/reports/project/${project.project_id}`}
                              className="text-success-600 hover:text-success-900"
                              title="View Reports"
                            >
                              <ChartBarIcon className="h-5 w-5" />
                            </Link>
                            {showAssignments[project.project_id] === undefined && (
                              <button
                                onClick={() => toggleAssignments(project.project_id)}
                                className="text-gray-600 hover:text-gray-900"
                                title="View Assignments"
                              >
                                <UserGroupIcon className="h-5 w-5" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {project.company_name || <span className="text-gray-400">—</span>}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {project.project_name}
                            </div>
                            <div className="text-sm text-gray-500">{project.project_code}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {project.client_name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            <div>{new Date(project.start_date).toLocaleDateString()}</div>
                            {project.end_date && (
                              <div className="text-gray-500">
                                to {new Date(project.end_date).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(project.budget)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(project.total_cost)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {project.assigned_employees || 0}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <span className={`status-badge ${project.is_active ? 'status-approved' : 'status-draft'}`}>
                              {project.is_active ? 'Active' : 'Inactive'}
                            </span>
                            {project.budget && (
                              <div>
                                <span className={`status-badge ${budgetStatus.class}`}>
                                  {budgetStatus.text}
                                </span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                      {showAssignments[project.project_id] && (
                        <tr className="bg-gray-50">
                          <td colSpan="9" className="px-6 py-4">
                            <div className="mb-2 flex items-center justify-between">
                              <h4 className="text-sm font-semibold text-gray-700">Project Team</h4>
                              <button
                                onClick={() => toggleAssignments(project.project_id)}
                                className="text-sm text-gray-500 hover:text-gray-700"
                              >
                                Hide
                              </button>
                            </div>
                            {showAssignments[project.project_id].length > 0 ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {showAssignments[project.project_id].map((assignment) => (
                                  <div key={assignment.assignment_id} className="bg-white p-3 rounded border border-gray-200">
                                    <div className="flex items-center">
                                      <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center mr-3">
                                        <span className="text-xs font-medium text-primary-600">
                                          {assignment.first_name[0]}{assignment.last_name[0]}
                                        </span>
                                      </div>
                                      <div className="flex-1">
                                        <div className="text-sm font-medium text-gray-900">
                                          {assignment.first_name} {assignment.last_name}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                          {assignment.employee_number} • {assignment.role || 'Team Member'}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-gray-500">No team members assigned</p>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={() => setShowModal(false)} />
            <div className="relative bg-white rounded-lg shadow-xl w-full max-w-lg">
              <form onSubmit={handleSave}>
                <div className="space-y-4 bg-white px-4 pb-4 pt-5 sm:p-6">
                  <h3 className="text-lg font-medium text-gray-900">{editing ? 'Edit Project' : 'Add Project'}</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                      <select name="company_id" value={form.company_id} onChange={onChange} className="block w-full rounded-md border-gray-300">
                        <option value="">No company</option>
                        {companies.filter(c => c.is_active).map((c) => (
                          <option key={c.company_id} value={c.company_id}>{c.company_name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Project Name *</label>
                      <input name="project_name" value={form.project_name} onChange={onChange} required maxLength={200} placeholder="Project name" className="block w-full rounded-md border-gray-300" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Project Code *</label>
                      <input name="project_code" value={form.project_code} onChange={onChange} required maxLength={50} placeholder="e.g. FM-002" className="block w-full rounded-md border-gray-300" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Client Name</label>
                      <input name="client_name" value={form.client_name} onChange={onChange} maxLength={200} placeholder="Client" className="block w-full rounded-md border-gray-300" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                      <input type="date" name="start_date" value={form.start_date} onChange={onChange} required className="block w-full rounded-md border-gray-300" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                      <input type="date" name="end_date" value={form.end_date} onChange={onChange} className="block w-full rounded-md border-gray-300" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Budget</label>
                      <input type="number" min="0" step="0.01" name="budget" value={form.budget} onChange={onChange} placeholder="0.00" className="block w-full rounded-md border-gray-300" />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input type="checkbox" name="is_active" checked={form.is_active} onChange={onChange} />
                        Active
                      </label>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea name="description" value={form.description} onChange={onChange} rows={2} placeholder="Description" className="block w-full rounded-md border-gray-300" />
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                  <button type="submit" className="btn btn-primary sm:ml-3">Save</button>
                  <button type="button" className="btn btn-secondary mt-3 sm:mt-0" onClick={() => setShowModal(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Projects
