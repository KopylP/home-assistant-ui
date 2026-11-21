import { spawn, type ChildProcess } from 'node:child_process'
import { Duplex } from 'node:stream'
import WebSocket from 'ws'

const HOST = process.env.HA_SSH_HOST ?? 'root@homeassistant.local'

type Call = (message: Record<string, unknown>) => Promise<unknown>
type Waiter = { type: string; resolve: (result: unknown) => void; reject: (error: Error) => void }

// The HA ssh server forbids port forwarding, so the websocket runs over the stdio of a remote `nc`
// instead of a tunnel: `ssh host 'nc homeassistant 8123'` is the TCP connection.
export function stdioSocket(child: ChildProcess): Duplex {
  const socket = Duplex.from({ readable: child.stdout!, writable: child.stdin! } as never) as Duplex & Record<string, unknown>

  socket.setTimeout = () => socket
  socket.setNoDelay = () => socket
  socket.setKeepAlive = () => socket

  return socket
}

// With a command the websocket runs over that command's stdio; without one it is a plain connection to url.
export type Transport = { command?: string; args?: string[]; url: string }

export const coreTransport = (): Transport => ({
  command: 'ssh',
  args: [HOST, 'nc homeassistant 8123'],
  url: 'ws://homeassistant:8123/api/websocket',
})

// Authenticates with a long-lived access token from the environment (HA_TOKEN); the SSH add-on's own
// SUPERVISOR_TOKEN has no Core API access (401). The token is never stored in the repo.
export async function openHa<T>(transport: Transport, token: string, run: (call: Call) => Promise<T>): Promise<T> {
  const child = transport.command ? spawn(transport.command, transport.args ?? [], { stdio: ['pipe', 'pipe', 'inherit'] }) : undefined
  const socket = child ? new WebSocket(transport.url, { createConnection: () => stdioSocket(child) as never }) : new WebSocket(transport.url)
  const pending = new Map<number, Waiter>()
  let id = 0

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('websocket auth timed out')), 15000)

      socket.on('error', (error) => reject(new Error(`websocket failed: ${error.message}`)))
      socket.on('message', (data) => {
        const message = JSON.parse(String(data))

        if (message.type === 'auth_required') socket.send(JSON.stringify({ type: 'auth', access_token: token }))
        else if (message.type === 'auth_ok') (clearTimeout(timer), resolve())
        else if (message.type === 'auth_invalid') reject(new Error('auth_invalid'))
        else if (message.type === 'result') {
          const waiter = pending.get(message.id)

          pending.delete(message.id)
          if (message.success === true) waiter?.resolve(message)
          else waiter?.reject(new Error(`HA call ${waiter.type} failed: ${JSON.stringify(message.error ?? message)}`))
        }
      })
      socket.on('close', () => pending.forEach((waiter) => waiter.reject(new Error('websocket closed'))))
    })

    const call: Call = (message) =>
      new Promise((resolve, reject) => {
        id += 1
        const callId = id
        const timer = setTimeout(() => reject(new Error(`HA call timed out: ${message.type}`)), 15000)

        pending.set(callId, {
          type: String(message.type),
          resolve: (value) => (clearTimeout(timer), resolve(value)),
          reject: (error) => (clearTimeout(timer), reject(error)),
        })
        socket.send(JSON.stringify({ ...message, id: callId }))
      })

    return await run(call)
  } finally {
    socket.close()
    child?.kill()
  }
}

export async function withHa<T>(run: (call: Call) => Promise<T>): Promise<T> {
  const token = process.env.HA_TOKEN?.trim() ?? ''

  if (token === '') throw new Error('HA_TOKEN is not set: create a long-lived access token in the HA profile and export it')

  return openHa(coreTransport(), token, run)
}
