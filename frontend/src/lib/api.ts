const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export class ApiClient {
  private baseUrl: string
  private token: string | null = null

  constructor(baseUrl: string = API_URL) {
    this.baseUrl = baseUrl
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('token')
    }
  }

  setToken(token: string) {
    this.token = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token)
    }
  }

  clearToken() {
    this.token = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
    }
  }

  private async request(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<any> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    }

    // 매 요청마다 localStorage에서 토큰을 가져옴 (SSR 이슈 방지)
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token')
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'API request failed')
    }

    return response.json()
  }

  async get(endpoint: string) {
    return this.request(endpoint, { method: 'GET' })
  }

  async post(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async patch(endpoint: string, data: any) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async delete(endpoint: string) {
    return this.request(endpoint, { method: 'DELETE' })
  }

  // Auth endpoints
  async login(email: string, password: string) {
    const formData = new URLSearchParams()
    formData.append('username', email)
    formData.append('password', password)

    const response = await fetch(`${this.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Login failed')
    }

    const data = await response.json()
    this.setToken(data.access_token)
    return data
  }

  async register(userData: any) {
    return this.post('/api/auth/register', userData)
  }

  async logout() {
    this.clearToken()
    return this.post('/api/auth/logout')
  }

  // User endpoints
  async getCurrentUser() {
    return this.get('/api/users/me')
  }

  async updateUser(data: any) {
    return this.patch('/api/users/me', data)
  }

  // Admin - User Management
  async getUsers(params?: { skip?: number; limit?: number; role?: string; search?: string }) {
    const query = new URLSearchParams(params as any).toString()
    return this.get(`/api/users${query ? '?' + query : ''}`)
  }

  async getUser(userId: string) {
    return this.get(`/api/users/${userId}`)
  }

  async createUser(data: any) {
    return this.post('/api/users', data)
  }

  async updateUserById(userId: string, data: any) {
    return this.patch(`/api/users/${userId}`, data)
  }

  async deleteUser(userId: string) {
    return this.delete(`/api/users/${userId}`)
  }

  // Project endpoints
  async getProjects(params?: any) {
    const query = new URLSearchParams(params).toString()
    return this.get(`/api/projects${query ? '?' + query : ''}`)
  }

  async getProject(id: string) {
    return this.get(`/api/projects/${id}`)
  }

  async createProject(data: any) {
    return this.post('/api/projects', data)
  }

  async updateProject(id: string, data: any) {
    return this.patch(`/api/projects/${id}`, data)
  }

  async deleteProject(id: string) {
    return this.delete(`/api/projects/${id}`)
  }

  // Item endpoints
  async getProjectItems(projectId: string) {
    return this.get(`/api/projects/${projectId}/items`)
  }

  async getItem(id: string) {
    return this.get(`/api/items/${id}`)
  }

  async createItem(projectId: string, data: any) {
    return this.post(`/api/projects/${projectId}/items`, data)
  }

  async updateItem(id: string, data: any) {
    return this.patch(`/api/items/${id}`, data)
  }

  async deleteItem(id: string) {
    return this.delete(`/api/items/${id}`)
  }

  async uploadItemPhoto(itemId: string, file: File, photoType: 'primary' | 'secondary' = 'primary') {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('photo_type', photoType)

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/items/${itemId}/upload-photo`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'File upload failed')
    }

    return response.json()
  }

  async uploadItemDrawing(itemId: string, file: File, drawingType: '2d' | '3d' = '2d') {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('drawing_type', drawingType)

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/items/${itemId}/upload-drawing`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'File upload failed')
    }

    return response.json()
  }

  // Specification endpoints (닷코 시방서)
  async getSpecificationByItem(itemId: string) {
    return this.get(`/api/specifications/item/${itemId}`)
  }

  async getSpecification(id: string) {
    return this.get(`/api/specifications/${id}`)
  }

  async createSpecification(data: any) {
    return this.post('/api/specifications', data)
  }

  async updateSpecification(id: string, data: any) {
    return this.patch(`/api/specifications/${id}`, data)
  }

  async uploadSpecificationImages(specId: string, files: File[]) {
    const formData = new FormData()
    files.forEach(file => {
      formData.append('files', file)
    })

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/specifications/${specId}/upload-images`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'File upload failed')
    }

    return response.json()
  }

  // Supplier Specification endpoints (공급사 시방서)
  async getSupplierSpecificationsByItem(itemId: string) {
    return this.get(`/api/specifications/supplier/item/${itemId}`)
  }

  async getSupplierSpecification(id: string) {
    return this.get(`/api/specifications/supplier/${id}`)
  }

  async createSupplierSpecification(data: any) {
    return this.post('/api/specifications/supplier', data)
  }

  async updateSupplierSpecification(id: string, data: any) {
    return this.patch(`/api/specifications/supplier/${id}`, data)
  }

  // Specification merge
  async mergeSpecifications(supplierSpecId: string) {
    return this.post('/api/specifications/merge', {
      supplier_spec_id: supplierSpecId
    })
  }

  // Estimate endpoints
  async createEstimate(data: any) {
    return this.post('/api/estimates', data)
  }

  async getEstimates(params?: any) {
    const query = new URLSearchParams(params).toString()
    return this.get(`/api/estimates${query ? '?' + query : ''}`)
  }

  async getEstimate(id: string) {
    return this.get(`/api/estimates/${id}`)
  }

  async updateEstimate(id: string, data: any) {
    return this.patch(`/api/estimates/${id}`, data)
  }

  async confirmEstimate(estimateId: string) {
    return this.post('/api/estimates/confirm', {
      estimate_id: estimateId
    })
  }

  async rejectEstimate(estimateId: string, reason: string) {
    return this.post('/api/estimates/reject', {
      estimate_id: estimateId,
      rejection_reason: reason
    })
  }

  async uploadEstimateFile(estimateId: string, file: File) {
    const formData = new FormData()
    formData.append('file', file)

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/estimates/${estimateId}/upload-file`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'File upload failed')
    }

    return response.json()
  }

  // Supplier connection endpoints (아이템-공급사 연결)
  async getItemSuppliers(itemId: string) {
    return this.get(`/api/items/${itemId}/suppliers`)
  }

  async inviteSupplier(itemId: string, supplierId: string) {
    return this.post(`/api/items/${itemId}/suppliers`, {
      supplier_id: supplierId
    })
  }

  async removeSupplier(itemId: string, supplierId: string) {
    return this.delete(`/api/items/${itemId}/suppliers/${supplierId}`)
  }

  async getAvailableSuppliers() {
    return this.get('/api/suppliers/available')
  }

  // Contract endpoints
  async getContracts() {
    return this.get('/api/contracts')
  }

  async getContract(id: string) {
    return this.get(`/api/contracts/${id}`)
  }

  async getProjectContracts(projectId: string) {
    return this.get(`/api/contracts/project/${projectId}`)
  }

  async createContract(estimateId: string) {
    return this.post('/api/contracts', {
      estimate_id: estimateId
    })
  }

  async signContract(contractId: string) {
    return this.patch(`/api/contracts/${contractId}/sign`, {})
  }

  // Payment endpoints
  async getPayments() {
    return this.get('/api/payments')
  }

  async getPayment(id: string) {
    return this.get(`/api/payments/${id}`)
  }

  async getContractPayments(contractId: string) {
    return this.get(`/api/payments/contract/${contractId}`)
  }

  async updatePayment(id: string, data: any) {
    return this.patch(`/api/payments/${id}`, data)
  }

  // Dashboard endpoints
  async getDashboardStats() {
    return this.get('/api/dashboard/stats')
  }

  // Notification endpoints
  async getNotifications(params?: { unread_only?: boolean; limit?: number; offset?: number }) {
    const query = new URLSearchParams(params as any).toString()
    return this.get(`/api/notifications${query ? '?' + query : ''}`)
  }

  async getUnreadCount() {
    return this.get('/api/notifications/unread-count')
  }

  async markNotificationAsRead(notificationId: string) {
    return this.patch(`/api/notifications/${notificationId}/read`, {})
  }

  async markAllNotificationsAsRead() {
    return this.post('/api/notifications/mark-all-read')
  }

  async getNotificationSettings() {
    return this.get('/api/notifications/settings')
  }

  async updateNotificationSettings(data: any) {
    return this.patch('/api/notifications/settings', data)
  }

  // Search endpoints
  async searchProjects(query: string, limit?: number) {
    const params = new URLSearchParams({ q: query })
    if (limit) params.append('limit', limit.toString())
    return this.get(`/api/search/projects?${params.toString()}`)
  }

  async searchItems(query: string, limit?: number) {
    const params = new URLSearchParams({ q: query })
    if (limit) params.append('limit', limit.toString())
    return this.get(`/api/search/items?${params.toString()}`)
  }

  async searchEstimates(query: string, limit?: number) {
    const params = new URLSearchParams({ q: query })
    if (limit) params.append('limit', limit.toString())
    return this.get(`/api/search/estimates?${params.toString()}`)
  }

  async globalSearch(query: string) {
    const params = new URLSearchParams({ q: query })
    return this.get(`/api/search?${params.toString()}`)
  }

  // File deletion endpoints
  async deleteItemPhoto(itemId: string, photoType: 'primary' | 'secondary') {
    const params = new URLSearchParams({ photo_type: photoType })
    return this.delete(`/api/items/${itemId}/delete-photo?${params.toString()}`)
  }

  async deleteItemDrawing(itemId: string, drawingType: '2d' | '3d') {
    const params = new URLSearchParams({ drawing_type: drawingType })
    return this.delete(`/api/items/${itemId}/delete-drawing?${params.toString()}`)
  }

  // Claim endpoints
  async getClaims(params?: { project_id?: string; status?: string }) {
    const query = new URLSearchParams(params as any).toString()
    return this.get(`/api/claims${query ? '?' + query : ''}`)
  }

  async getClaim(id: string) {
    return this.get(`/api/claims/${id}`)
  }

  async createClaim(data: any) {
    return this.post('/api/claims', data)
  }

  async updateClaim(id: string, data: any) {
    return this.patch(`/api/claims/${id}`, data)
  }

  async getClaimComments(claimId: string) {
    return this.get(`/api/claims/${claimId}/comments`)
  }

  async createClaimComment(claimId: string, data: any) {
    return this.post(`/api/claims/${claimId}/comments`, data)
  }

  async getClaimActions(claimId: string) {
    return this.get(`/api/claims/${claimId}/actions`)
  }

  async createClaimAction(claimId: string, data: any) {
    return this.post(`/api/claims/${claimId}/actions`, data)
  }

  async updateClaimAction(claimId: string, actionId: string, data: any) {
    return this.patch(`/api/claims/${claimId}/actions/${actionId}`, data)
  }

  async getClaimFiles(claimId: string) {
    return this.get(`/api/claims/${claimId}/files`)
  }

  async uploadClaimFile(claimId: string, file: File, description?: string) {
    const formData = new FormData()
    formData.append('file', file)
    if (description) {
      formData.append('description', description)
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/claims/${claimId}/upload`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'File upload failed')
    }

    return response.json()
  }

  async deleteClaimFile(claimId: string, fileId: string) {
    return this.delete(`/api/claims/${claimId}/files/${fileId}`)
  }

  // PDF Download endpoints
  async downloadEstimatePDF(estimateId: string) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/estimates/${estimateId}/pdf`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'PDF download failed')
    }

    return response.blob()
  }

  async downloadContractPDF(contractId: string) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/contracts/${contractId}/pdf`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'PDF download failed')
    }

    return response.blob()
  }

  async downloadInvoicePDF(paymentId: string) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${this.baseUrl}/api/payments/${paymentId}/pdf`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'PDF download failed')
    }

    return response.blob()
  }

  // Charts API
  async getMonthlyRevenue(months: number = 12) {
    return this.get(`/api/dashboard/charts/monthly-revenue?months=${months}`)
  }

  async getProjectStatusDistribution() {
    return this.get('/api/dashboard/charts/project-status-distribution')
  }

  async getSupplierPerformance(limit: number = 10) {
    return this.get(`/api/dashboard/charts/supplier-performance?limit=${limit}`)
  }

  // Search API
  async globalSearch(query: string) {
    return this.get(`/api/search?q=${encodeURIComponent(query)}`)
  }

  async searchProjects(query: string, limit: number = 20) {
    return this.get(`/api/search/projects?q=${encodeURIComponent(query)}&limit=${limit}`)
  }

  async searchItems(query: string, limit: number = 20) {
    return this.get(`/api/search/items?q=${encodeURIComponent(query)}&limit=${limit}`)
  }

  async searchEstimates(query: string, limit: number = 20) {
    return this.get(`/api/search/estimates?q=${encodeURIComponent(query)}&limit=${limit}`)
  }

  async searchContracts(query: string, limit: number = 20) {
    return this.get(`/api/search/contracts?q=${encodeURIComponent(query)}&limit=${limit}`)
  }

  async searchClaims(query: string, limit: number = 20) {
    return this.get(`/api/search/claims?q=${encodeURIComponent(query)}&limit=${limit}`)
  }
}

export const api = new ApiClient()
