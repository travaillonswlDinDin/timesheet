import React, { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { employeeApi, companyApi } from '../services/api'

const employeeTypes = ['FullTime', 'PartTime', 'Intern']
const roles = ['Timesheet Submitter', 'Timesheet Approver']

function toDateInput(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function EmployeeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isEdit = useMemo(() => location.pathname.endsWith('/edit'), [location.pathname])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [employee, setEmployee] = useState(null)
  const [allCompanies, setAllCompanies] = useState([])
  const [selectedRoleCompanies, setSelectedRoleCompanies] = useState([])
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    employee_number: '',
    employee_type: 'FullTime',
    role: 'Timesheet Submitter',
    department: '',
    is_active: true,
    manager_id: null
  })

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const [employeeData, companyData] = await Promise.all([
          employeeApi.getById(id),
          companyApi.getActive()
        ])
        setAllCompanies(companyData)

        setEmployee(employeeData)
        setForm({
          first_name: employeeData.first_name || '',
          last_name: employeeData.last_name || '',
          email: employeeData.email || '',
          employee_number: employeeData.employee_number || '',
          employee_type: employeeData.employee_type || 'FullTime',
          role: employeeData.role || 'Timesheet Submitter',
          department: employeeData.department || '',
          is_active: employeeData.is_active,
          manager_id: employeeData.manager_id || null
        })

        try {
          const rc = await employeeApi.getRoleCompanies(id)
          setSelectedRoleCompanies(rc.map(c => c.company_id))
        } catch (e) {
          // Table may not exist yet
        }
      } catch (error) {
        toast.error('Failed to load employee details')
        console.error(error)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [id])

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      await employeeApi.update(id, {
        ...form,
        company_id: employee.company_id,
        hire_date: employee.hire_date ? toDateInput(employee.hire_date) : new Date().toISOString().slice(0, 10),
        end_date: null,
        hourly_rate: employee.hourly_rate ?? 0,
        trade_class_id: null,
        manager_id: form.manager_id || null
      })
      await employeeApi.setRoleCompanies(id, form.role === 'Timesheet Submitter' ? selectedRoleCompanies : [])
      toast.success('Employee updated successfully')
      navigate('/employees')
    } catch (error) {
      const message = error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || 'Failed to update employee'
      toast.error(message)
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!employee) {
    return (
      <div className="card p-6">
        <h1 className="text-xl font-semibold text-gray-900">Employee not found</h1>
        <Link to="/employees" className="text-primary-600 hover:text-primary-700 mt-3 inline-block">
          Back to Employees
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'Edit Employee' : 'Employee Details'}
          </h1>
          <p className="text-sm text-gray-600">
            {employee.first_name} {employee.last_name}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/employees" className="btn btn-secondary">Back</Link>
          {!isEdit && (
            <Link to={`/employees/${id}/edit`} className="btn btn-primary">Edit</Link>
          )}
        </div>
      </div>

      <div className="card p-6">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
            <input name="first_name" value={form.first_name} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
            <input name="last_name" value={form.last_name} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" name="email" value={form.email} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee Number</label>
            <input name="employee_number" value={form.employee_number} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee Type</label>
            <select name="employee_type" value={form.employee_type} onChange={onChange} disabled={!isEdit} className="w-full rounded-md border-gray-300">
              {employeeTypes.map((employeeType) => (
                <option key={employeeType} value={employeeType}>{employeeType}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select name="role" value={form.role} onChange={onChange} disabled={!isEdit} className="w-full rounded-md border-gray-300">
              {roles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <input name="department" value={form.department} onChange={onChange} disabled={!isEdit} className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
            <input value="ANC" disabled className="w-full rounded-md border-gray-300 bg-gray-100" />
          </div>

          {form.role === 'Timesheet Submitter' && (
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Role Companies <span className="text-xs text-gray-400">(contractor companies this submitter can manage)</span></label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-1 p-3 border border-gray-200 rounded-md bg-gray-50">
                {allCompanies.map((c) => (
                  <label key={c.company_id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedRoleCompanies.includes(c.company_id)}
                      onChange={(e) => {
                        if (!isEdit) return
                        if (e.target.checked) {
                          setSelectedRoleCompanies(prev => [...prev, c.company_id])
                        } else {
                          setSelectedRoleCompanies(prev => prev.filter(id => id !== c.company_id))
                        }
                      }}
                      disabled={!isEdit}
                      className="rounded border-gray-300 text-primary-600"
                    />
                    {c.company_name}
                  </label>
                ))}
                {allCompanies.length === 0 && <span className="text-gray-400 text-sm">No companies found</span>}
              </div>
            </div>
          )}

          <div className="md:col-span-2 flex items-center gap-2">
            <input type="checkbox" name="is_active" checked={!!form.is_active} onChange={onChange} disabled={!isEdit} />
            <label className="text-sm text-gray-700">Active</label>
          </div>

          {isEdit && (
            <div className="md:col-span-2 flex items-center gap-3 pt-2">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <Link to="/employees" className="btn btn-secondary">Cancel</Link>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

export default EmployeeDetail
