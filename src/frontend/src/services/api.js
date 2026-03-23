import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Employee API
export const employeeApi = {
  getAll: async () => {
    const response = await api.get('/employees')
    return response.data
  },
  
  getSummary: async () => {
    const response = await api.get('/employees/summary')
    return response.data
  },
  
  getById: async (id) => {
    const response = await api.get(`/employees/${id}`)
    return response.data
  },
  
  create: async (data) => {
    const response = await api.post('/employees', data)
    return response.data
  },
  
  update: async (id, data) => {
    const response = await api.put(`/employees/${id}`, data)
    return response.data
  },
  
  delete: async (id) => {
    const response = await api.delete(`/employees/${id}`)
    return response.data
  },
  
  getSubordinates: async (managerId) => {
    const response = await api.get(`/employees/${managerId}/subordinates`)
    return response.data
  }
}

// Project API
export const projectApi = {
  getAll: async () => {
    const response = await api.get('/projects')
    return response.data
  },
  
  getActive: async () => {
    const response = await api.get('/projects/active')
    return response.data
  },
  
  getSummary: async () => {
    const response = await api.get('/projects/summary')
    return response.data
  },
  
  getById: async (id) => {
    const response = await api.get(`/projects/${id}`)
    return response.data
  },
  
  create: async (data) => {
    const response = await api.post('/projects', data)
    return response.data
  },
  
  update: async (id, data) => {
    const response = await api.put(`/projects/${id}`, data)
    return response.data
  },
  
  delete: async (id) => {
    const response = await api.delete(`/projects/${id}`)
    return response.data
  },
  
  getAssignments: async (projectId) => {
    const response = await api.get(`/projects/${projectId}/assignments`)
    return response.data
  },
  
  assignEmployee: async (projectId, employeeId, role) => {
    const response = await api.post(`/projects/${projectId}/assign`, { employeeId, role })
    return response.data
  },
  
  removeEmployee: async (projectId, employeeId) => {
    const response = await api.delete(`/projects/${projectId}/assign/${employeeId}`)
    return response.data
  },
  
  getUtilization: async (projectId, startDate, endDate) => {
    const response = await api.get(`/projects/${projectId}/utilization`, {
      params: { startDate, endDate }
    })
    return response.data
  }
}

// Timesheet API
export const timesheetApi = {
  getAll: async (filters = {}) => {
    const response = await api.get('/timesheets', { params: filters })
    return response.data
  },
  
  getById: async (id) => {
    const response = await api.get(`/timesheets/${id}`)
    return response.data
  },
  
  create: async (data) => {
    const response = await api.post('/timesheets', data)
    return response.data
  },
  
  update: async (id, data) => {
    const response = await api.put(`/timesheets/${id}`, data)
    return response.data
  },
  
  delete: async (id) => {
    const response = await api.delete(`/timesheets/${id}`)
    return response.data
  },
  
  submit: async (id) => {
    const response = await api.post(`/timesheets/${id}/submit`)
    return response.data
  },
  
  approve: async (id, approverId) => {
    const response = await api.post(`/timesheets/${id}/approve`, { approverId })
    return response.data
  },
  
  reject: async (id, approverId) => {
    const response = await api.post(`/timesheets/${id}/reject`, { approverId })
    return response.data
  },
  
  getPendingApprovals: async (managerId) => {
    const response = await api.get(`/timesheets/pending-approvals/${managerId}`)
    return response.data
  },
  
  getWeeklyHours: async (employeeId, startDate, endDate) => {
    const response = await api.get(`/timesheets/weekly-hours/${employeeId}`, {
      params: { startDate, endDate }
    })
    return response.data
  }
}

// Reports API
export const reportApi = {
  getEmployeeReport: async (employeeId, startDate, endDate) => {
    const response = await api.get(`/reports/employee/${employeeId}`, {
      params: { startDate, endDate }
    })
    return response.data
  },
  
  getProjectReport: async (projectId, startDate, endDate) => {
    const response = await api.get(`/reports/project/${projectId}`, {
      params: { startDate, endDate }
    })
    return response.data
  },
  
  getPayrollReport: async (startDate, endDate) => {
    const response = await api.get('/reports/payroll', {
      params: { startDate, endDate }
    })
    return response.data
  },
  
  getDashboard: async () => {
    const response = await api.get('/reports/dashboard')
    return response.data
  }
}

// Companies API
export const companyApi = {
  getAll: async () => {
    const response = await api.get('/companies')
    return response.data
  },

  getAllWithStats: async () => {
    const response = await api.get('/companies/with-contractor-stats')
    return response.data
  },

  getById: async (id) => {
    const response = await api.get(`/companies/${id}`)
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/companies', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/companies/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/companies/${id}`)
    return response.data
  },

  getContractors: async (companyId) => {
    const response = await api.get(`/companies/${companyId}/contractors`)
    return response.data
  },

  getContractorStats: async (companyId) => {
    const response = await api.get(`/companies/${companyId}/contractor-stats`)
    return response.data
  },

  getActive: async () => {
    const response = await api.get('/companies/active')
    return response.data
  }
}

// Trade Classes API
export const tradeClassApi = {
  getAll: async () => {
    const response = await api.get('/trade-classes')
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/trade-classes', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/trade-classes/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/trade-classes/${id}`)
    return response.data
  }
}

// Pay Classes API
export const payClassApi = {
  getAll: async () => {
    const response = await api.get('/pay-classes')
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/pay-classes', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/pay-classes/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/pay-classes/${id}`)
    return response.data
  }
}

// Trade Rates API
export const tradeRateApi = {
  getAll: async () => {
    const response = await api.get('/trade-rates')
    return response.data
  },

  create: async (data) => {
    const response = await api.post('/trade-rates', data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(`/trade-rates/${id}`, data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(`/trade-rates/${id}`)
    return response.data
  }
}

export default api
