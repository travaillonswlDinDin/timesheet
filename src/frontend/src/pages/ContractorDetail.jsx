import React, { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { companyApi, employeeApi, tradeClassApi } from '../services/api'

const roles = ['Timesheet Submitter', 'Timesheet Approver']

function toDateInput(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function ContractorDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isEdit = useMemo(() => location.pathname.endsWith('/edit'), [location.pathname])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [employee, setEmployee] = useState(null)
  const [companies, setCompanies] = useState([])
  const [tradeClasses, setTradeClasses] = useState([])
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    employee_number: '',
    employee_type: 'Contractor',
    role: 'Timesheet Submitter',
    hire_date: '',
    end_date: '',
    hourly_rate: '',
    company_id: '',
    trade_class_id: '',
    is_active: true,
    manager_id: null
  })

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const [employeeData, companyData, tradeClassData] = await Promise.all([
          employeeApi.getById(id),
          companyApi.getActive(),
          tradeClassApi.getAll()
        ])

        setEmployee(employeeData)
        setCompanies(companyData.filter((company) => company.company_name !== 'ANC'))
        setTradeClasses(tradeClassData.filter((tradeClass) => tradeClass.is_active))
        setForm({
          first_name: employeeData.first_name || '',
          last_name: employeeData.last_name || '',
          email: employeeData.email || '',
          employee_number: employeeData.employee_number || '',
          employee_type: employeeData.employee_type || 'Contractor',
          role: employeeData.role || 'Timesheet Submitter',
          hire_date: toDateInput(employeeData.hire_date),
          end_date: toDateInput(employeeData.end_date),
          hourly_rate: employeeData.hourly_rate ?? '',
          company_id: employeeData.company_id || '',
          trade_class_id: employeeData.trade_class_id || '',
          is_active: employeeData.is_active,
          manager_id: employeeData.manager_id || null
        })
      } catch (error) {
        toast.error('Failed to load contractor details')
        console.error(error)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [id])

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      await employeeApi.update(id, {
        ...form,
        employee_type: 'Contractor',
        end_date: form.end_date || null,
        department: null,
        trade_class_id: form.trade_class_id || null,
        manager_id: form.manager_id || null
      })
      toast.success('Contractor updated successfully')
      navigate('/contractors')
    } catch (error) {
      const message = error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || 'Failed to update contractor'
      toast.error(message)
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  if (!employee) {
    return <div className="card p-6"><h1 className="text-xl font-semibold text-gray-900">Contractor not found</h1><Link to="/contractors" className="text-primary-600 hover:text-primary-700 mt-3 inline-block">Back to Contractors</Link></div>
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Contractor' : 'Contractor Details'}</h1>
          <p className="text-sm text-gray-600">{employee.first_name} {employee.last_name}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/contractors" className="btn btn-secondary">Back</Link>
          {!isEdit && <Link to={`/contractors/${id}/edit`} className="btn btn-primary">Edit</Link>}
        </div>
      </div>

      <div className="card p-6">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">First Name</label><input name="first_name" value={form.first_name} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label><input name="last_name" value={form.last_name} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label><input type="email" name="email" value={form.email} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Contractor Number</label><input name="employee_number" value={form.employee_number} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Role</label><select name="role" value={form.role} onChange={onChange} disabled={!isEdit} className="w-full rounded-md border-gray-300">{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Hire Date</label><input type="date" name="hire_date" value={form.hire_date} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">End Date</label><input type="date" name="end_date" value={form.end_date} onChange={onChange} disabled={!isEdit} className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Hourly Rate</label><input type="number" step="0.01" min="0" name="hourly_rate" value={form.hourly_rate} readOnly disabled={!isEdit && !employee} placeholder="Auto-calculated from trade rate" className="w-full rounded-md border-gray-300" /><p className="mt-1 text-xs text-gray-500">Read-only. Value is derived from active trade rate for company and trade class.</p></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Company</label><select name="company_id" value={form.company_id || ''} onChange={onChange} disabled={!isEdit} required className="w-full rounded-md border-gray-300"><option value="">Select company</option>{companies.map((company) => <option key={company.company_id} value={company.company_id}>{company.company_name}</option>)}</select></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Trade Class</label><select name="trade_class_id" value={form.trade_class_id || ''} onChange={onChange} disabled={!isEdit} className="w-full rounded-md border-gray-300"><option value="">No trade class</option>{tradeClasses.map((tradeClass) => <option key={tradeClass.trade_class_id} value={tradeClass.trade_class_id}>{tradeClass.code ? `${tradeClass.code} | ${tradeClass.description || tradeClass.trade_class_name}` : tradeClass.trade_class_name}</option>)}</select></div>
          <div className="md:col-span-2 flex items-center gap-2"><input type="checkbox" name="is_active" checked={!!form.is_active} onChange={onChange} disabled={!isEdit} /><label className="text-sm text-gray-700">Active</label></div>
          {isEdit && <div className="md:col-span-2 flex items-center gap-3 pt-2"><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button><Link to="/contractors" className="btn btn-secondary">Cancel</Link></div>}
        </form>
      </div>
    </div>
  )
}

export default ContractorDetail