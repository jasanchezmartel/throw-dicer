import * as THREE from 'three'
import { TextureGenerator } from '../utils/texture-generator'

/**
 * Representa un Dado y su fÃ­sica simple independiente
 */
export class Dice {
    public mesh: THREE.Mesh
    private velocity: THREE.Vector3
    private angularVelocity: THREE.Vector3
    private isRolling: boolean = false
    private isFallen: boolean = false

    constructor(scene: THREE.Scene) {
        const geometry = new THREE.BoxGeometry(1, 1, 1)
        const materials = [
            new THREE.MeshStandardMaterial({ map: TextureGenerator.createDiceFaceTexture(1) }), // Derecha
            new THREE.MeshStandardMaterial({ map: TextureGenerator.createDiceFaceTexture(2) }), // Izquierda
            new THREE.MeshStandardMaterial({ map: TextureGenerator.createDiceFaceTexture(3) }), // Arriba
            new THREE.MeshStandardMaterial({ map: TextureGenerator.createDiceFaceTexture(4) }), // Abajo
            new THREE.MeshStandardMaterial({ map: TextureGenerator.createDiceFaceTexture(5) }), // Frente
            new THREE.MeshStandardMaterial({ map: TextureGenerator.createDiceFaceTexture(6) })  // Atrás
        ]

        this.mesh = new THREE.Mesh(geometry, materials)
        this.mesh.castShadow = true
        this.mesh.receiveShadow = true
        this.mesh.position.y = 0.5

        scene.add(this.mesh)

        this.velocity = new THREE.Vector3(0, 0, 0)
        this.angularVelocity = new THREE.Vector3(0, 0, 0)
    }

    public throwDice(startPos: THREE.Vector3, initialVelocity: THREE.Vector3, initialAngular: THREE.Vector3): void {
        this.mesh.position.copy(startPos)
        this.velocity.copy(initialVelocity)
        this.angularVelocity.copy(initialAngular)
        this.isRolling = true
        this.isFallen = false
        this.mesh.visible = true
    }

    public update(dt: number, walls: THREE.Box3[] = []): void {
        if (!this.isRolling) return

        this.velocity.y -= 15.0 * dt

        this.mesh.position.addScaledVector(this.velocity, dt)

        this.mesh.rotation.x += this.angularVelocity.x * dt
        this.mesh.rotation.y += this.angularVelocity.y * dt
        this.mesh.rotation.z += this.angularVelocity.z * dt

        this.velocity.x *= (1 - 0.5 * dt)
        this.velocity.z *= (1 - 0.5 * dt)
        this.angularVelocity.multiplyScalar(1 - 1.2 * dt)

        // Comprobar colisiones con paredes de agujeros (AABB)
        this.mesh.updateMatrixWorld()
        const diceBox = new THREE.Box3().setFromObject(this.mesh)
        
        for (const wall of walls) {
            if (diceBox.intersectsBox(wall)) {
                // Cálculo de superposición en cada eje (Penetration Resolution)
                const overlapX1 = diceBox.max.x - wall.min.x
                const overlapX2 = wall.max.x - diceBox.min.x
                const overlapZ1 = diceBox.max.z - wall.min.z
                const overlapZ2 = wall.max.z - diceBox.min.z

                // Escoger la menor superposición en X
                const overlapX = overlapX1 < overlapX2 ? overlapX1 : -overlapX2
                // Escoger la menor superposición en Z
                const overlapZ = overlapZ1 < overlapZ2 ? overlapZ1 : -overlapZ2

                // Resolver sobre el eje de menor penetración
                if (Math.abs(overlapX) < Math.abs(overlapZ)) {
                    this.mesh.position.x -= overlapX
                    this.velocity.x *= -0.5 // Rebote amortiguado
                    this.angularVelocity.z += (Math.random() - 0.5) * 8
                    this.angularVelocity.y += (Math.random() - 0.5) * 5
                } else {
                    this.mesh.position.z -= overlapZ
                    this.velocity.z *= -0.5 // Rebote amortiguado
                    this.angularVelocity.x += (Math.random() - 0.5) * 8
                    this.angularVelocity.y += (Math.random() - 0.5) * 5
                }
                
                // Actualizar cajón interno tras moverlo para futuras colisiones en este mismo frame
                this.mesh.updateMatrixWorld()
                diceBox.setFromObject(this.mesh)
            }
        }

        let onGround = false
        
        if (Math.abs(this.mesh.position.x) <= 10 && Math.abs(this.mesh.position.z) <= 10) {
            if (this.mesh.position.y <= 0.5) {
                this.mesh.position.y = 0.5
                onGround = true
                
                if (this.velocity.y < 0) {
                    this.velocity.y = -this.velocity.y * 0.4
                }

                this.velocity.x *= (1 - 2.5 * dt)
                this.velocity.z *= (1 - 2.5 * dt)
            }
        }

        if (this.mesh.position.y < -5) {
            this.isFallen = true
            this.isRolling = false
        }

        // Simular gravedad hacia cara estable si casi parado
        if (onGround && this.velocity.lengthSq() < 0.2) {
            // Fuerzas para caer por su peso (evitar quedarse en la arista)
            const snapX = Math.round(this.mesh.rotation.x / (Math.PI / 2)) * (Math.PI / 2)
            const snapZ = Math.round(this.mesh.rotation.z / (Math.PI / 2)) * (Math.PI / 2)
            
            const diffX = snapX - this.mesh.rotation.x
            const diffZ = snapZ - this.mesh.rotation.z
            
            // Si estÃ¡ muy inclinado, aÃ±adir torque hacia la estabilidad
            if (Math.abs(diffX) > 0.05 || Math.abs(diffZ) > 0.05) {
                this.angularVelocity.x += diffX * 15.0 * dt
                this.angularVelocity.z += diffZ * 15.0 * dt
            } else if (this.velocity.lengthSq() < 0.01 && this.angularVelocity.lengthSq() < 0.05) {
                // Ya estÃ¡ plano y sin casi velocidad
                this.isRolling = false
                this.velocity.set(0, 0, 0)
                this.angularVelocity.set(0, 0, 0)
                this.snapToClosestFace()
            }
        }
    }

    private snapToClosestFace(): void {
        this.mesh.rotation.x = Math.round(this.mesh.rotation.x / (Math.PI / 2)) * (Math.PI / 2)
        this.mesh.rotation.y = Math.round(this.mesh.rotation.y / (Math.PI / 2)) * (Math.PI / 2)
        this.mesh.rotation.z = Math.round(this.mesh.rotation.z / (Math.PI / 2)) * (Math.PI / 2)
    }

    public getTopFaceValue(): number {
        const normals = [
            new THREE.Vector3(1, 0, 0),
            new THREE.Vector3(-1, 0, 0),
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(0, -1, 0),
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(0, 0, -1)
        ]

        const values = [1, 2, 3, 4, 5, 6]
        
        let maxDot = -Infinity
        let topValue = 1

        const worldMatrix = this.mesh.matrixWorld
        const upVector = new THREE.Vector3(0, 1, 0)

        for (let i = 0; i < normals.length; i++) {
            const normal = normals[i].clone().transformDirection(worldMatrix)
            const dot = normal.dot(upVector)
            if (dot > maxDot) {
                maxDot = dot
                topValue = values[i]
            }
        }

        return topValue
    }

    public isRunning(): boolean {
        return this.isRolling
    }

    public hasFallen(): boolean {
        return this.isFallen
    }

    public getPosition(): THREE.Vector3 {
        return this.mesh.position
    }
}
