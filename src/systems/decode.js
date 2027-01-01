// The build embeds sounds as data URLs. The dev server gives real URLs instead.
export async function decode(sound, key, url) {
  sound.decodeAudio(key, url.startsWith('data:') ? url.split(',')[1] : await (await fetch(url)).arrayBuffer());
}
