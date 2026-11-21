import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { WebSocketServer } from 'ws'
import { openHa } from './ha-ws'

const TOKEN = 'secret'
let port = 0
const server = createServer()
const wss = new WebSocketServer({ server })

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'auth_required' }))
  ws.on('message', (raw) => {
    const m = JSON.parse(String(raw))

    if (m.type === 'auth') ws.send(JSON.stringify({ type: m.access_token === TOKEN ? 'auth_ok' : 'auth_invalid' }))
    else if (m.type === 'fail') ws.send(JSON.stringify({ type: 'result', id: m.id, success: false, error: { code: 'x' } }))
    else ws.send(JSON.stringify({ type: 'result', id: m.id, success: true, result: { echo: m.type } }))
  })
})

beforeAll(() => new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => ((port = (server.address() as AddressInfo).port), resolve()))))
afterAll(() => void server.close())

const transport = () => ({ command: 'nc', args: ['127.0.0.1', String(port)], url: `ws://127.0.0.1:${port}/core/websocket` })

test('calls resolve over a stdio-piped tcp connection and failures reject', async () => {
  await openHa(transport(), TOKEN, async (call) => {
    expect(await call({ type: 'ping' })).toMatchObject({ result: { echo: 'ping' } })
    await expect(call({ type: 'fail' })).rejects.toThrow('HA call fail failed')
  })
})

test('a wrong token rejects with auth_invalid', async () => {
  await expect(openHa(transport(), 'nope', async () => 1)).rejects.toThrow('auth_invalid')
})
