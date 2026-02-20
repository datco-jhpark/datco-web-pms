'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'
import FileUpload from '@/components/FileUpload'
import FilePreviewModal from '@/components/FilePreviewModal'

interface Item {
  id: string
  item_number: string
  item_name: string | null
  part_number: string | null
  item_category: string | null
  quantity: number
  unit: string | null
  has_sample: boolean
  status: string | null
  photo_url: string | null
  created_at: string
}

interface ItemsTabProps {
  projectId: string
}

export default function ItemsTab({ projectId }: ItemsTabProps) {
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    item_name: '',
    part_number: '',
    item_category: '',
    quantity: 1,
    unit: '',
    notes: '',
  })

  // 공급사 관련 상태
  const [itemSuppliers, setItemSuppliers] = useState<any>({})
  const [availableSuppliers, setAvailableSuppliers] = useState<any[]>([])
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('')
  const [currentUser, setCurrentUser] = useState<any>(null)

  // 수정 관련 상태
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editFormData, setEditFormData] = useState<any>({})

  // 파일 미리보기 모달 상태
  const [previewModal, setPreviewModal] = useState<{
    isOpen: boolean
    fileUrl: string
    fileName: string
    fileType?: string
  }>({
    isOpen: false,
    fileUrl: '',
    fileName: '',
    fileType: ''
  })

  useEffect(() => {
    loadItems()
  }, [projectId])

  const loadItems = async () => {
    try {
      setLoading(true)
      const data = await api.getProjectItems(projectId)
      setItems(data)
    } catch (err) {
      console.error('Failed to load items:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleImageClick = (imageUrl: string, fileName: string) => {
    setPreviewModal({
      isOpen: true,
      fileUrl: imageUrl,
      fileName: fileName,
      fileType: 'image/jpeg'
    })
  }

  const closePreviewModal = () => {
    setPreviewModal({
      isOpen: false,
      fileUrl: '',
      fileName: '',
      fileType: ''
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      await api.createItem(projectId, formData)
      setShowAddForm(false)
      setFormData({
        item_name: '',
        part_number: '',
        item_category: '',
        quantity: 1,
        unit: '',
        notes: '',
      })
      loadItems()
    } catch (err: any) {
      alert(err.message || '아이템 생성에 실패했습니다.')
    }
  }

  const handleDelete = async (itemId: string) => {
    if (!confirm('정말 이 아이템을 삭제하시겠습니까?')) {
      return
    }

    try {
      await api.deleteItem(itemId)
      loadItems()
    } catch (err: any) {
      alert(err.message || '삭제에 실패했습니다.')
    }
  }

  const handleUploadPhoto = async (itemId: string, file: File, photoType: 'primary' | 'secondary') => {
    try {
      await api.uploadItemPhoto(itemId, file, photoType)
      loadItems()
    } catch (err: any) {
      throw new Error(err.message || '사진 업로드에 실패했습니다.')
    }
  }

  const handleUploadDrawing = async (itemId: string, file: File, drawingType: '2d' | '3d') => {
    try {
      await api.uploadItemDrawing(itemId, file, drawingType)
      loadItems()
    } catch (err: any) {
      throw new Error(err.message || '도면 업로드에 실패했습니다.')
    }
  }

  // 공급사 관련 함수
  useEffect(() => {
    loadCurrentUser()
  }, [])

  const loadCurrentUser = async () => {
    try {
      const user = await api.getCurrentUser()
      setCurrentUser(user)
      // admin 사용자만 공급사 목록 로드
      if (user.role === 'admin') {
        loadAvailableSuppliers()
      }
    } catch (err) {
      console.error('Failed to load user:', err)
    }
  }

  const loadAvailableSuppliers = async () => {
    try {
      const suppliers = await api.getAvailableSuppliers()
      setAvailableSuppliers(suppliers)
    } catch (err) {
      console.error('Failed to load suppliers:', err)
    }
  }

  const loadItemSuppliers = async (itemId: string) => {
    try {
      const suppliers = await api.getItemSuppliers(itemId)
      setItemSuppliers((prev: any) => ({
        ...prev,
        [itemId]: suppliers
      }))
    } catch (err) {
      console.error('Failed to load item suppliers:', err)
    }
  }

  const handleInviteSupplier = async (itemId: string) => {
    if (!selectedSupplierId) {
      alert('공급사를 선택해주세요.')
      return
    }

    try {
      await api.inviteSupplier(itemId, selectedSupplierId)
      alert('공급사 초대에 성공했습니다.')
      setSelectedSupplierId('')
      loadItemSuppliers(itemId)
    } catch (err: any) {
      alert(err.message || '공급사 초대에 실패했습니다.')
    }
  }

  const handleRemoveSupplier = async (itemId: string, supplierId: string) => {
    if (!confirm('이 공급사를 제거하시겠습니까?')) {
      return
    }

    try {
      await api.removeSupplier(itemId, supplierId)
      alert('공급사가 제거되었습니다.')
      loadItemSuppliers(itemId)
    } catch (err: any) {
      alert(err.message || '공급사 제거에 실패했습니다.')
    }
  }

  const toggleExpand = (itemId: string) => {
    const newExpandedId = expandedItemId === itemId ? null : itemId
    setExpandedItemId(newExpandedId)

    // 아이템을 펼칠 때 공급사 목록 로드
    if (newExpandedId) {
      loadItemSuppliers(newExpandedId)
    }
  }

  // 아이템 수정 관련 함수
  const handleStartEdit = (item: Item) => {
    setEditingItemId(item.id)
    setEditFormData({
      item_name: item.item_name || '',
      part_number: item.part_number || '',
      item_category: item.item_category || '',
      quantity: item.quantity,
      unit: item.unit || '',
      notes: '',
    })
  }

  const handleCancelEdit = () => {
    setEditingItemId(null)
    setEditFormData({})
  }

  const handleUpdateItem = async (itemId: string) => {
    try {
      await api.updateItem(itemId, editFormData)
      alert('아이템이 수정되었습니다.')
      setEditingItemId(null)
      setEditFormData({})
      loadItems()
    } catch (err: any) {
      alert(err.message || '수정에 실패했습니다.')
    }
  }

  const handleEditFieldChange = (field: string, value: any) => {
    setEditFormData((prev: any) => ({
      ...prev,
      [field]: value
    }))
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
        로딩 중...
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', margin: 0 }}>
          아이템 목록 ({items.length})
        </h3>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          style={{
            padding: '10px 20px',
            background: '#0c4a6e',
            color: '#fff',
            borderRadius: '6px',
            border: 'none',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
          onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
          onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
        >
          {showAddForm ? '취소' : '+ 아이템 추가'}
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div style={{
          background: '#f9fafb',
          padding: '24px',
          borderRadius: '8px',
          marginBottom: '24px',
          border: '1px solid #e5e7eb'
        }}>
          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: '#1f2937' }}>
            새 아이템 추가
          </h4>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                  품명 *
                </label>
                <input
                  type="text"
                  required
                  value={formData.item_name}
                  onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                  품번
                </label>
                <input
                  type="text"
                  value={formData.part_number}
                  onChange={(e) => setFormData({ ...formData, part_number: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                  분류
                </label>
                <input
                  type="text"
                  value={formData.item_category}
                  onChange={(e) => setFormData({ ...formData, item_category: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                    수량
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      fontSize: '14px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                    단위
                  </label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="개"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      fontSize: '14px'
                    }}
                  />
                </div>
              </div>
            </div>
            <div style={{ marginTop: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                비고
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontFamily: 'inherit',
                  resize: 'vertical'
                }}
              />
            </div>
            <div style={{ marginTop: '16px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                style={{
                  padding: '10px 20px',
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                취소
              </button>
              <button
                type="submit"
                style={{
                  padding: '10px 24px',
                  background: '#0c4a6e',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                추가
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Items List */}
      {items.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          color: '#9ca3af',
          background: '#f9fafb',
          borderRadius: '8px',
          border: '1px dashed #e5e7eb'
        }}>
          <p style={{ fontSize: '16px', marginBottom: '8px' }}>등록된 아이템이 없습니다.</p>
          <p style={{ fontSize: '14px' }}>상단의 &quot;아이템 추가&quot; 버튼을 클릭하여 아이템을 추가하세요.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {items.map((item) => (
            <div key={item.id}>
              <div
                style={{
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  display: 'grid',
                  gridTemplateColumns: '80px 1fr auto',
                  gap: '20px',
                  alignItems: 'start'
                }}
              >
              {/* Image */}
              <div
                style={{
                  width: '80px',
                  height: '80px',
                  background: '#f9fafb',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid #e5e7eb',
                  overflow: 'hidden',
                  cursor: item.photo_url ? 'pointer' : 'default'
                }}
                onClick={() => item.photo_url && handleImageClick(item.photo_url, item.item_name || 'Item Image')}
              >
                {item.photo_url ? (
                  <img
                    src={item.photo_url}
                    alt={item.item_name || ''}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transition: 'transform 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  />
                ) : (
                  <span style={{ fontSize: '12px', color: '#9ca3af' }}>No Image</span>
                )}
              </div>

              {/* Info */}
              <div style={{ flex: 1 }}>
                {editingItemId === item.id ? (
                  /* 수정 모드 */
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                        아이템명
                      </label>
                      <input
                        type="text"
                        value={editFormData.item_name || ''}
                        onChange={(e) => handleEditFieldChange('item_name', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '14px'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                        품번
                      </label>
                      <input
                        type="text"
                        value={editFormData.part_number || ''}
                        onChange={(e) => handleEditFieldChange('part_number', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '14px'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                        분류
                      </label>
                      <input
                        type="text"
                        value={editFormData.item_category || ''}
                        onChange={(e) => handleEditFieldChange('item_category', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '14px'
                        }}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                          수량
                        </label>
                        <input
                          type="number"
                          value={editFormData.quantity || 1}
                          onChange={(e) => handleEditFieldChange('quantity', parseInt(e.target.value))}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            border: '1px solid #d1d5db',
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                          단위
                        </label>
                        <input
                          type="text"
                          value={editFormData.unit || ''}
                          onChange={(e) => handleEditFieldChange('unit', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            border: '1px solid #d1d5db',
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  /* 일반 모드 */
                  <>
                    <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                      {item.item_name || '(이름 없음)'}
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', fontSize: '14px' }}>
                      <div>
                        <span style={{ color: '#64748b' }}>아이템 번호:</span>{' '}
                        <span style={{ color: '#1f2937', fontWeight: '500' }}>{item.item_number}</span>
                      </div>
                      {item.part_number && (
                        <div>
                          <span style={{ color: '#64748b' }}>품번:</span>{' '}
                          <span style={{ color: '#1f2937', fontWeight: '500' }}>{item.part_number}</span>
                        </div>
                      )}
                      {item.item_category && (
                        <div>
                          <span style={{ color: '#64748b' }}>분류:</span>{' '}
                          <span style={{ color: '#1f2937', fontWeight: '500' }}>{item.item_category}</span>
                        </div>
                      )}
                      <div>
                        <span style={{ color: '#64748b' }}>수량:</span>{' '}
                        <span style={{ color: '#1f2937', fontWeight: '500' }}>
                          {item.quantity} {item.unit || '개'}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                {editingItemId === item.id ? (
                  /* 수정 모드 버튼 */
                  <>
                    <button
                      onClick={() => handleUpdateItem(item.id)}
                      style={{
                        padding: '8px 16px',
                        background: '#10b981',
                        border: 'none',
                        borderRadius: '6px',
                        color: 'white',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#059669'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#10b981'}
                    >
                      저장
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      style={{
                        padding: '8px 16px',
                        background: '#fff',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        color: '#6b7280',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#f3f4f6'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      취소
                    </button>
                  </>
                ) : (
                  /* 일반 모드 버튼 */
                  <>
                    <button
                      onClick={() => handleStartEdit(item)}
                      style={{
                        padding: '8px 16px',
                        background: '#fff',
                        border: '1px solid #fbbf24',
                        borderRadius: '6px',
                        color: '#f59e0b',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#fffbeb'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      수정
                    </button>
                    <button
                      onClick={() => toggleExpand(item.id)}
                      style={{
                        padding: '8px 16px',
                        background: expandedItemId === item.id ? '#dbeafe' : '#fff',
                        border: '1px solid #93c5fd',
                        borderRadius: '6px',
                        color: '#1d4ed8',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#dbeafe'}
                      onMouseOut={(e) => e.currentTarget.style.background = expandedItemId === item.id ? '#dbeafe' : '#fff'}
                    >
                      파일 관리
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      style={{
                        padding: '8px 16px',
                        background: '#fff',
                        border: '1px solid #fecaca',
                        borderRadius: '6px',
                        color: '#dc2626',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#fef2f2'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#fff'}
                    >
                      삭제
                    </button>
                  </>
                )}
              </div>
              </div>

              {/* Expandable File Upload Section */}
              {expandedItemId === item.id && (
              <div style={{
                gridColumn: '1 / -1',
                borderTop: '1px solid #e5e7eb',
                paddingTop: '20px',
                marginTop: '12px'
              }}>
                <h5 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '16px', color: '#1f2937' }}>
                  파일 업로드
                </h5>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
                  {/* 메인 사진 */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                      메인 사진
                    </label>
                    <FileUpload
                      onUpload={(file) => handleUploadPhoto(item.id, file as File, 'primary')}
                      accept="image/*"
                      maxSize={50}
                      multiple={false}
                      showPreview={true}
                      label="사진 선택"
                    />
                  </div>

                  {/* 서브 사진 */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                      서브 사진
                    </label>
                    <FileUpload
                      onUpload={(file) => handleUploadPhoto(item.id, file as File, 'secondary')}
                      accept="image/*"
                      maxSize={50}
                      multiple={false}
                      showPreview={true}
                      label="사진 선택"
                    />
                  </div>

                  {/* 2D 도면 */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                      2D 도면 (PDF)
                    </label>
                    <FileUpload
                      onUpload={(file) => handleUploadDrawing(item.id, file as File, '2d')}
                      accept=".pdf"
                      maxSize={50}
                      multiple={false}
                      showPreview={false}
                      label="PDF 선택"
                    />
                  </div>

                  {/* 3D 모델 */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                      3D 모델 (STL, STEP, OBJ)
                    </label>
                    <FileUpload
                      onUpload={(file) => handleUploadDrawing(item.id, file as File, '3d')}
                      accept=".stl,.step,.stp,.obj,.catpart"
                      maxSize={50}
                      multiple={false}
                      showPreview={false}
                      label="3D 파일 선택"
                    />
                  </div>
                </div>

                {/* 공급사 관리 섹션 (관리자만) */}
                {currentUser?.role === 'admin' && (
                  <div style={{
                    borderTop: '1px solid #e5e7eb',
                    paddingTop: '20px',
                    marginTop: '20px'
                  }}>
                    <h5 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '16px', color: '#1f2937' }}>
                      공급사 관리
                    </h5>

                    {/* 공급사 초대 */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                        공급사 초대
                      </label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <select
                          value={selectedSupplierId}
                          onChange={(e) => setSelectedSupplierId(e.target.value)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            fontSize: '13px'
                          }}
                        >
                          <option value="">공급사 선택...</option>
                          {availableSuppliers.map((supplier) => (
                            <option key={supplier.id} value={supplier.id}>
                              {supplier.company_name} ({supplier.email})
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleInviteSupplier(item.id)}
                          disabled={!selectedSupplierId}
                          style={{
                            padding: '8px 16px',
                            background: selectedSupplierId ? '#3b82f6' : '#d1d5db',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '500',
                            cursor: selectedSupplierId ? 'pointer' : 'not-allowed'
                          }}
                        >
                          초대
                        </button>
                      </div>
                    </div>

                    {/* 연결된 공급사 목록 */}
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                        연결된 공급사 ({itemSuppliers[item.id]?.length || 0}명)
                      </label>
                      {itemSuppliers[item.id] && itemSuppliers[item.id].length > 0 ? (
                        <div style={{ display: 'grid', gap: '8px' }}>
                          {itemSuppliers[item.id].map((is: any) => (
                            <div
                              key={is.id}
                              style={{
                                padding: '12px',
                                background: '#f9fafb',
                                border: '1px solid #e5e7eb',
                                borderRadius: '6px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                                  {is.supplier.company_name}
                                </div>
                                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                  {is.supplier.email}
                                </div>
                                <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
                                  상태: {is.status === 'invited' ? '초대됨' : is.status === 'accepted' ? '수락' : '거절'}
                                  {' • '}
                                  초대일: {new Date(is.invited_at).toLocaleDateString()}
                                </div>
                              </div>
                              <button
                                onClick={() => handleRemoveSupplier(item.id, is.supplier_id)}
                                style={{
                                  padding: '6px 12px',
                                  background: '#ef4444',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '4px',
                                  fontSize: '12px',
                                  cursor: 'pointer'
                                }}
                              >
                                제거
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{
                          padding: '20px',
                          textAlign: 'center',
                          color: '#9ca3af',
                          fontSize: '13px',
                          background: '#f9fafb',
                          borderRadius: '6px'
                        }}>
                          연결된 공급사가 없습니다. 위에서 공급사를 초대해보세요.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* File Preview Modal */}
      <FilePreviewModal
        isOpen={previewModal.isOpen}
        onClose={closePreviewModal}
        fileUrl={previewModal.fileUrl}
        fileName={previewModal.fileName}
        fileType={previewModal.fileType}
      />
    </div>
  )
}
