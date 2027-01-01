// The one music player all screens share. A track asked for before it is decoded starts when it is ready.
import { MUSIC } from '../data/constants.js';
import { loadSettings } from '../core/Settings.js';
import { battleTrack } from './battleTracks.js';
import { decode } from './decode.js';

// wanted and playing.key are sound keys. track is title, battle or victory.
let wanted = null, track = null, playing = null, level = 1, quiet = false;
const asked = new Set();               // battle tracks sent for decoding

const volume = () => MUSIC.volume[track] * level * (quiet ? MUSIC.quiet : 1);

function start(game) {
  if (!wanted || playing?.key === wanted || !game.cache.audio.exists(wanted)) return;
  stop();
  const sound = game.sound.add(wanted, { loop: track !== 'victory', volume: volume() });
  sound.play();
  playing = { key: wanted, sound };
}

function stop() {
  playing?.sound.destroy();
  playing = null;
}

// Only the chosen battle track is decoded, because decoded music takes a lot of memory.
function battleKey(game) {
  const { id, url } = battleTrack(loadSettings().battleMusic), key = `music_${id}`;
  if (!asked.has(key) && game.sound.decodeAudio) { asked.add(key); decode(game.sound, key, url); }
  return key;
}

export const music = {
  get track() { return track; },
  play(scene, name) {
    level = loadSettings().music;
    quiet = false;
    track = name;
    wanted = name === 'battle' ? battleKey(scene.game) : `music_${name}`;
    if (playing && playing.key !== wanted) stop();
    start(scene.game);
    playing?.sound.setVolume(volume());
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
    playing?.sound.setVolume(volume());
  },
};
