import React, { useEffect, useMemo, useState } from 'react'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { tradeClassApi } from '../services/api'

function emptyForm() {
  return {
    trade_class_name: '',
    code: '',
    description: '',
    is_active: true
  }
}

function TradeClasses() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [sortConfig, setSortConfig] = useState({ key: 'code', direction: 'asc' })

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
      const data = await tradeClassApi.getAll()
      setRows(data)
    } catch (error) {
      toast.error('Failed to fetch trade classes')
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
      trade_class_name: row.trade_class_name,
      code: row.code,
      description: row.description || '',
      is_active: row.is_active
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        await tradeClassApi.update(editing.trade_class_id, form)
        toast.success('Trade class updated')
      } else {
        await tradeClassApi.create(form)
        toast.success('Trade class created')
      }
      setShowModal(false)
      await load()
    } catch (error) {
      toast.error('Failed to save trade class')
      console.error(error)
    }
  }

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete trade class ${row.trade_class_name}?`)) return
    try {
      const response = await tradeClassApi.delete(row.trade_class_id)
      toast.success(response?.message || 'Trade class deleted')
      await load()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to delete trade class')
      console.error(error)
    }
  }

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  if (loading) {
    return <div className="text-gray-500">Loading trade classes...</div>
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Trade Classes</h1>
          <p className="text-sm text-gray-600">Manage trade class definitions.</p>
        </div>
        <button onClick={openNew} className="btn btn-primary flex items-center">
          <PlusIcon className="mr-2 h-5 w-5" />
          Add Trade Class
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Actions</th>
              <th onClick={() => requestSort('code')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Code{sortIndicator('code')}</th>
              <th onClick={() => requestSort('description')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Description{sortIndicator('description')}</th>
              <th onClick={() => requestSort('is_active')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Status{sortIndicator('is_active')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {sortedRows.length === 0 && (
              <tr>
                <td className="px-6 py-8 text-center text-sm text-gray-500" colSpan="4">No trade classes found.</td>
              </tr>
            )}
            {sortedRows.map((row) => (
              <tr key={row.trade_class_id}>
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
                <td className="px-6 py-4 text-sm text-gray-700">{row.code}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{row.description || '-'}</td>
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
                  <h3 className="text-lg font-medium text-gray-900">
                    {editing ? 'Edit Trade Class' : 'Add Trade Class'}
                  </h3>
                  <input name="trade_class_name" value={form.trade_class_name} onChange={onChange} required placeholder="Trade class name" className="block w-full rounded-md border-gray-300" />
                  <input name="code" value={form.code} onChange={onChange} required placeholder="Code" className="block w-full rounded-md border-gray-300" />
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

export default TradeClasses
