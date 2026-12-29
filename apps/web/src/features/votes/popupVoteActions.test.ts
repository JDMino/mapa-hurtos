import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachVoteActions } from './popupVoteActions.ts'
import type { TurnstileInstance } from '../reports/TurnstileWidget.tsx'

const reportId = '22222222-2222-4222-8222-222222222222'
const sitekey = '1x00000000000000000000AA'

type FakeElement = {
  dataset: Record<string, string>
  hidden: boolean
  disabled: boolean
  textContent: string
  style: Record<string, string>
  click: () => void
  addEventListener: (type: string, listener: () => void) => void
  removeEventListener: (type: string, listener: () => void) => void
  replaceChildren: () => void
  appendChild: (node: FakeElement) => void
}

function makeElement(dataset: Record<string, string> = {}): FakeElement {
  const listeners = new Map<string, Set<() => void>>()
  return {
    dataset,
    hidden: false,
    disabled: false,
    textContent: '',
    style: {},
    click: () => {
      for (const listener of listeners.get('click') ?? []) listener()
    },
    addEventListener: (type, listener) => {
      const set = listeners.get(type) ?? new Set()
      set.add(listener)
      listeners.set(type, set)
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener)
    },
    replaceChildren: () => {},
    appendChild: () => {},
  }
}

function makePopupDom() {
  const captcha = makeElement()
  const feedback = makeElement()
  const question = makeElement()
  const confirm = makeElement({ voteKind: 'confirm' })
  const flag = makeElement({ voteKind: 'flag' })
  const container = {
    querySelector: (selector: string) =>
      selector === '[data-vote-captcha]'
        ? captcha
        : selector === '[data-vote-feedback]'
          ? feedback
          : selector === '[data-vote-question]'
            ? question
            : null,
    querySelectorAll: (selector: string) =>
      selector === '[data-vote-kind]' ? [confirm, flag] : [],
  }
  const root = { querySelector: (selector: string) => (selector === '[data-vote-actions]' ? container : null) }
  return { root, captcha, feedback, question, confirm, flag }
}

function stubTurnstile() {
  const callbacks: Array<{ sitekey: string; callback: (token: string) => void }> = []
  const removals: string[] = []
  const turnstile: TurnstileInstance = {
    render: (_container, options) => {
      callbacks.push({ sitekey: options.sitekey, callback: options.callback })
      return 'widget-1'
    },
    remove: (id) => {
      removals.push(id)
    },
    reset: () => {},
  }
  vi.stubGlobal('window', { turnstile })
  return { callbacks, removals }
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('attachVoteActions', () => {
  it('pide Turnstile al confirmar, envía el voto y marca el resultado en la UI', async () => {
    const dom = makePopupDom()
    const { callbacks } = stubTurnstile()
    const store = new Map<string, string>()
    vi.stubGlobal('window', {
      turnstile: (window as unknown as { turnstile: TurnstileInstance }).turnstile,
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
      },
    })
    const fetchMock = vi.fn(async () => Response.json({ ok: true }, { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)
    const onVoted = vi.fn()

    const handle = attachVoteActions({
      root: dom.root as unknown as HTMLElement,
      reportId,
      sitekey,
      onVoted,
    })
    dom.confirm.click()
    await flush()

    expect(callbacks).toHaveLength(1)
    expect(callbacks[0]?.sitekey).toBe(sitekey)
    callbacks[0]?.callback('XXXX.DUMMY.TOKEN.XXXX')
    await flush()

    expect(fetchMock).toHaveBeenCalledWith(`/api/reports/${reportId}/vote`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'confirm', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }),
    })
    expect(store.get(`mapa:vote:${reportId}`)).toBe('confirm')
    expect(dom.confirm.hidden).toBe(true)
    expect(dom.question.hidden).toBe(true)
    expect(dom.feedback.textContent).toContain('Gracias por tu voto')
    expect(onVoted).toHaveBeenCalledOnce()
    expect(dom.flag.disabled).toBe(false)
    handle.dispose()
  })

  it('muestra un mensaje claro y permite reintentar si la API rechaza el voto', async () => {
    const dom = makePopupDom()
    const { callbacks, removals } = stubTurnstile()
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'rate_limited' }, { status: 429 })))
    const onVoted = vi.fn()

    const handle = attachVoteActions({
      root: dom.root as unknown as HTMLElement,
      reportId,
      sitekey,
      onVoted,
    })
    dom.flag.click()
    await flush()
    callbacks[0]?.callback('XXXX.DUMMY.TOKEN.XXXX')
    await flush()

    expect(dom.feedback.textContent).toContain('Llegaste al límite diario de votos')
    expect(removals).toContain('widget-1')
    expect(dom.captcha.hidden).toBe(true)
    expect(dom.flag.disabled).toBe(false)
    expect(onVoted).not.toHaveBeenCalled()
    handle.dispose()
  })

  it('no adjunta acciones si falta la clave de Turnstile y limpia el widget al disposarse', async () => {
    const dom = makePopupDom()
    const { callbacks, removals } = stubTurnstile()
    const noSitekey = attachVoteActions({
      root: dom.root as unknown as HTMLElement,
      reportId,
      sitekey: undefined,
      onVoted: () => {},
    })
    dom.confirm.click()
    await flush()
    expect(callbacks).toHaveLength(0)
    noSitekey.dispose()

    const handle = attachVoteActions({
      root: dom.root as unknown as HTMLElement,
      reportId,
      sitekey,
      onVoted: () => {},
    })
    dom.confirm.click()
    await flush()
    expect(callbacks).toHaveLength(1)
    handle.dispose()
    expect(removals).toContain('widget-1')
    dom.flag.click()
    await flush()
    expect(callbacks).toHaveLength(1)
  })
})
