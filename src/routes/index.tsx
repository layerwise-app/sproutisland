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
import { colors } from '~/game/sim';
import '@fontsource/lilita-one/latin-400.css';
import '~/styles/game.css';
export const Route = createFileRoute('/')({
  head: () =>
    seo({
      title: 'Sprout Island · 萌芽岛',
      description: '选择你的方块芽，和朋友在线闯过灯塔湾、风车果园和云顶花盘。',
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
const titles = ['', '睡莲跷跷板', '橘子快跑', '最后一瓣'];
const goals = [
  '',
  '踩过黄旗码头，躲开横浪，冲向灯塔！',
  '躲开滚橘与风车，跑到山顶！',
  '跳过扫杆，离开红叉花瓣，留到最后！'
];
const names = [
  '青柠小芽',
  '珊瑚橘',
  '奶油布丁',
  '薄荷汽水',
  '海盐小鱼',
  '葡萄团子',
  '小小椰子',
  '橘子船长',
  '海风泡泡'
];
function Game() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [f, state] = useState<Snapshot | null>(null),
    [note, notify] = useState(''),
    [error, fail] = useState(''),
    [modal, show] = useState(''),
    [code, change] = useState(''),
    [name, edit] = useState(names[0]),
    [color, pick] = useState(0),
    [mute, toggle] = useState(false),
    [quality, setQuality] = useState(true);
  const [api] = useState(() => client(state, notify));
  function select(i: number) {
    api.color = i;
    pick(i);
  }
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('room');
    const saved = JSON.parse(sessionStorage.getItem('sprout') || 'null');
    if (q && saved?.code === q) {
      select(saved.color);
      edit(saved.name);
      api.join(saved.name, q, saved.token);
    } else if (q) {
      change(q);
      show('join');
    }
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
        fail('3D 初始化失败，请开启硬件加速后重试');
      });
    return () => {
      active = false;
      stop?.();
      api.leave(false);
    };
  }, [api]);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => notify(''), 3400);
    return () => clearTimeout(timer);
  }, [note]);
  useEffect(() => {
    if (f) show('');
  }, [!!f]);
  const w = f?.w,
    home = !w || w.phase === 'lobby',
    me = w?.people.find((p) => p.id === api.id),
    host = f?.host === api.id;
  const alive = w?.people.filter((p) => !p.out && !p.rank) ?? [],
    target = alive.find((p) => p.id === api.watch) ?? alive[0];
  const winner = w?.people.find((p) => p.id === w.winner);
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
      .then(() => notify('邀请链接已复制'))
      .catch(() => notify(invite));
  }
  function join(c = '') {
    api.join(name.trim() || names[color], c.toUpperCase().trim());
  }
  const swatches = (
    <div className="swatches">
      {colors.map((c, i) => (
        <button
          key={i}
          title={['青柠绿', '珊瑚橙', '奶黄', '薄荷', '天蓝', '淡紫'][i]}
          className={color === i ? 'chosen' : ''}
          style={{ backgroundColor: c }}
          onClick={() => select(i)}
        >
          {color === i && <Check size={24} strokeWidth={4} />}
        </button>
      ))}
    </div>
  );
  const leave = () => {
    api.leave();
    show('');
    change('');
  };
  return (
    <main
      className="game"
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) api.sound();
      }}
    >
      <canvas ref={ref} aria-label="萌芽岛 3D 场景" />
      <aside>
        <button
          title={mute ? '开启声音' : '静音'}
          onClick={() => {
            api.mute = !mute;
            toggle(!mute);
          }}
        >
          {mute ? <VolumeX /> : <Volume2 />}
        </button>
        {home && (
          <>
            <button title="玩法说明" onClick={() => show('help')}>
              <CircleHelp />
            </button>
            <button
              title="全屏"
              onClick={() => {
                (document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
                ).catch(() => notify('请在独立浏览器窗口中全屏'));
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
                <label htmlFor="nickname">你的昵称</label>
                <div className="nick">
                  <input
                    id="nickname"
                    maxLength={12}
                    value={name}
                    onChange={(e) => edit(e.target.value)}
                    placeholder="输入昵称"
                  />
                  <button
                    title="随机昵称"
                    onClick={() =>
                      edit(
                        names[
                          (Math.max(0, names.indexOf(name)) +
                            1 +
                            Math.floor(Math.random() * (names.length - 1))) %
                            names.length
                        ]
                      )
                    }
                  >
                    <Dices />
                  </button>
                </div>
                <label>选择颜色</label>
                {swatches}
                <div className="actions">
                  <button className="cta" onClick={() => join()}>
                    <Plus />
                    创建房间
                  </button>
                  <button className="cta blue" onClick={() => show('join')}>
                    <UsersRound />
                    加入房间
                  </button>
                </div>
              </section>
            ) : (
              <section className="panel room">
                <label>
                  房间码 <strong>{f.code}</strong>
                  <button title="复制邀请链接" onClick={share}>
                    <Copy size={19} />
                  </button>
                </label>
                <div className="seats">
                  {f.seats.map((m) => (
                    <div key={m.id}>
                      <i style={{ backgroundColor: colors[m.color] }} />
                      {m.name}
                      {m.id === api.id ? '（你）' : ''}
                      <small>
                        {!m.online ? '重连中' : m.id === f.host ? '房主' : ''}
                      </small>
                    </div>
                  ))}
                </div>
                <p>
                  <Bot /> {16 - f.seats.length} 个空位将由机器人补齐
                </p>
                <div className="actions">
                  <button title="离开房间" onClick={leave}>
                    <LogOut />
                  </button>
                  <button className="cta blue" onClick={share}>
                    邀请好友
                  </button>
                  <button
                    disabled={!host}
                    className="cta"
                    onClick={() => api.send('start')}
                  >
                    {host ? '开始比赛' : '等待房主'}
                  </button>
                </div>
              </section>
            )}
          </div>
          <div className="spin">
            <RefreshCw size={17} />
            拖动旋转角色
          </div>
        </>
      ) : (
        <>
          <div className="hud">
            <b>
              {w.round}/3　{titles[w.round]}
            </b>
            <b>
              {w.round < 3
                ? '晋级 ' + w.order.length + ' / ' + (w.round === 1 ? 10 : 6)
                : '生存 ' + (w.phase === 'end' ? 1 : alive.length) + ' / 6'}
            </b>
            {w.round !== 3 && (
              <b>
                {w.phase === 'run'
                  ? Math.ceil(w.timer)
                  : w.phase === 'ready'
                    ? 90
                    : 0}{' '}
                秒
              </b>
            )}
          </div>
          {w.phase === 'ready' && (
            <div className="go">
              {goals[w.round]}
              <strong>{Math.ceil(w.timer)}</strong>
            </div>
          )}
          {w.phase === 'run' &&
            (me && !me.out && !me.rank ? (
              <div className="status">
                <Wind />
                {me.slide ? '滑行中' : me.used ? '冲扑已用' : 'Shift　空中冲扑'}
              </div>
            ) : (
              <div className="status">
                <button title="上一位" onClick={() => cycle(-1)}>
                  <ArrowLeft />
                </button>
                {me?.rank ? '已晋级' : me ? '已淘汰' : '观战'} · {target?.name}
                {target?.bot ? '（机器人）' : ''}
                <button title="下一位" onClick={() => cycle(1)}>
                  <ArrowRight />
                </button>
                <button title="离开" onClick={leave}>
                  <LogOut size={19} />
                </button>
              </div>
            ))}
          {w.phase === 'score' && (
            <section className="panel result">
              <h2>{me?.rank ? '成功晋级！' : me ? '本轮淘汰' : '本轮结束'}</h2>
              <p>
                {w.order.length} 人晋级 · {Math.ceil(w.timer)} 秒后进入下一轮
              </p>
              <div className="seats">
                {w.order.map((id, i) => {
                  const p = w.people.find((a) => a.id === id)!;
                  return (
                    <div key={id}>
                      {i + 1}
                      <i style={{ backgroundColor: colors[p.color] }} />
                      {p.name} {p.bot && <Bot size={18} />}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {w.phase === 'end' && (
            <div className="panel award">
              <h2>
                <Trophy />
                {winner?.name}
                {winner?.bot ? '（机器人）' : ''} 夺冠！
              </h2>
              <div className="actions">
                <button className="cta blue" onClick={leave}>
                  返回首页
                </button>
                <button
                  className="cta"
                  disabled={!host}
                  onClick={() => api.send('start')}
                >
                  {host ? '再来一局' : '等待房主'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {modal && home && (
        <div className="veil" onClick={() => show('')}>
          <section
            className="panel dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close" onClick={() => show('')}>
              <X />
            </button>
            {modal === 'join' ? (
              <>
                <h2>加入房间</h2>
                <label>你的昵称</label>
                <div className="nick">
                  <input
                    value={name}
                    maxLength={12}
                    onChange={(e) => edit(e.target.value)}
                  />
                </div>
                {swatches}
                <label>房间码</label>
                <div className="nick">
                  <input
                    autoFocus
                    value={code}
                    placeholder="输入 5 位房间码"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && code.length === 5) join(code);
                    }}
                    maxLength={5}
                    onChange={(e) => change(e.target.value.toUpperCase())}
                  />
                </div>
                <button
                  className="cta blue"
                  disabled={code.length !== 5}
                  onClick={() => join(code)}
                >
                  <Play />
                  加入房间
                </button>
              </>
            ) : (
              <>
                <h2>萌芽岛 · 玩法说明</h2>
                <p>
                  16 人出发，前 10 名通过灯塔湾，前 6
                  名登顶果园。决赛坚持到最后就能开花！
                </p>
                <p>W A S D　移动　·　鼠标拖动　转向</p>
                <p>空格　跳跃，按住滑翔，松开收叶</p>
                <p>Shift　空中冲扑一次，落地滑行半秒</p>
                <p>
                  第一轮别漏掉黄旗。第二轮可乘风飞进青环。决赛跳过扫杆，红叉先掉，双线随后。
                </p>
                <button
                  className="cta blue"
                  onClick={() => {
                    setQuality(!quality);
                    api.quality = !quality;
                  }}
                >
                  画质 · {quality ? '精细' : '流畅'}
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {(error || note) && <div className="toast">{error || note}</div>}
    </main>
  );
}
