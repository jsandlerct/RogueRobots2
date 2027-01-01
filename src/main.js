import Phaser from 'phaser';
import { CANVAS_W, CANVAS_H, COLOR, FONT, TITLE_FONT } from './data/constants.js';
import titleFontUrl from './assets/russo-one.woff2';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import WaveScene from './scenes/WaveScene.js';
import PromptScene from './scenes/PromptScene.js';
import FineTuningScene from './scenes/FineTuningScene.js';
import MenuScene from './scenes/MenuScene.js';
import HowToScene from './scenes/HowToScene.js';
import GuideScene from './scenes/GuideScene.js';
import VictoryScene from './scenes/VictoryScene.js';
import StoryScene from './scenes/StoryScene.js';
import TrapScene from './scenes/TrapScene.js';
import PlacementScene from './scenes/PlacementScene.js';

const FONT_WAIT_MS = 1500;
const titleFont = async () => document.fonts.add(await new FontFace(TITLE_FONT, `url(${titleFontUrl})`).load());
const fontReady = Promise.allSettled([document.fonts?.load(`20px ${FONT}`), titleFont()]);
const giveUp = new Promise(done => setTimeout(done, FONT_WAIT_MS));

Promise.race([fontReady, giveUp]).then(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: CANVAS_W,
    height: CANVAS_H,
    backgroundColor: COLOR.bg,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 3 },
    scene: [BootScene, TitleScene, StoryScene, PromptScene, FineTuningScene, TrapScene, PlacementScene, WaveScene, VictoryScene, MenuScene, HowToScene, GuideScene],
  });
  if (import.meta.env.DEV || location.hash === '#debug') window.game = game;
});
