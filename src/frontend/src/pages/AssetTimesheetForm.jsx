import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { assetTimesheetApi, assetApi, projectApi, companyApi } from '../services/api'
import { PlusIcon, TrashIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import WeekCalendar from '../components/WeekCalendar'

const DAY_FIELDS = [
  { key: 'monday_hours', label: 'Mon' },
  { key: 'tuesday_hours', label: 'Tue' },
  { key: 'wednesday_hours', label: 'Wed' },
  { key: 'thursday_hours', label: 'Thu' },
  { key: 'friday_hours', label: 'Fri' },
  { key: 'saturday_hours', label: 'Sat' },
  { key: 'sunday_hours', label: 'Sun' },
]

const emptyLine = () => ({
  work_order_number: '',
  monday_hours: 0,
  tuesday_hours: 0,
  wednesday_hours: 0,
  thursday_hours: 0,
  friday_hours: 0,
  saturday_hours: 0,
  sunday_hours: 0,
})

function getMonday(d) {
  const date = new Date(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return date.toISOString().split('T')[0]
}

function formatWeekDates(weekStart) {
  if (!weekStart) return []
  const start = new Date(weekStart + 'T00:00:00')
  return DAY_FIELDS.map((_, i) => {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    return `${d.getMonth() + 1}/${d.getDate()}`
  })
}

function AssetTimesheetForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = !!id

  const [loading, setLoading] = useState(false)
  const [companies, setCompanies] = useState([])
  const [assets, setAssets] = useState([])
  const [projects, setProjects] = useState([])
  const [companyId, setCompanyId] = useState('')
  const [assetId, setAssetId] = useState('')
  const [projectId, setProjectId] = useState('')
  const [weekStartDate, setWeekStartDate] = useState(() => getMonday(new Date()))
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState('Draft')
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [lines, setLines] = useState([emptyLine()])
  const [adjacentIds, setAdjacentIds] = useState({ prev: null, next: null })

  useEffect(() => {
    fetchCompanies()
    fetchAssets()
    fetchProjects()
    if (isEditing) {
      fetchTimesheet()
      fetchAdjacentIds()
    }
  }, [id])

  const fetchCompanies = async () => {
    try {
      const data = await companyApi.getActive()
      setCompanies(data)
    } catch (error) {
      toast.error('Failed to fetch companies')
    }
  }

  const fetchAdjacentIds = async () => {
    try {
      const all = await assetTimesheetApi.getAll()
      const ids = all.map(t => t.asset_timesheet_id)
      const idx = ids.indexOf(id)
      setAdjacentIds({
        prev: idx > 0 ? ids[idx - 1] : null,
        next: idx >= 0 && idx < ids.length - 1 ? ids[idx + 1] : null
      })
    } catch {
      setAdjacentIds({ prev: null, next: null })
    }
  }

  const fetchAssets = async () => {
    try {
      const data = await assetApi.getActive()
      setAssets(data)
    } catch (error) {
      toast.error('Failed to fetch assets')
    }
  }

  const fetchProjects = async () => {
    try {
      const data = await projectApi.getActive()
      setProjects(data)
    } catch (error) {
      toast.error('Failed to fetch projects')
    }
  }

  const fetchTimesheet = async () => {
    try {
      const data = await assetTimesheetApi.getById(id)
      setAssetId(data.asset_id)
      setProjectId(data.project_id)
      setWeekStartDate(data.week_start_date ? data.week_start_date.split('T')[0] : '')
      setNotes(data.notes || '')
      setStatus(data.status)
      setSelectedAsset(data)
      if (data.lines && data.lines.length > 0) {
        setLines(data.lines.map(l => ({
          work_order_number: l.work_order_number,
          monday_hours: parseFloat(l.monday_hours) || 0,
          tuesday_hours: parseFloat(l.tuesday_hours) || 0,
          wednesday_hours: parseFloat(l.wednesday_hours) || 0,
          thursday_hours: parseFloat(l.thursday_hours) || 0,
          friday_hours: parseFloat(l.friday_hours) || 0,
          saturday_hours: parseFloat(l.saturday_hours) || 0,
          sunday_hours: parseFloat(l.sunday_hours) || 0,
        })))
      }
    } catch (error) {
      toast.error('Failed to fetch asset timesheet')
      navigate('/asset-timesheets')
    }
  }

  const filteredAssets = companyId ? assets.filter(a => a.company_id === companyId) : assets

  useEffect(() => {
    if (assetId) {
      const a = assets.find(a => a.asset_id === assetId)
      setSelectedAsset(a || null)
      // Auto-set project from equipment's company
      if (a && !isEditing) {
        const matchedProject = projects.find(p => p.company_id === a.company_id)
        setProjectId(matchedProject ? matchedProject.project_id : '')
      }
    } else {
      setSelectedAsset(null)
      if (!isEditing) setProjectId('')
    }
  }, [assetId, assets, projects])

  // When editing, set companyId from loaded asset
  useEffect(() => {
    if (isEditing && assetId && assets.length > 0 && !companyId) {
      const a = assets.find(a => a.asset_id === assetId)
      if (a) setCompanyId(a.company_id)
    }
  }, [isEditing, assetId, assets])



  const addLine = () => setLines(prev => [...prev, emptyLine()])
  const removeLine = (index) => { if (lines.length > 1) setLines(prev => prev.filter((_, i) => i !== index)) }
  const updateLine = (index, field, value) => {
    setLines(prev => prev.map((line, i) => i !== index ? line : { ...line, [field]: value }))
  }

  const lineTotal = (line) => DAY_FIELDS.reduce((sum, d) => sum + (parseFloat(line[d.key]) || 0), 0)
  const dayColumnTotal = useCallback((dayKey) => lines.reduce((sum, line) => sum + (parseFloat(line[dayKey]) || 0), 0), [lines])
  const grandTotal = lines.reduce((sum, line) => sum + lineTotal(line), 0)

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!assetId) return toast.error('Please select equipment')
    if (!projectId) return toast.error('No project found for this equipment\'s company')
    if (!weekStartDate) return toast.error('Please select a week')
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].work_order_number.trim()) return toast.error(`Line ${i + 1}: Work Order Number is required`)
    }

    try {
      setLoading(true)
      const payload = {
        asset_id: assetId,
        project_id: projectId,
        week_start_date: weekStartDate,
        notes,
        lines: lines.map(l => ({
          ...l,
          monday_hours: parseFloat(l.monday_hours) || 0,
          tuesday_hours: parseFloat(l.tuesday_hours) || 0,
          wednesday_hours: parseFloat(l.wednesday_hours) || 0,
          thursday_hours: parseFloat(l.thursday_hours) || 0,
          friday_hours: parseFloat(l.friday_hours) || 0,
          saturday_hours: parseFloat(l.saturday_hours) || 0,
          sunday_hours: parseFloat(l.sunday_hours) || 0,
        })),
      }
      if (isEditing) {
        await assetTimesheetApi.update(id, payload)
        toast.success('Asset timesheet updated successfully')
      } else {
        await assetTimesheetApi.create(payload)
        toast.success('Asset timesheet created successfully')
      }
      navigate('/asset-timesheets')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save asset timesheet')
    } finally {
      setLoading(false)
    }
  }

  const weekDates = formatWeekDates(weekStartDate)
  const isDraft = status === 'Draft'

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          {isEditing && (
            <button
              type="button"
              onClick={() => navigate(`/asset-timesheets/${adjacentIds.prev}/edit`)}
              disabled={!adjacentIds.prev}
              className="p-1.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Previous timesheet"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
          )}
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditing ? 'Edit Asset Timesheet' : 'New Asset Timesheet'}
          </h1>
          {isEditing && (
            <button
              type="button"
              onClick={() => navigate(`/asset-timesheets/${adjacentIds.next}/edit`)}
              disabled={!adjacentIds.next}
              className="p-1.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Next timesheet"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          )}
        </div>
        <button onClick={() => navigate('/asset-timesheets')} className="btn btn-secondary">Cancel</button>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Header */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Timesheet Header</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="label">Contractor Company *</label>
              <select className="input" value={companyId} onChange={(e) => { setCompanyId(e.target.value); if (!isEditing) { setAssetId(''); setProjectId('') } }} disabled={isEditing}>
                <option value="">Select Company</option>
                {companies.filter(c => !c.is_own_company).map((c) => (
                  <option key={c.company_id} value={c.company_id}>{c.company_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Equipment *</label>
              <select className="input" value={assetId} onChange={(e) => setAssetId(e.target.value)} disabled={isEditing || !companyId}>
                <option value="">{companyId ? 'Select Equipment' : 'Select company first'}</option>
                {filteredAssets.map((a) => (
                  <option key={a.asset_id} value={a.asset_id}>
                    {a.name}{a.resource ? ` — ${a.resource}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Project *</label>
              <input
                type="text"
                className="input bg-gray-100"
                value={projectId ? (() => { const p = projects.find(p => p.project_id === projectId); return p ? `${p.project_name} (${p.project_code})` : '' })() : (assetId ? 'No project found for this company' : 'Select equipment first')}
                readOnly
                disabled
              />
            </div>
            <div>
              <label className="label">Week Starting (Monday) *</label>
              <WeekCalendar
                value={weekStartDate}
                onChange={setWeekStartDate}
                disabled={isEditing}
                defaultOpen={!isEditing}
              />
            </div>
          </div>

          {selectedAsset && weekStartDate && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                <div>
                  <span className="text-gray-500">Equipment:</span>{' '}
                  <span className="font-medium">{selectedAsset.name || selectedAsset.asset_name}</span>
                </div>
                <div>
                  <span className="text-gray-500">Assigned To:</span>{' '}
                  <span className="font-medium">{selectedAsset.resource}</span>
                </div>
                <div>
                  <span className="text-gray-500">Company:</span>{' '}
                  <span className="font-medium">{selectedAsset.company_name}</span>
                </div>
                <div>
                  <span className="text-gray-500">Rate:</span>{' '}
                  <span className="font-medium">${parseFloat(selectedAsset.rate).toFixed(2)} ({selectedAsset.rate_code})</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4">
            <label className="label">Notes</label>
            <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes..." />
          </div>
        </div>

        {/* Line Items */}
        <div className="card overflow-hidden">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Time Entries</h2>
            {isDraft && (
              <button type="button" onClick={addLine} className="btn btn-primary flex items-center text-sm">
                <PlusIcon className="h-4 w-4 mr-1" /> Add Line
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Work Order</th>
                  {DAY_FIELDS.map((d, i) => (
                    <th key={d.key} className="px-2 py-2 text-center text-xs font-medium text-gray-500 uppercase w-20">
                      {d.label}
                      {weekDates[i] && <div className="text-[10px] text-gray-400 font-normal">{weekDates[i]}</div>}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase w-20">Total</th>
                  {isDraft && <th className="px-2 py-2 w-10"></th>}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {lines.map((line, index) => (
                  <tr key={index}>
                    <td className="px-3 py-2">
                      <input type="text" className="input text-sm py-1" placeholder="WO #" value={line.work_order_number}
                        onChange={(e) => updateLine(index, 'work_order_number', e.target.value)} disabled={!isDraft} />
                    </td>
                    {DAY_FIELDS.map((d) => (
                      <td key={d.key} className="px-1 py-2">
                        <input type="number" className="input text-sm py-1 text-center w-16" min="0" max="24" step="1"
                          value={line[d.key]} onChange={(e) => updateLine(index, d.key, e.target.value)} disabled={!isDraft} />
                      </td>
                    ))}
                    <td className="px-3 py-2 text-center text-sm font-semibold text-gray-800">{lineTotal(line).toFixed(2)}</td>
                    {isDraft && (
                      <td className="px-1 py-2">
                        {lines.length > 1 && (
                          <button type="button" onClick={() => removeLine(index)} className="text-error-600 hover:text-error-800">
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                <tr className="bg-gray-50 font-semibold">
                  <td className="px-3 py-2 text-right text-sm text-gray-600">Daily Totals</td>
                  {DAY_FIELDS.map((d) => (
                    <td key={d.key} className="px-1 py-2 text-center text-sm text-gray-800">{dayColumnTotal(d.key).toFixed(2)}</td>
                  ))}
                  <td className="px-3 py-2 text-center text-sm text-primary-700">{grandTotal.toFixed(2)}</td>
                  {isDraft && <td></td>}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        {selectedAsset && (
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="text-sm text-gray-500">Total Hours</div>
                <div className="text-2xl font-bold text-gray-900">{grandTotal.toFixed(2)}</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="text-sm text-gray-500">Rate (CAD)</div>
                <div className="text-2xl font-bold text-gray-900">${parseFloat(selectedAsset.rate || 0).toFixed(2)}</div>
              </div>
              <div className="bg-primary-50 rounded-lg p-4 border border-primary-200">
                <div className="text-sm text-primary-600">Total Cost (CAD)</div>
                <div className="text-2xl font-bold text-primary-700">${(grandTotal * parseFloat(selectedAsset.rate || 0)).toFixed(2)}</div>
              </div>
            </div>
          </div>
        )}

        {isDraft && (
          <div className="flex justify-end space-x-3">
            <button type="button" onClick={() => navigate('/asset-timesheets')} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Saving...' : isEditing ? 'Update Timesheet' : 'Create Timesheet'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default AssetTimesheetForm
