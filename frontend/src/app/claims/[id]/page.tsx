'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface Claim {
  id: string;
  claim_number: string;
  title: string;
  description: string;
  type: string;
  priority: string;
  status: string;
  occurrence_date: string | null;
  detected_date: string;
  resolved_at: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
  project: {
    id: string;
    name: string;
    project_number: string;
  };
  item: {
    id: string;
    name: string;
    item_number: string;
  } | null;
  contract: {
    id: string;
    contract_number: string;
  } | null;
  requester: {
    id: string;
    full_name: string;
    email: string;
  };
  supplier: {
    id: string;
    full_name: string;
    email: string;
  } | null;
  assigned_user: {
    id: string;
    full_name: string;
    email: string;
  } | null;
}

interface Comment {
  id: string;
  content: string;
  is_internal: boolean;
  created_at: string;
  author: {
    id: string;
    full_name: string;
    email: string;
  };
}

interface Action {
  id: string;
  action_type: string;
  title: string;
  description: string;
  due_date: string | null;
  completed_at: string | null;
  is_completed: boolean;
  result_notes: string | null;
  created_at: string;
  assigned_user: {
    id: string;
    full_name: string;
    email: string;
  } | null;
  creator: {
    id: string;
    full_name: string;
    email: string;
  };
}

interface ClaimFile {
  id: string;
  filename: string;
  file_url: string;
  file_type: string | null;
  file_size: number | null;
  description: string | null;
  uploaded_at: string;
  uploader: {
    id: string;
    full_name: string;
    email: string;
  };
}

const CLAIM_TYPE_LABELS: Record<string, string> = {
  quality: '품질 문제',
  delivery: '납기 문제',
  specification: '사양 불일치',
  damage: '파손/손상',
  other: '기타',
};

const PRIORITY_LABELS: Record<string, string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
  urgent: '긴급',
};

const PRIORITY_COLORS: Record<string, string> = {
  low: 'bg-gray-100 text-gray-800',
  medium: 'bg-blue-100 text-blue-800',
  high: 'bg-orange-100 text-orange-800',
  urgent: 'bg-red-100 text-red-800',
};

const STATUS_LABELS: Record<string, string> = {
  submitted: '제출됨',
  reviewing: '검토 중',
  action_required: '조치 필요',
  in_progress: '진행 중',
  resolved: '해결됨',
  closed: '완료됨',
  rejected: '거절됨',
};

const STATUS_COLORS: Record<string, string> = {
  submitted: 'bg-blue-100 text-blue-800',
  reviewing: 'bg-yellow-100 text-yellow-800',
  action_required: 'bg-orange-100 text-orange-800',
  in_progress: 'bg-purple-100 text-purple-800',
  resolved: 'bg-green-100 text-green-800',
  closed: 'bg-gray-100 text-gray-800',
  rejected: 'bg-red-100 text-red-800',
};

const ACTION_TYPE_LABELS: Record<string, string> = {
  inspection: '검사',
  repair: '수리',
  replacement: '교체',
  refund: '환불',
  rework: '재작업',
  other: '기타',
};

export default function ClaimDetailPage() {
  const params = useParams();
  const router = useRouter();
  const claimId = params.id as string;

  const [claim, setClaim] = useState<Claim | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [files, setFiles] = useState<ClaimFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 댓글 작성 상태
  const [newComment, setNewComment] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  // 조치사항 작성 상태
  const [showActionForm, setShowActionForm] = useState(false);
  const [newAction, setNewAction] = useState({
    action_type: 'inspection',
    title: '',
    description: '',
    due_date: '',
  });
  const [submittingAction, setSubmittingAction] = useState(false);

  // 파일 업로드 상태
  const [uploadingFile, setUploadingFile] = useState(false);

  // 현재 사용자 정보
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    fetchCurrentUser();
    fetchClaimDetail();
  }, [claimId]);

  const fetchCurrentUser = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data);
      }
    } catch (error) {
      console.error('Failed to fetch current user:', error);
    }
  };

  const fetchClaimDetail = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      // Fetch claim details
      const claimResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!claimResponse.ok) {
        throw new Error('클레임 정보를 불러오는데 실패했습니다.');
      }

      const claimData = await claimResponse.json();
      setClaim(claimData);

      // Fetch comments
      const commentsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/comments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (commentsResponse.ok) {
        const commentsData = await commentsResponse.json();
        setComments(commentsData || []);
      }

      // Fetch actions
      const actionsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/actions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (actionsResponse.ok) {
        const actionsData = await actionsResponse.json();
        setActions(actionsData || []);
      }

      // Fetch files
      const filesResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/files`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (filesResponse.ok) {
        const filesData = await filesResponse.json();
        setFiles(filesData || []);
      }
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setSubmittingComment(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: newComment,
          is_internal: isInternalComment,
        }),
      });

      if (!response.ok) {
        throw new Error('댓글 작성에 실패했습니다.');
      }

      setNewComment('');
      setIsInternalComment(false);
      await fetchClaimDetail();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleAddAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAction.title.trim() || !newAction.description.trim()) {
      alert('제목과 설명을 입력해주세요.');
      return;
    }

    try {
      setSubmittingAction(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/actions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newAction),
      });

      if (!response.ok) {
        throw new Error('조치사항 추가에 실패했습니다.');
      }

      setNewAction({
        action_type: 'inspection',
        title: '',
        description: '',
        due_date: '',
      });
      setShowActionForm(false);
      await fetchClaimDetail();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleCompleteAction = async (actionId: string) => {
    if (!confirm('이 조치사항을 완료 처리하시겠습니까?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/actions/${actionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_completed: true }),
      });

      if (!response.ok) {
        throw new Error('조치사항 완료 처리에 실패했습니다.');
      }

      await fetchClaimDetail();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingFile(true);
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('파일 업로드에 실패했습니다.');
      }

      await fetchClaimDetail();
      e.target.value = '';
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!confirm('이 파일을 삭제하시겠습니까?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}/files/${fileId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('파일 삭제에 실패했습니다.');
      }

      await fetchClaimDetail();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!confirm('클레임 상태를 변경하시겠습니까?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('상태 변경에 실패했습니다.');
      }

      await fetchClaimDetail();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handlePriorityChange = async (newPriority: string) => {
    if (!confirm('우선순위를 변경하시겠습니까?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/claims/${claimId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ priority: newPriority }),
      });

      if (!response.ok) {
        throw new Error('우선순위 변경에 실패했습니다.');
      }

      await fetchClaimDetail();
    } catch (error: any) {
      alert(error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-gray-600">로딩 중...</div>
      </div>
    );
  }

  if (error || !claim) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error || '클레임을 찾을 수 없습니다.'}
        </div>
        <Link href="/claims" className="mt-4 inline-block text-blue-600 hover:underline">
          ← 클레임 목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const canManageClaim = currentUser?.role === 'admin' || currentUser?.id === claim.assigned_user?.id;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* 헤더 */}
      <div className="mb-6">
        <Link href="/claims" className="text-blue-600 hover:underline mb-4 inline-block">
          ← 클레임 목록
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{claim.claim_number}</h1>
            <p className="text-gray-600 mt-1">{claim.title}</p>
          </div>
          <div className="flex gap-2">
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${PRIORITY_COLORS[claim.priority]}`}>
              {PRIORITY_LABELS[claim.priority]}
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${STATUS_COLORS[claim.status]}`}>
              {STATUS_LABELS[claim.status]}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 왼쪽: 클레임 상세 정보 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 기본 정보 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4">클레임 정보</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">타입</label>
                <p className="text-gray-900">{CLAIM_TYPE_LABELS[claim.type]}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">설명</label>
                <p className="text-gray-900 whitespace-pre-wrap">{claim.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">발생일</label>
                  <p className="text-gray-900">
                    {claim.occurrence_date
                      ? new Date(claim.occurrence_date).toLocaleDateString('ko-KR')
                      : '-'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">감지일</label>
                  <p className="text-gray-900">
                    {new Date(claim.detected_date).toLocaleDateString('ko-KR')}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">프로젝트</label>
                <Link
                  href={`/projects/${claim.project.id}`}
                  className="text-blue-600 hover:underline"
                >
                  {claim.project.project_number} - {claim.project.name}
                </Link>
              </div>

              {claim.item && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">품목</label>
                  <p className="text-gray-900">
                    {claim.item.item_number} - {claim.item.name}
                  </p>
                </div>
              )}

              {claim.contract && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">계약</label>
                  <p className="text-gray-900">{claim.contract.contract_number}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">요청자</label>
                <p className="text-gray-900">
                  {claim.requester.full_name} ({claim.requester.email})
                </p>
              </div>

              {claim.assigned_user && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">담당자</label>
                  <p className="text-gray-900">
                    {claim.assigned_user.full_name} ({claim.assigned_user.email})
                  </p>
                </div>
              )}

              {claim.resolution_notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">해결 내용</label>
                  <p className="text-gray-900 whitespace-pre-wrap">{claim.resolution_notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* 조치사항 */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">조치사항</h2>
              {canManageClaim && (
                <button
                  onClick={() => setShowActionForm(!showActionForm)}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  {showActionForm ? '취소' : '조치사항 추가'}
                </button>
              )}
            </div>

            {showActionForm && (
              <form onSubmit={handleAddAction} className="mb-6 p-4 bg-gray-50 rounded">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      조치 타입
                    </label>
                    <select
                      value={newAction.action_type}
                      onChange={(e) => setNewAction({ ...newAction, action_type: e.target.value })}
                      className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                    >
                      {Object.entries(ACTION_TYPE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      제목 *
                    </label>
                    <input
                      type="text"
                      value={newAction.title}
                      onChange={(e) => setNewAction({ ...newAction, title: e.target.value })}
                      className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      설명 *
                    </label>
                    <textarea
                      value={newAction.description}
                      onChange={(e) => setNewAction({ ...newAction, description: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      마감일
                    </label>
                    <input
                      type="date"
                      value={newAction.due_date}
                      onChange={(e) => setNewAction({ ...newAction, due_date: e.target.value })}
                      className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingAction}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                  >
                    {submittingAction ? '추가 중...' : '조치사항 추가'}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {actions.length === 0 ? (
                <p className="text-gray-500 text-center py-4">조치사항이 없습니다.</p>
              ) : (
                actions.map((action) => (
                  <div
                    key={action.id}
                    className={`border rounded p-4 ${
                      action.is_completed ? 'bg-green-50 border-green-200' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded mr-2">
                          {ACTION_TYPE_LABELS[action.action_type]}
                        </span>
                        <h3 className="inline font-semibold">{action.title}</h3>
                      </div>
                      {action.is_completed && (
                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                          완료
                        </span>
                      )}
                    </div>
                    <p className="text-gray-700 mb-2">{action.description}</p>
                    <div className="text-sm text-gray-600">
                      <p>
                        생성자: {action.creator.full_name} |{' '}
                        {new Date(action.created_at).toLocaleDateString('ko-KR')}
                      </p>
                      {action.due_date && (
                        <p>마감일: {new Date(action.due_date).toLocaleDateString('ko-KR')}</p>
                      )}
                      {action.assigned_user && (
                        <p>담당자: {action.assigned_user.full_name}</p>
                      )}
                    </div>
                    {!action.is_completed && canManageClaim && (
                      <button
                        onClick={() => handleCompleteAction(action.id)}
                        className="mt-2 px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                      >
                        완료 처리
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 댓글 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4">댓글</h2>

            <form onSubmit={handleAddComment} className="mb-6">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="댓글을 입력하세요..."
                rows={3}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500 mb-2"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={isInternalComment}
                    onChange={(e) => setIsInternalComment(e.target.checked)}
                    className="mr-2"
                  />
                  내부 댓글 (공급사에게 보이지 않음)
                </label>
                <button
                  type="submit"
                  disabled={submittingComment || !newComment.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {submittingComment ? '작성 중...' : '댓글 작성'}
                </button>
              </div>
            </form>

            <div className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-gray-500 text-center py-4">댓글이 없습니다.</p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={`border rounded p-4 ${
                      comment.is_internal ? 'bg-yellow-50 border-yellow-200' : 'bg-white'
                    }`}
                  >
                    {comment.is_internal && (
                      <span className="inline-block px-2 py-1 bg-yellow-200 text-yellow-800 text-xs rounded mb-2">
                        내부 댓글
                      </span>
                    )}
                    <p className="text-gray-900 whitespace-pre-wrap mb-2">{comment.content}</p>
                    <div className="text-sm text-gray-600">
                      {comment.author.full_name} |{' '}
                      {new Date(comment.created_at).toLocaleString('ko-KR')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* 오른쪽: 관리 패널 */}
        <div className="space-y-6">
          {/* 상태 관리 */}
          {canManageClaim && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-bold mb-3">상태 관리</h3>
              <select
                value={claim.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500 mb-3"
              >
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <h3 className="font-bold mb-3 mt-4">우선순위</h3>
              <select
                value={claim.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
              >
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 첨부 파일 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-bold mb-3">첨부 파일</h3>

            <div className="mb-4">
              <label className="block w-full">
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploadingFile}
                />
                <div className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-center cursor-pointer">
                  {uploadingFile ? '업로드 중...' : '파일 업로드'}
                </div>
              </label>
            </div>

            <div className="space-y-2">
              {files.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">첨부 파일이 없습니다.</p>
              ) : (
                files.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex-1 min-w-0">
                      <a
                        href={file.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm truncate block"
                      >
                        {file.filename}
                      </a>
                      <p className="text-xs text-gray-500">
                        {file.file_size ? `${(file.file_size / 1024).toFixed(1)} KB` : ''} |{' '}
                        {new Date(file.uploaded_at).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteFile(file.id)}
                      className="ml-2 text-red-600 hover:text-red-800 text-sm"
                    >
                      삭제
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 타임라인 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-bold mb-3">타임라인</h3>
            <div className="text-sm space-y-2">
              <div>
                <p className="font-medium">생성</p>
                <p className="text-gray-600">
                  {new Date(claim.created_at).toLocaleString('ko-KR')}
                </p>
              </div>
              <div>
                <p className="font-medium">최종 수정</p>
                <p className="text-gray-600">
                  {new Date(claim.updated_at).toLocaleString('ko-KR')}
                </p>
              </div>
              {claim.resolved_at && (
                <div>
                  <p className="font-medium">해결 완료</p>
                  <p className="text-gray-600">
                    {new Date(claim.resolved_at).toLocaleString('ko-KR')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
