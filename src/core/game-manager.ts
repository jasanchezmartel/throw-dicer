import * as THREE from 'three'
import { Engine } from './engine'
import { UIManager } from '../managers/ui-manager'
import { Dice } from '../entities/dice'
import { ScoreCalculator } from './score-calculator'

export class GameManager {
    private engine: Engine
    private uiManager: UIManager
    private dice: Dice
    
    private isWaitingForThrow: boolean = true
    private currentThrows: number = 0
    private maxThrows: number = 5
    private totalScore: number = 0

    // Mecanica de Fuerza
    private isCharging: boolean = false
    private chargeStartTime: number = 0
    private readonly MAX_CHARGE_SEC = 2.0 // 2 segundos al maximo

    private mousePosition: THREE.Vector2 = new THREE.Vector2(0, 0)
    private raycaster: THREE.Raycaster = new THREE.Raycaster()

    constructor(container: HTMLElement) {
        this.engine = new Engine(container)
        this.uiManager = new UIManager()
        this.dice = new Dice(this.engine.scene)
        
        this.engine.setRenderLoop(this.update.bind(this))
        
        window.addEventListener('keydown', this.handleKeyDown.bind(this))
        window.addEventListener('keyup', this.handleKeyUp.bind(this))
        window.addEventListener('mousedown', this.handleMouseDown.bind(this))
        window.addEventListener('mouseup', this.handleMouseUp.bind(this))
        window.addEventListener('mousemove', this.handleMouseMove.bind(this))

        this.resetGame()
        this.engine.start()
    }

    private handleMouseMove(e: MouseEvent): void {
        this.mousePosition.x = (e.clientX / window.innerWidth) * 2 - 1
        this.mousePosition.y = -(e.clientY / window.innerHeight) * 2 + 1
    }

    private resetGame(): void {
        this.currentThrows = 0
        this.totalScore = 0
        this.isWaitingForThrow = true
        this.isCharging = false
        this.engine.generateRandomHoles()
        this.uiManager.updateThrows(this.currentThrows, this.maxThrows, this.totalScore)
        this.uiManager.updateMessage('Mantén Click Izquierdo o Espacio para cargar fuerza')
        this.dice.mesh.visible = false
    }

    private beginCharge(): void {
        if (!this.isWaitingForThrow) return
        this.isCharging = true
        this.chargeStartTime = performance.now()
        this.uiManager.setPowerVisibility(true)
    }

    private releaseCharge(): void {
        if (!this.isCharging) return
        this.isCharging = false
        this.uiManager.setPowerVisibility(false)

        const elapsed = (performance.now() - this.chargeStartTime) / 1000
        const powerRatio = Math.min(elapsed / this.MAX_CHARGE_SEC, 1.0)
        
        this.throwDice(powerRatio)
    }

    private handleKeyDown(e: KeyboardEvent): void {
        if (e.code === 'Space' && !this.isCharging) {
            this.beginCharge()
        }
    }

    private handleKeyUp(e: KeyboardEvent): void {
        if (e.code === 'Space') {
            this.releaseCharge()
        }
    }

    private handleMouseDown(e: MouseEvent): void {
        if (e.target instanceof HTMLElement && e.target.id === 'restart-btn') return
        if (!this.isCharging) this.beginCharge()
    }

    private handleMouseUp(): void {
        if (this.isCharging) this.releaseCharge()
    }

    private throwDice(powerRatio: number): void {
        this.isWaitingForThrow = false
        this.currentThrows++
        this.uiManager.updateThrows(this.currentThrows, this.maxThrows, this.totalScore)
        this.uiManager.updateMessage('Rodando...')
        
        const startPos = new THREE.Vector3(0, 8, 14)

        // Calcular dirección con raycaster
        this.raycaster.setFromCamera(this.mousePosition, this.engine.camera)
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
        const target = new THREE.Vector3()
        const intersection = this.raycaster.ray.intersectPlane(plane, target)
        
        if (!intersection) {
            // Fallback
            target.set(0, 0, 0)
        }

        const dir = new THREE.Vector3().subVectors(target, startPos).normalize()
        
        // Multiplicar por potencia (Ajustado para menos exageración)
        const minForce = 2
        const maxExtraForce = 12
        const force = minForce + (powerRatio * maxExtraForce)
        
        const velocity = dir.multiplyScalar(force)
        velocity.y = 2 + (powerRatio * 4) // Añadir salto suave

        const angular = new THREE.Vector3(
            (Math.random() - 0.5) * 15,
            (Math.random() - 0.5) * 15,
            (Math.random() - 0.5) * 15
        )
        
        this.dice.throwDice(startPos, velocity, angular)
    }

    private update(dt: number): void {
        if (this.isCharging) {
            const elapsed = (performance.now() - this.chargeStartTime) / 1000
            const powerRatio = Math.min(elapsed / this.MAX_CHARGE_SEC, 1.0)
            this.uiManager.updatePowerBar(powerRatio * 100)
        }

        const wasRunning = this.dice.isRunning()
        this.dice.update(dt, this.engine.holeWalls) // Pasamos los muros!

        if (wasRunning && !this.dice.isRunning()) {
            this.onDiceStopped()
        }
    }

    private onDiceStopped(): void {
        if (this.dice.hasFallen()) {
            this.uiManager.updateMessage('¡Se ha caÃ­do por el vacÃ­o! (0 pts)')
            setTimeout(() => this.prepareNextThrow(), 2000)
            return
        }

        const topFace = this.dice.getTopFaceValue()
        const position = this.dice.getPosition()
        
        // En lugar de ser un multiplicador, el agujero da puntos que sumamos
        const holeScore = ScoreCalculator.getScoreFromCompartment(position.x, position.z, this.engine.holes) || 0
        
        // Regla: Se le aplicará el modificador correspondiente a la puntuación del dado...
        // Aqui asumiremos multiplicador si caen en agujero o suma directa. El texto decÃ­a "modificador correspondiente a la puntuaciÃ³n del dado", y las puntuaciones de agujero son "Agujero 1: 10 puntos".
        // Lo interpretaremos como FaceValue + HoleScore = Tirada, o FaceValue * (HoleScore/10) ... "se le aplicarÃ¡ el modificador correspondiente a la puntuaciÃ³n del dado". 
        // Asumamos Puntuacion = TopFace + HoleScore (aunque también puede ser multiplicar, vamos a sumar ambos o hacer una matematica sencilla). El prompt dice "modificador correspondiente". Vamos a sumar por la forma del UI anterior. No. Textual: "se le aplicará el modificador ... Agujero 1: 10 puntos". Haremos que score = faceValue * (holeScore / 10). O para que tenga mas sentido "Agujero 1: 10 puntos". => result = faceValue + holeScore (que no es modificador) o multiplicador.
        // Haremos Score = FaceValue + HoleScore
        const rollScore = topFace + holeScore
        this.totalScore += rollScore

        this.uiManager.showScore(topFace, holeScore)
        this.uiManager.updateThrows(this.currentThrows, this.maxThrows, this.totalScore)
        
        setTimeout(() => this.prepareNextThrow(), 2000)
    }

    private prepareNextThrow(): void {
        if (this.currentThrows >= this.maxThrows) {
            this.uiManager.showGameOver(this.totalScore, this.resetGame.bind(this))
        } else {
            this.isWaitingForThrow = true
            this.uiManager.updateMessage('Mantén Click Izquierdo o Espacio para cargar fuerza')
        }
    }
}
