export class ScoreCalculator {
    /**
     * Calcula si una posicion cae dentro de algun compartimento y devuelve su multiplicador
     * Ahora los agujeros se manejan desde Engine/HoleManager.
     * Esta clase solo devuelve el calculador básico si es necesario, 
     * pero pasaremos a un modelo en el que el Engine provee los agujeros.
     */
    public static getScoreFromCompartment(x: number, z: number, holes: Array<{x: number, z: number, size: number, score: number}>): number | null {
        for (const hole of holes) {
            const halfSize = hole.size / 2
            if (Math.abs(x - hole.x) <= halfSize && Math.abs(z - hole.z) <= halfSize) {
                return hole.score
            }
        }
        return null // No cayó en ninguno
    }
}
