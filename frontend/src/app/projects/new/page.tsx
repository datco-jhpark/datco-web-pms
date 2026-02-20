'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

export default function NewProjectPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    expected_completion_date: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      setError('프로젝트명을 입력해주세요.')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const newProject = await api.createProject({
        title: formData.title,
        description: formData.description || undefined,
        expected_completion_date: formData.expected_completion_date || undefined,
      })

      router.push(`/projects/${newProject.id}`)
    } catch (err: any) {
      setError(err.message || '프로젝트 생성에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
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
              onClick={() => router.push('/projects')}
              className="text-sm hover:opacity-70"
              style={{ color: '#c7d9ee' }}
            >
              프로젝트
            </button>
            <span style={{ color: '#666666', margin: '0 8px' }}>/</span>
            <span className="text-sm" style={{ color: '#fff' }}>새 프로젝트</span>
          </div>
        </div>
      </header>

      {/* Title Section */}
      <div className="title">
        <img src="/img/title-img.png" alt="business segment" />
        <h1 className="board_title">견적신청</h1>
      </div>

      {/* Form Container */}
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 16px' }}>
        {/* Error Message */}
        {error && (
          <div style={{
            padding: '16px',
            background: '#ffdddd',
            border: '1px solid #ffaaaa',
            borderRadius: '8px',
            marginBottom: '24px'
          }}>
            <p style={{ color: '#991b1b', margin: 0 }}>{error}</p>
          </div>
        )}

        {/* Form */}
        <div style={{
          background: '#fff',
          border: '1px solid #e5e7eb',
          borderRadius: '10px',
          padding: '40px',
          boxShadow: '0 2px 20px 0 rgba(2, 6, 23, 0.06)'
        }}>
          <form onSubmit={handleSubmit}>
            {/* 프로젝트명 */}
            <div style={{ marginBottom: '32px' }}>
              <label
                htmlFor="title"
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  color: '#1f2937'
                }}
              >
                프로젝트명 <span style={{ color: '#e21e2b' }}>*</span>
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                placeholder="예: 2024 자동차 부품 금형 제작"
                style={{
                  width: '100%',
                  padding: '10px',
                  fontSize: '15px',
                  border: '1px solid #aaaaaa',
                  borderRadius: '4px',
                  outline: 'none',
                  height: '40px'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#3f6ab5'
                  e.target.style.boxShadow = '0 0 5px #9ed4ff'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#aaaaaa'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>

            {/* 프로젝트 설명 */}
            <div style={{ marginBottom: '32px' }}>
              <label
                htmlFor="description"
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  color: '#1f2937'
                }}
              >
                프로젝트 설명
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={5}
                placeholder="프로젝트에 대한 상세 설명을 입력해주세요."
                style={{
                  width: '100%',
                  padding: '10px',
                  fontSize: '15px',
                  border: '1px solid #aaaaaa',
                  borderRadius: '4px',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#3f6ab5'
                  e.target.style.boxShadow = '0 0 5px #9ed4ff'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#aaaaaa'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>

            {/* 완료 예정일 */}
            <div style={{ marginBottom: '40px' }}>
              <label
                htmlFor="expected_completion_date"
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  color: '#1f2937'
                }}
              >
                완료 예정일
              </label>
              <input
                type="date"
                id="expected_completion_date"
                name="expected_completion_date"
                value={formData.expected_completion_date}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '10px',
                  fontSize: '15px',
                  border: '1px solid #aaaaaa',
                  borderRadius: '4px',
                  outline: 'none',
                  height: '40px'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#3f6ab5'
                  e.target.style.boxShadow = '0 0 5px #9ed4ff'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#aaaaaa'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>

            {/* Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => router.push('/projects')}
                disabled={loading}
                style={{
                  padding: '10px 24px',
                  fontSize: '15px',
                  fontWeight: '600',
                  border: '1px solid #aaaaaa',
                  borderRadius: '4px',
                  background: '#fff',
                  color: '#666666',
                  cursor: 'pointer',
                  height: '40px'
                }}
                onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#f9fafb')}
                onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
              >
                취소
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '10px 32px',
                  fontSize: '15px',
                  fontWeight: '600',
                  border: 'none',
                  borderRadius: '4px',
                  background: loading ? '#9ca3af' : '#3f6ab5',
                  color: '#fff',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  height: '40px',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#3558a0')}
                onMouseOut={(e) => !loading && (e.currentTarget.style.background = '#3f6ab5')}
              >
                {loading ? '생성 중...' : '프로젝트 생성'}
              </button>
            </div>
          </form>
        </div>

        {/* Help Text */}
        <div style={{
          marginTop: '24px',
          padding: '16px',
          background: '#f9fafb',
          borderRadius: '8px',
          fontSize: '14px',
          color: '#64748b',
          lineHeight: '1.6'
        }}>
          <p style={{ marginBottom: '8px', fontWeight: '600', color: '#1f2937' }}>안내사항</p>
          <ul style={{ paddingLeft: '20px', margin: 0 }}>
            <li>프로젝트 생성 후 아이템(품목)을 추가하고 시방서를 작성할 수 있습니다.</li>
            <li>완료 예정일은 나중에 수정할 수 있습니다.</li>
            <li>프로젝트 생성 후 공급사에게 견적을 요청할 수 있습니다.</li>
          </ul>
        </div>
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
