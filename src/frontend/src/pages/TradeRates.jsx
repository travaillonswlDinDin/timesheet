import React, { useEffect, useMemo, useState } from 'react'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { payClassApi, tradeClassApi, tradeRateApi } from '../services/api'

function emptyForm() {
  return {
    trade_rate_name: '',
    trade_class_id: '',
    pay_class_id: '',
    pay_code: '',
    rate_cost: '',
    is_active: true
  }
}

function TradeRates() {
  const [rows, setRows] = useState([])
  const [tradeClasses, setTradeClasses] = useState([])
  const [payClasses, setPayClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [sortConfig, setSortConfig] = useState({ key: 'trade_class_code', direction: 'asc' })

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

      if (sortConfig.key === 'effective_date') {
        const left = new Date(aVal).getTime()
        const right = new Date(bVal).getTime()
        return sortConfig.direction === 'asc' ? left - right : right - left
      }

      if (sortConfig.key === 'rate_cost') {
        const left = Number(aVal)
        const right = Number(bVal)
        return sortConfig.direction === 'asc' ? left - right : right - left
      }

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

  const tradeClassById = useMemo(() => {
    const map = {}
    for (const tc of tradeClasses) {
      map[tc.trade_class_id] = tc
    }
    return map
  }, [tradeClasses])

  const load = async () => {
    try {
      setLoading(true)
      const [rateRows, classRows, payRows] = await Promise.all([
        tradeRateApi.getAll(),
        tradeClassApi.getAll(),
        payClassApi.getAll()
      ])
      setRows(rateRows)
      setTradeClasses(classRows.filter((row) => row.is_active))
      setPayClasses(payRows.filter((row) => row.is_active))
    } catch (error) {
      toast.error('Failed to fetch trade rates')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const getNextTradeRateName = (items) => {
    let max = 0
    for (const item of items) {
      const value = String(item.trade_rate_name || '')
      const match = value.match(/^TR-(\d+)$/i)
      if (!match) continue
      const n = Number(match[1])
      if (Number.isFinite(n) && n > max) max = n
    }
    return `TR-${String(max + 1).padStart(5, '0')}`
  }

  const openNew = () => {
    setEditing(null)
    setForm({ ...emptyForm(), trade_rate_name: getNextTradeRateName(rows) })
    setShowModal(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      trade_rate_name: row.trade_rate_name || '',
      trade_class_id: row.trade_class_id,
      pay_class_id: row.pay_class_id,
      pay_code: row.pay_code || '',
      rate_cost: row.rate_cost,
      is_active: row.is_active
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()

    const today = new Date().toISOString().slice(0, 10)

    const payload = {
      ...form,
      rate_cost: Number(form.rate_cost),
      effective_date: editing?.effective_date ? String(editing.effective_date).slice(0, 10) : today,
      end_date: null
    }

    try {
      if (editing) {
        await tradeRateApi.update(editing.trade_rate_id, payload)
        toast.success('Trade rate updated')
      } else {
        await tradeRateApi.create(payload)
        toast.success('Trade rate created')
      }
      setShowModal(false)
      await load()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save trade rate')
      console.error(error)
    }
  }

  const handleDelete = async (row) => {
    if (!window.confirm('Delete this trade rate?')) return
    try {
      await tradeRateApi.delete(row.trade_rate_id)
      toast.success('Trade rate deleted')
      await load()
    } catch (error) {
      toast.error('Failed to delete trade rate')
      console.error(error)
    }
  }

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const formatTradeClassOption = (row) => {
    return [row.code, row.description].filter(Boolean).join(' | ')
  }

  if (loading) {
    return <div className="text-gray-500">Loading trade rates...</div>
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Trade Rates</h1>
          <p className="text-sm text-gray-600">Set rate cost by Trade Class and Pay Class.</p>
        </div>
        <button onClick={openNew} className="btn btn-primary flex items-center">
          <PlusIcon className="mr-2 h-5 w-5" />
          Add Trade Rate
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Actions</th>
              <th onClick={() => requestSort('trade_rate_name')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Name{sortIndicator('trade_rate_name')}</th>
              <th onClick={() => requestSort('trade_class_code')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Trade Class Code{sortIndicator('trade_class_code')}</th>
              <th onClick={() => requestSort('trade_class_description')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Trade Class Description{sortIndicator('trade_class_description')}</th>
              <th onClick={() => requestSort('pay_class_name')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Pay Class{sortIndicator('pay_class_name')}</th>
              <th onClick={() => requestSort('pay_code')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Pay Code{sortIndicator('pay_code')}</th>
              <th onClick={() => requestSort('rate_cost')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Rate Cost{sortIndicator('rate_cost')}</th>
              <th onClick={() => requestSort('effective_date')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Effective{sortIndicator('effective_date')}</th>
              <th onClick={() => requestSort('is_active')} className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500 cursor-pointer">Status{sortIndicator('is_active')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {sortedRows.length === 0 && (
              <tr>
                <td className="px-6 py-8 text-center text-sm text-gray-500" colSpan="9">No trade rates found.</td>
              </tr>
            )}
            {sortedRows.map((row) => (
              <tr key={row.trade_rate_id}>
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
                <td className="px-6 py-4 text-sm text-gray-900">{row.trade_rate_name || '-'}</td>
                <td className="px-6 py-4 text-sm text-gray-900">{row.trade_class_code || '-'}</td>
                <td className="px-6 py-4 text-sm text-gray-900">
                  {row.trade_class_description || tradeClassById[row.trade_class_id]?.description || '-'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{row.pay_class_name}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{row.pay_code || '-'}</td>
                <td className="px-6 py-4 text-sm text-gray-900">${Number(row.rate_cost || 0).toFixed(2)}</td>
                <td className="px-6 py-4 text-sm text-gray-700">
                  {row.effective_date ? new Date(row.effective_date).toLocaleDateString() : '-'}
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
                  <h3 className="text-lg font-medium text-gray-900">{editing ? 'Edit Trade Rate' : 'Add Trade Rate'}</h3>
                  <input name="trade_rate_name" value={form.trade_rate_name} readOnly maxLength={200} placeholder="Auto-generated" className="block w-full rounded-md border-gray-300 bg-gray-100 text-gray-700" />
                  <select name="trade_class_id" value={form.trade_class_id} onChange={onChange} required className="block w-full rounded-md border-gray-300">
                    <option value="">Select trade class</option>
                    {tradeClasses.map((row) => (
                      <option key={row.trade_class_id} value={row.trade_class_id}>
                        {formatTradeClassOption(row)}
                      </option>
                    ))}
                  </select>
                  <select name="pay_class_id" value={form.pay_class_id} onChange={onChange} required className="block w-full rounded-md border-gray-300">
                    <option value="">Select pay class</option>
                    {payClasses.map((row) => (
                      <option key={row.pay_class_id} value={row.pay_class_id}>{row.pay_class_name}</option>
                    ))}
                  </select>
                  <input name="pay_code" value={form.pay_code} onChange={onChange} required maxLength={50} placeholder="Pay code" className="block w-full rounded-md border-gray-300" />
                  <input type="number" min="0.01" step="0.01" name="rate_cost" value={form.rate_cost} onChange={onChange} required placeholder="Rate cost" className="block w-full rounded-md border-gray-300" />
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

export default TradeRates
