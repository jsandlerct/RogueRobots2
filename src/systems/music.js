// The one music player all screens share. A track asked for before it is decoded starts when it is ready.
import { MUSIC } from '../data/constants.js';
import { loadSettings } from '../core/Settings.js';

let wanted = null, playing = null, on = true, quiet = false;

const keyOf = track => `music_${track}`;
const volumeOf = track => (on ? MUSIC.volume[track] * (quiet ? MUSIC.quiet : 1) : 0);

function start(game) {
  if (!on || !wanted || playing?.track === wanted || !game.cache.audio.exists(keyOf(wanted))) return;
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
    on = loadSettings().music;
    quiet = false;
    const again = wanted === track;
    wanted = track;
    if (playing && !again) stop();
    start(scene.game);
    playing?.sound.setVolume(volumeOf(playing.track));
  },
  // Called when a track has been decoded.
  ready(game) { start(game); },
  setOn(scene, value) {
    on = value;
    if (on) start(scene.game); else stop();
  },
  setQuiet(value) {
    quiet = value;
    playing?.sound.setVolume(volumeOf(playing.track));
  },
};
