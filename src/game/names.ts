import { colors, player, type Player } from './sim.ts';

// Store a single canonical name in each room. Its translation stays with the
// same participant through elimination, reconnects and language changes.
const names = new Map([
  ['Mochi', '小麻薯'],
  ['Pip', '皮皮'],
  ['Basil', '罗勒叶'],
  ['Taro', '芋圆'],
  ['Kiko', '奇可'],
  ['Bean', '小豆包'],
  ['Waffle', '华夫饼'],
  ['Dewdrop', '露珠'],
  ['Sunny', '小太阳'],
  ['Kiwi', '奇异果'],
  ['Maple', '枫糖'],
  ['Boba', '波波茶'],
  ['Marble', '弹珠'],
  ['Pico', '皮可'],
  ['Mango', '芒果酱'],
  ['Zippy', '闪电泡芙'],
  ['Miso', '味噌'],
  ['Pebble', '鹅卵石'],
  ['Cosmo', '宇宙糖'],
  ['Biscuit', '小曲奇'],
  ['Nori', '海苔卷'],
  ['Taffy', '太妃糖'],
  ['Rocket', '小火箭'],
  ['Clover', '四叶草'],
  ['Olive', '橄榄'],
  ['Skip', '跳跳糖'],
  ['Chai', '奶茶'],
  ['Bluebell', '蓝风铃'],
  ['Poppy', '泡芙'],
  ['Peanut', '花生米'],
  ['Comet', '小彗星'],
  ['Toffee', '焦糖'],
  ['Doodle', '涂鸦'],
  ['Fizz', '汽水'],
  ['Lychee', '荔枝'],
  ['Ginger', '姜饼'],
  ['Dumpling', '小汤圆'],
  ['Lotus', '小莲蓬'],
  ['Pesto', '青酱'],
  ['Cinnamon', '肉桂卷'],
  ['Minty', '薄荷糖'],
  ['Muffin', '松饼'],
  ['Melon', '哈密瓜'],
  ['Daisy', '小雏菊'],
  ['Yuzu', '柚子'],
  ['Berry', '莓莓'],
  ['Apricot', '杏子'],
  ['Breeze', '南风'],
  ['Momo', '白桃'],
  ['Jellybean', '软糖'],
  ['Cloudy', '小云朵'],
  ['Spark', '火花'],
  ['Mallow', '棉花糖'],
  ['Sprinkle', '彩糖'],
  ['Skipper', '小船长'],
  ['Cocoa', '可可'],
  ['Pudding', '布丁'],
  ['Luna', '月牙'],
  ['Honey', '蜂蜜'],
  ['Potato', '小土豆']
]);
export function runnerName(p: { id: number; name: string }, english: boolean) {
  return !english && p.id < 0 ? (names.get(p.name) ?? p.name) : p.name;
}

const starts = [
  ['Lime', '青柠'],
  ['Honey', '蜂蜜'],
  ['Sunny', '阳光'],
  ['Star', '星星'],
  ['Soda', '汽水'],
  ['Snow', '雪顶'],
  ['Peach', '蜜桃'],
  ['Ocean', '海盐'],
  ['Grape', '葡萄'],
  ['Mint', '薄荷'],
  ['Berry', '莓果'],
  ['Cloud', '云朵'],
  ['Amber', '琥珀'],
  ['Mango', '芒果'],
  ['Lunar', '月光'],
  ['Swift', '疾风']
];
const ends = [
  ['Sprout', '小芽'],
  ['Otter', '海獭'],
  ['Panda', '熊猫'],
  ['Bunny', '兔兔'],
  ['Puff', '泡芙'],
  ['Kiwi', '小鸟'],
  ['Fox', '小狐'],
  ['Finch', '麻雀'],
  ['Ray', '鳐鱼'],
  ['Bear', '小熊'],
  ['Kite', '风筝'],
  ['Seal', '海豹'],
  ['Cat', '猫咪'],
  ['Toast', '吐司'],
  ['Duck', '小鸭'],
  ['Star', '星星']
];
export function nickname(english: boolean, seed: number) {
  const i = english ? 0 : 1;
  return (
    starts[seed % starts.length][i] +
    (english ? ' ' : '') +
    ends[Math.floor(seed / starts.length) % ends.length][i]
  );
}
export function drawNickname(previous = -1) {
  const size = starts.length * ends.length;
  const chosen = Math.floor(Math.random() * (previous < 0 ? size : size - 1));
  return previous >= 0 && chosen >= previous ? chosen + 1 : chosen;
}
type Identity = { name: string; color: number };
export function assignSeat(
  others: Iterable<Identity>,
  requested: { name?: string; color?: number }
): Identity {
  const roster = Array.from(others);
  const taken = new Set(roster.map((p) => p.name.trim().toLowerCase()));
  const base = Array.from(
    (typeof requested.name === 'string' && requested.name.trim()) ||
      nickname(true, drawNickname())
  )
    .slice(0, 12)
    .join('');
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n++) {
    const suffix = ' ' + n;
    name =
      Array.from(base)
        .slice(0, 12 - suffix.length)
        .join('') + suffix;
  }
  const occupied = new Set(roster.map((p) => p.color));
  const wanted = Number(requested.color);
  const free = colors.map((_, i) => i).filter((i) => !occupied.has(i));
  return {
    name,
    color: free.includes(wanted)
      ? wanted
      : free[Math.floor(Math.random() * free.length)]
  };
}
export function fillBots(people: Player[], random = Math.random) {
  const taken = new Set<string>();
  const free = colors.map((_, i) => i);
  for (const p of people) {
    // Preserve reconnects and repair duplicate colours from older rooms.
    const idx = free.indexOf(p.color);
    p.color = free.splice(idx < 0 ? 0 : idx, 1)[0];
    taken.add(p.name.trim().toLowerCase());
  }
  const pool = [...names].filter(
    ([en, zh]) => !taken.has(en.toLowerCase()) && !taken.has(zh)
  );
  for (let i = people.length; i < 16; i++) {
    const [[name]] = pool.splice(Math.floor(random() * pool.length), 1);
    const [color] = free.splice(Math.floor(random() * free.length), 1);
    people.push(player(-i - 1, name, color, true));
  }
}
