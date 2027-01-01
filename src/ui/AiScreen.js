// The attacking AI's screen beside the room. It watches the whole wave: it gloats when the server is hit,
// and winces at a long chain.
import { AI_SCREEN as A, COLOR, DEPTH } from '../data/constants.js';
import story from '../data/story.json';
import { label } from './Button.js';
import { faceTexture } from './AiFace.js';

export default class AiScreen {
  constructor(scene, id) {
    Object.assign(this, { scene, id, mood: 'calm', moodMs: 0, talkMs: 0, clock: 0 });
    this.color = Number(story[id].color);
    const y = A.y + A.size / 2;
    ['calm', 'gloat', 'hurt'].forEach(mood => faceTexture(scene, id, mood));     // painted now, not in the fight
    this.glow = scene.add.rectangle(A.x, y, A.size + 16, A.size + 16, this.color, 0.25);
    this.face = scene.add.image(A.x, y, faceTexture(scene, id)).setDisplaySize(A.size, A.size);
    this.frame = scene.add.rectangle(A.x, y, A.size, A.size).setStrokeStyle(4, this.color);
    this.name = label(scene, A.x, A.y + A.size + 18, story[id].name, 22).setOrigin(0.5).setTint(this.color);
    this.parts = [this.glow, this.face, this.frame, this.name];
    this.parts.forEach((part, i) => part.setDepth(DEPTH.hud + i * 0.01).setScrollFactor(0));
    this.scale = this.face.scale;
  }

  setVisible(on) { this.parts.forEach(part => part.setVisible(on)); }

  talk() { this.talkMs = A.talkMs; }

  feel(mood) {
    if (this.mood === 'hurt' && mood === 'gloat' && this.moodMs > 0) return;      // a good chain is enjoyed to the end
    this.mood = mood;
    this.moodMs = A.moodMs;
    this.face.setTexture(faceTexture(this.scene, this.id, mood));
  }

  onEvent(event) {
    if (event.type === 'serverHit') this.feel('gloat');
    if (event.chain?.size >= A.hurtChain) this.feel('hurt');
  }

  update(ms) {
    this.clock += ms;
    this.talkMs -= ms;
    if (this.moodMs > 0 && (this.moodMs -= ms) <= 0) {
      this.mood = 'calm';
      this.face.setTexture(faceTexture(this.scene, this.id));
    }
    const shake = this.mood === 'hurt' ? Math.sin(this.clock / 18) * 5 * Math.max(0, this.moodMs / A.moodMs) : 0;
    const beat = this.talkMs > 0 ? Math.abs(Math.sin(this.clock / 90)) : 0;
    this.face.setX(A.x + shake).setScale(this.scale * (1 - beat * 0.04));
    this.glow.setAlpha(this.talkMs > 0 ? 0.5 + beat : 0.35 + Math.sin(this.clock / 700) * 0.2);
  }
}
