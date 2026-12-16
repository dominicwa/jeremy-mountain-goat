// Starts the game in #game. window.jeremy is a handle for the console (and the smoke test).
import { start } from './game.js';
import { TERRAIN, EASY, HARD, GOAT, CAMERA } from './config.js';

const game = start(document.getElementById('game'));
window.jeremy = { game, TERRAIN, EASY, HARD, GOAT, CAMERA };
