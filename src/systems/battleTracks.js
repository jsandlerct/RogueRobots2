// The battle tracks to choose from. One whose sound file is not in src/assets is left out.
import list from '../data/music.json';

const files = import.meta.glob('../assets/music_battle*.mp3', { eager: true, import: 'default', query: '?url' });

export const battleTracks = list.map(track => ({ ...track, url: files[`../assets/${track.file}`] })).filter(track => track.url);

// The track with this id, or the first one when it is not there.
export const battleTrack = id => battleTracks.find(track => track.id === id) ?? battleTracks[0];
