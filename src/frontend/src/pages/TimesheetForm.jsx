import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { timesheetApi, employeeApi, projectApi } from '../services/api'

function TimesheetForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = !!id
  
  const [loading, setLoading] = useState(false)
  const [employees, setEmployees] = useState([])
  const [projects, setProjects] = useState([])
  const [currentTimesheet, setCurrentTimesheet] = useState(null)

  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm()

  useEffect(() => {
    fetchEmployees()
    fetchProjects()
    if (isEditing) {
      fetchTimesheet()
    }
  }, [id])

  const fetchEmployees = async () => {
    try {
      const data = await employeeApi.getAll()
      setEmployees(data.filter(emp => emp.is_active))
    } catch (error) {
      toast.error('Failed to fetch employees')
    }
  }

  const fetchProjects = async () => {
    try {
      const data = await projectApi.getActive()
      setProjects(data)
    } catch (error) {
      toast.error('Failed to fetch projects')
    }
  }

  const fetchTimesheet = async () => {
    try {
      const data = await timesheetApi.getById(id)
      setCurrentTimesheet(data)
      
      // Set form values
      setValue('employee_id', data.employee_id)
      setValue('project_id', data.project_id)
      setValue('work_date', data.work_date)
      setValue('start_time', data.start_time.substring(0, 5))
      setValue('end_time', data.end_time.substring(0, 5))
      setValue('description', data.description || '')
      setValue('task_type', data.task_type)
      setValue('is_billable', data.is_billable)
    } catch (error) {
      toast.error('Failed to fetch timesheet entry')
      navigate('/timesheets')
    }
  }

  const onSubmit = async (data) => {
    try {
      setLoading(true)
      
      const timesheetData = {
        ...data,
        work_date: data.work_date,
        start_time: data.start_time + ':00',
        end_time: data.end_time + ':00'
      }

      if (isEditing) {
        await timesheetApi.update(id, timesheetData)
        toast.success('Timesheet entry updated successfully')
      } else {
        await timesheetApi.create(timesheetData)
        toast.success('Timesheet entry created successfully')
      }
      
      navigate('/timesheets')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save timesheet entry')
    } finally {
      setLoading(false)
    }
  }

  const taskTypes = [
    'Development',
    'Testing',
    'Documentation',
    'Meeting',
    'Planning',
    'Research',
    'Administration',
    'Other'
  ]

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {isEditing ? 'Edit Timesheet Entry' : 'Add Timesheet Entry'}
        </h1>
        <button
          onClick={() => navigate('/timesheets')}
          className="btn btn-secondary"
        >
          Cancel
        </button>
      </div>

      <div className="card max-w-2xl mx-auto">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Employee Selection */}
          <div>
            <label className="label">Employee *</label>
            <select
              className="input"
              {...register('employee_id', { required: 'Employee is required' })}
            >
              <option value="">Select Employee</option>
              {employees.map((employee) => (
                <option key={employee.employee_id} value={employee.employee_id}>
                  {employee.first_name} {employee.last_name} ({employee.employee_number})
                </option>
              ))}
            </select>
            {errors.employee_id && (
              <p className="mt-1 text-sm text-error-600">{errors.employee_id.message}</p>
            )}
          </div>

          {/* Project Selection */}
          <div>
            <label className="label">Project *</label>
            <select
              className="input"
              {...register('project_id', { required: 'Project is required' })}
            >
              <option value="">Select Project</option>
              {projects.map((project) => (
                <option key={project.project_id} value={project.project_id}>
                  {project.project_name} ({project.project_code})
                </option>
              ))}
            </select>
            {errors.project_id && (
              <p className="mt-1 text-sm text-error-600">{errors.project_id.message}</p>
            )}
          </div>

          {/* Work Date */}
          <div>
            <label className="label">Work Date *</label>
            <input
              type="date"
              className="input"
              {...register('work_date', { required: 'Work date is required' })}
              max={new Date().toISOString().split('T')[0]}
            />
            {errors.work_date && (
              <p className="mt-1 text-sm text-error-600">{errors.work_date.message}</p>
            )}
          </div>

          {/* Time Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Time *</label>
              <input
                type="time"
                className="input"
                {...register('start_time', { required: 'Start time is required' })}
              />
              {errors.start_time && (
                <p className="mt-1 text-sm text-error-600">{errors.start_time.message}</p>
              )}
            </div>
            <div>
              <label className="label">End Time *</label>
              <input
                type="time"
                className="input"
                {...register('end_time', { required: 'End time is required' })}
              />
              {errors.end_time && (
                <p className="mt-1 text-sm text-error-600">{errors.end_time.message}</p>
              )}
            </div>
          </div>

          {/* Task Type */}
          <div>
            <label className="label">Task Type *</label>
            <select
              className="input"
              {...register('task_type', { required: 'Task type is required' })}
            >
              <option value="">Select Task Type</option>
              {taskTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {errors.task_type && (
              <p className="mt-1 text-sm text-error-600">{errors.task_type.message}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="label">Description</label>
            <textarea
              className="input"
              rows={3}
              placeholder="Describe the work performed..."
              {...register('description')}
            />
          </div>

          {/* Billable */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_billable"
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              {...register('is_billable')}
            />
            <label htmlFor="is_billable" className="ml-2 block text-sm text-gray-900">
              Billable
            </label>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/timesheets')}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
            >
              {loading ? 'Saving...' : isEditing ? 'Update Entry' : 'Create Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TimesheetForm
