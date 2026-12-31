// The one music player all screens share. A track asked for before it is decoded starts when it is ready.
import { MUSIC } from '../data/constants.js';
import { loadSettings } from '../core/Settings.js';

let wanted = null, playing = null, level = 1, quiet = false;

const keyOf = track => `music_${track}`;
const volumeOf = track => MUSIC.volume[track] * level * (quiet ? MUSIC.quiet : 1);

function start(game) {
  if (!wanted || playing?.track === wanted || !game.cache.audio.exists(keyOf(wanted))) return;
  stop();
  const sound = game.sound.add(keyOf(wanted), { loop: wanted !== 'victory', volume: volumeOf(wanted) });
  sound.play();
  playing = { track: wanted, sound };
}

function stop() {
  playing?.sound.destroy();
  playing = null;
}

export const music = {
  play(scene, track) {
    level = loadSettings().music;
    quiet = false;
    const again = wanted === track;
    wanted = track;
    if (playing && !again) stop();
    start(scene.game);
    playing?.sound.setVolume(volumeOf(playing.track));
  },
  // Called when a track has been decoded.
  ready(game) { start(game); },
  // Also ends the pause menu's quiet, so that the slider is heard as it will sound in play.
  setLevel(value) {
    level = value;
    this.setQuiet(false);
  },
  setQuiet(value) {
    quiet = value;
    playing?.sound.setVolume(volumeOf(playing.track));
  },
};
