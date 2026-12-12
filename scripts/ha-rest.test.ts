import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { haRest } from './ha-rest'

let server: Server
let port = 0
const seen: { method?: string; url?: string; auth?: string; body: string }[] = []

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = ''

    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, body })
      res.writeHead(req.url?.endsWith('/missing') ? 404 : 200, { 'content-type': 'application/json' })
      res.end(JSON.stringify(req.url?.endsWith('/missing') ? { message: 'Resource not found' } : { result: 'ok' }))
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  port = (server.address() as AddressInfo).port
})

afterAll(() => server.close())

describe('haRest', () => {
  test('sends JSON with the token to a plain URL and returns status and body', async () => {
    const rest = haRest({ url: `ws://127.0.0.1:${port}/api/websocket` }, 'token-1')
    const result = await rest('POST', '/api/config/automation/config/nocturne_x', { alias: 'x' })

    expect(result).toEqual({ status: 200, body: { result: 'ok' } })
    expect(seen.at(-1)).toEqual({ method: 'POST', url: '/api/config/automation/config/nocturne_x', auth: 'Bearer token-1', body: '{"alias":"x"}' })
  })

  test('runs over the stdio of a command, as over `ssh host nc homeassistant 8123`', async () => {
    // A stand-in for the remote nc: pipes its stdio to the test server.
    const nc = `const s=require('net').connect(${port},'127.0.0.1');process.stdin.pipe(s);s.pipe(process.stdout)`
    const rest = haRest({ command: process.execPath, args: ['-e', nc], url: 'ws://homeassistant:8123/api/websocket' }, 'token-2')
    const result = await rest('DELETE', '/api/config/automation/config/missing')

    expect(result).toEqual({ status: 404, body: { message: 'Resource not found' } })
    expect(seen.at(-1)).toMatchObject({ method: 'DELETE', auth: 'Bearer token-2' })
  })
})
