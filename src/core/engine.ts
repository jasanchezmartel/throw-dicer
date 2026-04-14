import * as THREE from 'three'

export type Hole = { x: number, z: number, size: number, score: number }

export class Engine {
    public scene: THREE.Scene
    public camera: THREE.PerspectiveCamera
    public renderer: THREE.WebGLRenderer

    private renderLoop: ((deltaTime: number) => void) | null = null
    private clock: THREE.Clock

    public holes: Hole[] = []
    public holesGroup: THREE.Group
    public holeWalls: THREE.Box3[] = []

    constructor(container: HTMLElement) {
        this.scene = new THREE.Scene()
        this.scene.background = new THREE.Color(0x121212)
        
        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000)
        // La cÃ¡mara estÃ¡ en (0, 10, 15)
        this.camera.position.set(0, 10, 15)
        this.camera.lookAt(0, 0, 0)

        this.renderer = new THREE.WebGLRenderer({ antialias: true })
        this.renderer.setSize(window.innerWidth, window.innerHeight)
        this.renderer.shadowMap.enabled = true
        container.appendChild(this.renderer.domElement)

        this.clock = new THREE.Clock()
        this.holesGroup = new THREE.Group()
        this.scene.add(this.holesGroup)

        this.setupLights()
        this.setupEnvironment()

        window.addEventListener('resize', this.onWindowResize.bind(this))
    }

    private setupLights(): void {
        const ambientLight = new THREE.AmbientLight(0x404040, 1.5)
        this.scene.add(ambientLight)

        const dirLight = new THREE.DirectionalLight(0xffffff, 1)
        dirLight.position.set(5, 10, 5)
        dirLight.castShadow = true
        dirLight.shadow.mapSize.width = 1024
        dirLight.shadow.mapSize.height = 1024
        this.scene.add(dirLight)
    }

    private setupEnvironment(): void {
        // Suelo principal sin paredes para que pueda caer al vacío
        const planeGeo = new THREE.PlaneGeometry(20, 20)
        const planeMat = new THREE.MeshStandardMaterial({ color: 0x242424 })
        const plane = new THREE.Mesh(planeGeo, planeMat)
        plane.rotation.x = -Math.PI / 2
        plane.receiveShadow = true
        this.scene.add(plane)
    }

    public generateRandomHoles(): void {
        this.holesGroup.clear()
        this.holes = []
        this.holeWalls = []

        const holeConfigs = [
            { score: 10, color: 0x4ade80, count: 2 }, // Facil
            { score: 20, color: 0x2dd4bf, count: 1 }, // Facil
            { score: 30, color: 0xfacc15, count: 1 }, // Medio
            { score: 40, color: 0xfb923c, count: 1 }, // Medio
            { score: 50, color: 0xf87171, count: 1 }, // Dificil
            { score: 60, color: 0xef4444, count: 1 }  // Dificil
        ]

        holeConfigs.forEach(config => {
            for (let i=0; i<config.count; i++) {
                this.placeUniqueHole(config.score, config.color)
            }
        })
    }

    private placeUniqueHole(score: number, color: number): void {
        let maxAttempts = 100
        let placed = false
        const minDistance = 3.5 // Distancia entre agujeros y cámara mínima

        while (maxAttempts > 0 && !placed) {
            // Generar posición aleatoria en el tablero (de -8 a 8 para no salirse mucho)
            // Mantener alejado de (0, 8, 14) -> x: [-8, 8], z: [-8, 8]
            const x = (Math.random() - 0.5) * 16
            const z = (Math.random() - 0.5) * 16

            // Validar distancia mínima a la cÃ¡mara de origen de lanzamiento (proyecciÃ³n XZ donde camara x=0 z=15)
            const distToCam = Math.hypot(x - 0, z - 14)
            if (distToCam < 5) {
                maxAttempts--
                continue
            }

            let overlaps = false
            for (const h of this.holes) {
                const dist = Math.hypot(h.x - x, h.z - z)
                if (dist < minDistance) {
                    overlaps = true
                    break
                }
            }

            if (!overlaps) {
                // Crear agujero visual (un pequeño marco visual o depresion de color que actúe como crater)
                // Usaremos un plane levantado 0.01 pero podrÃ­an ser paredes mÃ¡s adelante
                const size = score >= 50 ? 2 : (score >= 30 ? 3 : 4) // Los dificiles son mas pequeños (lados inclinados abstraccion)
                
                const geo = new THREE.PlaneGeometry(size, size)
                const mat = new THREE.MeshStandardMaterial({ color: color, side: THREE.DoubleSide })
                const area = new THREE.Mesh(geo, mat)
                area.rotation.x = -Math.PI / 2
                area.position.set(x, 0.01, z)
                area.receiveShadow = true
                this.holesGroup.add(area)

                // Cajas colisionador pared simulado visual (lados inclinados representados por un marco)
                const wallH = 0.4
                const wallT = 0.5
                const materialBorder = new THREE.MeshStandardMaterial({ color: 0x333333 })
                
                const topWall = new THREE.Mesh(new THREE.BoxGeometry(size + wallT*2, wallH, wallT), materialBorder)
                topWall.position.set(x, wallH/2, z - size/2 - wallT/2)
                this.holesGroup.add(topWall)
                topWall.updateMatrixWorld()
                this.holeWalls.push(new THREE.Box3().setFromObject(topWall))

                const bottomWall = new THREE.Mesh(new THREE.BoxGeometry(size + wallT*2, wallH, wallT), materialBorder)
                bottomWall.position.set(x, wallH/2, z + size/2 + wallT/2)
                this.holesGroup.add(bottomWall)
                bottomWall.updateMatrixWorld()
                this.holeWalls.push(new THREE.Box3().setFromObject(bottomWall))

                const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, size), materialBorder)
                leftWall.position.set(x - size/2 - wallT/2, wallH/2, z)
                this.holesGroup.add(leftWall)
                leftWall.updateMatrixWorld()
                this.holeWalls.push(new THREE.Box3().setFromObject(leftWall))

                const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, size), materialBorder)
                rightWall.position.set(x + size/2 + wallT/2, wallH/2, z)
                this.holesGroup.add(rightWall)
                rightWall.updateMatrixWorld()
                this.holeWalls.push(new THREE.Box3().setFromObject(rightWall))

                this.holes.push({ x, z, size, score })
                placed = true
            }
            maxAttempts--
        }
    }

    private onWindowResize(): void {
        this.camera.aspect = window.innerWidth / window.innerHeight
        this.camera.updateProjectionMatrix()
        this.renderer.setSize(window.innerWidth, window.innerHeight)
    }

    public setRenderLoop(loop: (dt: number) => void): void {
        this.renderLoop = loop
    }

    public start(): void {
        this.renderer.setAnimationLoop(() => {
            const dt = Math.min(this.clock.getDelta(), 0.1) // Max dt 0.1 para evitar saltos en la fÃ­sica
            if (this.renderLoop) {
                this.renderLoop(dt)
            }
            this.renderer.render(this.scene, this.camera)
        })
    }
}
