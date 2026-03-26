import React, { useEffect, useMemo, useState } from 'react'
import { PlusIcon, PencilSquareIcon, TrashIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { assetApi, companyApi } from '../services/api'

const COMPANY_COLORS = [
  'bg-emerald-500', 'bg-blue-500', 'bg-amber-500', 'bg-rose-500',
  'bg-violet-500', 'bg-cyan-500', 'bg-orange-500', 'bg-teal-500',
  'bg-pink-500', 'bg-indigo-500'
]
function getCompanyColor(name) {
  if (!name || name === 'ANC') return null
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return COMPANY_COLORS[Math.abs(hash) % COMPANY_COLORS.length]
}

const emptyForm = { name: '', description: '', resource: '', rate: '80', rate_code: '', company_id: '' }

function Assets() {
  const [assets, setAssets] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' })

  useEffect(() => {
    fetchAssets()
    fetchCompanies()
  }, [])

  const fetchAssets = async () => {
    try {
      setLoading(true)
      const data = await assetApi.getAll()
      setAssets(data)
    } catch (error) {
      toast.error('Failed to fetch assets')
    } finally {
      setLoading(false)
    }
  }

  const fetchCompanies = async () => {
    try {
      const data = await companyApi.getActive()
      setCompanies(data)
    } catch (error) {
      toast.error('Failed to fetch companies')
    }
  }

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

  const sortedAssets = useMemo(() => {
    const sorted = [...assets]
    sorted.sort((a, b) => {
      const left = String(a[sortConfig.key] || '').toLowerCase()
      const right = String(b[sortConfig.key] || '').toLowerCase()
      if (sortConfig.key === 'rate') {
        return sortConfig.direction === 'asc' ? Number(a.rate) - Number(b.rate) : Number(b.rate) - Number(a.rate)
      }
      if (left < right) return sortConfig.direction === 'asc' ? -1 : 1
      if (left > right) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [assets, sortConfig])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (asset) => {
    setEditing(asset)
    setForm({
      name: asset.name,
      description: asset.description || '',
      resource: asset.resource,
      rate: asset.rate,
      rate_code: asset.rate_code,
      company_id: asset.company_id,
    })
    setShowForm(true)
  }

  const onChange = (e) => {
    const { name, value } = e.target
    setForm(prev => {
      const updated = { ...prev, [name]: value }
      if (name === 'name' && !editing && (prev.description === '' || prev.description === prev.name)) {
        updated.description = value
      }
      return updated
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        await assetApi.update(editing.asset_id, form)
        toast.success('Asset updated')
      } else {
        await assetApi.create(form)
        toast.success('Asset created')
      }
      setShowForm(false)
      fetchAssets()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save asset')
    }
  }

  const handleDelete = async (asset) => {
    if (!window.confirm(`Delete equipment "${asset.name} - ${asset.resource}"?`)) return
    try {
      await assetApi.delete(asset.asset_id)
      toast.success('Asset deleted')
      fetchAssets()
    } catch (error) {
      toast.error('Failed to delete asset')
    }
  }

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Equipment Assets</h1>
        <button onClick={openCreate} className="btn btn-primary flex items-center">
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Equipment
        </button>
      </div>

      {/* Form Dialog */}
      {showForm && (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">{editing ? 'Edit Equipment' : 'Add Equipment'}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Equipment Name *</label>
              <input name="name" value={form.name} onChange={onChange} required className="input" placeholder="e.g. Personal Truck, Boom Lift" />
            </div>
            <div>
              <label className="label">Resource</label>
              <input name="resource" value={form.resource} onChange={onChange} className="input" placeholder="e.g. Resource ID, Unit #" />
            </div>
            <div>
              <label className="label">Company *</label>
              <select name="company_id" value={form.company_id} onChange={onChange} required className="input">
                <option value="">Select Company</option>
                {companies.map((c) => (
                  <option key={c.company_id} value={c.company_id}>{c.company_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Rate (CAD) *</label>
              <input name="rate" type="number" step="0.01" min="0" value={form.rate} onChange={onChange} required className="input" />
            </div>
            <div>
              <label className="label">Rate Code</label>
              <input name="rate_code" value={form.rate_code} onChange={onChange} className="input" placeholder="e.g. HOURLY, DAILY" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Description</label>
              <textarea name="description" value={form.description} onChange={onChange} rows={2} className="input" />
            </div>
            <div className="md:col-span-2 flex justify-end space-x-3">
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : assets.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No assets found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  <th onClick={() => requestSort('name')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Equipment{sortIndicator('name')}</th>
                  <th onClick={() => requestSort('resource')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Resource{sortIndicator('resource')}</th>
                  <th onClick={() => requestSort('company_name')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Company{sortIndicator('company_name')}</th>
                  <th onClick={() => requestSort('rate')} className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase cursor-pointer">Rate{sortIndicator('rate')}</th>
                  <th onClick={() => requestSort('rate_code')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer">Rate Code{sortIndicator('rate_code')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedAssets.map((asset) => (
                  <tr key={asset.asset_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm">
                      <div className="flex space-x-2">
                        <button onClick={() => openEdit(asset)} className="text-primary-600 hover:text-primary-900">
                          <PencilSquareIcon className="h-5 w-5" />
                        </button>
                        <button onClick={() => handleDelete(asset)} className="text-error-600 hover:text-error-900">
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{asset.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{asset.resource || '—'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      <span className="inline-flex items-center gap-1.5">
                        {getCompanyColor(asset.company_name) && <span className={`inline-block w-2.5 h-2.5 rounded-full ${getCompanyColor(asset.company_name)}`} />}
                        {asset.company_name}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">${parseFloat(asset.rate).toFixed(2)}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{asset.rate_code}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${asset.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                        {asset.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Assets
