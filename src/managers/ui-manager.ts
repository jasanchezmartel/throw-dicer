/**
 * GestiÃ³n de la interfaz de usuario en el DOM
 */
export class UIManager {
    private scoreBoard: HTMLElement
    private throwCounter: HTMLElement
    private powerContainer: HTMLElement
    private powerBar: HTMLElement
    private gameOverScreen: HTMLElement
    private finalScoreText: HTMLElement
    private restartBtn: HTMLElement

    constructor() {
        this.scoreBoard = document.getElementById('score-board')!
        this.throwCounter = document.getElementById('throw-counter')!
        this.powerContainer = document.getElementById('power-container')!
        this.powerBar = document.getElementById('power-bar')!
        this.gameOverScreen = document.getElementById('game-over-screen')!
        this.finalScoreText = document.getElementById('final-score-text')!
        this.restartBtn = document.getElementById('restart-btn')!
    }

    public updateMessage(message: string): void {
        this.scoreBoard.innerHTML = message
    }

    public showScore(faceValue: number, holeScore: number): void {
        let text = `Cara: <span class="highlight">${faceValue}</span>`
        if (holeScore > 0) {
            text += ` | Agujero (+${holeScore})`
        }
        text += `<br>Parcial: <span class="highlight">${faceValue + holeScore}</span>` // Asuminos que se suma o multiplica segun la logica
        
        this.scoreBoard.innerHTML = text
    }

    public setPowerVisibility(visible: boolean) {
        this.powerContainer.style.display = visible ? 'block' : 'none'
    }

    public updatePowerBar(percentage: number) {
        this.powerBar.style.width = `${Math.min(100, Math.max(0, percentage))}%`
    }

    public updateThrows(current: number, max: number, totalScore: number) {
        this.throwCounter.innerHTML = `Tiradas: ${current} / ${max}<br>Total: ${totalScore}`
    }

    public showGameOver(totalScore: number, onRestart: () => void) {
        this.gameOverScreen.style.display = 'block'
        this.finalScoreText.innerText = `Puntuación Total: ${totalScore}`
        
        this.restartBtn.onclick = () => {
            this.gameOverScreen.style.display = 'none'
            onRestart()
        }
    }
}
