import { describe, expect, it } from 'vitest'
import { getLayerVisibility } from './layerVisibility.ts'

describe('getLayerVisibility', () => {
  it('muestra solo calor', () => {
    expect(getLayerVisibility('calor')).toEqual({ heat: 'visible', points: 'none' })
  })

  it('muestra solo puntos', () => {
    expect(getLayerVisibility('puntos')).toEqual({ heat: 'none', points: 'visible' })
  })

  it('muestra ambos por defecto funcionalmente', () => {
    expect(getLayerVisibility('ambos')).toEqual({ heat: 'visible', points: 'visible' })
  })
})
