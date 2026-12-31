// Picks jokes without repeats: nothing comes back until everything in its list has had a turn.
const keyOf = item => item.id ?? item;

export default class Fresh {
  constructor() { this.used = new Set(); }

  pick(list, rng) {
    let left = list.filter(item => !this.used.has(keyOf(item)));
    if (!left.length) {
      list.forEach(item => this.used.delete(keyOf(item)));
      left = list;
    }
    const item = rng.pick(left);
    this.used.add(keyOf(item));
    return item;
  }
}

// Shared by all screens, so a second run also starts with new lines.
export const fresh = new Fresh();
