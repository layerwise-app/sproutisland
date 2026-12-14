import type { DataConnection, Peer } from 'peerjs';
import { C } from '../sim.ts';
import { HostRoom } from './room.ts';
import { loopback, type Link } from './protocol.ts';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const peerId = (code: string) =>
  (import.meta.env.DEV ? 'sprout-dev-' : 'sprout-') + code;
function newCode() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(5)),
    (n) => alphabet[n % 32]
  ).join('');
}

// The raw, ordered PeerJS link carries control JSON and is also the binary
// fallback while the optional unordered data channel is opening.
function rtcLink(conn: DataConnection): Link {
  let fast: RTCDataChannel | undefined,
    closed = false;
  let disconnectTimer = 0;
  const pc = conn.peerConnection;
  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(disconnectTimer);
    conn.close();
    link.onClose?.();
  };
  const link: Link = {
    send(msg) {
      if (closed || !conn.open) return;
      try {
        if (msg instanceof ArrayBuffer) {
          const lane = fast?.readyState === 'open' ? fast : conn.dataChannel;
          if (lane.bufferedAmount < 64 * 1024) lane.send(msg);
        } else conn.send(JSON.stringify(msg));
      } catch {
        close();
      }
    },
    close
  };
  try {
    fast = pc.createDataChannel('motion', {
      ordered: false,
      maxRetransmits: 0,
      negotiated: true,
      id: 9
    });
    fast.binaryType = 'arraybuffer';
    fast.onmessage = ({ data }) => {
      if (data instanceof ArrayBuffer) link.receive?.(data);
    };
  } catch {
    /* Some implementations only support the original channel. */
  }
  conn.on('data', (data) => {
    if (data instanceof ArrayBuffer) return link.receive?.(data);
    if (typeof data !== 'string' || data.length > 32768) return close();
    try {
      link.receive?.(JSON.parse(data));
    } catch {
      close();
    }
  });
  conn.on('close', close);
  conn.on('error', close);
  pc.addEventListener('connectionstatechange', () => {
    clearTimeout(disconnectTimer);
    if (pc.connectionState === 'disconnected')
      disconnectTimer = window.setTimeout(close, 3500);
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed')
      close();
  });
  return link;
}

function startClock(room: HostRoom, signal: AbortSignal) {
  const step = C.dt * 1000;
  let last = performance.now();
  const advance = () => {
    const now = performance.now();
    last = Math.max(last, now - 500);
    while (now - last >= step) {
      room.step(now);
      last += step;
    }
  };
  // A worker can continue waking the host when its tab is backgrounded.
  try {
    const worker = new Worker(new URL('./clock.worker.ts', import.meta.url));
    worker.onmessage = advance;
    worker.postMessage(step / 2);
    signal.addEventListener('abort', () => worker.terminate());
  } catch {
    const timer = setInterval(advance, step / 2);
    signal.addEventListener('abort', () => clearInterval(timer));
  }
}

async function register(id: string, signal: AbortSignal) {
  const { Peer, util } = await import('peerjs');
  signal.throwIfAborted();
  return new Promise<Peer>((resolve, reject) => {
    // Keep the default relays, including a TCP option for networks that
    // restrict UDP. ICE selects a direct route when possible.
    const iceServers = util.defaultConfig.iceServers.map(
      (server: RTCIceServer) => {
        const urls = [server.urls].flat();
        return {
          ...server,
          urls: urls.flatMap((url) =>
            url.startsWith('turn:') && !url.includes('?')
              ? [url, url + '?transport=tcp']
              : [url]
          )
        };
      }
    );
    const peer = new Peer(id, {
      config: {
        iceServers: [...iceServers, { urls: 'stun:stun.cloudflare.com:3478' }]
      }
    });
    let ready = false;
    const stop = (reason: string) => {
      clearTimeout(timer);
      peer.destroy();
      reject(reason);
    };
    const timer = setTimeout(() => stop('signaling'), 8000);
    signal.addEventListener(
      'abort',
      () => {
        if (ready) setTimeout(() => peer.destroy(), 250);
        else stop('closed');
      },
      { once: true }
    );
    peer.once('open', () => {
      ready = true;
      clearTimeout(timer);
      resolve(peer);
    });
    peer.on('error', (e) => {
      if (!ready && !peer.destroyed)
        stop(e.type === 'unavailable-id' ? 'taken' : 'signaling');
    });
    peer.on('disconnected', () => {
      if (ready && !signal.aborted)
        setTimeout(() => {
          if (!peer.destroyed && peer.disconnected) peer.reconnect();
        }, 1000);
    });
  });
}

export async function connect(
  code: string,
  signal: AbortSignal
): Promise<Link> {
  if (typeof RTCPeerConnection === 'undefined') throw 'unsupported';
  if (code && !/^[A-Z0-9]{5}$/.test(code)) throw 'missing';
  const hosting = !code;
  let peer: Peer | undefined;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (hosting) code = newCode();
    try {
      peer = await register(
        hosting ? peerId(code) : crypto.randomUUID(),
        signal
      );
      break;
    } catch (e) {
      if (e !== 'taken') throw e;
    }
  }
  signal.throwIfAborted();
  if (!peer) throw 'signaling';
  if (hosting) {
    const room = new HostRoom(code);
    const [local, client] = loopback();
    room.accept(local, true);
    peer.on('connection', (conn) => {
      if (signal.aborted) return conn.close();
      if (conn.serialization !== 'raw') return conn.close();
      room.accept(rtcLink(conn));
    });
    startClock(room, signal);
    signal.addEventListener('abort', () => room.close());
    return client;
  }
  const guest = peer;
  return new Promise<Link>((resolve, reject) => {
    const conn = guest.connect(peerId(code), {
      reliable: true,
      serialization: 'raw'
    });
    const timer = setTimeout(() => fail('network'), 6000);
    function fail(reason: string) {
      clearTimeout(timer);
      reject(reason);
    }
    guest.on('error', (e) => {
      if (e.type === 'peer-unavailable') fail('missing');
      else if (guest.destroyed) fail('network');
    });
    conn.once('error', () => fail('network'));
    conn.once('open', () => {
      clearTimeout(timer);
      resolve(rtcLink(conn));
    });
  });
}
