-- 003_organizations.sql
-- Organizations table for multi-tenant isolation
CREATE TABLE IF NOT EXISTS organizations (
    org_id VARCHAR(50) PRIMARY KEY,
    org_name VARCHAR(100) NOT NULL,
    org_slug VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Seed the demo organization
INSERT INTO organizations (org_id, org_name, org_slug)
VALUES ('org_demo', 'Demo Organization', 'org_demo')
ON CONFLICT (org_slug) DO NOTHING;

-- Add DEFAULT org_id if not already set (for existing tables)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_defaults WHERE defaultrelid = 'organizations'::regclass AND adsrc LIKE '%org_demo%'
    ) THEN
        ALTER TABLE organizations ALTER COLUMN org_id SET DEFAULT 'org_demo';
    END IF;
END $$;