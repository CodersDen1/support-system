-- ============================================================
-- UNIFIED SUPPORT/TICKETING SYSTEM — PostgreSQL Schema
-- ============================================================
-- Run this script against your PostgreSQL database to create
-- all required tables, indexes, triggers, and seed data.
-- ============================================================

-- 1. ENUM TYPES
-- ============================================================

DO $$ BEGIN
  CREATE TYPE ticket_category AS ENUM (
    'billing',
    'technical',
    'account',
    'feature_request',
    'general_inquiry',
    'integration',
    'security'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE ticket_status AS ENUM (
    'open',
    'in_progress',
    'awaiting_customer',
    'escalated',
    'resolved',
    'closed'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE ticket_priority AS ENUM (
    'low',
    'medium',
    'high',
    'urgent'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE agent_role AS ENUM (
    'agent',
    'senior_agent',
    'admin'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE comment_author_type AS ENUM (
    'customer',
    'agent'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- 2. TABLES
-- ============================================================

-- Websites / SaaS Services
CREATE TABLE IF NOT EXISTS websites (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  slug          VARCHAR(100) NOT NULL UNIQUE,
  url           TEXT,
  logo_url      TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Support Agents / Admins
CREATE TABLE IF NOT EXISTS agents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          agent_role NOT NULL DEFAULT 'agent',
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ticket Number Sequence
CREATE SEQUENCE IF NOT EXISTS ticket_number_seq START WITH 1000;

-- Tickets
CREATE TABLE IF NOT EXISTS tickets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number     VARCHAR(20) NOT NULL UNIQUE DEFAULT ('TKT-' || LPAD(nextval('ticket_number_seq')::TEXT, 5, '0')),
  website_id        UUID NOT NULL REFERENCES websites(id) ON DELETE RESTRICT,
  user_id           VARCHAR(255),
  user_name         VARCHAR(255) NOT NULL,
  user_email        VARCHAR(255) NOT NULL,
  user_phone        VARCHAR(50),
  subject           VARCHAR(500) NOT NULL,
  description       TEXT NOT NULL,
  category          ticket_category NOT NULL DEFAULT 'general_inquiry',
  status            ticket_status NOT NULL DEFAULT 'open',
  priority          ticket_priority NOT NULL DEFAULT 'medium',
  assigned_agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at       TIMESTAMPTZ
);

-- Ticket Comments / Replies
CREATE TABLE IF NOT EXISTS ticket_comments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id     UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author_type   comment_author_type NOT NULL,
  author_name   VARCHAR(255) NOT NULL,
  author_email  VARCHAR(255),
  content       TEXT NOT NULL,
  is_internal   BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 3. INDEXES
-- ============================================================

-- Tickets: Common query patterns
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_website_id ON tickets(website_id);
CREATE INDEX IF NOT EXISTS idx_tickets_assigned_agent ON tickets(assigned_agent_id);
CREATE INDEX IF NOT EXISTS idx_tickets_user_email ON tickets(user_email);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_ticket_number ON tickets(ticket_number);

-- Combined index for filtered dashboard queries
CREATE INDEX IF NOT EXISTS idx_tickets_status_priority ON tickets(status, priority);
CREATE INDEX IF NOT EXISTS idx_tickets_website_status ON tickets(website_id, status);

-- Comments: Lookup by ticket
CREATE INDEX IF NOT EXISTS idx_comments_ticket_id ON ticket_comments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON ticket_comments(created_at);

-- Agents: Email lookup
CREATE INDEX IF NOT EXISTS idx_agents_email ON agents(email);

-- Websites: Slug lookup
CREATE INDEX IF NOT EXISTS idx_websites_slug ON websites(slug);


-- 4. TRIGGERS
-- ============================================================

-- Auto-update updated_at on ticket modification
CREATE OR REPLACE FUNCTION update_ticket_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  -- Auto-set resolved_at when status changes to 'resolved'
  IF NEW.status = 'resolved' AND (OLD.status IS NULL OR OLD.status != 'resolved') THEN
    NEW.resolved_at = NOW();
  END IF;
  -- Clear resolved_at if status goes back from resolved
  IF NEW.status != 'resolved' AND NEW.status != 'closed' AND OLD.status IN ('resolved', 'closed') THEN
    NEW.resolved_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_ticket_timestamp ON tickets;
CREATE TRIGGER trigger_update_ticket_timestamp
  BEFORE UPDATE ON tickets
  FOR EACH ROW
  EXECUTE FUNCTION update_ticket_timestamp();


-- 5. SEED DATA (Optional — Default website + admin agent)
-- ============================================================

-- Insert a default website (change as needed)
INSERT INTO websites (name, slug, url) VALUES
  ('Main Website', 'main-website', 'https://example.com'),
  ('Mobile App', 'mobile-app', 'https://app.example.com'),
  ('API Platform', 'api-platform', 'https://api.example.com')
ON CONFLICT (slug) DO NOTHING;

-- Insert a default admin agent (password: admin123 — CHANGE IN PRODUCTION)
-- bcrypt hash of 'admin123'
INSERT INTO agents (name, email, password_hash, role) VALUES
  ('Admin', 'admin@support.com', '$2a$10$XQCg1z4YL1k5M1KXmGJOOeq/wXCVMOVMKz5MFmQj6Z9p4b5Kq7Wby', 'admin')
ON CONFLICT (email) DO NOTHING;


-- ============================================================
-- DONE! Your support system database is ready.
-- ============================================================
