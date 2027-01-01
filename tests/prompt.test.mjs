import { EventEmitter } from 'node:events'
import { describe, expect, it } from 'vitest'
import { createPrompter } from '../scripts/lib/prompt.mjs'

class FakeTtyInput extends EventEmitter {
  constructor() {
    super()
    this.isTTY = true
    this.raw = false
    this.paused = true
  }

  setRawMode(value) {
    this.raw = value
  }

  resume() {
    this.paused = false
  }

  pause() {
    this.paused = true
  }
}

function makeOutput() {
  return {
    text: '',
    write(chunk) {
      this.text += String(chunk)
      return true
    },
  }
}

describe('createPrompter en TTY', () => {
  it('oculta la contraseña con * y permite preguntar después (reset)', async () => {
    const input = new FakeTtyInput()
    const output = makeOutput()
    const prompter = createPrompter({ input, output })

    const passwordPromise = prompter.password('Contraseña: ')
    input.emit('data', 'secreta\r')
    expect(await passwordPromise).toBe('secreta')
    expect(output.text).toBe('Contraseña: *******\n')
    expect(output.text).not.toContain('secreta')
    expect(input.raw).toBe(false)

    const questionPromise = prompter.question('Escribí RESET: ')
    input.emit('data', 'RESET\r')
    expect(await questionPromise).toBe('RESET')
    expect(output.text).toBe('Contraseña: *******\nEscribí RESET: RESET\n')
    expect(input.raw).toBe(false)
    prompter.close()
  })

  it('soporta backspace y descarta secuencias de escape', async () => {
    const input = new FakeTtyInput()
    const output = makeOutput()
    const prompter = createPrompter({ input, output })

    const promise = prompter.question('> ')
    input.emit('data', 'ab\u001b[Dc\u007fZ\r')
    expect(await promise).toBe('abZ')
  })

  it('cancela con Ctrl+C y rechaza la promesa', async () => {
    const input = new FakeTtyInput()
    const output = makeOutput()
    const prompter = createPrompter({ input, output })

    const promise = prompter.password('Contraseña: ')
    input.emit('data', '\u0003')
    await expect(promise).rejects.toThrow('Cancelado por el usuario.')
    expect(input.raw).toBe(false)
    expect(output.text).not.toContain('Contraseña: *')
  })
})
