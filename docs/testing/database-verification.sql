-- Database Verification Queries for ForumX Authentication Module

-- ========================================================
-- 1. Standard Table Dumps (Verify Record Insertion)
-- ========================================================

-- Dump all tenants to verify default/custom tenant existence
SELECT * FROM tenants;

-- Dump all roles to verify default ROLE_USER / ROLE_ADMIN
SELECT * FROM roles;

-- Dump all registered users
SELECT * FROM users;

-- Dump all user profile information
SELECT * FROM user_profiles;

-- Dump all user-role mappings
SELECT * FROM user_roles;

-- Dump all generated refresh tokens
SELECT * FROM refresh_tokens;


-- ========================================================
-- 2. Security & Operations Verification Queries
-- ========================================================

-- Verify all ACTIVE users in the default tenant
SELECT u.id, u.username, u.email, u.status, u.enabled, t.name as tenant_name
FROM users u
JOIN tenants t ON u.tenant_id = t.id
WHERE u.enabled = true 
  AND u.deleted = false 
  AND t.slug = 'default';

-- Verify all ACTIVE Roles
SELECT id, role_name, description, active
FROM roles
WHERE active = true 
  AND deleted = false;

-- Verify assigned user roles for a specific username (e.g. 'johndoe')
SELECT u.username, r.role_name, ur.active as mapping_active
FROM users u
JOIN user_roles ur ON ur.user_id = u.id
JOIN roles r ON ur.role_id = r.id
WHERE u.username = 'johndoe' 
  AND ur.deleted = false;

-- Verify active user profile mapping
SELECT u.username, up.first_name, up.last_name, up.display_name, up.company, up.timezone
FROM users u
JOIN user_profiles up ON up.user_id = u.id
WHERE u.deleted = false;

-- Verify active, non-revoked, and unexpired refresh tokens
SELECT rt.id, u.username, rt.token, rt.ip_address, rt.device_name, rt.expires_at, rt.revoked
FROM refresh_tokens rt
JOIN users u ON rt.user_id = u.id
WHERE rt.revoked = false 
  AND rt.expires_at > CURRENT_TIMESTAMP 
  AND rt.deleted = false;
