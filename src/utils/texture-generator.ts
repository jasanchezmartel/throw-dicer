import * as THREE from 'three'

export class TextureGenerator {
    public static createDiceFaceTexture(number: number): THREE.CanvasTexture {
        const canvas = document.createElement('canvas')
        canvas.width = 256
        canvas.height = 256
        const context = canvas.getContext('2d')!

        // Fondo oscuro
        context.fillStyle = '#222222'
        context.fillRect(0, 0, 256, 256)

        // Borde interior
        context.strokeStyle = '#555555'
        context.lineWidth = 10
        context.strokeRect(10, 10, 236, 236)

        // Puntos/Texto
        context.fillStyle = '#ffffff'
        context.font = 'bold 120px Inter, Arial'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText(number.toString(), 128, 128)

        const texture = new THREE.CanvasTexture(canvas)
        texture.anisotropy = 4 // Mejor calidad
        return texture
    }
}
