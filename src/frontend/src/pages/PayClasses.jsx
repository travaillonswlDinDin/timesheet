import React, { useEffect, useState } from 'react'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { companyApi, payClassApi } from '../services/api'

function emptyForm() {
  return {
    pay_class_name: '',
    code: '',
    description: '',
    company_id: '',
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
    setForm(emptyForm())
    setShowModal(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      pay_class_name: row.pay_class_name,
      code: row.code,
      description: row.description || '',
      company_id: row.company_id,
      is_active: row.is_active
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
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
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Code</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Company</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {rows.length === 0 && (
              <tr>
                <td className="px-6 py-8 text-center text-sm text-gray-500" colSpan="5">No pay classes found.</td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.pay_class_id}>
                <td className="px-6 py-4 text-sm text-gray-900">{row.pay_class_name}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{row.code}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{row.company_name}</td>
                <td className="px-6 py-4 text-sm">
                  <span className={`status-badge ${row.is_active ? 'status-approved' : 'status-draft'}`}>
                    {row.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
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
                  <select name="company_id" value={form.company_id} onChange={onChange} required className="block w-full rounded-md border-gray-300">
                    <option value="">Select company</option>
                    {companies.map((company) => (
                      <option key={company.company_id} value={company.company_id}>{company.company_name}</option>
                    ))}
                  </select>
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
