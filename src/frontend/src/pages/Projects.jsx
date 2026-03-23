import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PlusIcon, EyeIcon, PencilIcon, TrashIcon, UserGroupIcon, ChartBarIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { projectApi } from '../services/api'

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAssignments, setShowAssignments] = useState({})

  useEffect(() => {
    fetchProjects()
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
        <button className="btn btn-primary flex items-center">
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
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Period
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Budget
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cost
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Team Size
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
              {projects.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                    No projects found
                  </td>
                </tr>
              ) : (
                projects.map((project) => {
                  const budgetStatus = getBudgetStatus(project.budget, project.total_cost)
                  return (
                    <React.Fragment key={project.project_id}>
                      <tr className="hover:bg-gray-50">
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
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <Link
                              to={`/projects/${project.project_id}`}
                              className="text-primary-600 hover:text-primary-900"
                            >
                              <EyeIcon className="h-5 w-5" />
                            </Link>
                            <Link
                              to={`/projects/${project.project_id}/edit`}
                              className="text-warning-600 hover:text-warning-900"
                            >
                              <PencilIcon className="h-5 w-5" />
                            </Link>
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
                      </tr>
                      {showAssignments[project.project_id] && (
                        <tr className="bg-gray-50">
                          <td colSpan="8" className="px-6 py-4">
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
    </div>
  )
}

export default Projects
