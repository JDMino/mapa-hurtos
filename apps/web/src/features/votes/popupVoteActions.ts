import type { VoteKind } from '@mapa/shared'
import { loadTurnstileScript } from '../reports/TurnstileWidget.tsx'
import { saveLocalVote, submitVote, voteErrorMessage, VoteError } from './voteApi.ts'

export type VoteActionsHandle = {
  dispose: () => void
}

type AttachVoteActionsOptions = {
  root: HTMLElement
  reportId: string
  sitekey: string | undefined
  onVoted: () => void
}

export function attachVoteActions({
  root,
  reportId,
  sitekey,
  onVoted,
}: AttachVoteActionsOptions): VoteActionsHandle {
  const container = root.querySelector<HTMLElement>('[data-vote-actions]')
  if (!container || !sitekey) return { dispose: () => {} }

  const captcha = container.querySelector<HTMLElement>('[data-vote-captcha]')
  const feedback = container.querySelector<HTMLElement>('[data-vote-feedback]')
  const question = container.querySelector<HTMLElement>('[data-vote-question]')
  const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-vote-kind]'))

  let widgetId: string | undefined
  let pendingKind: VoteKind | null = null
  let submitting = false
  let disposed = false

  const showFeedback = (message: string, isError: boolean) => {
    if (!feedback) return
    feedback.hidden = false
    feedback.textContent = message
    feedback.style.color = isError ? '#b91c1c' : '#166534'
  }

  const cleanupWidget = () => {
    if (widgetId) {
      window.turnstile?.remove(widgetId)
      widgetId = undefined
    }
    if (captcha) {
      captcha.hidden = true
      captcha.replaceChildren()
    }
  }

  const setButtonsDisabled = (disabled: boolean) => {
    for (const button of buttons) button.disabled = disabled
  }

  const handleVote = async (token: string) => {
    if (!pendingKind || submitting || disposed) return
    const kind = pendingKind
    submitting = true
    setButtonsDisabled(true)

    try {
      await submitVote(reportId, kind, token)
      if (disposed) return
      saveLocalVote(reportId, kind)
      cleanupWidget()
      pendingKind = null
      for (const button of buttons) button.hidden = true
      if (question) question.hidden = true
      showFeedback('Gracias por tu voto. Quedó registrado en este dispositivo.', false)
      onVoted()
    } catch (err) {
      if (disposed) return
      const code = err instanceof VoteError ? err.code : 'internal_error'
      showFeedback(voteErrorMessage(code), true)
      cleanupWidget()
      pendingKind = null
    } finally {
      submitting = false
      if (!disposed) setButtonsDisabled(false)
    }
  }

  const handleClick = (button: HTMLButtonElement) => {
    const kind = button.dataset.voteKind
    if (submitting || pendingKind || (kind !== 'confirm' && kind !== 'flag') || !captcha) return
    pendingKind = kind
    if (feedback) feedback.hidden = true
    captcha.hidden = false
    captcha.replaceChildren()

    loadTurnstileScript()
      .then(() => {
        if (disposed || !window.turnstile || !captcha) return
        widgetId = window.turnstile.render(captcha, {
          sitekey,
          callback: (token) => void handleVote(token),
          'expired-callback': () => showFeedback('La verificación venció. Volvé a intentarlo.', true),
          'error-callback': () => showFeedback('No se pudo cargar la verificación. Probá de nuevo.', true),
          theme: 'auto',
        })
      })
      .catch(() => showFeedback('No se pudo cargar la verificación. Probá de nuevo.', true))
  }

  const listeners = buttons.map((button) => {
    const listener = () => handleClick(button)
    button.addEventListener('click', listener)
    return { button, listener }
  })

  return {
    dispose: () => {
      disposed = true
      for (const { button, listener } of listeners) {
        button.removeEventListener('click', listener)
      }
      cleanupWidget()
    },
  }
}
