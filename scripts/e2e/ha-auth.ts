// Onboards a fresh test Home Assistant (once) and logs in with the fixed test user. Test environment only.
export const USER = { name: 'Test', username: 'test', password: 'test-password-1' }

const json = { 'Content-Type': 'application/json' }

export async function waitForHa(base: string, timeoutMs = 240000): Promise<void> {
  const until = Date.now() + timeoutMs

  while (Date.now() < until) {
    try {
      if ((await fetch(`${base}/manifest.json`)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }

  throw new Error('Home Assistant did not come up')
}

async function exchange(base: string, clientId: string, code: string) {
  const res = await fetch(`${base}/auth/token`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: clientId }),
  })

  if (!res.ok) throw new Error(`token exchange failed: ${res.status}`)

  return (await res.json()) as { access_token: string; refresh_token: string; expires_in: number }
}

async function onboard(base: string, clientId: string) {
  const res = await fetch(`${base}/api/onboarding/users`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({ client_id: clientId, ...USER, language: 'uk' }),
  })

  if (res.status === 403 || res.status === 404) return false // already onboarded

  if (!res.ok) throw new Error(`onboarding failed: ${res.status} ${await res.text()}`)

  const tokens = await exchange(base, clientId, ((await res.json()) as { auth_code: string }).auth_code)
  const auth = { ...json, Authorization: `Bearer ${tokens.access_token}` }

  await fetch(`${base}/api/onboarding/core_config`, { method: 'POST', headers: auth, body: '{}' })
  await fetch(`${base}/api/onboarding/analytics`, { method: 'POST', headers: auth, body: '{}' })
  await fetch(`${base}/api/onboarding/integration`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ client_id: clientId, redirect_uri: `${clientId}?auth_callback=1` }),
  })

  return true
}

export async function login(base: string, clientId: string) {
  await onboard(base, clientId)

  const redirect_uri = `${clientId}?auth_callback=1`
  const flow = (await (await fetch(`${base}/auth/login_flow`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({ client_id: clientId, handler: ['homeassistant', null], redirect_uri }),
  })).json()) as { flow_id: string }

  const done = (await (await fetch(`${base}/auth/login_flow/${flow.flow_id}`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({ client_id: clientId, username: USER.username, password: USER.password }),
  })).json()) as { result?: string; type: string }

  if (!done.result) throw new Error(`login failed: ${JSON.stringify(done)}`)

  return exchange(base, clientId, done.result)
}
