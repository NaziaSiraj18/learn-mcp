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
