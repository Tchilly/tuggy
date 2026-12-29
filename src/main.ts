import '@fontsource/lilita-one';
import '@fontsource-variable/nunito';
import './style.css';
import { Game } from './game';

const game = new Game(document.querySelector<HTMLCanvasElement>('#stage')!, document.querySelector<HTMLElement>('#ui')!);
void game.start();
if (import.meta.env.DEV) (window as unknown as { game: Game }).game = game;
