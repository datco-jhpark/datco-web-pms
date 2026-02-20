-- Migration: 009_add_performance_indexes
-- Description: Add database indexes for performance optimization
-- Date: 2026-02-20

-- ==================================================
-- PROJECTS TABLE INDEXES
-- ==================================================

-- Index for filtering by client
CREATE INDEX IF NOT EXISTS idx_projects_client_id
ON projects(client_id);

-- Index for filtering by status
CREATE INDEX IF NOT EXISTS idx_projects_status
ON projects(status);

-- Composite index for client + status queries
CREATE INDEX IF NOT EXISTS idx_projects_client_status
ON projects(client_id, status);

-- Index for sorting by creation date
CREATE INDEX IF NOT EXISTS idx_projects_created_at
ON projects(created_at DESC);


-- ==================================================
-- ITEMS TABLE INDEXES
-- ==================================================

-- Index for filtering by project
CREATE INDEX IF NOT EXISTS idx_items_project_id
ON items(project_id);

-- Index for filtering by status
CREATE INDEX IF NOT EXISTS idx_items_status
ON items(status);

-- Index for confirmed estimate lookup
CREATE INDEX IF NOT EXISTS idx_items_confirmed_estimate
ON items(confirmed_estimate_id) WHERE confirmed_estimate_id IS NOT NULL;

-- Composite index for project + status
CREATE INDEX IF NOT EXISTS idx_items_project_status
ON items(project_id, status);


-- ==================================================
-- SPECIFICATIONS TABLE INDEXES
-- ==================================================

-- Unique index already exists on item_id, but adding for clarity
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_specifications_item_id ON specifications(item_id);

-- Index for creator lookup
CREATE INDEX IF NOT EXISTS idx_specifications_created_by
ON specifications(created_by);


-- ==================================================
-- SUPPLIER_SPECIFICATIONS TABLE INDEXES
-- ==================================================

-- Index for item lookup
CREATE INDEX IF NOT EXISTS idx_supplier_specs_item_id
ON supplier_specifications(item_id);

-- Index for supplier lookup
CREATE INDEX IF NOT EXISTS idx_supplier_specs_supplier_id
ON supplier_specifications(supplier_id);

-- Composite index for item + supplier
CREATE INDEX IF NOT EXISTS idx_supplier_specs_item_supplier
ON supplier_specifications(item_id, supplier_id);


-- ==================================================
-- ITEM_SUPPLIERS TABLE INDEXES
-- ==================================================

-- Index for item lookup
CREATE INDEX IF NOT EXISTS idx_item_suppliers_item_id
ON item_suppliers(item_id);

-- Index for supplier lookup
CREATE INDEX IF NOT EXISTS idx_item_suppliers_supplier_id
ON item_suppliers(supplier_id);

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_item_suppliers_status
ON item_suppliers(status);

-- Composite unique index to prevent duplicates
CREATE UNIQUE INDEX IF NOT EXISTS idx_item_suppliers_unique
ON item_suppliers(item_id, supplier_id);


-- ==================================================
-- ESTIMATES TABLE INDEXES
-- ==================================================

-- Index for project lookup
CREATE INDEX IF NOT EXISTS idx_estimates_project_id
ON estimates(project_id);

-- Index for item lookup
CREATE INDEX IF NOT EXISTS idx_estimates_item_id
ON estimates(item_id) WHERE item_id IS NOT NULL;

-- Index for supplier lookup
CREATE INDEX IF NOT EXISTS idx_estimates_supplier_id
ON estimates(supplier_id);

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_estimates_status
ON estimates(status);

-- Composite index for project + status
CREATE INDEX IF NOT EXISTS idx_estimates_project_status
ON estimates(project_id, status);

-- Composite index for supplier + status
CREATE INDEX IF NOT EXISTS idx_estimates_supplier_status
ON estimates(supplier_id, status);

-- Index for sorting by submission date
CREATE INDEX IF NOT EXISTS idx_estimates_submitted_at
ON estimates(submitted_at DESC) WHERE submitted_at IS NOT NULL;


-- ==================================================
-- ESTIMATE_ITEMS TABLE INDEXES
-- ==================================================

-- Index for estimate lookup
CREATE INDEX IF NOT EXISTS idx_estimate_items_estimate_id
ON estimate_items(estimate_id);

-- Index for item lookup
CREATE INDEX IF NOT EXISTS idx_estimate_items_item_id
ON estimate_items(item_id) WHERE item_id IS NOT NULL;


-- ==================================================
-- CONTRACTS TABLE INDEXES
-- ==================================================

-- Index for project lookup
CREATE INDEX IF NOT EXISTS idx_contracts_project_id
ON contracts(project_id);

-- Index for estimate lookup
CREATE INDEX IF NOT EXISTS idx_contracts_estimate_id
ON contracts(estimate_id);

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_contracts_status
ON contracts(status);

-- Composite index for project + status
CREATE INDEX IF NOT EXISTS idx_contracts_project_status
ON contracts(project_id, status);

-- Index for signed contracts
CREATE INDEX IF NOT EXISTS idx_contracts_signed
ON contracts(client_signed, supplier_signed)
WHERE client_signed = true AND supplier_signed = true;


-- ==================================================
-- PAYMENTS TABLE INDEXES
-- ==================================================

-- Index for contract lookup
CREATE INDEX IF NOT EXISTS idx_payments_contract_id
ON payments(contract_id);

-- Index for payment type
CREATE INDEX IF NOT EXISTS idx_payments_type
ON payments(payment_type);

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_payments_status
ON payments(status);

-- Composite index for contract + status
CREATE INDEX IF NOT EXISTS idx_payments_contract_status
ON payments(contract_id, status);

-- Index for sorting by payment date
CREATE INDEX IF NOT EXISTS idx_payments_paid_at
ON payments(paid_at DESC) WHERE paid_at IS NOT NULL;


-- ==================================================
-- CLAIMS TABLE INDEXES
-- ==================================================

-- Index for project lookup
CREATE INDEX IF NOT EXISTS idx_claims_project_id
ON claims(project_id);

-- Index for item lookup
CREATE INDEX IF NOT EXISTS idx_claims_item_id
ON claims(item_id) WHERE item_id IS NOT NULL;

-- Index for contract lookup
CREATE INDEX IF NOT EXISTS idx_claims_contract_id
ON claims(contract_id) WHERE contract_id IS NOT NULL;

-- Index for requester lookup
CREATE INDEX IF NOT EXISTS idx_claims_requester_id
ON claims(requester_id);

-- Index for supplier lookup
CREATE INDEX IF NOT EXISTS idx_claims_supplier_id
ON claims(supplier_id) WHERE supplier_id IS NOT NULL;

-- Index for assigned user lookup
CREATE INDEX IF NOT EXISTS idx_claims_assigned_to
ON claims(assigned_to) WHERE assigned_to IS NOT NULL;

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_claims_status
ON claims(status);

-- Index for priority filtering
CREATE INDEX IF NOT EXISTS idx_claims_priority
ON claims(priority);

-- Index for type filtering
CREATE INDEX IF NOT EXISTS idx_claims_type
ON claims(type);

-- Composite index for status + priority (urgent claims)
CREATE INDEX IF NOT EXISTS idx_claims_status_priority
ON claims(status, priority);

-- Composite index for supplier + status
CREATE INDEX IF NOT EXISTS idx_claims_supplier_status
ON claims(supplier_id, status) WHERE supplier_id IS NOT NULL;

-- Index for sorting by creation date
CREATE INDEX IF NOT EXISTS idx_claims_created_at
ON claims(created_at DESC);


-- ==================================================
-- CLAIM_COMMENTS TABLE INDEXES
-- ==================================================

-- Index for claim lookup
CREATE INDEX IF NOT EXISTS idx_claim_comments_claim_id
ON claim_comments(claim_id);

-- Index for author lookup
CREATE INDEX IF NOT EXISTS idx_claim_comments_author_id
ON claim_comments(author_id);

-- Index for internal comments
CREATE INDEX IF NOT EXISTS idx_claim_comments_internal
ON claim_comments(claim_id, is_internal);

-- Index for sorting by creation date
CREATE INDEX IF NOT EXISTS idx_claim_comments_created_at
ON claim_comments(created_at ASC);


-- ==================================================
-- CLAIM_ACTIONS TABLE INDEXES
-- ==================================================

-- Index for claim lookup
CREATE INDEX IF NOT EXISTS idx_claim_actions_claim_id
ON claim_actions(claim_id);

-- Index for assigned user lookup
CREATE INDEX IF NOT EXISTS idx_claim_actions_assigned_to
ON claim_actions(assigned_to) WHERE assigned_to IS NOT NULL;

-- Index for creator lookup
CREATE INDEX IF NOT EXISTS idx_claim_actions_created_by
ON claim_actions(created_by);

-- Index for completion status
CREATE INDEX IF NOT EXISTS idx_claim_actions_completed
ON claim_actions(is_completed);

-- Composite index for assigned user + completion
CREATE INDEX IF NOT EXISTS idx_claim_actions_assigned_completed
ON claim_actions(assigned_to, is_completed) WHERE assigned_to IS NOT NULL;

-- Index for sorting by due date
CREATE INDEX IF NOT EXISTS idx_claim_actions_due_date
ON claim_actions(due_date ASC) WHERE due_date IS NOT NULL;


-- ==================================================
-- CLAIM_FILES TABLE INDEXES
-- ==================================================

-- Index for claim lookup
CREATE INDEX IF NOT EXISTS idx_claim_files_claim_id
ON claim_files(claim_id);

-- Index for uploader lookup
CREATE INDEX IF NOT EXISTS idx_claim_files_uploaded_by
ON claim_files(uploaded_by);

-- Index for file type filtering
CREATE INDEX IF NOT EXISTS idx_claim_files_type
ON claim_files(file_type);


-- ==================================================
-- NOTIFICATIONS TABLE INDEXES
-- ==================================================

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_notifications_user_id
ON notifications(user_id);

-- Index for read status
CREATE INDEX IF NOT EXISTS idx_notifications_is_read
ON notifications(is_read);

-- Composite index for user + read status
CREATE INDEX IF NOT EXISTS idx_notifications_user_read
ON notifications(user_id, is_read);

-- Index for sorting by creation date
CREATE INDEX IF NOT EXISTS idx_notifications_created_at
ON notifications(created_at DESC);

-- Composite index for user notifications list (most common query)
CREATE INDEX IF NOT EXISTS idx_notifications_user_list
ON notifications(user_id, is_read, created_at DESC);


-- ==================================================
-- NOTIFICATION_SETTINGS TABLE INDEXES
-- ==================================================

-- Index for user lookup (should be unique already)
CREATE UNIQUE INDEX IF NOT EXISTS idx_notification_settings_user_id
ON notification_settings(user_id);


-- ==================================================
-- COMPANIES TABLE INDEXES
-- ==================================================

-- Unique index on business_number already exists
-- Add index for name search
CREATE INDEX IF NOT EXISTS idx_companies_name
ON companies(name);

-- Add index for type filtering
CREATE INDEX IF NOT EXISTS idx_companies_type
ON companies(type) WHERE type IS NOT NULL;


-- ==================================================
-- PERFORMANCE STATISTICS UPDATE
-- ==================================================

-- Analyze tables to update statistics for query planner
ANALYZE projects;
ANALYZE items;
ANALYZE specifications;
ANALYZE supplier_specifications;
ANALYZE item_suppliers;
ANALYZE estimates;
ANALYZE estimate_items;
ANALYZE contracts;
ANALYZE payments;
ANALYZE claims;
ANALYZE claim_comments;
ANALYZE claim_actions;
ANALYZE claim_files;
ANALYZE notifications;
ANALYZE notification_settings;
ANALYZE companies;
ANALYZE users;

-- End of migration
