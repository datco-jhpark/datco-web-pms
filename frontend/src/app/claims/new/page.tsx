'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

interface Project {
  id: string
  project_number: string
  title: string
}

interface Item {
  id: string
  item_number: string
  item_name: string
}

interface Contract {
  id: string
  contract_number: string
}

export default function NewClaimPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])

  const [formData, setFormData] = useState({
    project_id: '',
    item_id: '',
    contract_id: '',
    type: 'quality',
    priority: 'medium',
    title: '',
    description: '',
    occurrence_date: ''
  })

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    loadProjects()
  }, [router])

  const loadProjects = async () => {
    try {
      const data = await api.getProjects()
      setProjects(data || [])
    } catch (error) {
      console.error('Failed to load projects:', error)
    }
  }

  const loadProjectItems = async (projectId: string) => {
    try {
      const data = await api.getProjectItems(projectId)
      setItems(data || [])
    } catch (error) {
      console.error('Failed to load items:', error)
    }
  }

  const loadProjectContracts = async (projectId: string) => {
    try {
      const data = await api.getProjectContracts(projectId)
      setContracts(data || [])
    } catch (error) {
      console.error('Failed to load contracts:', error)
    }
  }

  const handleProjectChange = (projectId: string) => {
    setFormData({ ...formData, project_id: projectId, item_id: '', contract_id: '' })
    if (projectId) {
      loadProjectItems(projectId)
      loadProjectContracts(projectId)
    } else {
      setItems([])
      setContracts([])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.project_id || !formData.title || !formData.description) {
      alert('필수 항목을 입력해주세요')
      return
    }

    try {
      setLoading(true)

      const submitData: any = {
        project_id: formData.project_id,
        type: formData.type,
        priority: formData.priority,
        title: formData.title,
        description: formData.description
      }

      if (formData.item_id) submitData.item_id = formData.item_id
      if (formData.contract_id) submitData.contract_id = formData.contract_id
      if (formData.occurrence_date) submitData.occurrence_date = new Date(formData.occurrence_date).toISOString()

      const claim = await api.createClaim(submitData)

      alert('클레임이 성공적으로 등록되었습니다')
      router.push(`/claims/${claim.id}`)
    } catch (error: any) {
      console.error('Failed to create claim:', error)
      alert(error.message || '클레임 등록에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen" style={{ background: '#fff' }}>
      {/* Header */}
      <header style={{
        background: '#212020',
        borderBottom: '2px solid #3f6ab5',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center gap-2 hover:opacity-80"
            >
              <img src="/images/DATCO.png" alt="DATCO" style={{ height: '35px' }} />
              <div style={{ borderLeft: '2px solid #3f6ab5', height: '25px', margin: '0 4px' }} />
              <span className="text-lg font-bold" style={{ color: '#fff' }}>PMS</span>
            </button>
            <span style={{ color: '#666666', margin: '0 8px' }}>/</span>
            <button
              onClick={() => router.push('/claims')}
              className="text-sm hover:opacity-70"
              style={{ color: '#c7d9ee' }}
            >
              클레임/AS
            </button>
            <span style={{ color: '#666666', margin: '0 8px' }}>/</span>
            <span className="text-sm" style={{ color: '#fff' }}>새 클레임 등록</span>
          </div>
        </div>
      </header>

      {/* Title Section */}
      <div className="title">
        <img src="/img/title-img.png" alt="business segment" />
        <h1 className="board_title">클레임 등록</h1>
      </div>

      {/* Form Container */}
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 16px' }}>
        <form onSubmit={handleSubmit}>
          <div style={{
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '10px',
            padding: '40px',
            boxShadow: '0 2px 20px 0 rgba(2, 6, 23, 0.06)'
          }}>
            {/* 프로젝트 선택 */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                프로젝트 <span style={{ color: '#e21e2b' }}>*</span>
              </label>
              <select
                value={formData.project_id}
                onChange={(e) => handleProjectChange(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                <option value="">프로젝트 선택</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>
                    {project.project_number} - {project.title}
                  </option>
                ))}
              </select>
            </div>

            {/* 아이템 선택 (옵션) */}
            {items.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                  아이템 (선택)
                </label>
                <select
                  value={formData.item_id}
                  onChange={(e) => setFormData({ ...formData, item_id: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                >
                  <option value="">아이템 선택</option>
                  {items.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.item_number} - {item.item_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 계약 선택 (옵션) */}
            {contracts.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                  계약 (선택)
                </label>
                <select
                  value={formData.contract_id}
                  onChange={(e) => setFormData({ ...formData, contract_id: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                >
                  <option value="">계약 선택</option>
                  {contracts.map(contract => (
                    <option key={contract.id} value={contract.id}>
                      {contract.contract_number}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 타입 & 우선순위 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                  유형 <span style={{ color: '#e21e2b' }}>*</span>
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                >
                  <option value="quality">품질 문제</option>
                  <option value="delivery">납기 문제</option>
                  <option value="specification">사양 불일치</option>
                  <option value="damage">파손/손상</option>
                  <option value="other">기타</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                  우선순위 <span style={{ color: '#e21e2b' }}>*</span>
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                >
                  <option value="low">낮음</option>
                  <option value="medium">보통</option>
                  <option value="high">높음</option>
                  <option value="urgent">긴급</option>
                </select>
              </div>
            </div>

            {/* 발생일 */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                발생일 (선택)
              </label>
              <input
                type="date"
                value={formData.occurrence_date}
                onChange={(e) => setFormData({ ...formData, occurrence_date: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            {/* 제목 */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                제목 <span style={{ color: '#e21e2b' }}>*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="클레임 제목을 입력하세요"
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            {/* 설명 */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                상세 설명 <span style={{ color: '#e21e2b' }}>*</span>
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="문제 상황을 자세히 설명해주세요"
                required
                rows={6}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px',
                  resize: 'vertical'
                }}
              />
            </div>

            {/* 버튼 */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => router.back()}
                style={{
                  padding: '10px 20px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  background: '#fff',
                  color: '#1f2937'
                }}
              >
                취소
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '10px 20px',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  background: loading ? '#9ca3af' : '#0c4a6e',
                  color: '#fff'
                }}
              >
                {loading ? '등록 중...' : '클레임 등록'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <style jsx>{`
        .title {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 40px;
          padding-top: 80px;
        }
        .title > img {
          width: 40px;
          height: 40px;
          object-fit: cover;
        }
        .board_title {
          font-size: 35px;
          text-align: center;
          font-weight: bold;
        }
      `}</style>
    </div>
  )
}
