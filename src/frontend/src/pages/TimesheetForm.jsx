import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { timesheetApi, employeeApi, projectApi, payClassApi, tradeRateApi } from '../services/api'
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

const emptyLine = (defaultPayClassId = '') => ({
  work_order_number: '',
  pay_class_id: defaultPayClassId,
  monday_hours: 0,
  tuesday_hours: 0,
  wednesday_hours: 0,
  thursday_hours: 0,
  friday_hours: 0,
  saturday_hours: 0,
  sunday_hours: 0,
})

// Find the Monday on or before a given date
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

function TimesheetForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = !!id

  const [loading, setLoading] = useState(false)
  const [contractors, setContractors] = useState([])
  const [projects, setProjects] = useState([])
  const [payClasses, setPayClasses] = useState([])
  const [defaultPayClassId, setDefaultPayClassId] = useState('')
  const [tradeRates, setTradeRates] = useState([])
  const [adjacentIds, setAdjacentIds] = useState({ prev: null, next: null })

  // Header fields
  const [employeeId, setEmployeeId] = useState('')
  const [projectId, setProjectId] = useState('')
  const [weekStartDate, setWeekStartDate] = useState(() => getMonday(new Date()))
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState('Draft')

  // Selected contractor display info
  const [selectedContractor, setSelectedContractor] = useState(null)

  // Line items
  const [lines, setLines] = useState([emptyLine()])

  useEffect(() => {
    fetchContractors()
    fetchProjects()
    fetchPayClasses()
    fetchTradeRates()
    if (isEditing) {
      fetchTimesheet()
      fetchAdjacentIds()
    }
  }, [id])

  // Apply default pay class to initial empty lines (new timesheets only)
  useEffect(() => {
    if (!isEditing && defaultPayClassId) {
      setLines(prev => prev.map(line =>
        line.pay_class_id === '' ? { ...line, pay_class_id: defaultPayClassId } : line
      ))
    }
  }, [defaultPayClassId])

  const fetchContractors = async () => {
    try {
      const data = await employeeApi.getAll()
      // Only contractors can have timesheets entered for them
      setContractors(data.filter(emp => emp.employee_type === 'Contractor' && emp.is_active))
    } catch (error) {
      toast.error('Failed to fetch contractors')
    }
  }

  const fetchAdjacentIds = async () => {
    try {
      const all = await timesheetApi.getAll()
      const ids = all.map(t => t.timesheet_id)
      const idx = ids.indexOf(id)
      setAdjacentIds({
        prev: idx > 0 ? ids[idx - 1] : null,
        next: idx >= 0 && idx < ids.length - 1 ? ids[idx + 1] : null
      })
    } catch {
      setAdjacentIds({ prev: null, next: null })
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

  const fetchPayClasses = async () => {
    try {
      const data = await payClassApi.getAll()
      setPayClasses(data)
      const reg = data.find(pc => pc.pay_class_name === 'Regular Wage')
      if (reg) setDefaultPayClassId(reg.pay_class_id)
    } catch (error) {
      toast.error('Failed to fetch pay classes')
    }
  }

  const fetchTradeRates = async () => {
    try {
      const data = await tradeRateApi.getAll()
      setTradeRates(data)
    } catch (error) {
      toast.error('Failed to fetch trade rates')
    }
  }

  const fetchTimesheet = async () => {
    try {
      const data = await timesheetApi.getById(id)
      setEmployeeId(data.employee_id)
      setProjectId(data.project_id)
      setWeekStartDate(data.week_start_date ? data.week_start_date.split('T')[0] : '')
      setNotes(data.notes || '')
      setStatus(data.status)
      setSelectedContractor(data)
      if (data.lines && data.lines.length > 0) {
        setLines(data.lines.map(l => ({
          work_order_number: l.work_order_number,
          pay_class_id: l.pay_class_id,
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
      toast.error('Failed to fetch timesheet')
      navigate('/timesheets')
    }
  }

  // When employee selection changes, update the header display and auto-set project
  useEffect(() => {
    if (employeeId) {
      const c = contractors.find(e => e.employee_id === employeeId)
      setSelectedContractor(c || null)
      // Auto-set project from contractor's company
      if (c && !isEditing) {
        const matchedProject = projects.find(p => p.company_id === c.company_id)
        setProjectId(matchedProject ? matchedProject.project_id : '')
      }
    } else {
      setSelectedContractor(null)
      if (!isEditing) setProjectId('')
    }
  }, [employeeId, contractors, projects])



  // Line management
  const addLine = () => setLines(prev => [...prev, emptyLine(defaultPayClassId)])

  const removeLine = (index) => {
    if (lines.length <= 1) return
    setLines(prev => prev.filter((_, i) => i !== index))
  }

  const updateLine = (index, field, value) => {
    setLines(prev => prev.map((line, i) => {
      if (i !== index) return line
      return { ...line, [field]: value }
    }))
  }

  const lineTotal = (line) => {
    return DAY_FIELDS.reduce((sum, d) => sum + (parseFloat(line[d.key]) || 0), 0)
  }

  const dayColumnTotal = useCallback((dayKey) => {
    return lines.reduce((sum, line) => sum + (parseFloat(line[dayKey]) || 0), 0)
  }, [lines])

  const grandTotal = lines.reduce((sum, line) => sum + lineTotal(line), 0)

  // Trade rate summary calculations
  const getTradeRate = (payClassId) => {
    if (!selectedContractor?.trade_class_id || !payClassId) return null
    return tradeRates.find(tr =>
      tr.trade_class_id === selectedContractor.trade_class_id &&
      tr.pay_class_id === payClassId &&
      tr.is_active
    ) || null
  }

  const lineCostSummary = lines.map((line) => {
    const tr = getTradeRate(line.pay_class_id)
    const pc = payClasses.find(p => p.pay_class_id === line.pay_class_id)
    const hours = lineTotal(line)
    const isFixed = pc?.payment_type === 'Fixed'
    if (!tr && !isFixed) return { payClassName: pc?.pay_class_name || '—', payCode: '—', rate: 0, hours, cost: 0, isFixed: false }
    const rate = tr ? (parseFloat(tr.rate_cost) || 0) : 0
    const cost = isFixed ? (parseFloat(pc.fixed_amount) || 0) : hours * rate
    return { payClassName: pc?.pay_class_name || tr?.pay_class_name || '—', payCode: tr?.pay_code || '—', rate, hours, cost, isFixed, fixedAmount: isFixed ? (parseFloat(pc.fixed_amount) || 0) : 0 }
  })

  const totalCost = lineCostSummary.reduce((sum, l) => sum + l.cost, 0)

  // Submit handler
  const onSubmit = async (e) => {
    e.preventDefault()

    // Validation
    if (!employeeId) return toast.error('Please select a contractor')
    if (!projectId) return toast.error('No project found for this contractor\'s company')
    if (!weekStartDate) return toast.error('Please select a week')

    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].work_order_number.trim()) return toast.error(`Line ${i + 1}: Work Order Number is required`)
      if (!lines[i].pay_class_id) return toast.error(`Line ${i + 1}: Pay Class is required`)
    }

    try {
      setLoading(true)
      const payload = {
        employee_id: employeeId,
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
        await timesheetApi.update(id, payload)
        toast.success('Timesheet updated successfully')
      } else {
        await timesheetApi.create(payload)
        toast.success('Timesheet created successfully')
      }
      navigate('/timesheets')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save timesheet')
    } finally {
      setLoading(false)
    }
  }

  const weekDates = formatWeekDates(weekStartDate)
  const isDraft = status === 'Draft'

  return (
    <div>
      {/* Page Header */}
      <div className="mb-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          {isEditing && (
            <button
              type="button"
              onClick={() => navigate(`/timesheets/${adjacentIds.prev}/edit`)}
              disabled={!adjacentIds.prev}
              className="p-1.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Previous timesheet"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
          )}
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditing ? 'Edit Timesheet' : 'New Weekly Timesheet'}
          </h1>
          {isEditing && (
            <button
              type="button"
              onClick={() => navigate(`/timesheets/${adjacentIds.next}/edit`)}
              disabled={!adjacentIds.next}
              className="p-1.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Next timesheet"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          )}
        </div>
        <button onClick={() => navigate('/timesheets')} className="btn btn-secondary">
          Cancel
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Header Card */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Timesheet Header</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Contractor */}
            <div>
              <label className="label">Contractor *</label>
              <select
                className="input"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                disabled={isEditing}
              >
                <option value="">Select Contractor</option>
                {contractors.map((c) => (
                  <option key={c.employee_id} value={c.employee_id}>
                    {c.first_name} {c.last_name} ({c.employee_number})
                  </option>
                ))}
              </select>
            </div>

            {/* Project */}
            <div>
              <label className="label">Project *</label>
              <input
                type="text"
                className="input bg-gray-100"
                value={projectId ? (() => { const p = projects.find(p => p.project_id === projectId); return p ? `${p.project_name} (${p.project_code})` : '' })() : (employeeId ? 'No project found for this company' : 'Select contractor first')}
                readOnly
                disabled
              />
            </div>

            {/* Week Start Date */}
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

          {/* Contractor Info Display */}
          {selectedContractor && weekStartDate && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                <div>
                  <span className="text-gray-500">Contractor #:</span>{' '}
                  <span className="font-medium">{selectedContractor.employee_number}</span>
                </div>
                <div>
                  <span className="text-gray-500">Name:</span>{' '}
                  <span className="font-medium">{selectedContractor.first_name} {selectedContractor.last_name}</span>
                </div>
                <div>
                  <span className="text-gray-500">Trade Class:</span>{' '}
                  <span className="font-medium">{selectedContractor.trade_class_name || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-500">Week:</span>{' '}
                  <span className="font-medium">{weekStartDate}</span>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="mt-4">
            <label className="label">Notes</label>
            <textarea
              className="input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="card overflow-hidden">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Time Entries</h2>
            {isDraft && (
              <button type="button" onClick={addLine} className="btn btn-primary flex items-center text-sm">
                <PlusIcon className="h-4 w-4 mr-1" />
                Add Line
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Work Order</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Pay Class</th>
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
                {lines.map((line, index) => {
                  const pc = payClasses.find(p => p.pay_class_id === line.pay_class_id)
                  const isRegular = pc && pc.pay_class_name && pc.pay_class_name.toUpperCase().includes('REG')
                  const isNonRegular = line.pay_class_id && !isRegular
                  return (
                  <tr key={index} className={isNonRegular ? 'bg-red-50' : ''}>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        className="input text-sm py-1"
                        placeholder="WO #"
                        value={line.work_order_number}
                        onChange={(e) => updateLine(index, 'work_order_number', e.target.value)}
                        disabled={!isDraft}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        className="input text-sm py-1"
                        value={line.pay_class_id}
                        onChange={(e) => updateLine(index, 'pay_class_id', e.target.value)}
                        disabled={!isDraft}
                      >
                        <option value="">Select</option>
                        {payClasses.map((pc) => (
                          <option key={pc.pay_class_id} value={pc.pay_class_id}>
                            {pc.pay_class_name}
                          </option>
                        ))}
                      </select>
                    </td>
                    {DAY_FIELDS.map((d) => {
                      const hrs = parseFloat(line[d.key]) || 0
                      const highlightHrs = isNonRegular && hrs > 0
                      return (
                      <td key={d.key} className="px-1 py-2">
                        <input
                          type="number"
                          className={`input text-sm py-1 text-center w-16 ${highlightHrs ? 'bg-red-100 text-red-700 font-semibold border-red-300' : ''}`}
                          min="0"
                          max="24"
                          step="1"
                          value={line[d.key]}
                          onChange={(e) => updateLine(index, d.key, e.target.value)}
                          disabled={!isDraft}
                        />
                      </td>
                      )
                    })}
                    <td className="px-3 py-2 text-center text-sm font-semibold text-gray-800">
                      {lineTotal(line).toFixed(2)}
                    </td>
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
                  )
                })}

                {/* Totals row */}
                <tr className="bg-gray-50 font-semibold">
                  <td colSpan={2} className="px-3 py-2 text-right text-sm text-gray-600">Daily Totals</td>
                  {DAY_FIELDS.map((d) => (
                    <td key={d.key} className="px-1 py-2 text-center text-sm text-gray-800">
                      {dayColumnTotal(d.key).toFixed(2)}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-center text-sm text-primary-700">
                    {grandTotal.toFixed(2)}
                  </td>
                  {isDraft && <td></td>}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Trade Rate Summary */}
        {selectedContractor && selectedContractor.trade_class_id && lines.some(l => l.pay_class_id) && (
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Cost Summary</h2>
            <div className="text-sm text-gray-500 mb-3">
              Trade Class: <span className="font-medium text-gray-800">{selectedContractor.trade_class_name || '—'}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Pay Class</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Pay Code</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Rate (CAD)</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Hours</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Cost (CAD)</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {lineCostSummary.map((item, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2 text-sm text-gray-900">{item.payClassName}</td>
                      <td className="px-4 py-2 text-sm text-gray-700">{item.payCode}</td>
                      <td className="px-4 py-2 text-sm text-right text-gray-900">
                        {item.isFixed ? 'Fixed' : `$${item.rate.toFixed(2)}`}
                      </td>
                      <td className="px-4 py-2 text-sm text-right text-gray-900">
                        {item.hours.toFixed(2)}
                        {!item.isFixed && item.payCode && item.payCode.toUpperCase().includes('REG') && item.hours > 40 && (
                          <span className="ml-1 text-xs text-red-600">(max 40)</span>
                        )}
                        {!item.isFixed && item.payCode && item.payCode.toUpperCase().includes('OT') && item.hours > 40 && (
                          <span className="ml-1 text-xs text-red-600">(max 40)</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-sm text-right font-medium text-gray-900">
                        {item.isFixed ? `$${item.fixedAmount.toFixed(2)}` : `$${item.cost.toFixed(2)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50">
                    <td colSpan={3} className="px-4 py-2 text-sm font-semibold text-gray-600 text-right">Total Hours</td>
                    <td className="px-4 py-2 text-sm text-right font-bold text-gray-900">{grandTotal.toFixed(2)}</td>
                    <td className="px-4 py-2"></td>
                  </tr>
                  <tr className="bg-primary-50">
                    <td colSpan={4} className="px-4 py-2 text-sm font-semibold text-primary-700 text-right">Total Cost (CAD)</td>
                    <td className="px-4 py-2 text-sm text-right font-bold text-primary-700">${totalCost.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Actions */}
        {isDraft && (
          <div className="flex justify-end space-x-3">
            <button type="button" onClick={() => navigate('/timesheets')} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Saving...' : isEditing ? 'Update Timesheet' : 'Create Timesheet'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default TimesheetForm
