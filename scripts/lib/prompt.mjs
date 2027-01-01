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
    close() {
      rl.close()
    },
  }
}

/** Oculta la contraseña con '*' cuando la terminal soporta raw mode. */
function promptPassword(input, output, prompt) {
  output.write(prompt)
  return new Promise((resolvePromise, reject) => {
    let value = ''
    const cleanup = () => {
      input.removeListener('data', onData)
      input.setRawMode(false)
      input.pause()
    }
    const onData = (chunk) => {
      for (const ch of chunk.toString('utf8')) {
        if (ch === '\r' || ch === '\n') {
          cleanup()
          output.write('\n')
          resolvePromise(value)
          return
        }
        if (ch === '\u0003') {
          cleanup()
          output.write('\n')
          reject(new Error('Cancelado por el usuario.'))
          return
        }
        if (ch === '\u007f' || ch === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1)
            output.write('\b \b')
          }
          continue
        }
        if (ch < ' ') continue
        value += ch
        output.write('*')
      }
    }
    input.setRawMode(true)
    input.resume()
    input.on('data', onData)
  })
}

/** Prompts reutilizables para scripts de admin (TTY interactivo o stdin redirigido). */
export function createPrompter() {
  const input = process.stdin
  const output = process.stderr
  const useRawMode = Boolean(input.isTTY && typeof input.setRawMode === 'function')
  let reader
  if (useRawMode) {
    const rl = createInterface({ input, output, terminal: true })
    reader = { question: (prompt) => rl.question(prompt), close: () => rl.close() }
  } else {
    reader = createPipedReader(input, output)
  }
  return {
    question: (prompt) => reader.question(prompt),
    /** En TTY, libera stdin antes de leer con setRawMode. */
    closeTextInput: () => {
      if (useRawMode) reader.close()
    },
    password: (prompt) =>
      useRawMode ? promptPassword(input, output, prompt) : reader.question(prompt),
    close: () => reader.close(),
  }
}
