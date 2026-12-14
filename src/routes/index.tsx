import { course } from '~/game/courses';
import { runnerName, nickname, drawNickname } from '~/game/names';
import type { Quality } from '~/game/resolution';
import '@fontsource/fredoka/latin-600.css';
import { createFileRoute } from '@tanstack/react-router';
import { seo } from '~/utils/seo';
import { useState, useRef, useEffect } from 'react';
import {
  Volume2,
  CircleHelp,
  Maximize,
  Dices,
  Check,
  Plus,
  UsersRound,
  RefreshCw
} from 'lucide-react';
import { colors, quota, C, lines, crosswind, respawnS } from '~/game/sim';
import '@fontsource/lilita-one/latin-400.css';
import '~/styles/game.css';
export const Route = createFileRoute('/')({
  head: () =>
    seo({
      title: 'Sprout Island · 萌芽岛',
      description:
        '选择你的方块芽，和朋友在线挑战随机抽取的三条赛道和一场决赛。',
      path: '/'
    }),
  component: Game
});
function Logo() {
  return (
    <h1 className="logo" aria-label="Sprout Island">
      <svg viewBox="0 0 480 254" role="img">
        <defs>
          {['#fff96c', '#ffffff'].map((c, i) => (
            <linearGradient key={i} id={'fill' + i} x2="0" y2="1">
              <stop stopColor={c} />
              <stop offset="1" stopColor={i ? '#c6f7ff' : '#91e725'} />
            </linearGradient>
          ))}
        </defs>
        <g stroke="#0a5367" strokeWidth="10" strokeLinejoin="round">
          <path
            fill="#68cc28"
            d="M245 67Q180 58 193 24Q226 10 246 51Q253 4 296 11Q317 46 245 67Z"
          />
          <path
            stroke="none"
            fill="#c9f237"
            d="M253 48Q262 14 293 15Q265 27 253 48M202 28Q225 25 237 46Z"
          />
        </g>
        {['SPROUT', 'ISLAND'].map((word, i) => (
          <g key={word} transform={i ? 'translate(0 94)' : 'translate(0 0)'}>
            {[0, 1, 2, 3].map((j) => (
              <g
                key={j}
                fill={
                  j === 3
                    ? 'url(#fill' + i + ')'
                    : ['#0c5970', '#0c5970', '#3baa64'][j]
                }
                stroke={['#fffef5', '#084e62', '#084e62', '#084e62'][j]}
                strokeWidth={[32, 22, 18, 4][j]}
                strokeLinejoin="round"
                transform={'translate(0 ' + [9, 10, 5, 0][j] + ')'}
              >
                <text
                  x="240"
                  y="135"
                  textAnchor="middle"
                  fontSize="119"
                  textLength={i ? 379 : 426}
                  lengthAdjust="spacingAndGlyphs"
                >
                  {word}
                </text>
              </g>
            ))}
          </g>
        ))}
        {[
          [37, 166, 1],
          [444, 139, 0.88],
          [388, 30, 0.52],
          [61, 34, 0.52]
        ].map(([x, y, s]) => (
          <path
            key={x}
            transform={`translate(${x} ${y}) scale(${s})`}
            fill="#ffda25"
            stroke="white"
            strokeWidth="6"
            d="M0-25 Q5-4 23 0Q4 4 0 25Q-4 4-23 0Q-5-4 0-25Z"
          />
        ))}
      </svg>
    </h1>
  );
}
import { client } from '~/game/client';
import type { Snapshot } from '~/game/sim';
import {
  VolumeX,
  Copy,
  X,
  LogOut,
  ArrowLeft,
  ArrowRight,
  Trophy,
  Play,
  Bot,
  Wind
} from 'lucide-react';
const titles = [
  '',
  '睡莲跷跷板',
  '橘子快跑',
  '云端跳跳鼓',
  '最后一瓣',
  '糖果流水线',
  '雪岭穿梭',
  '星际列车',
  '霓虹棋盘'
];
const englishTitles = [
  '',
  'Lily Seesaw',
  'Orange Run',
  'Cloud Bounce',
  'Last Petal',
  'Candy Factory',
  'Frost Pass',
  'Star Express',
  'Neon Grid'
];
const goals = [
  '',
  '踩过黄旗码头，躲开横浪，冲向灯塔！',
  '躲开滚橘，跳过风车下的沟壑，跑到山顶！',
  '踩准移动鼓面，在金鼓上起跳，按住空格滑翔！',
  '跳过扫杆，躲开红叉！剩两人进入三局两胜。',
  '逆着传送带跑，找准压糖机升起的时机，跳过缺口！',
  '冰面提前转向，穿过每道旗门，跳过雪球！',
  '瞄准移动列车，按住空格滑翔，避开红色激光！',
  '跳过冲击波，离开打叉的地板！最后两人三局两胜。'
];
function Game() {
  const [en, english] = useState(false);
  const nickSeed = useRef(-1);
  const l = (zh: string, english: string) => (en ? english : zh);
  const displayName = (p?: { id: number; name: string }) =>
    p && runnerName(p, en);

  const ref = useRef<HTMLCanvasElement>(null);
  const [f, state] = useState<Snapshot | null>(null),
    [note, notify] = useState(''),
    [error, fail] = useState(''),
    [modal, show] = useState(''),
    [code, change] = useState(''),
    [name, edit] = useState(''),
    [color, pick] = useState(0),
    [mute, toggle] = useState(false),
    [quality, setQuality] = useState<Quality>('high'),
    [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);
  const [api] = useState(() => client(state, notify, setBusy));
  function switchLang(value: boolean) {
    if (!f && nickSeed.current >= 0) edit(nickname(value, nickSeed.current));
    api.en = value;
    english(value);
    document.documentElement.lang = value ? 'en' : 'zh-CN';
    localStorage.setItem('sprout.language', value ? 'en' : 'zh');
  }
  function select(i: number) {
    api.color = i;
    pick(i);
  }
  useEffect(() => {
    const pref = localStorage.getItem('sprout.graphics');
    if (pref === 'performance' || pref === 'ultra')
      setQuality((api.quality = pref));
    nickSeed.current = drawNickname();
    select(Math.floor(Math.random() * colors.length));
    const selected = localStorage.getItem('sprout.language');
    switchLang(
      selected ? selected === 'en' : navigator.language.startsWith('en')
    );
    const q = new URLSearchParams(location.search).get('room');
    const saved = JSON.parse(sessionStorage.getItem('sprout') || 'null');
    if (q && saved?.code === q) {
      nickSeed.current = -1;
      select(saved.color);
      edit(saved.name);
      api.join(saved.name, q, saved.token);
    } else if (q) {
      change(q);
      show('join');
    }
    const canvas = ref.current!;
    const observer = new MutationObserver(() =>
      setResolution(
        canvas.width +
          ' × ' +
          canvas.height +
          ' · ' +
          (canvas.dataset.backend ?? '')
      )
    );
    observer.observe(canvas, {
      attributes: true,
      attributeFilter: ['width', 'height', 'data-backend']
    });
    let stop: (() => void) | undefined,
      active = true;
    import('~/game/view')
      .then(async (v) => {
        if (active) {
          stop = await v.mount(ref.current!, api);
          if (!active) stop();
        }
      })
      .catch((e) => {
        console.error(e);
        fail(
          api.en
            ? 'Enable hardware acceleration and reload to play.'
            : '3D 初始化失败，请开启硬件加速后重试'
        );
      });
    return () => {
      active = false;
      observer.disconnect();
      stop?.();
      api.audio.dispose();
      api.leave(false);
    };
  }, [api]);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => notify(''), 3400);
    return () => clearTimeout(timer);
  }, [note]);
  useEffect(() => {
    if (f) {
      show('');
      const self = f.seats.find((m) => m.id === api.id);
      if (self) {
        if (self.name !== name) {
          edit(self.name);
          nickSeed.current = -1;
        }
        select(self.color);
      }
    }
  }, [!!f]);
  const w = f?.w,
    home = !w || w.phase === 'lobby',
    me = w?.people.find((p) => p.id === api.id),
    host = f?.host === api.id;
  const map = w ? course(w) : 0,
    stageNames = en ? englishTitles : titles;
  const alive = w?.people.filter((p) => !p.out && !p.rank) ?? [],
    target = alive.find((p) => p.id === api.watch) ?? alive[0];
  const medalists =
    w?.phase === 'end'
      ? w.order.map((id) => w.people.find((p) => p.id === id)!)
      : [];
  const focus = me && !me.out && !me.rank ? me : target;
  const duelists = w?.duel
    ? w.people.filter((p) => !p.out || p.crowns === 2)
    : [];
  const progress =
    focus && w && w.round < 4
      ? Math.max(0, Math.min(100, (100 * focus.s) / lines[map]))
      : 0;
  function cycle(n: number) {
    api.watch =
      alive[(alive.indexOf(target) + n + alive.length) % alive.length]?.id ?? 0;
    if (f) state({ ...f });
  }
  function share() {
    const invite = location.origin + '/?room=' + f?.code;
    if (!navigator.clipboard) {
      notify(invite);
      return;
    }
    navigator.clipboard
      .writeText(invite)
      .then(() => notify(l('邀请链接已复制', 'Invite link copied')))
      .catch(() => notify(invite));
  }
  function join(c = '') {
    api.join(
      name.trim() || nickname(en, drawNickname()),
      c.toUpperCase().trim()
    );
  }
  const swatches = (
    <div className="swatches">
      {colors.map((c, i) => (
        <button
          key={i}
          title={
            (en
              ? [
                  'Lime',
                  'Coral',
                  'Butter yellow',
                  'Mint',
                  'Sky blue',
                  'Lilac',
                  'Rose',
                  'Tangerine',
                  'Pearl',
                  'Cobalt',
                  'Pine',
                  'Ruby',
                  'Violet',
                  'Cocoa',
                  'Cyan',
                  'Slate'
                ]
              : [
                  '青柠绿',
                  '珊瑚橙',
                  '奶黄',
                  '薄荷',
                  '天蓝',
                  '淡紫',
                  '玫红',
                  '橘黄',
                  '珍珠白',
                  '宝蓝',
                  '松绿',
                  '红宝石',
                  '紫罗兰',
                  '可可',
                  '湖蓝',
                  '石板灰'
                ])[i]
          }
          className={color === i ? 'chosen' : ''}
          style={{ backgroundColor: c }}
          onClick={() => select(i)}
        >
          {color === i && <Check size={24} strokeWidth={4} />}
        </button>
      ))}
    </div>
  );
  function closeDialog() {
    if (busy && modal === 'join') api.leave();
    show('');
  }
  const leave = () => {
    api.leave();
    show('');
    change('');
  };
  return (
    <main
      className="game"
      lang={en ? 'en' : 'zh-CN'}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) {
          api.audio.unlock();
          api.sound();
        }
      }}
    >
      <canvas
        ref={ref}
        aria-label={l('萌芽岛 3D 场景', 'Sprout Island 3D scene')}
      />
      <div className="nameplates" aria-hidden="true" />
      <div className="runner-pin" aria-hidden="true" hidden />
      <aside>
        {home && (
          <button
            className="language"
            title={l('Switch to English', '切换至中文')}
            onClick={() => switchLang(!en)}
          >
            {l('EN', '中')}
          </button>
        )}
        <button
          title={mute ? l('开启声音', 'Unmute') : l('静音', 'Mute')}
          onClick={() => {
            api.mute = !mute;
            api.audio.mute(api.mute);
            toggle(!mute);
          }}
        >
          {mute ? <VolumeX /> : <Volume2 />}
        </button>
        {home && (
          <>
            <button
              title={l('玩法说明', 'How to play')}
              onClick={() => show('help')}
            >
              <CircleHelp />
            </button>
            <button
              title={l('全屏', 'Fullscreen')}
              onClick={() => {
                (document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
                ).catch(() =>
                  notify(
                    l(
                      '请在独立浏览器窗口中全屏',
                      'Open the game in a separate window for fullscreen.'
                    )
                  )
                );
              }}
            >
              <Maximize />
            </button>
          </>
        )}
      </aside>
      {home ? (
        <>
          <div className="intro">
            <Logo />
            {!f ? (
              <section className="panel">
                <label htmlFor="nickname">{l('你的昵称', 'Nickname')}</label>
                <div className="nick">
                  <input
                    id="nickname"
                    maxLength={12}
                    value={name}
                    onChange={(e) => {
                      nickSeed.current = -1;
                      edit(e.target.value);
                    }}
                    placeholder={l('输入昵称', 'Enter name')}
                  />
                  <button
                    title={l('随机昵称', 'Random nickname')}
                    onClick={() => {
                      nickSeed.current = drawNickname(nickSeed.current);
                      edit(nickname(en, nickSeed.current));
                    }}
                  >
                    <Dices />
                  </button>
                </div>
                <label>{l('选择颜色', 'Choose a color')}</label>
                {swatches}
                <div className="actions">
                  <button
                    className="cta"
                    disabled={busy}
                    onClick={() => join()}
                  >
                    <Plus />
                    {busy
                      ? l('连接中…', 'Connecting…')
                      : l('创建房间', 'Create room')}
                  </button>
                  <button
                    className="cta blue"
                    disabled={busy}
                    onClick={() => show('join')}
                  >
                    <UsersRound />
                    {l('加入房间', 'Join room')}
                  </button>
                </div>
              </section>
            ) : (
              <section className="panel room">
                <label>
                  {l('房间码', 'Room code')} <strong>{f.code}</strong>
                  <button
                    title={l('复制邀请链接', 'Copy invite link')}
                    onClick={share}
                  >
                    <Copy size={19} />
                  </button>
                </label>
                <div className="seats">
                  {f.seats.map((m) => (
                    <div key={m.id}>
                      {m.name}
                      {m.id === api.id ? l('（你）', ' (you)') : ''}
                      <small>
                        {!m.online
                          ? l('重连中', 'Reconnecting')
                          : m.id === f.host
                            ? l('房主', 'Host')
                            : ''}
                      </small>
                    </div>
                  ))}
                </div>
                <p>
                  <Bot /> {l('8 关随机抽 4 关', '4 of 8 courses')} ·{' '}
                  {16 - f.seats.length} {l('个机器人', 'bots')}
                </p>
                <small>
                  {l(
                    '房主退出或刷新页面后，房间将解散。',
                    'The room closes if the host leaves or reloads.'
                  )}
                </small>
                <div className="actions">
                  <button title={l('离开房间', 'Leave room')} onClick={leave}>
                    <LogOut />
                  </button>
                  <button className="cta blue" onClick={share}>
                    {l('邀请好友', 'Invite')}
                  </button>
                  <button
                    disabled={!host}
                    className="cta"
                    onClick={() => api.send('start')}
                  >
                    {host
                      ? l('开始比赛', 'Start race')
                      : l('等待房主', 'Waiting for host')}
                  </button>
                </div>
              </section>
            )}
          </div>
          <div className="spin">
            <RefreshCw size={17} />
            {l('拖动旋转角色', 'Drag to rotate')}
          </div>
        </>
      ) : (
        <>
          {w.phase !== 'end' && (
            <div className="hud">
              <b>
                {w.round}/4{' · '}
                {stageNames[map]}
              </b>
              <b>
                {w.round < 4
                  ? l('晋级 ', 'Qualified ') + w.order.length + ' / ' + quota(w)
                  : w.duel
                    ? l('决胜局', 'Duel')
                    : l('生存 ', 'Left ') +
                      alive.length +
                      ' / ' +
                      w.people.length}
              </b>
              {w.round !== 4 && (
                <b>
                  {w.phase === 'run'
                    ? Math.ceil(w.timer)
                    : w.phase === 'ready'
                      ? C.race
                      : 0}{' '}
                  {l('秒', 's')}
                </b>
              )}
            </div>
          )}
          {w.phase === 'run' && focus && w.round < 4 && (
            <div className="course-meter">
              <div>
                <span>
                  {
                    [
                      [],
                      [
                        l('睡莲湾', 'Lily Bay'),
                        l('横浪浮石', 'Whitecaps'),
                        l('双线渡船', 'Twin Ferries'),
                        l('逆浪码头', 'High Tide')
                      ],
                      [
                        l('橘子坡', 'Citrus Hill'),
                        l('风车沟壑', 'Windmill'),
                        l('苹果摆阵', 'Apple Pass'),
                        l('峡谷飞跃', 'High Gorge')
                      ],
                      [
                        l('弹跳鼓', 'Bounce'),
                        l('移动鼓', 'Drift'),
                        l('横风上升', 'Crosswind'),
                        l('彩虹冲刺', 'Rainbow Run')
                      ],
                      [],
                      [
                        l('软糖带', 'Gummy Lane'),
                        l('焦糖裂谷', 'Caramel Gap'),
                        l('三色压糖机', 'Sugar Press'),
                        l('急速烘焙', 'Hot Batch')
                      ],
                      [
                        l('冰湖', 'Ice Lake'),
                        l('移动旗门', 'Slalom'),
                        l('滚雪球', 'Snowballs'),
                        l('终点弯道', 'Final Turn')
                      ],
                      [
                        l('太空港', 'Spaceport'),
                        l('卫星站', 'Satellite'),
                        l('星环站', 'Ring Station'),
                        l('星际快线', 'Hyperdrive')
                      ]
                    ][map][focus.cp]
                  }
                </span>
                <span>{Math.floor(progress)}%</span>
              </div>
              <div className="track">
                <i style={{ width: progress + '%' }} />
                {[1, 2, 3].map((n) => (
                  <em
                    key={n}
                    className={focus.cp >= n ? 'saved' : ''}
                    style={{
                      left: (respawnS(map, n) / lines[map]) * 100 + '%'
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          {w.duel && w.phase !== 'end' && (
            <div className="duel-score">
              {duelists.map((p) => (
                <span key={p.id}>
                  <span className="duel-name">
                    {p.id === api.id ? l('你', 'YOU') : displayName(p)}
                  </span>
                  <strong>{p.crowns}</strong>
                </span>
              ))}
            </div>
          )}
          {w.phase === 'ready' && (
            <div className="go">
              {w.duel && map === 8
                ? l(
                    '先赢两局夺冠！波速加快，留意脚下红叉。',
                    'First to two! Jump the faster waves and avoid marked tiles.'
                  )
                : w.duel
                  ? l(
                      '先赢两局夺冠！跳过扩散光环和双扫杆。',
                      'First to two wins! Jump the pulse and both bars.'
                    )
                  : en
                    ? [
                        '',
                        'Land at the yellow flags, then race past the wave!',
                        'Dodge the oranges and jump the windmill gap!',
                        'Jump from gold drums and hold Space to glide!',
                        'Jump the bars and dodge X petals. Last two duel!',
                        'Fight the belts, slip under raised presses and jump the gaps!',
                        'Steer early on ice, pass every gate and jump the snowballs!',
                        'Glide to moving cars and dodge the red lasers!',
                        'Jump waves and leave marked tiles. Last two duel!'
                      ][map]
                    : goals[map]}
              <strong>{Math.ceil(w.timer)}</strong>
            </div>
          )}
          {w.phase === 'run' &&
            (me && !me.out && !me.rank ? (
              <div className="status">
                <Wind />
                {map === 8
                  ? l(
                      '红叉即将坠落 · 跳过光波',
                      'Avoid X tiles · Jump the wave'
                    )
                  : map === 7
                    ? l(
                        '按住空格滑翔 · 预判列车',
                        'Hold Space to glide · Lead the train'
                      )
                    : map === 6
                      ? l(
                          '提前转向 · 穿过旗门',
                          'Steer early · Pass through gates'
                        )
                      : map === 5
                        ? l(
                            '避开压糖机 · 跳过缺口',
                            'Dodge presses · Jump gaps'
                          )
                        : map === 3 && crosswind(me.s)
                          ? crosswind(me.s) > 0
                            ? l('横风向右 · 向左修正', 'Wind → · Steer left')
                            : l('横风向左 · 向右修正', 'Wind ← · Steer right')
                          : map === 1 && me.cp === 2
                            ? l(
                                '预判渡船落点 · 跳过旋桨',
                                'Lead the ferry · Jump the oar'
                              )
                            : map === 2 && me.cp >= 2
                              ? l(
                                  '绕开苹果 · 箭头处起跳滑翔',
                                  'Dodge apples · Glide at arrows'
                                )
                              : me.slide
                                ? l('滑行中', 'Sliding')
                                : me.used
                                  ? l('冲扑已用', 'Dive used')
                                  : l('Shift　空中冲扑', 'Shift · Air dive')}
              </div>
            ) : (
              <div className="status">
                <button
                  title={l('上一位', 'Previous player')}
                  onClick={() => cycle(-1)}
                >
                  <ArrowLeft />
                </button>
                {me?.rank
                  ? l('已晋级', 'Qualified')
                  : me
                    ? l('已淘汰', 'Out')
                    : l('观战', 'Watching')}{' '}
                · {displayName(target)}
                {target?.bot ? l('（机器人）', ' (bot)') : ''}
                <button
                  title={l('下一位', 'Next player')}
                  onClick={() => cycle(1)}
                >
                  <ArrowRight />
                </button>
                <button title={l('离开', 'Leave')} onClick={leave}>
                  <LogOut size={19} />
                </button>
              </div>
            ))}
          {w.phase === 'score' && (
            <section className="panel result">
              <h2>
                {me?.rank
                  ? l('成功晋级！', 'Qualified!')
                  : me
                    ? l('本轮淘汰', 'Eliminated')
                    : l('本轮结束', 'Round over')}
              </h2>
              <p>
                {w.order.length} {l('人晋级', 'qualified')} ·{' '}
                {l('下一关', 'Next')} {stageNames[w.route[w.round]]} ·{' '}
                {Math.ceil(w.timer)}
                {l(' 秒', 's')}
              </p>
              <div className="seats">
                {w.order.map((id, i) => {
                  const p = w.people.find((a) => a.id === id)!;
                  return (
                    <div key={id}>
                      <strong>{i + 1}</strong>
                      {displayName(p)} {p.bot && <Bot size={18} />}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {w.phase === 'end' && (
            <div className="award">
              <h2>
                <Trophy aria-hidden="true" />
                <span>{displayName(medalists[0])}</span>
                {l('夺冠！', ' wins!')}
                {w.duel && medalists[1] && (
                  <strong>
                    {medalists[0].crowns} – {medalists[1].crowns}
                  </strong>
                )}
              </h2>
              <ol aria-label={l('前三名', 'Top three')}>
                {medalists.map((p, i) => (
                  <li
                    key={p.id}
                    style={{
                      left: 'var(--place-x-' + i + ')',
                      top: 'var(--place-y-' + i + ')'
                    }}
                  >
                    <span className="sr-only">
                      {
                        [
                          l('金牌', 'Gold'),
                          l('银牌', 'Silver'),
                          l('铜牌', 'Bronze')
                        ][i]
                      }
                    </span>
                    {p.bot && <Bot aria-label={l('机器人', 'Bot')} />}
                    <b title={displayName(p)}>{displayName(p)}</b>
                    {p.id === api.id && <em>{l('你', 'YOU')}</em>}
                  </li>
                ))}
              </ol>
              <div className="actions">
                <button className="cta blue" onClick={leave}>
                  {l('返回首页', 'Home')}
                </button>
                <button
                  className="cta"
                  disabled={!host}
                  onClick={() => api.send('start')}
                >
                  {host
                    ? l('再来一局', 'Play again')
                    : l('等待房主', 'Waiting for host')}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {modal && home && (
        <div className="veil" onClick={closeDialog}>
          <section
            className="panel dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              aria-label={l('关闭', 'Close')}
              className="close"
              onClick={closeDialog}
            >
              <X />
            </button>
            {modal === 'join' ? (
              <>
                <h2>{l('加入房间', 'Join room')}</h2>
                <label>{l('你的昵称', 'Nickname')}</label>
                <div className="nick">
                  <input
                    value={name}
                    maxLength={12}
                    onChange={(e) => {
                      nickSeed.current = -1;
                      edit(e.target.value);
                    }}
                  />
                </div>
                {swatches}
                <label>{l('房间码', 'Room code')}</label>
                <div className="nick">
                  <input
                    autoFocus
                    value={code}
                    placeholder={l('输入 5 位房间码', '5-character room code')}
                    onKeyDown={(e) => {
                      if (
                        e.key === 'Enter' &&
                        !busy &&
                        code.trim().length === 5
                      )
                        join(code);
                    }}
                    maxLength={5}
                    onChange={(e) => change(e.target.value.toUpperCase())}
                  />
                </div>
                <button
                  className="cta blue"
                  disabled={busy || code.trim().length !== 5}
                  onClick={() => join(code)}
                >
                  <Play />
                  {busy
                    ? l('连接中…', 'Connecting…')
                    : l('加入房间', 'Join room')}
                </button>
              </>
            ) : (
              <>
                <h2>{l('萌芽岛 · 玩法说明', 'How to play')}</h2>
                <p>
                  {l(
                    '每局从 6 条赛道随机抽 3 条，依次晋级 10 人、6 人和 4 人。决赛随机抽到最后一瓣或霓虹棋盘，滚轮可调整镜头。',
                    'Race 3 of 6 random courses. The field narrows from 16 to 10, 6 and 4. The final is Last Petal or Neon Grid. Scroll to zoom.'
                  )}
                </p>
                <p>
                  {l(
                    'W A S D　移动　·　鼠标拖动　转向',
                    'WASD to move · Drag to turn'
                  )}
                </p>
                <p>
                  {l(
                    '空格　跳跃，按住滑翔，松开收叶',
                    'Space to jump. Hold to glide, release to fold your leaves.'
                  )}
                </p>
                <p>
                  {l(
                    'Shift　空中冲扑一次，落地滑行半秒',
                    'Shift to dive once per jump. Slide for half a second on landing.'
                  )}
                </p>
                <p>
                  {l(
                    '每条赛道有三个存档点。过渡船要预判横移，苹果峡谷要助跑滑翔，升降鼓要顶风修正。冰面提前转向，压糖机抬起再过，跳向移动列车时按住滑翔。决赛避开红叉，最后两人三局两胜。',
                    'Hit all three checkpoints. Lead the ferries, glide over ravines and steer into the wind. Steer early on ice, dodge candy presses and glide to moving trains. Avoid X marks in the final. Last two duel for two wins.'
                  )}
                </p>
                <div className="resolution">
                  <span>{l('画质', 'Graphics')}</span>
                  <output>{resolution}</output>
                </div>
                <div
                  className="levels"
                  role="group"
                  aria-label={l('画质', 'Graphics')}
                >
                  {(['performance', 'high', 'ultra'] as const).map(
                    (value, i) => (
                      <button
                        key={value}
                        aria-pressed={quality === value}
                        onClick={() => {
                          setQuality((api.quality = value));
                          localStorage.setItem('sprout.graphics', value);
                        }}
                      >
                        {
                          (en
                            ? ['Smooth', 'High', 'Ultra']
                            : ['流畅', '高清', '超清'])[i]
                        }
                      </button>
                    )
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
      {(error || note) && <div className="toast">{error || note}</div>}
    </main>
  );
}
