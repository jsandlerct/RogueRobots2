// What a rank is worth, as numbers and as text.
export const statValue = (stat, rank) => stat.base + stat.perRank * rank;
export const launchValue = (stat, rank) => stat.launchBase + stat.launchPerRank * rank;

const number = (value, digits) => String(Number(value.toFixed(digits)));
const signed = (value, digits) => (value < 0 ? '−' : '+') + number(Math.abs(value), digits);


const withUnit = (stat, text) => `${text} ${stat.unit}`.trim();

export function describe(stat, rank) {
  const text = withUnit(stat, (stat.prefix ?? '') + number(statValue(stat, rank), stat.digits));
  return stat.launchBase ? `${text}, launch ${number(launchValue(stat, rank), 1)}` : text;
}

// "3 > 4 dmg, launch 9.2 > 10.4"
export function describeRange(stat, from, to) {
  const span = (value, digits) => `${number(value(stat, from), digits)} > ${number(value(stat, to), digits)}`;
  const text = withUnit(stat, span(statValue, stat.digits));
  return stat.launchBase ? `${text}, launch ${span(launchValue, 1)}` : text;
}

export function describeChange(stat, ranks) {
  const text = withUnit(stat, signed(stat.perRank * ranks, stat.digits));
  return stat.launchBase ? `${text}, ${signed(stat.launchPerRank * ranks, 1)}` : text;
}
