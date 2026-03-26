import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { companyApi, employeeApi } from '../services/api'

const employeeTypes = ['FullTime', 'PartTime', 'Intern']
const roles = ['Timesheet Submitter', 'Timesheet Approver']

function EmployeeCreate() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [ancCompanyId, setAncCompanyId] = useState('')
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
    manager_id: null
  })

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const companyData = await companyApi.getActive()
        setAllCompanies(companyData)
        const anc = companyData.find((c) => c.company_name === 'ANC')
        if (anc) setAncCompanyId(anc.company_id)
      } catch (error) {
        toast.error('Failed to load companies')
        console.error(error)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const onChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!ancCompanyId) {
      toast.error('ANC company not found. Please create it first.')
      return
    }
    try {
      setSaving(true)
      const created = await employeeApi.create({
        ...form,
        company_id: ancCompanyId,
        hire_date: new Date().toISOString().slice(0, 10),
        end_date: null,
        hourly_rate: 0,
        trade_class_id: null,
        manager_id: form.manager_id || null
      })
      if (form.role === 'Timesheet Submitter' && selectedRoleCompanies.length > 0) {
        await employeeApi.setRoleCompanies(created.employee_id, selectedRoleCompanies)
      }
      toast.success('Employee created successfully')
      navigate('/employees')
    } catch (error) {
      const message = error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || 'Failed to create employee'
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

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add Employee</h1>
          <p className="text-sm text-gray-600">Create a new employee record.</p>
        </div>
        <Link to="/employees" className="btn btn-secondary">Back</Link>
      </div>

      <div className="card p-6">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
            <input name="first_name" value={form.first_name} onChange={onChange} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
            <input name="last_name" value={form.last_name} onChange={onChange} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" name="email" value={form.email} onChange={onChange} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee Number</label>
            <input name="employee_number" value={form.employee_number} onChange={onChange} required className="w-full rounded-md border-gray-300" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee Type</label>
            <select name="employee_type" value={form.employee_type} onChange={onChange} className="w-full rounded-md border-gray-300">
              {employeeTypes.map((employeeType) => (
                <option key={employeeType} value={employeeType}>{employeeType}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select name="role" value={form.role} onChange={onChange} className="w-full rounded-md border-gray-300">
              {roles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <input name="department" value={form.department} onChange={onChange} className="w-full rounded-md border-gray-300" />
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
                        if (e.target.checked) {
                          setSelectedRoleCompanies(prev => [...prev, c.company_id])
                        } else {
                          setSelectedRoleCompanies(prev => prev.filter(id => id !== c.company_id))
                        }
                      }}
                      className="rounded border-gray-300 text-primary-600"
                    />
                    {c.company_name}
                  </label>
                ))}
                {allCompanies.length === 0 && <span className="text-gray-400 text-sm">No companies found</span>}
              </div>
            </div>
          )}

          <div className="md:col-span-2 flex items-center gap-3 pt-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Create Employee'}
            </button>
            <Link to="/employees" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EmployeeCreate
