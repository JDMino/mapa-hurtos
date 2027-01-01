import { createInterface } from 'node:readline/promises'

/** Encola líneas de stdin redirigido para no perder las que llegan juntas. */
function createPipedReader(input, output) {
  const rl = createInterface({ input, output, terminal: false })
  const lines = []
  const waiters = []
  rl.on('line', (line) => {
    const waiter = waiters.shift()
    if (waiter) waiter.resolve(line)
    else lines.push(line)
  })
  rl.on('close', () => {
    for (const waiter of waiters.splice(0)) {
      waiter.reject(new Error('Entrada incompleta: se cerró stdin.'))
    }
  })
  return {
    question(prompt) {
      output.write(prompt)
      if (lines.length > 0) return Promise.resolve(lines.shift())
      return new Promise((resolvePromise, reject) => {
        waiters.push({ resolve: resolvePromise, reject })
      })
    },
    password(prompt) {
      return this.question(prompt)
    },
    close() {
      rl.close()
    },
  }
}

/**
 * Lector interactivo de un solo uso por línea. Controla raw mode a mano para
 * poder mezclar preguntas normales y contraseñas ocultas sin pelear con readline
 * (en Windows, readline y el eco manual duplicaban caracteres y trababan el
 * siguiente prompt).
 */
function createTtyReader(input, output) {
  let active = null
  let rawEnabled = false
  let skipLeadingLf = false

  const detach = () => {
    input.removeListener('data', onData)
    if (rawEnabled) {
      input.setRawMode(false)
      rawEnabled = false
    }
    input.pause()
  }

  function onData(chunk) {
    if (!active) return
    const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8')
    for (const ch of text) {
      if (!active) break
      if (skipLeadingLf) {
        skipLeadingLf = false
        if (ch === '\n') continue
      }
      if (ch === '\u0003') {
        const { reject } = active
        active = null
        output.write('\n')
        detach()
        reject(new Error('Cancelado por el usuario.'))
        return
      }
      if (ch === '\u0004') {
        if (active.value.length === 0) {
          const { reject } = active
          active = null
          output.write('\n')
          detach()
          reject(new Error('Entrada incompleta: se cerró stdin.'))
          return
        }
        continue
      }
      if (active.escape) {
        if (!active.csi && (ch === '[' || ch === 'O')) {
          active.csi = true
        } else if (ch >= '@' && ch <= '~') {
          active.escape = false
          active.csi = false
        }
        continue
      }
      if (ch === '\u001b') {
        active.escape = true
        active.csi = false
        continue
      }
      if (ch === '\r' || ch === '\n') {
        if (ch === '\r') skipLeadingLf = true
        const { value, resolve } = active
        active = null
        output.write('\n')
        detach()
        resolve(value)
        return
      }
      if (ch === '\u007f' || ch === '\b') {
        if (active.value.length > 0) {
          active.value = active.value.slice(0, -1)
          output.write('\b \b')
        }
        continue
      }
      if (ch < ' ') continue
      active.value += ch
      output.write(active.mask ? '*' : ch)
    }
  }

  function ask(prompt, mask) {
    return new Promise((resolve, reject) => {
      active = { value: '', mask, escape: false, csi: false, resolve, reject }
      output.write(prompt)
      if (!rawEnabled) {
        input.setRawMode(true)
        rawEnabled = true
      }
      input.resume()
      input.on('data', onData)
    })
  }

  return {
    question: (prompt) => ask(prompt, false),
    password: (prompt) => ask(prompt, true),
    close() {
      if (!active) return
      const { reject } = active
      active = null
      detach()
      reject(new Error('Cancelado por el usuario.'))
    },
  }
}

/** Prompts reutilizables para scripts de admin (TTY interactivo o stdin redirigido). */
export function createPrompter(options = {}) {
  const input = options.input ?? process.stdin
  const output = options.output ?? process.stderr
  const useRawMode = Boolean(input.isTTY && typeof input.setRawMode === 'function')
  const reader = useRawMode ? createTtyReader(input, output) : createPipedReader(input, output)
  return {
    question: (prompt) => reader.question(prompt),
    /** Compatibilidad: en TTY el lector ya no mantiene readline abierto. */
    closeTextInput: () => {},
    password: (prompt) => reader.password(prompt),
    close: () => reader.close(),
  }
}
