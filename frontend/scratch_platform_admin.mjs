import axios from 'axios'

const API_BASE = 'http://localhost:8080/api'

async function testPlatformAdmin() {
  console.log('=== Testing platform_admin login ===\n')

  // Step 1: Login via platform auth
  let platformToken = null
  try {
    const res = await axios.post(`${API_BASE}/v1/platform/auth/login`, {
      usernameOrEmail: 'platform_admin',
      password: 'AdminPassword123!',
    })
    const d = res.data?.data || res.data
    platformToken = d.accessToken
    console.log('✅ Platform admin login SUCCESS')
    console.log('   Roles:', JSON.stringify(d.roles))
    console.log('   Scope:', d.scope)
    console.log('   TenantId:', d.tenantId)
  } catch (e) {
    console.log('❌ Platform admin login FAILED:', e.response?.status, e.response?.data?.message || e.response?.data)
    return
  }

  if (!platformToken) return

  const h = { headers: { Authorization: `Bearer ${platformToken}` } }

  // Step 2: Test if platform_admin can invite moderators
  console.log('\n=== Testing invite moderator with platform_admin token ===')
  try {
    const res = await axios.post(`${API_BASE}/v1/admin/staff/invitations`,
      { email: 'test_mod_diag@test.com' },
      h
    )
    console.log('✅ Invite moderator SUCCESS:', res.status, res.data?.message)
  } catch (e) {
    console.log('❌ Invite moderator FAILED:', e.response?.status, e.response?.data?.message || JSON.stringify(e.response?.data))
  }

  // Step 3: Test list moderators
  console.log('\n=== Testing list moderators with platform_admin token ===')
  try {
    const res = await axios.get(`${API_BASE}/v1/admin/staff/moderators`, h)
    const data = res.data?.data || res.data
    const list = data?.content ?? data?.data?.content ?? (Array.isArray(data) ? data : [])
    console.log('✅ List moderators SUCCESS:', list.length, 'moderators')
  } catch (e) {
    console.log('❌ List moderators FAILED:', e.response?.status, e.response?.data?.message)
  }

  // Step 4: Try regular login with platform_admin
  console.log('\n=== Testing regular login with platform_admin ===')
  try {
    const res = await axios.post(`${API_BASE}/v1/auth/login`, {
      tenantSlug: 'default',
      usernameOrEmail: 'platform_admin',
      password: 'AdminPassword123!',
    })
    const d = res.data?.data || res.data
    console.log('✅ Regular login SUCCESS')
    console.log('   Roles:', JSON.stringify(d.roles))
    const regularToken = d.accessToken
    
    // Try invite with regular token
    try {
      await axios.post(`${API_BASE}/v1/admin/staff/invitations`,
        { email: 'test_mod_diag2@test.com' },
        { headers: { Authorization: `Bearer ${regularToken}` } }
      )
      console.log('✅ Invite with regular token: SUCCESS')
    } catch (e) {
      console.log('❌ Invite with regular token FAILED:', e.response?.status, e.response?.data?.message)
    }
  } catch (e) {
    console.log('❌ Regular login FAILED:', e.response?.status, e.response?.data?.message)
  }
}

testPlatformAdmin().catch(console.error)
