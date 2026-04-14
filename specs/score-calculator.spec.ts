import { describe, it, expect } from 'vitest'
import { ScoreCalculator } from '../src/core/score-calculator'

describe('ScoreCalculator', () => {
    const mockHoles = [
        { x: -4, z: -4, size: 3, score: 20 },
        { x: 4, z: -4, size: 3, score: 30 }
    ]

    it('devuelve null si cae fuera de cualquier compartimento', () => {
        const score = ScoreCalculator.getScoreFromCompartment(0, 0, mockHoles)
        expect(score).toBeNull()
    })

    it('devuelve la puntuacion 20 si cae dentro del primer agujero', () => {
        const score = ScoreCalculator.getScoreFromCompartment(-4, -4, mockHoles)
        expect(score).toBe(20)
    })

    it('devuelve la puntuacion 20 si cae en el borde del primer agujero', () => {
        const score = ScoreCalculator.getScoreFromCompartment(-2.5, -5.5, mockHoles)
        expect(score).toBe(20)
    })

    it('devuelve la puntuacion 30 si cae en el segundo agujero', () => {
        const score = ScoreCalculator.getScoreFromCompartment(4, -4, mockHoles)
        expect(score).toBe(30)
    })
})
