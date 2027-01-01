// Choosing the battle music. Each track is heard as soon as it is tapped, and is remembered.
import { saveSettings } from '../core/Settings.js';
import { battleTrack, battleTracks } from '../systems/battleTracks.js';
import { music } from '../systems/music.js';
import Overlay from './Overlay.js';

// The row for the settings menu, or nothing while there is only one track.
export const musicRow = onTap => (battleTracks.length > 1 ? [{ text: 'Battle music', onTap }] : []);

// show(overlay) keeps the menu on screen, replacing the one before it. done() goes back.
export function musicMenu(scene, settings, show, done) {
  const chosen = battleTrack(settings.battleMusic);
  show(new Overlay(scene, {
    title: 'BATTLE MUSIC', rowW: 510, rowH: 108,
    buttons: [
      ...battleTracks.map(track => ({
        text: `${track.name}\n${track.credit}${track === chosen ? ' (on)' : ''}`, lit: track === chosen,
        onTap: () => {
          settings.battleMusic = track.id;
          saveSettings(settings);
          music.play(scene, 'battle');
          musicMenu(scene, settings, show, done);
        },
      })),
      { text: 'Done', main: true, onTap: done },
    ],
  }));
}
