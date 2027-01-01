// The settings shown in the game menu and on the title screen, as Overlay rows. onMusic opens the battle music menu.
import { FX } from '../data/constants.js';
import { saveSettings } from '../core/Settings.js';
import AudioSystem from '../systems/AudioSystem.js';
import { musicRow } from './musicMenu.js';
import { music } from '../systems/music.js';

export function settingsRows(scene, settings, onMusic) {
  const volume = (name, key, more) => ({
    slider: true, name, value: settings[key], ...more,
    onChange: value => {
      settings[key] = value;
      saveSettings(settings);
      if (key === 'music') music.setLevel(value);
    },
  });
  const shake = () => `Shake and flash: ${settings.shake ? 'on' : 'off'}`;
  const sample = new AudioSystem(scene, settings);
  return [
    volume('Sound effects', 'sound', { onRelease: () => sample.play('clang', FX.punchVolume) }),
    volume('Music', 'music'),
    ...musicRow(onMusic),
    {
      text: shake(),
      onTap: button => {
        settings.shake = !settings.shake;
        saveSettings(settings);
        button.setText(shake());
      },
    },
  ];
}
