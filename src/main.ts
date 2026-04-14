import { GameManager } from './core/game-manager'

const appContainer = document.getElementById('app')
if (appContainer) {
    new GameManager(appContainer)
} else {
    console.error('No se encontro el contenedor #app')
}
