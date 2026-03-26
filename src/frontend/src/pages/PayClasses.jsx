import React, { useEffect, useMemo, useState } from 'react'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { companyApi, payClassApi } from '../services/api'

const TAG_COLORS = {
  clear: 'bg-transparent text-gray-500 border border-gray-300',
  slate: 'bg-slate-200 text-slate-800',
  blue: 'bg-blue-100 text-blue-700',
  navy: 'bg-blue-900 text-blue-100',
  orange: 'bg-orange-100 text-orange-700',
  purple: 'bg-purple-100 text-purple-700',
  emerald: 'bg-emerald-700 text-emerald-100',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
}

function emptyForm() {
  return {
    pay_class_name: '',
    code: '',
    description: '',
    tag_color: 'gray',
    payment_type: 'Hourly',
    fixed_amount: '',
    company_ids: [],
    is_active: true
  }
}

function PayClasses() {
  const [rows, setRows] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [sortConfig, setSortConfig] = useState({ key: 'pay_class_name', direction: 'asc' })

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

  const sortedRows = useMemo(() => {
    const sorted = [...rows]
    sorted.sort((a, b) => {
      const aVal = a[sortConfig.key]
      const bVal = b[sortConfig.key]

      if (aVal == null && bVal == null) return 0
      if (aVal == null) return 1
      if (bVal == null) return -1

      if (typeof aVal === 'boolean' || typeof bVal === 'boolean') {
        const left = aVal ? 1 : 0
        const right = bVal ? 1 : 0
        return sortConfig.direction === 'asc' ? left - right : right - left
      }

      const left = String(aVal).toLowerCase()
      const right = String(bVal).toLowerCase()
      if (left < right) return sortConfig.direction === 'asc' ? -1 : 1
      if (left > right) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [rows, sortConfig])

  const load = async () => {
    try {
      setLoading(true)
      const [payClasses, activeCompanies] = await Promise.all([
        payClassApi.getAll(),
        companyApi.getActive()
      ])
      setRows(payClasses)
      setCompanies(activeCompanies)
    } catch (error) {
      toast.error('Failed to fetch pay classes')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const openNew = () => {
    setEditing(null)
    setForm({ ...emptyForm(), company_ids: companies.map((c) => c.company_id) })
    setShowModal(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      pay_class_name: row.pay_class_name,
      code: row.code,
      description: row.description || '',
      tag_color: row.tag_color || 'gray',
      payment_type: row.payment_type || 'Hourly',
      fixed_amount: row.fixed_amount != null ? row.fixed_amount : '',
      company_ids: Array.isArray(row.company_ids) ? row.company_ids : [],
      is_active: row.is_active
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (form.company_ids.length === 0) {
      toast.error('Select at least one company')
      return
    }
    try {
      if (editing) {
        await payClassApi.update(editing.pay_class_id, form)
        toast.success('Pay class updated')
      } else {
        await payClassApi.create(form)
        toast.success('Pay class created')
      }
      setShowModal(false)
      await load()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save pay class')
      console.error(error)
    }
  }

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete pay class ${row.pay_class_name}?`)) return
    try {
      await payClassApi.delete(row.pay_class_id)
      toast.success('Pay class deleted')
      await load()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to delete pay class')
      console.error(error)
    }
  }

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const onCompanyToggle = (companyId) => {
    setForm((prev) => ({
      ...prev,
      company_ids: prev.company_ids.includes(companyId)
        ? prev.company_ids.filter((id) => id !== companyId)
        : [...prev.company_ids, companyId]
    }))
  }

  if (loading) {
    return <div className="text-gray-500">Loading pay classes...</div>
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pay Classes</h1>
          <p className="text-sm text-gray-600">Manage pay classes per company.</p>
        </div>
        <button onClick={openNew} className="btn btn-primary flex items-center">
          <PlusIcon className="mr-2 h-5 w-5" />
          Add Pay Class
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Actions</th>
              <th onClick={() => requestSort('pay_class_name')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Name{sortIndicator('pay_class_name')}</th>
              <th onClick={() => requestSort('code')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Code{sortIndicator('code')}</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Tag Color</th>
              <th onClick={() => requestSort('payment_type')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Payment Type{sortIndicator('payment_type')}</th>
              <th onClick={() => requestSort('company_names')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Companies{sortIndicator('company_names')}</th>
              <th onClick={() => requestSort('is_active')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Status{sortIndicator('is_active')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {sortedRows.length === 0 && (
              <tr>
                <td className="px-6 py-8 text-center text-sm text-gray-500" colSpan="8">No pay classes found.</td>
              </tr>
            )}
            {sortedRows.map((row) => (
              <tr key={row.pay_class_id}>
                <td className="px-6 py-4 text-sm">
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEdit(row)} className="text-gray-600 hover:text-gray-900">
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => handleDelete(row)} className="text-red-600 hover:text-red-800">
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">{row.pay_class_name}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{row.code}</td>
                <td className="px-6 py-4 text-sm">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${TAG_COLORS[row.tag_color] || TAG_COLORS.gray}`}>
                    {row.code}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">
                  {row.payment_type === 'Fixed'
                    ? <span className="font-medium text-amber-700">Fixed — ${parseFloat(row.fixed_amount || 0).toFixed(2)}</span>
                    : 'Hourly'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">
                  {row.company_ids && row.company_ids.length > 0
                    ? row.company_names.split(', ').map((name, i) => (
                        <div key={i}>{name}</div>
                      ))
                    : '—'}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={`status-badge ${row.is_active ? 'status-approved' : 'status-draft'}`}>
                    {row.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-10 overflow-y-auto">
          <div className="flex min-h-screen items-end justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={() => setShowModal(false)} />
            <span className="hidden sm:inline-block sm:h-screen sm:align-middle" aria-hidden="true">&#8203;</span>
            <div className="inline-block w-full transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:max-w-lg sm:align-middle">
              <form onSubmit={handleSave}>
                <div className="space-y-4 bg-white px-4 pb-4 pt-5 sm:p-6">
                  <h3 className="text-lg font-medium text-gray-900">{editing ? 'Edit Pay Class' : 'Add Pay Class'}</h3>
                  <input name="pay_class_name" value={form.pay_class_name} onChange={onChange} required placeholder="Pay class name" className="block w-full rounded-md border-gray-300" />
                  <input name="code" value={form.code} onChange={onChange} required placeholder="Code" className="block w-full rounded-md border-gray-300" />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Type</label>
                    <select
                      name="payment_type"
                      value={form.payment_type}
                      onChange={onChange}
                      className="block w-full rounded-md border-gray-300"
                    >
                      <option value="Hourly">Hourly (cost = hours × rate)</option>
                      <option value="Fixed">Fixed (flat amount per timesheet)</option>
                    </select>
                  </div>
                  {form.payment_type === 'Fixed' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Fixed Amount (CAD)</label>
                      <input
                        type="number"
                        name="fixed_amount"
                        value={form.fixed_amount}
                        onChange={onChange}
                        min="0"
                        step="0.01"
                        required
                        placeholder="150.00"
                        className="block w-full rounded-md border-gray-300"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tag Color</label>
                    <div className="flex flex-wrap gap-2">
                      {['clear', 'slate', 'blue', 'navy', 'orange', 'purple', 'emerald', 'red', 'yellow'].map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, tag_color: color }))}
                          className={`px-3 py-1 rounded text-xs font-medium ${TAG_COLORS[color] || TAG_COLORS.gray} border-2 ${
                            form.tag_color === color ? 'border-gray-800' : 'border-transparent'
                          }`}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-md border border-gray-300 p-2 max-h-36 overflow-y-auto space-y-1">
                    {companies.length === 0 && <span className="text-sm text-gray-400">No companies available</span>}
                    {companies.map((company) => (
                      <label key={company.company_id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.company_ids.includes(company.company_id)}
                          onChange={() => onCompanyToggle(company.company_id)}
                          className="rounded"
                        />
                        {company.company_name}
                      </label>
                    ))}
                  </div>
                  {form.company_ids.length === 0 && <p className="text-xs text-red-500 mt-1">Select at least one company</p>}
                  <textarea name="description" value={form.description} onChange={onChange} rows={3} placeholder="Description" className="block w-full rounded-md border-gray-300" />
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" name="is_active" checked={form.is_active} onChange={onChange} />
                    Active
                  </label>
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

export default PayClasses
