'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'
import FileUpload from '@/components/FileUpload'

interface Item {
  id: string
  item_number: string
  item_name: string
  part_number?: string
  has_specification: boolean
}

interface Specification {
  id: string
  item_id: string
  // 제품 정보
  product_number?: string
  product_name?: string
  // 기본 정보
  material?: string
  thickness?: string
  length?: string
  width?: string
  unit_weight?: string
  cvt?: string
  // 보증/생산
  warranty_shot?: string
  warranty_shot2?: string
  continuous_production_qty?: string
  continuous_production_qty2?: string
  // 재료/중량
  material_width?: string
  gravity?: string
  net_weight?: string
  // 금형 제작
  mold_cavity_product?: string
  mold_core_product?: string
  mold_material?: string
  mold_size?: string
  mold_weight?: string
  mold_type?: string
  // 공정 세부
  programming?: string
  transport?: string
  robot?: string
  assembly?: string
  inspection?: string
  packaging?: string
  process_names?: string[]
  process_specs?: string[]
  process_count?: number
  // 품질
  tolerance?: string
  surface_treatment?: string
  heat_treatment?: string
  hardness?: string
  // 생산
  cycle_time?: string
  cavity_count?: number
  runner_type?: string
  gate_type?: string
  cooling_time?: string
  // 설비
  press_tonnage?: string
  injection_machine?: string
  welding_spec?: string
  // 비용/일정
  unit_price?: number
  mold_cost?: number
  lead_time?: string
  mold_lead_time?: string
  // 구조 필드
  struc1?: string
  struc2?: string
  struc3?: string
  struc4?: string
  struc5?: string
  struc6?: string
  struc7?: string
  struc8?: string
  struc9?: string
  struc10?: string
  struc11?: string
  struc12?: string
  struc13?: string
  struc14?: string
  struc15?: string
  struc16?: string
  struc17?: string
  struc18?: string
  struc19?: string
  struc20?: string
  struc21?: string
  struc22?: string
  struc23?: string
  struc24?: string
  struc25?: string
  struc26?: string
  struc27?: string
  // 서술 필드
  des1?: string
  des2?: string
  des3?: string
  des4?: string
  des5?: string
  des6?: string
  des7?: string
  des8?: string
  // 기타
  notes?: string
  images?: string[]
  drawings?: string[]
  version: number
}

interface SupplierSpecification {
  id: string
  item_id: string
  supplier_id: string
  thickness?: string
  length?: string
  width?: string
  unit_weight?: string
  cvt?: string
  process_names?: string[]
  process_specs?: string[]
  price?: number
}

export default function SpecificationsTab({ projectId }: { projectId: string }) {
  const [items, setItems] = useState<Item[]>([])
  const [selectedItemId, setSelectedItemId] = useState<string>('')
  const [specification, setSpecification] = useState<Specification | null>(null)
  const [supplierSpecs, setSupplierSpecs] = useState<SupplierSpecification[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<string>('basic')

  // 초기화
  useEffect(() => {
    loadItems()
    loadCurrentUser()
  }, [projectId])

  // 아이템 선택 시 시방서 로드
  useEffect(() => {
    if (selectedItemId) {
      loadSpecification(selectedItemId)
      loadSupplierSpecifications(selectedItemId)
    }
  }, [selectedItemId])

  const loadCurrentUser = async () => {
    try {
      const user = await api.getCurrentUser()
      setCurrentUser(user)
    } catch (err) {
      console.error('Failed to load user:', err)
    }
  }

  const loadItems = async () => {
    try {
      setLoading(true)
      const data = await api.getProjectItems(projectId)
      setItems(data)
      if (data.length > 0 && !selectedItemId) {
        setSelectedItemId(data[0].id)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const loadSpecification = async (itemId: string) => {
    try {
      // 선택된 아이템의 has_specification 확인
      const selectedItem = items.find(item => item.id === itemId)
      if (!selectedItem?.has_specification) {
        setSpecification(null)
        return
      }

      const spec = await api.getSpecificationByItem(itemId)
      setSpecification(spec)
    } catch (err) {
      setSpecification(null)
    }
  }

  const loadSupplierSpecifications = async (itemId: string) => {
    try {
      const specs = await api.getSupplierSpecificationsByItem(itemId)
      setSupplierSpecs(specs)
    } catch (err) {
      setSupplierSpecs([])
    }
  }

  const handleCreateSpecification = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedItemId) return

    const formData = new FormData(e.currentTarget)

    // 구조 필드 수집
    const strucFields: any = {}
    for (let i = 1; i <= 27; i++) {
      const value = formData.get(`struc${i}`) as string
      if (value) strucFields[`struc${i}`] = value
    }

    // 서술 필드 수집
    const desFields: any = {}
    for (let i = 1; i <= 8; i++) {
      const value = formData.get(`des${i}`) as string
      if (value) desFields[`des${i}`] = value
    }

    const data = {
      item_id: selectedItemId,
      // 기본 정보
      material: formData.get('material') as string,
      thickness: formData.get('thickness') as string,
      length: formData.get('length') as string,
      width: formData.get('width') as string,
      unit_weight: formData.get('unit_weight') as string,
      cvt: formData.get('cvt') as string,
      // 재료/중량
      material_width: formData.get('material_width') as string,
      gravity: formData.get('gravity') as string,
      net_weight: formData.get('net_weight') as string,
      // 금형 제작
      mold_cavity_product: formData.get('mold_cavity_product') as string,
      mold_core_product: formData.get('mold_core_product') as string,
      mold_material: formData.get('mold_material') as string,
      mold_size: formData.get('mold_size') as string,
      mold_weight: formData.get('mold_weight') as string,
      mold_type: formData.get('mold_type') as string,
      // 공정 세부
      programming: formData.get('programming') as string,
      transport: formData.get('transport') as string,
      robot: formData.get('robot') as string,
      assembly: formData.get('assembly') as string,
      inspection: formData.get('inspection') as string,
      packaging: formData.get('packaging') as string,
      process_names: (formData.get('process_names') as string)?.split(',').map(s => s.trim()).filter(Boolean) || [],
      process_specs: (formData.get('process_specs') as string)?.split(',').map(s => s.trim()).filter(Boolean) || [],
      // 품질
      tolerance: formData.get('tolerance') as string,
      surface_treatment: formData.get('surface_treatment') as string,
      heat_treatment: formData.get('heat_treatment') as string,
      hardness: formData.get('hardness') as string,
      // 생산
      cycle_time: formData.get('cycle_time') as string,
      cavity_count: formData.get('cavity_count') ? parseInt(formData.get('cavity_count') as string) : undefined,
      runner_type: formData.get('runner_type') as string,
      gate_type: formData.get('gate_type') as string,
      cooling_time: formData.get('cooling_time') as string,
      // 설비
      press_tonnage: formData.get('press_tonnage') as string,
      injection_machine: formData.get('injection_machine') as string,
      welding_spec: formData.get('welding_spec') as string,
      // 비용/일정
      unit_price: formData.get('unit_price') ? parseFloat(formData.get('unit_price') as string) : undefined,
      mold_cost: formData.get('mold_cost') ? parseFloat(formData.get('mold_cost') as string) : undefined,
      lead_time: formData.get('lead_time') as string,
      mold_lead_time: formData.get('mold_lead_time') as string,
      // 구조/서술 필드
      ...strucFields,
      ...desFields,
      // 기타
      notes: formData.get('notes') as string,
    }

    try {
      setLoading(true)
      await api.createSpecification(data)
      alert('시방서가 생성되었습니다.')
      loadSpecification(selectedItemId)
      loadItems() // has_specification 플래그 업데이트
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSupplierSpec = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedItemId || !currentUser) return

    const formData = new FormData(e.currentTarget)
    const data = {
      item_id: selectedItemId,
      supplier_id: currentUser.id,
      thickness: formData.get('ss_thickness') as string,
      length: formData.get('ss_length') as string,
      width: formData.get('ss_width') as string,
      unit_weight: formData.get('ss_unit_weight') as string,
      cvt: formData.get('ss_cvt') as string,
      process_names: (formData.get('ss_process_names') as string)?.split(',').map(s => s.trim()).filter(Boolean) || [],
      process_specs: (formData.get('ss_process_specs') as string)?.split(',').map(s => s.trim()).filter(Boolean) || [],
      price: parseFloat(formData.get('ss_price') as string) || 0,
    }

    try {
      setLoading(true)
      await api.createSupplierSpecification(data)
      alert('공급사 시방서가 생성되었습니다.')
      loadSupplierSpecifications(selectedItemId)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleMergeSpecifications = async (supplierSpecId: string) => {
    if (!confirm('공급사 시방서를 닷코 시방서로 병합하시겠습니까?')) return

    try {
      setLoading(true)
      const result = await api.mergeSpecifications(supplierSpecId)
      alert(`병합 완료: ${result.merged_fields?.join(', ')} 필드가 업데이트되었습니다.`)
      loadSpecification(selectedItemId)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleUploadSpecificationImages = async (specId: string, files: File | File[]) => {
    try {
      const fileArray = Array.isArray(files) ? files : [files]
      await api.uploadSpecificationImages(specId, fileArray)
      alert('이미지가 업로드되었습니다.')
      loadSpecification(selectedItemId)
    } catch (err: any) {
      throw new Error(err.message || '이미지 업로드에 실패했습니다.')
    }
  }

  const selectedItem = items.find(item => item.id === selectedItemId)
  const isAdmin = currentUser?.role === 'admin'
  const isSupplier = currentUser?.role === 'supplier'

  if (loading && items.length === 0) {
    return <div className="p-4">로딩 중...</div>
  }

  if (items.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        아이템이 없습니다. 먼저 아이템을 추가해주세요.
      </div>
    )
  }

  return (
    <div className="p-6">
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* 아이템 선택 */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          아이템 선택
        </label>
        <select
          value={selectedItemId}
          onChange={(e) => setSelectedItemId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md"
        >
          {items.map(item => (
            <option key={item.id} value={item.id}>
              {item.item_number} - {item.item_name}
              {item.has_specification && ' ✓ (시방서 있음)'}
            </option>
          ))}
        </select>
      </div>

      {/* 닷코 시방서 섹션 (관리자만) */}
      {isAdmin && selectedItem && (
        <div className="mb-8 border border-gray-300 rounded-lg p-6 bg-white">
          <h3 className="text-xl font-bold mb-4 text-blue-900">닷코 시방서</h3>

          {specification ? (
            <div className="space-y-4">
              {/* 조회용 탭 네비게이션 */}
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                  <button
                    type="button"
                    onClick={() => setActiveTab('basic')}
                    className={`${
                      activeTab === 'basic'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    기본 정보
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('material')}
                    className={`${
                      activeTab === 'material'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    재료/금형
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('process')}
                    className={`${
                      activeTab === 'process'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    공정 정보
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('quality')}
                    className={`${
                      activeTab === 'quality'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    품질/생산
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('structure')}
                    className={`${
                      activeTab === 'structure'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    구조 정보
                  </button>
                </nav>
              </div>

              {/* 기본 정보 탭 */}
              {activeTab === 'basic' && (
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div><strong>제품번호:</strong> {specification.product_number || '-'}</div>
                  <div><strong>제품명:</strong> {specification.product_name || '-'}</div>
                  <div><strong>재료재질:</strong> {specification.material || '-'}</div>
                  <div><strong>소재두께:</strong> {specification.thickness || '-'}</div>
                  <div><strong>장변(mm):</strong> {specification.length || '-'}</div>
                  <div><strong>단변(mm):</strong> {specification.width || '-'}</div>
                  <div><strong>EA중량:</strong> {specification.unit_weight || '-'}</div>
                  <div><strong>CVT:</strong> {specification.cvt || '-'}</div>
                  <div><strong>보증 SHOT:</strong> {specification.warranty_shot || '-'}</div>
                  <div><strong>보증 SHOT 2:</strong> {specification.warranty_shot2 || '-'}</div>
                  <div><strong>연속 생산 가능수량:</strong> {specification.continuous_production_qty || '-'}</div>
                  <div><strong>연속 생산 가능수량 2:</strong> {specification.continuous_production_qty2 || '-'}</div>
                  <div><strong>공정 개수:</strong> {specification.process_count || 0}</div>
                  <div><strong>버전:</strong> {specification.version}</div>
                </div>
              )}

              {/* 재료/금형 탭 */}
              {activeTab === 'material' && (
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div><strong>소재폭:</strong> {specification.material_width || '-'}</div>
                  <div><strong>비중:</strong> {specification.gravity || '-'}</div>
                  <div><strong>Net중량:</strong> {specification.net_weight || '-'}</div>
                  <div><strong>금형 Cavity 제품:</strong> {specification.mold_cavity_product || '-'}</div>
                  <div><strong>금형 Core 제품:</strong> {specification.mold_core_product || '-'}</div>
                  <div><strong>금형 재질:</strong> {specification.mold_material || '-'}</div>
                  <div><strong>금형 크기:</strong> {specification.mold_size || '-'}</div>
                  <div><strong>금형 중량:</strong> {specification.mold_weight || '-'}</div>
                  <div><strong>금형 타입:</strong> {specification.mold_type || '-'}</div>
                  <div><strong>금형 비용:</strong> {specification.mold_cost ? `₩${specification.mold_cost.toLocaleString()}` : '-'}</div>
                  <div><strong>리드타임:</strong> {specification.lead_time || '-'}</div>
                  <div><strong>금형 제작 기간:</strong> {specification.mold_lead_time || '-'}</div>
                </div>
              )}

              {/* 공정 정보 탭 */}
              {activeTab === 'process' && (
                <div className="space-y-4">
                  {specification.process_names && specification.process_names.length > 0 && (
                    <div>
                      <strong className="block mb-2">공정명:</strong>
                      <ul className="list-disc list-inside ml-4 space-y-1">
                        {specification.process_names.filter(Boolean).map((name, idx) => (
                          <li key={idx}>{name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {specification.process_specs && specification.process_specs.length > 0 && (
                    <div>
                      <strong className="block mb-2">설비사양:</strong>
                      <ul className="list-disc list-inside ml-4 space-y-1">
                        {specification.process_specs.filter(Boolean).map((spec, idx) => (
                          <li key={idx}>{spec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-4 text-sm mt-4">
                    <div><strong>프로그래밍:</strong> {specification.programming || '-'}</div>
                    <div><strong>운반/이송:</strong> {specification.transport || '-'}</div>
                    <div><strong>로봇:</strong> {specification.robot || '-'}</div>
                    <div><strong>조립:</strong> {specification.assembly || '-'}</div>
                    <div><strong>검사:</strong> {specification.inspection || '-'}</div>
                    <div><strong>포장:</strong> {specification.packaging || '-'}</div>
                  </div>
                </div>
              )}

              {/* 품질/생산 탭 */}
              {activeTab === 'quality' && (
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div><strong>공차:</strong> {specification.tolerance || '-'}</div>
                  <div><strong>표면처리:</strong> {specification.surface_treatment || '-'}</div>
                  <div><strong>열처리:</strong> {specification.heat_treatment || '-'}</div>
                  <div><strong>경도:</strong> {specification.hardness || '-'}</div>
                  <div><strong>사이클 타임:</strong> {specification.cycle_time || '-'}</div>
                  <div><strong>캐비티 수:</strong> {specification.cavity_count || '-'}</div>
                  <div><strong>러너 타입:</strong> {specification.runner_type || '-'}</div>
                  <div><strong>게이트 타입:</strong> {specification.gate_type || '-'}</div>
                  <div><strong>냉각시간:</strong> {specification.cooling_time || '-'}</div>
                  <div><strong>프레스 톤수:</strong> {specification.press_tonnage || '-'}</div>
                  <div><strong>사출기:</strong> {specification.injection_machine || '-'}</div>
                  <div><strong>용접 사양:</strong> {specification.welding_spec || '-'}</div>
                  <div><strong>단가:</strong> {specification.unit_price ? `₩${specification.unit_price.toLocaleString()}` : '-'}</div>
                </div>
              )}

              {/* 구조 정보 탭 */}
              {activeTab === 'structure' && (
                <div className="grid grid-cols-4 gap-4 text-sm">
                  {Array.from({ length: 27 }, (_, i) => i + 1).map((num) => {
                    const value = specification[`struc${num}` as keyof Specification] as string
                    return value ? (
                      <div key={num}><strong>구조 {num}:</strong> {value}</div>
                    ) : null
                  })}
                  {!Array.from({ length: 27 }, (_, i) => i + 1).some(num =>
                    specification[`struc${num}` as keyof Specification]
                  ) && (
                    <div className="col-span-4 text-gray-500 text-center py-4">구조 정보가 입력되지 않았습니다.</div>
                  )}
                </div>
              )}

              {specification.notes && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <strong className="block mb-2">기타사항:</strong>
                  <p className="text-gray-700 whitespace-pre-wrap">{specification.notes}</p>
                </div>
              )}

              {/* 이미지 섹션 */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h4 className="text-lg font-semibold mb-4">시방서 이미지 ({specification.images?.length || 0}/8)</h4>

                {/* 업로드된 이미지 미리보기 */}
                {specification.images && specification.images.length > 0 && (
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    {specification.images.map((url, idx) => (
                      <div key={idx} className="border border-gray-300 rounded-lg overflow-hidden">
                        <img
                          src={url}
                          alt={`시방서 이미지 ${idx + 1}`}
                          className="w-full h-32 object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* 이미지 업로드 */}
                {(!specification.images || specification.images.length < 8) && (
                  <FileUpload
                    onUpload={(files) => handleUploadSpecificationImages(specification.id, files as File[])}
                    accept="image/*"
                    maxSize={50}
                    multiple={true}
                    maxFiles={8 - (specification.images?.length || 0)}
                    showPreview={true}
                    label="이미지 추가"
                  />
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateSpecification} className="space-y-4">
              {/* 탭 네비게이션 */}
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                  <button
                    type="button"
                    onClick={() => setActiveTab('basic')}
                    className={`${
                      activeTab === 'basic'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    기본 정보
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('material')}
                    className={`${
                      activeTab === 'material'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    재료/중량
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('structure')}
                    className={`${
                      activeTab === 'structure'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    구조 (27개)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('process')}
                    className={`${
                      activeTab === 'process'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    공정 정보
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('quality')}
                    className={`${
                      activeTab === 'quality'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    품질/생산
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('files')}
                    className={`${
                      activeTab === 'files'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    설명/기타
                  </button>
                </nav>
              </div>

              {/* 기본 정보 탭 */}
              {activeTab === 'basic' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">제품번호</label>
                    <input type="text" name="product_number" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="제품 번호" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">제품명</label>
                    <input type="text" name="product_name" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="제품명" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">재료재질</label>
                    <input type="text" name="material" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="예: STS304" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">소재두께</label>
                    <input type="text" name="thickness" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="예: 1.0t" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">장변(mm)</label>
                    <input type="text" name="length" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="예: 1000" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">단변(mm)</label>
                    <input type="text" name="width" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="예: 500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">EA중량(g)</label>
                    <input type="text" name="unit_weight" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="예: 150" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">CVT</label>
                    <input type="text" name="cvt" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="공정 유형" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">보증 SHOT</label>
                    <input type="text" name="warranty_shot" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="예: 100,000" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">보증 SHOT 2</label>
                    <input type="text" name="warranty_shot2" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">연속 생산 가능수량</label>
                    <input type="text" name="continuous_production_qty" className="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="예: 50,000" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">연속 생산 가능수량 2</label>
                    <input type="text" name="continuous_production_qty2" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
              )}

              {/* 재료/중량 탭 */}
              {activeTab === 'material' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">소재폭</label>
                    <input type="text" name="material_width" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">비중</label>
                    <input type="text" name="gravity" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Net중량</label>
                    <input type="text" name="net_weight" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 Cavity 제품</label>
                    <input type="text" name="mold_cavity_product" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 Core 제품</label>
                    <input type="text" name="mold_core_product" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 재질</label>
                    <input type="text" name="mold_material" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 크기</label>
                    <input type="text" name="mold_size" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 중량</label>
                    <input type="text" name="mold_weight" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 타입</label>
                    <input type="text" name="mold_type" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 비용</label>
                    <input type="number" name="mold_cost" step="0.01" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">리드타임</label>
                    <input type="text" name="lead_time" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">금형 제작 기간</label>
                    <input type="text" name="mold_lead_time" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
              )}

              {/* 구조 정보 탭 (27개) */}
              {activeTab === 'structure' && (
                <div className="grid grid-cols-3 gap-4">
                  {Array.from({ length: 27 }, (_, i) => i + 1).map((num) => (
                    <div key={num}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">구조 {num}</label>
                      <input type="text" name={`struc${num}`} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                  ))}
                </div>
              )}

              {/* 공정 정보 탭 */}
              {activeTab === 'process' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">공정명 (쉼표로 구분)</label>
                    <input
                      type="text"
                      name="process_names"
                      placeholder="예: 블랭킹, 벤딩, 성형"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">설비사양 (쉼표로 구분)</label>
                    <input
                      type="text"
                      name="process_specs"
                      placeholder="예: 150T, 200T, 300T"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">프로그래밍</label>
                      <input type="text" name="programming" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">운반/이송</label>
                      <input type="text" name="transport" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">로봇</label>
                      <input type="text" name="robot" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">조립</label>
                      <input type="text" name="assembly" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">검사</label>
                      <input type="text" name="inspection" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">포장</label>
                      <input type="text" name="packaging" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                  </div>
                </div>
              )}

              {/* 품질/생산 탭 */}
              {activeTab === 'quality' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">공차</label>
                    <input type="text" name="tolerance" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">표면처리</label>
                    <input type="text" name="surface_treatment" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">열처리</label>
                    <input type="text" name="heat_treatment" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">경도</label>
                    <input type="text" name="hardness" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">사이클 타임</label>
                    <input type="text" name="cycle_time" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">캐비티 수</label>
                    <input type="number" name="cavity_count" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">러너 타입</label>
                    <input type="text" name="runner_type" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">게이트 타입</label>
                    <input type="text" name="gate_type" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">냉각시간</label>
                    <input type="text" name="cooling_time" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">프레스 톤수</label>
                    <input type="text" name="press_tonnage" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">사출기</label>
                    <input type="text" name="injection_machine" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">용접 사양</label>
                    <input type="text" name="welding_spec" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">단가</label>
                    <input type="number" name="unit_price" step="0.01" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
              )}

              {/* 설명/기타 탭 */}
              {activeTab === 'files' && (
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">이미지 설명 (8개)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {Array.from({ length: 8 }, (_, i) => i + 1).map((num) => (
                      <div key={num}>
                        <label className="block text-sm font-medium text-gray-700 mb-1">설명 {num}</label>
                        <textarea name={`des${num}`} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">기타사항</label>
                    <textarea name="notes" rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                {loading ? '저장 중...' : '시방서 생성'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* 공급사 시방서 섹션 */}
      <div className="mb-8 border border-gray-300 rounded-lg p-6 bg-white">
        <h3 className="text-xl font-bold mb-4 text-green-900">공급사 시방서</h3>

        {supplierSpecs.length > 0 ? (
          <div className="space-y-4">
            {supplierSpecs.map((spec, index) => (
              <div key={spec.id} className="border border-gray-200 rounded p-4">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-bold text-lg">공급사 시방서 #{index + 1}</h4>
                  {isAdmin && (
                    <button
                      onClick={() => handleMergeSpecifications(spec.id)}
                      disabled={loading || !specification}
                      className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:bg-gray-400"
                    >
                      병합
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><strong>소재두께:</strong> {spec.thickness || '-'}</div>
                  <div><strong>장변:</strong> {spec.length || '-'}</div>
                  <div><strong>단변:</strong> {spec.width || '-'}</div>
                  <div><strong>EA중량:</strong> {spec.unit_weight || '-'}</div>
                  <div><strong>CVT:</strong> {spec.cvt || '-'}</div>
                  <div><strong>견적 금액:</strong> {spec.price ? `₩${spec.price.toLocaleString()}` : '-'}</div>
                </div>
                {spec.process_names && spec.process_names.length > 0 && (
                  <div className="mt-2 text-sm">
                    <strong>공정명:</strong> {spec.process_names.filter(Boolean).join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : isSupplier ? (
          <form onSubmit={handleCreateSupplierSpec} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  소재두께
                </label>
                <input
                  type="text"
                  name="ss_thickness"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  장변(mm)
                </label>
                <input
                  type="text"
                  name="ss_length"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  단변(mm)
                </label>
                <input
                  type="text"
                  name="ss_width"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  EA중량
                </label>
                <input
                  type="text"
                  name="ss_unit_weight"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  CVT
                </label>
                <input
                  type="text"
                  name="ss_cvt"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  견적 금액 (₩)
                </label>
                <input
                  type="number"
                  name="ss_price"
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                공정명 (쉼표로 구분)
              </label>
              <input
                type="text"
                name="ss_process_names"
                placeholder="예: 블랭킹, 벤딩, 성형"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                설비사양 (쉼표로 구분)
              </label>
              <input
                type="text"
                name="ss_process_specs"
                placeholder="예: 150T, 200T, 300T"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              {loading ? '저장 중...' : '공급사 시방서 제출'}
            </button>
          </form>
        ) : (
          <p className="text-gray-500">공급사 시방서가 없습니다.</p>
        )}
      </div>
    </div>
  )
}
