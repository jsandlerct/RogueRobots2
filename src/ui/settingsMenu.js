// The switches shown on the pause and title screens, as Overlay buttons.
import { saveSettings } from '../core/Settings.js';
import { music } from '../systems/music.js';

const SWITCHES = [['Sound effects', 'sound'], ['Music', 'music'], ['Shake and flash', 'shake']];

export function settingsButtons(scene, settings) {
  return SWITCHES.map(([name, key]) => {
    const text = () => `${name}: ${settings[key] ? 'on' : 'off'}`;
    return {
      text: text(),
      onTap: button => {
        settings[key] = !settings[key];
        saveSettings(settings);
        if (key === 'music') music.setOn(scene, settings.music);
        button.setText(text());
      },
    };
  });
}
