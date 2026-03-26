import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { companyApi, employeeApi, tradeClassApi } from '../services/api'

const roles = ['Timesheet Submitter', 'Timesheet Approver']

function ContractorCreate() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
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
    manager_id: null
  })

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const [companyData, tradeClassData] = await Promise.all([
          companyApi.getActive(),
          tradeClassApi.getAll()
        ])
        setCompanies(companyData.filter((company) => company.company_name !== 'ANC'))
        setTradeClasses(tradeClassData.filter((tradeClass) => tradeClass.is_active))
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
    try {
      setSaving(true)
      await employeeApi.create({
        ...form,
        employee_type: 'Contractor',
        end_date: form.end_date || null,
        department: null,
        trade_class_id: form.trade_class_id || null,
        manager_id: form.manager_id || null
      })
      toast.success('Contractor created successfully')
      navigate('/contractors')
    } catch (error) {
      const message = error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || 'Failed to create contractor'
      toast.error(message)
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add Contractor</h1>
          <p className="text-sm text-gray-600">Create a new contractor record.</p>
        </div>
        <Link to="/contractors" className="btn btn-secondary">Back</Link>
      </div>

      <div className="card p-6">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">First Name</label><input name="first_name" value={form.first_name} onChange={onChange} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label><input name="last_name" value={form.last_name} onChange={onChange} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label><input type="email" name="email" value={form.email} onChange={onChange} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Contractor Number</label><input name="employee_number" value={form.employee_number} onChange={onChange} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Role</label><select name="role" value={form.role} onChange={onChange} className="w-full rounded-md border-gray-300">{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Hire Date</label><input type="date" name="hire_date" value={form.hire_date} onChange={onChange} required className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">End Date</label><input type="date" name="end_date" value={form.end_date} onChange={onChange} className="w-full rounded-md border-gray-300" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Hourly Rate</label><input type="number" min="0" step="0.01" name="hourly_rate" value={form.hourly_rate} readOnly placeholder="Auto-calculated from trade rate after save" className="w-full rounded-md border-gray-300" /><p className="mt-1 text-xs text-gray-500">Read-only. Value is derived from active trade rate for company and trade class.</p></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Company</label><select name="company_id" value={form.company_id} onChange={onChange} required className="w-full rounded-md border-gray-300"><option value="">Select company</option>{companies.map((company) => <option key={company.company_id} value={company.company_id}>{company.company_name}</option>)}</select></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Trade Class</label><select name="trade_class_id" value={form.trade_class_id || ''} onChange={onChange} className="w-full rounded-md border-gray-300"><option value="">No trade class</option>{tradeClasses.map((tradeClass) => <option key={tradeClass.trade_class_id} value={tradeClass.trade_class_id}>{tradeClass.code ? `${tradeClass.code} | ${tradeClass.description || tradeClass.trade_class_name}` : tradeClass.trade_class_name}</option>)}</select></div>
          <div className="md:col-span-2 flex items-center gap-3 pt-2"><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Create Contractor'}</button><Link to="/contractors" className="btn btn-secondary">Cancel</Link></div>
        </form>
      </div>
    </div>
  )
}

export default ContractorCreate