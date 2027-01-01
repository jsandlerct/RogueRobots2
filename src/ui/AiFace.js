// The textures of an AI's face, painted when first needed.
import story from '../data/story.json';
import { FACE_PX, paintFace } from './faces.js';

export const cssColor = speaker => speaker.color.replace('0x', '#');

// mood is 'calm', 'gloat' or 'hurt'. Returns the texture's key.
export function faceTexture(scene, id, mood = 'calm') {
  const key = `face_${id}_${mood}`;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, FACE_PX, FACE_PX);
    paintFace(texture.getContext(), id, mood, cssColor(story[id]));
    texture.refresh();
  }
  return key;
}
