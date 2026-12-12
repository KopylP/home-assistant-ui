import { spawn } from 'node:child_process'
import { request } from 'node:http'
import { stdioSocket, type Transport } from './ha-ws'

export type Rest = (method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown) => Promise<{ status: number; body: unknown }>

// HA's REST API on the same transport as the websocket: a plain URL in the test HA, the stdio of
// `ssh host 'nc homeassistant 8123'` for the live one (the HA ssh server forbids port forwarding).
// One connection per call; the token is a long-lived access token from the environment, never stored.
export function haRest(transport: Transport, token: string): Rest {
  const base = new URL(transport.url.replace(/^ws/, 'http'))

  return (method, path, body) =>
    new Promise((resolve, reject) => {
      const child = transport.command ? spawn(transport.command, transport.args ?? [], { stdio: ['pipe', 'pipe', 'inherit'] }) : undefined
      const payload = body === undefined ? undefined : JSON.stringify(body)
      const req = request(
        {
          host: base.hostname,
          port: base.port,
          method,
          path,
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', connection: 'close', ...(payload ? { 'content-length': Buffer.byteLength(payload) } : {}) },
          // Node uses createConnection only when no agent is given; a plain URL gets a fresh agent, no keep-alive.
          ...(child ? { createConnection: () => stdioSocket(child) as never } : { agent: false }),
        },
        (res) => {
          let text = ''

          res.setEncoding('utf8')
          res.on('data', (chunk) => (text += chunk))
          res.on('end', () => {
            child?.kill()
            try {
              resolve({ status: res.statusCode ?? 0, body: text === '' ? null : JSON.parse(text) })
            } catch {
              resolve({ status: res.statusCode ?? 0, body: text })
            }
          })
        },
      )

      req.setTimeout(15000, () => req.destroy(new Error(`HA ${method} ${path} timed out`)))
      req.on('error', (error) => (child?.kill(), reject(error)))
      req.end(payload)
    })
}
