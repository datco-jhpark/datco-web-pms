-- Migration: Add Claims/AS Management System
-- Date: 2026-02-15
-- Description: 클레임 및 AS 관리 시스템 테이블 추가

-- 클레임 타입 ENUM
CREATE TYPE claim_type AS ENUM (
    'quality',
    'delivery',
    'specification',
    'damage',
    'other'
);

-- 클레임 상태 ENUM
CREATE TYPE claim_status AS ENUM (
    'submitted',
    'reviewing',
    'action_required',
    'in_progress',
    'resolved',
    'closed',
    'rejected'
);

-- 클레임 우선순위 ENUM
CREATE TYPE claim_priority AS ENUM (
    'low',
    'medium',
    'high',
    'urgent'
);

-- 조치 타입 ENUM
CREATE TYPE claim_action_type AS ENUM (
    'inspection',
    'repair',
    'replacement',
    'refund',
    'rework',
    'other'
);

-- 클레임 테이블
CREATE TABLE claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_number VARCHAR(50) UNIQUE NOT NULL,

    -- 관련 엔티티
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    item_id UUID REFERENCES items(id) ON DELETE SET NULL,
    contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,

    -- 요청자 정보
    requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requester_role VARCHAR(20),

    -- 담당자 (공급사)
    supplier_id UUID REFERENCES users(id) ON DELETE SET NULL,

    -- 클레임 정보
    type claim_type NOT NULL,
    priority claim_priority DEFAULT 'medium',
    status claim_status DEFAULT 'submitted',

    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,

    -- 발생 정보
    occurrence_date TIMESTAMP,
    detected_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- 해결 정보
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    resolved_at TIMESTAMP,
    resolution_notes TEXT,

    -- 메타데이터
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_claims_project_id ON claims(project_id);
CREATE INDEX idx_claims_status ON claims(status);
CREATE INDEX idx_claims_priority ON claims(priority);
CREATE INDEX idx_claims_requester_id ON claims(requester_id);
CREATE INDEX idx_claims_supplier_id ON claims(supplier_id);

-- 클레임 댓글 테이블
CREATE TABLE claim_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_id UUID NOT NULL REFERENCES claims(id) ON DELETE CASCADE,

    -- 작성자
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- 댓글 내용
    content TEXT NOT NULL,

    -- 내부 댓글 여부
    is_internal BOOLEAN DEFAULT FALSE,

    -- 메타데이터
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_claim_comments_claim_id ON claim_comments(claim_id);
CREATE INDEX idx_claim_comments_author_id ON claim_comments(author_id);

-- 클레임 조치 사항 테이블
CREATE TABLE claim_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_id UUID NOT NULL REFERENCES claims(id) ON DELETE CASCADE,

    -- 조치 정보
    action_type claim_action_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,

    -- 담당자
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,

    -- 일정
    due_date TIMESTAMP,
    completed_at TIMESTAMP,

    -- 상태
    is_completed BOOLEAN DEFAULT FALSE,

    -- 결과
    result_notes TEXT,

    -- 메타데이터
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_claim_actions_claim_id ON claim_actions(claim_id);
CREATE INDEX idx_claim_actions_assigned_to ON claim_actions(assigned_to);

-- 클레임 첨부 파일 테이블
CREATE TABLE claim_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_id UUID NOT NULL REFERENCES claims(id) ON DELETE CASCADE,

    -- 파일 정보
    filename VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(50),
    file_size INTEGER,

    -- 설명
    description VARCHAR(500),

    -- 업로드 정보
    uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_claim_files_claim_id ON claim_files(claim_id);
