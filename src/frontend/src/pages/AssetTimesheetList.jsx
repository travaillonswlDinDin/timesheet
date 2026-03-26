import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PlusIcon, EyeIcon, PencilSquareIcon, CheckCircleIcon, TrashIcon, DocumentDuplicateIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { assetTimesheetApi, companyApi } from '../services/api'
import WeekCalendar from '../components/WeekCalendar'

function AssetTimesheetList() {
  const navigate = useNavigate()
  const [timesheets, setTimesheets] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [assetFilter, setAssetFilter] = useState('')
  const [companyFilter, setCompanyFilter] = useState('')
  const [companies, setCompanies] = useState([])
  const [sortConfig, setSortConfig] = useState({ key: 'week_start_date', direction: 'desc' })
  const [duplicateModal, setDuplicateModal] = useState(null)
  const [duplicateWeek, setDuplicateWeek] = useState('')
  const [occupiedWeeks, setOccupiedWeeks] = useState([])
  const [duplicating, setDuplicating] = useState(false)

  useEffect(() => {
    companyApi.getActive().then(setCompanies).catch(() => {})
  }, [])

  useEffect(() => {
    fetchTimesheets()
  }, [statusFilter])

  const fetchTimesheets = async () => {
    try {
      setLoading(true)
      const filters = {}
      if (statusFilter) filters.status = statusFilter
      const data = await assetTimesheetApi.getAll(filters)
      setTimesheets(data)
    } catch (error) {
      toast.error('Failed to fetch asset timesheets')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (ts) => {
    if (!window.confirm('Delete this asset timesheet?')) return
    try {
      await assetTimesheetApi.delete(ts.asset_timesheet_id)
      toast.success('Asset timesheet deleted')
      fetchTimesheets()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to delete asset timesheet')
    }
  }

  const openDuplicateModal = async (ts) => {
    setDuplicateModal(ts)
    setDuplicateWeek('')
    try {
      const weeks = await assetTimesheetApi.getOccupiedWeeks(ts.asset_id)
      setOccupiedWeeks(weeks)
    } catch {
      setOccupiedWeeks([])
    }
  }

  const handleDuplicate = async () => {
    if (!duplicateWeek) return toast.error('Please select a target week')
    try {
      setDuplicating(true)
      const result = await assetTimesheetApi.duplicate(duplicateModal.asset_timesheet_id, duplicateWeek)
      toast.success('Timesheet duplicated successfully')
      setDuplicateModal(null)
      navigate(`/asset-timesheets/${result.asset_timesheet_id}/edit`)
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to duplicate timesheet')
    } finally {
      setDuplicating(false)
    }
  }

  const handleSubmit = async (ts) => {
    if (!window.confirm('Submit this asset timesheet for approval?')) return
    try {
      await assetTimesheetApi.submit(ts.asset_timesheet_id)
      toast.success('Asset timesheet submitted')
      fetchTimesheets()
    } catch (error) {
      toast.error('Failed to submit asset timesheet')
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

  const sortedTimesheets = useMemo(() => {
    let filtered = [...timesheets]
    if (companyFilter) {
      filtered = filtered.filter((ts) => ts.company_name === companyFilter)
    }
    if (assetFilter) {
      filtered = filtered.filter((ts) => ts.asset_name === assetFilter)
    }
    filtered.sort((a, b) => {
      let left, right
      switch (sortConfig.key) {
        case 'asset':
          left = (a.asset_name || '').toLowerCase()
          right = (b.asset_name || '').toLowerCase()
          break
        case 'company':
          left = (a.company_name || '').toLowerCase()
          right = (b.company_name || '').toLowerCase()
          break
        case 'project':
          left = (a.project_name || '').toLowerCase()
          right = (b.project_name || '').toLowerCase()
          break
        case 'week_start_date':
          left = new Date(a.week_start_date).getTime()
          right = new Date(b.week_start_date).getTime()
          return sortConfig.direction === 'asc' ? left - right : right - left
        case 'total_hours':
          left = Number(a.total_hours)
          right = Number(b.total_hours)
          return sortConfig.direction === 'asc' ? left - right : right - left
        default:
          left = String(a[sortConfig.key] || '').toLowerCase()
          right = String(b[sortConfig.key] || '').toLowerCase()
      }
      if (left < right) return sortConfig.direction === 'asc' ? -1 : 1
      if (left > right) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return filtered
  }, [timesheets, sortConfig, companyFilter, assetFilter])

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Draft': return 'status-draft'
      case 'Submitted': return 'status-submitted'
      case 'Approved': return 'status-approved'
      case 'Rejected': return 'status-rejected'
      case 'Billed': return 'status-billed'
      default: return 'status-draft'
    }
  }

  const formatWeek = (dateStr) => {
    if (!dateStr) return ''
    const d = new Date(dateStr + 'T00:00:00')
    const end = new Date(d)
    end.setDate(end.getDate() + 6)
    const fmt = (dt) => `${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')}/${dt.getFullYear()}`
    return `${fmt(d)} – ${fmt(end)}`
  }

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Asset Timesheets</h1>
        <Link to="/asset-timesheets/new" className="btn btn-primary flex items-center">
          <PlusIcon className="h-5 w-5 mr-2" />
          New Asset Timesheet
        </Link>
      </div>

      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="label">Asset</label>
            <select className="input" value={assetFilter} onChange={(e) => setAssetFilter(e.target.value)}>
              <option value="">All Assets</option>
              {[...new Set(timesheets.map(ts => ts.asset_name).filter(Boolean))].sort().map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Billed">Billed</option>
            </select>
          </div>
          <div>
            <label className="label">Company</label>
            <select className="input" value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
              <option value="">All Companies</option>
              {companies.map((c) => (
                <option key={c.company_id} value={c.company_name}>{c.company_name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button className="btn btn-secondary w-full" onClick={() => { setStatusFilter(''); setAssetFilter(''); setCompanyFilter('') }}>Clear Filters</button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : timesheets.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No asset timesheets found.{' '}
            <Link to="/asset-timesheets/new" className="text-primary-600 hover:underline">Create one</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  <th onClick={() => requestSort('asset')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Equipment{sortIndicator('asset')}</th>
                  <th onClick={() => requestSort('company')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Company{sortIndicator('company')}</th>
                  <th onClick={() => requestSort('project')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Project{sortIndicator('project')}</th>
                  <th onClick={() => requestSort('week_start_date')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Week{sortIndicator('week_start_date')}</th>
                  <th onClick={() => requestSort('total_hours')} className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Total Hrs{sortIndicator('total_hours')}</th>
                  <th onClick={() => requestSort('status')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer">Status{sortIndicator('status')}</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedTimesheets.map((ts) => (
                  <tr key={ts.asset_timesheet_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <Link
                          to={`/asset-timesheets/${ts.asset_timesheet_id}/edit`}
                          className="text-primary-600 hover:text-primary-900"
                          title={ts.status === 'Draft' ? 'Edit' : 'View'}
                        >
                          {ts.status === 'Draft' ? <PencilSquareIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                        </Link>
                        {ts.status === 'Draft' && (
                          <>
                            <button onClick={() => handleSubmit(ts)} className="text-success-600 hover:text-success-900" title="Submit">
                              <CheckCircleIcon className="h-5 w-5" />
                            </button>
                            <button onClick={() => handleDelete(ts)} className="text-error-600 hover:text-error-900" title="Delete">
                              <TrashIcon className="h-5 w-5" />
                            </button>
                          </>
                        )}
                        <button onClick={() => openDuplicateModal(ts)} className="text-gray-500 hover:text-gray-800" title="Duplicate">
                          <DocumentDuplicateIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{ts.asset_name}</div>
                      <div className="text-xs text-gray-500">Assigned to: {ts.resource}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{ts.company_name || '—'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{ts.project_name}</div>
                      <div className="text-xs text-gray-500">{ts.project_code}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatWeek(ts.week_start_date ? ts.week_start_date.split('T')[0] : '')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                      {parseFloat(ts.total_hours || 0).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`status-badge ${getStatusBadgeClass(ts.status)}`}>{ts.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Duplicate Modal */}
      {duplicateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Duplicate Timesheet</h2>
            <div className="text-sm text-gray-600 mb-4">
              <span className="font-medium">{duplicateModal.asset_name}</span> — select a new week for the copy.
              <br />
              <span className="text-xs text-gray-400">Greyed-out weeks already have a timesheet for this equipment.</span>
            </div>
            <div className="mb-4">
              <label className="label">Target Week *</label>
              <WeekCalendar
                value={duplicateWeek}
                onChange={setDuplicateWeek}
                disabledWeeks={occupiedWeeks}
                defaultOpen={true}
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button type="button" onClick={() => setDuplicateModal(null)} className="btn btn-secondary">Cancel</button>
              <button type="button" onClick={handleDuplicate} disabled={duplicating || !duplicateWeek} className="btn btn-primary">
                {duplicating ? 'Duplicating...' : 'Duplicate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AssetTimesheetList
