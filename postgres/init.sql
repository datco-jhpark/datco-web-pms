-- ==========================================
-- DATCO PMS Database Initialization Script
-- PostgreSQL 16
-- ==========================================
-- This file contains the complete database schema
-- All migrations have been consolidated into this single file

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- PostgreSQL database dump
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -

-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -

-- Name: contract_status; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.contract_status AS ENUM (
    'draft',
    'pending',
    'signed',
    'active',
    'completed',
    'cancelled'
);
-- Name: estimate_status; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.estimate_status AS ENUM (
    '견적요청중',
    '견적발송',
    '확정',
    '재요청'
);
-- Name: estimate_type; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.estimate_type AS ENUM (
    'cp',
    'dc',
    'cpdc'
);
-- Name: payment_status; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.payment_status AS ENUM (
    'pending',
    'approved',
    'paid',
    'rejected'
);
-- Name: payment_type; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.payment_type AS ENUM (
    'deposit',
    'progress',
    'final'
);
-- Name: project_status; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.project_status AS ENUM (
    'preparing',
    'estimating',
    'contracted',
    'developing',
    'shipping',
    'completed',
    'cancelled'
);
-- Name: user_role; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.user_role AS ENUM (
    'client',
    'supplier',
    'admin'
);
-- Name: claim_type; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.claim_type AS ENUM (
    'quality',
    'delivery',
    'specification',
    'damage',
    'other'
);
-- Name: claim_status; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.claim_status AS ENUM (
    'submitted',
    'reviewing',
    'action_required',
    'in_progress',
    'resolved',
    'closed',
    'rejected'
);
-- Name: claim_priority; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.claim_priority AS ENUM (
    'low',
    'medium',
    'high',
    'urgent'
);
-- Name: claim_action_type; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public.claim_action_type AS ENUM (
    'inspection',
    'repair',
    'replacement',
    'refund',
    'rework',
    'other'
);
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid,
    action character varying(100) NOT NULL,
    entity_type character varying(50),
    entity_id uuid,
    changes jsonb,
    ip_address character varying(50),
    user_agent text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: companies; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.companies (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    name character varying(255) NOT NULL,
    business_number character varying(50),
    type character varying(50),
    address text,
    phone character varying(50),
    email character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: contracts; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.contracts (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    project_id uuid NOT NULL,
    estimate_id uuid NOT NULL,
    contract_number character varying(50) NOT NULL,
    total_amount numeric(15,2) NOT NULL,
    client_signed boolean DEFAULT false,
    client_signed_at timestamp without time zone,
    supplier_signed boolean DEFAULT false,
    supplier_signed_at timestamp without time zone,
    pdf_url text,
    status public.contract_status DEFAULT 'draft'::public.contract_status,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: estimate_items; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.estimate_items (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    estimate_id uuid NOT NULL,
    item_id uuid,
    unit_price numeric(15,2) NOT NULL,
    quantity integer NOT NULL,
    subtotal numeric(15,2) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: estimates; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.estimates (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    estimate_number character varying(100),
    project_id uuid NOT NULL,
    item_id uuid,
    supplier_id uuid NOT NULL,
    estimate_type public.estimate_type,
    status public.estimate_status DEFAULT '견적요청중'::public.estimate_status,
    total_amount numeric(15,2),
    sample_date date,
    mold_completion_date date,
    estimate_date date,
    validity_date date,
    file_url text,
    file_description text,
    client_name character varying(255),
    client_business_number character varying(50),
    client_address text,
    contact_name character varying(100),
    business_type character varying(100),
    business_category character varying(100),
    manager_name character varying(100),
    manager_phone character varying(50),
    location character varying(100),
    domestic_foreign character varying(50),
    special_notes text,
    order_content text,
    additional_info text,
    rejection_reason text,
    manager_id character varying(100),
    submitted_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: item_suppliers; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.item_suppliers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    item_id uuid NOT NULL,
    supplier_id uuid NOT NULL,
    status character varying(50) DEFAULT 'invited'::character varying,
    invited_at timestamp without time zone DEFAULT now(),
    responded_at timestamp without time zone
);
-- Name: items; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.items (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    project_id uuid NOT NULL,
    item_number character varying(100) NOT NULL,
    item_name character varying(255),
    part_number character varying(100),
    item_category character varying(100),
    item_types text,
    thickness character varying(50),
    length character varying(50),
    width character varying(50),
    weight_per_unit character varying(50),
    quantity integer DEFAULT 1,
    unit character varying(50),
    has_sample boolean DEFAULT false,
    sample_date date,
    photo_url text,
    photo2_url text,
    drawing_2d_url text,
    drawing_3d_url text,
    has_specification boolean DEFAULT false,
    status character varying(50),
    is_closed boolean DEFAULT false,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: notifications; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.notifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    type character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    message text,
    is_read boolean DEFAULT false,
    metadata jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    project_id uuid,
    item_id uuid,
    estimate_id uuid,
    contract_id uuid,
    payment_id uuid,
    link character varying(500),
    read_at timestamp without time zone
);
-- Name: payments; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.payments (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    contract_id uuid NOT NULL,
    payment_type public.payment_type NOT NULL,
    amount numeric(15,2) NOT NULL,
    status public.payment_status DEFAULT 'pending'::public.payment_status,
    receipt_url text,
    notes text,
    requested_at timestamp without time zone,
    approved_at timestamp without time zone,
    paid_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: projects; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.projects (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    project_number character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    client_id uuid NOT NULL,
    status public.project_status DEFAULT 'preparing'::public.project_status,
    expected_completion_date date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: specifications; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.specifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    item_id uuid NOT NULL,
    product_number character varying(100),
    product_name character varying(255),
    material character varying(100),
    thickness character varying(50),
    material_width character varying(50),
    gravity character varying(50),
    length character varying(50),
    width character varying(50),
    net_weight character varying(50),
    unit_weight character varying(50),
    cvt character varying(50),
    process_names jsonb,
    process_specs jsonb,
    process_count integer,
    warranty_shot character varying(50),
    warranty_shot2 character varying(50),
    continuous_production_qty character varying(50),
    continuous_production_qty2 character varying(50),
    drawings jsonb,
    images jsonb,
    image_descriptions jsonb,
    structure_data jsonb,
    notes text,
    version integer DEFAULT 1,
    created_by uuid NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: supplier_specifications; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.supplier_specifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    item_id uuid NOT NULL,
    supplier_id uuid NOT NULL,
    spec_type character varying(50),
    cvt character varying(50),
    thickness character varying(50),
    length character varying(50),
    width character varying(50),
    unit_weight character varying(50),
    process_names jsonb,
    process_specs jsonb,
    price numeric(15,2),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: users; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.users (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    full_name character varying(255) NOT NULL,
    phone character varying(50),
    role public.user_role DEFAULT 'client'::public.user_role NOT NULL,
    company_id uuid,
    is_active boolean DEFAULT true,
    is_verified boolean DEFAULT false,
    email_verified_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);
-- Name: companies companies_business_number_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_business_number_key UNIQUE (business_number);
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);
-- Name: contracts contracts_contract_number_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_contract_number_key UNIQUE (contract_number);
-- Name: contracts contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_pkey PRIMARY KEY (id);
-- Name: estimate_items estimate_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.estimate_items
    ADD CONSTRAINT estimate_items_pkey PRIMARY KEY (id);
-- Name: estimates estimates_estimate_number_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.estimates
    ADD CONSTRAINT estimates_estimate_number_key UNIQUE (estimate_number);
-- Name: estimates estimates_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.estimates
    ADD CONSTRAINT estimates_pkey PRIMARY KEY (id);
-- Name: item_suppliers item_suppliers_item_id_supplier_id_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.item_suppliers
    ADD CONSTRAINT item_suppliers_item_id_supplier_id_key UNIQUE (item_id, supplier_id);
-- Name: item_suppliers item_suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.item_suppliers
    ADD CONSTRAINT item_suppliers_pkey PRIMARY KEY (id);
-- Name: items items_item_number_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_item_number_key UNIQUE (item_number);
-- Name: items items_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_pkey PRIMARY KEY (id);
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);
-- Name: projects projects_project_number_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_project_number_key UNIQUE (project_number);
-- Name: specifications specifications_item_id_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.specifications
    ADD CONSTRAINT specifications_item_id_key UNIQUE (item_id);
-- Name: specifications specifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.specifications
    ADD CONSTRAINT specifications_pkey PRIMARY KEY (id);
-- Name: supplier_specifications supplier_specifications_item_id_supplier_id_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.supplier_specifications
    ADD CONSTRAINT supplier_specifications_item_id_supplier_id_key UNIQUE (item_id, supplier_id);
-- Name: supplier_specifications supplier_specifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.supplier_specifications
    ADD CONSTRAINT supplier_specifications_pkey PRIMARY KEY (id);
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at);
-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);
-- Name: idx_contracts_project_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_contracts_project_id ON public.contracts USING btree (project_id);
-- Name: idx_estimate_items_estimate_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_estimate_items_estimate_id ON public.estimate_items USING btree (estimate_id);
-- Name: idx_estimate_items_item_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_estimate_items_item_id ON public.estimate_items USING btree (item_id);
-- Name: idx_estimates_item_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_estimates_item_id ON public.estimates USING btree (item_id);
-- Name: idx_estimates_project_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_estimates_project_id ON public.estimates USING btree (project_id);
-- Name: idx_estimates_status; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_estimates_status ON public.estimates USING btree (status);
-- Name: idx_estimates_supplier_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_estimates_supplier_id ON public.estimates USING btree (supplier_id);
-- Name: idx_item_suppliers_item_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_item_suppliers_item_id ON public.item_suppliers USING btree (item_id);
-- Name: idx_item_suppliers_status; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_item_suppliers_status ON public.item_suppliers USING btree (status);
-- Name: idx_item_suppliers_supplier_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_item_suppliers_supplier_id ON public.item_suppliers USING btree (supplier_id);
-- Name: idx_items_item_number; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_items_item_number ON public.items USING btree (item_number);
-- Name: idx_items_project_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_items_project_id ON public.items USING btree (project_id);
-- Name: idx_notifications_is_read; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_notifications_is_read ON public.notifications USING btree (is_read);
-- Name: idx_notifications_user_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);
-- Name: idx_payments_contract_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_payments_contract_id ON public.payments USING btree (contract_id);
-- Name: idx_projects_client_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_projects_client_id ON public.projects USING btree (client_id);
-- Name: idx_projects_status; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_projects_status ON public.projects USING btree (status);
-- Name: idx_specifications_item_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_specifications_item_id ON public.specifications USING btree (item_id);
-- Name: idx_supplier_specifications_item_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_supplier_specifications_item_id ON public.supplier_specifications USING btree (item_id);
-- Name: idx_supplier_specifications_supplier_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_supplier_specifications_supplier_id ON public.supplier_specifications USING btree (supplier_id);
-- Name: idx_users_company_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_users_company_id ON public.users USING btree (company_id);
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_users_email ON public.users USING btree (email);
-- Name: companies update_companies_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: contracts update_contracts_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_contracts_updated_at BEFORE UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: estimates update_estimates_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_estimates_updated_at BEFORE UPDATE ON public.estimates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: items update_items_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON public.items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: payments update_payments_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: projects update_projects_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: specifications update_specifications_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_specifications_updated_at BEFORE UPDATE ON public.specifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: supplier_specifications update_supplier_specifications_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_supplier_specifications_updated_at BEFORE UPDATE ON public.supplier_specifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: users update_users_updated_at; Type: TRIGGER; Schema: public; Owner: -

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);
-- Name: contracts contracts_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;
-- Name: estimate_items estimate_items_estimate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.estimate_items
    ADD CONSTRAINT estimate_items_estimate_id_fkey FOREIGN KEY (estimate_id) REFERENCES public.estimates(id) ON DELETE CASCADE;
-- Name: estimate_items estimate_items_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.estimate_items
    ADD CONSTRAINT estimate_items_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.items(id);
-- Name: estimates estimates_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.estimates
    ADD CONSTRAINT estimates_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;
-- Name: estimates estimates_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.estimates
    ADD CONSTRAINT estimates_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.users(id);
-- Name: users fk_users_company; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_users_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE SET NULL;
-- Name: item_suppliers item_suppliers_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.item_suppliers
    ADD CONSTRAINT item_suppliers_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.users(id) ON DELETE CASCADE;
-- Name: items items_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;
-- Name: notifications notifications_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.contracts(id);
-- Name: notifications notifications_estimate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_estimate_id_fkey FOREIGN KEY (estimate_id) REFERENCES public.estimates(id);
-- Name: notifications notifications_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.items(id);
-- Name: notifications notifications_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.payments(id);
-- Name: notifications notifications_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
-- Name: payments payments_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.contracts(id) ON DELETE CASCADE;
-- Name: projects projects_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.users(id) ON DELETE CASCADE;
-- Name: specifications specifications_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.specifications
    ADD CONSTRAINT specifications_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);
-- Name: specifications specifications_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.specifications
    ADD CONSTRAINT specifications_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.items(id) ON DELETE CASCADE;
-- Name: supplier_specifications supplier_specifications_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.supplier_specifications
    ADD CONSTRAINT supplier_specifications_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.items(id) ON DELETE CASCADE;
-- Name: supplier_specifications supplier_specifications_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.supplier_specifications
    ADD CONSTRAINT supplier_specifications_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.users(id);

-- Name: claims; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.claims (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    claim_number character varying(50) NOT NULL,
    project_id uuid NOT NULL,
    item_id uuid,
    contract_id uuid,
    requester_id uuid NOT NULL,
    requester_role character varying(20),
    supplier_id uuid,
    type public.claim_type NOT NULL,
    priority public.claim_priority DEFAULT 'medium'::public.claim_priority,
    status public.claim_status DEFAULT 'submitted'::public.claim_status,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    occurrence_date timestamp without time zone,
    detected_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    assigned_to uuid,
    resolved_at timestamp without time zone,
    resolution_notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: claim_comments; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.claim_comments (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    claim_id uuid NOT NULL,
    author_id uuid NOT NULL,
    content text NOT NULL,
    is_internal boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: claim_actions; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.claim_actions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    claim_id uuid NOT NULL,
    action_type public.claim_action_type NOT NULL,
    description text NOT NULL,
    responsible_party uuid,
    due_date date,
    completed_at timestamp without time zone,
    result_notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: claim_files; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.claim_files (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    claim_id uuid NOT NULL,
    file_type character varying(50),
    file_url text NOT NULL,
    file_name character varying(255),
    file_size integer,
    description text,
    uploaded_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
-- Name: claims claims_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_pkey PRIMARY KEY (id);
-- Name: claims claims_claim_number_key; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_claim_number_key UNIQUE (claim_number);
-- Name: claim_comments claim_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_comments
    ADD CONSTRAINT claim_comments_pkey PRIMARY KEY (id);
-- Name: claim_actions claim_actions_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_actions
    ADD CONSTRAINT claim_actions_pkey PRIMARY KEY (id);
-- Name: claim_files claim_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_files
    ADD CONSTRAINT claim_files_pkey PRIMARY KEY (id);
-- Name: idx_claims_project_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_claims_project_id ON public.claims USING btree (project_id);
-- Name: idx_claims_status; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_claims_status ON public.claims USING btree (status);
-- Name: idx_claims_supplier_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_claims_supplier_id ON public.claims USING btree (supplier_id);
-- Name: idx_claim_comments_claim_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_claim_comments_claim_id ON public.claim_comments USING btree (claim_id);
-- Name: idx_claim_actions_claim_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_claim_actions_claim_id ON public.claim_actions USING btree (claim_id);
-- Name: idx_claim_files_claim_id; Type: INDEX; Schema: public; Owner: -

CREATE INDEX idx_claim_files_claim_id ON public.claim_files USING btree (claim_id);
-- Name: claims claims_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);
-- Name: claims claims_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.items(id);
-- Name: claims claims_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.contracts(id);
-- Name: claims claims_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.users(id);
-- Name: claims claims_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.users(id);
-- Name: claims claims_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id);
-- Name: claim_comments claim_comments_claim_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_comments
    ADD CONSTRAINT claim_comments_claim_id_fkey FOREIGN KEY (claim_id) REFERENCES public.claims(id) ON DELETE CASCADE;
-- Name: claim_comments claim_comments_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_comments
    ADD CONSTRAINT claim_comments_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id);
-- Name: claim_actions claim_actions_claim_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_actions
    ADD CONSTRAINT claim_actions_claim_id_fkey FOREIGN KEY (claim_id) REFERENCES public.claims(id) ON DELETE CASCADE;
-- Name: claim_actions claim_actions_responsible_party_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_actions
    ADD CONSTRAINT claim_actions_responsible_party_fkey FOREIGN KEY (responsible_party) REFERENCES public.users(id);
-- Name: claim_files claim_files_claim_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_files
    ADD CONSTRAINT claim_files_claim_id_fkey FOREIGN KEY (claim_id) REFERENCES public.claims(id) ON DELETE CASCADE;
-- Name: claim_files claim_files_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.claim_files
    ADD CONSTRAINT claim_files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.users(id);

-- PostgreSQL database dump complete

\unrestrict BwVpvW3azfQB7onLvoqHF8zun5W8wHRJMbSqtpxXEZgYbz6eNWxADZqz8jiG8Bx

-- ==========================================
-- Sample Data
-- ==========================================

-- Insert sample admin company
INSERT INTO companies (id, name, business_number, type) VALUES
    ('00000000-0000-0000-0000-000000000001', 'DATCO Admin', '000-00-00000', 'admin');

-- Insert sample admin user (password: admin123)
INSERT INTO users (id, email, password_hash, full_name, role, company_id, is_active, is_verified, email_verified_at) VALUES
    ('00000000-0000-0000-0000-000000000001',
     'admin@datco.com',
     '$2b$12$IP3h/uRSdHvTrYU3Svir7uefFdKZnFIVinAC8EcDV8VVXbJO0C4B.',
     'Admin User',
     'admin',
     '00000000-0000-0000-0000-000000000001',
     TRUE,
     TRUE,
     CURRENT_TIMESTAMP);

-- Insert sample companies
INSERT INTO companies (id, name, business_number, type, address, phone, email) VALUES
    ('00000000-0000-0000-0000-000000000002', 'ABC 주식회사', '123-45-67890', 'client', '서울시 강남구', '02-1234-5678', 'contact@abc.com'),
    ('00000000-0000-0000-0000-000000000003', 'XYZ 정밀', '234-56-78901', 'supplier', '경기도 성남시', '031-2345-6789', 'info@xyz.com');

-- Insert sample users (password: admin123)
INSERT INTO users (email, password_hash, full_name, phone, role, company_id, is_active, is_verified, email_verified_at) VALUES
    ('client@abc.com', '$2b$12$IP3h/uRSdHvTrYU3Svir7uefFdKZnFIVinAC8EcDV8VVXbJO0C4B.', '홍길동', '010-1234-5678', 'client', '00000000-0000-0000-0000-000000000002', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('supplier@xyz.com', '$2b$12$IP3h/uRSdHvTrYU3Svir7uefFdKZnFIVinAC8EcDV8VVXbJO0C4B.', '김철수', '010-2345-6789', 'supplier', '00000000-0000-0000-0000-000000000003', TRUE, TRUE, CURRENT_TIMESTAMP);

