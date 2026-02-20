-- Migration: Add notification system tables
-- Date: 2026-02-15
-- Description: 알림 시스템 테이블 추가

-- 알림 타입 ENUM
CREATE TYPE notification_type AS ENUM (
    'project_created',
    'project_status_changed',
    'estimate_requested',
    'estimate_submitted',
    'estimate_confirmed',
    'estimate_rejected',
    'contract_created',
    'contract_signature_requested',
    'contract_signed',
    'payment_requested',
    'payment_approved',
    'payment_paid',
    'system_announcement'
);

-- 알림 테이블
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,

    -- 관련 엔티티
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    item_id UUID REFERENCES items(id) ON DELETE SET NULL,
    estimate_id UUID REFERENCES estimates(id) ON DELETE SET NULL,
    contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,
    payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,

    link VARCHAR(500),

    -- 읽음 상태
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- 인덱스
    CONSTRAINT notifications_user_id_idx
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read)
    WHERE is_read = FALSE;

-- 알림 설정 테이블
CREATE TABLE notification_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,

    -- 채널별 설정
    in_app_enabled BOOLEAN DEFAULT TRUE,
    email_enabled BOOLEAN DEFAULT TRUE,
    sms_enabled BOOLEAN DEFAULT FALSE,
    kakao_enabled BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notification_settings_user_id ON notification_settings(user_id);

-- 샘플 시스템 알림 (관리자 계정이 있다면)
-- INSERT INTO notifications (user_id, type, title, message)
-- SELECT id, 'system_announcement', '알림 시스템 활성화', '알림 시스템이 활성화되었습니다. 이제 프로젝트, 견적, 계약, 결제 관련 알림을 실시간으로 받을 수 있습니다.'
-- FROM users WHERE role = 'admin' LIMIT 1;
