import { course, tileRisk, surge, belts } from './courses.ts';
import { newCourse } from './worlds.ts';
import { prediction } from './prediction.ts';
import { nameplates } from './labels.ts';
import { runnerName } from './names.ts';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { renderScale } from './resolution.ts';
import { cloudCourse } from './clouds.ts';
import { orchard, bloom } from './stages.ts';
import { T, group, blob, sprout, ring, ball } from './art.ts';
import { sky, home, lagoon } from './island.ts';
import {
  pulse,
  respawnS,
  drumY,
  crosswind,
  swell,
  swings,
  sweepDistance,
  turnSpeed,
  secondSweep,
  launchDrum,
  player,
  idle,
  surface,
  fruit,
  waveX,
  warning,
  C,
  clamp,
  type World,
  type Player
} from './sim.ts';
import type { Client } from './client.ts';
export async function mount(canvas: HTMLCanvasElement, opts: Client) {
  const stats = new URLSearchParams(location.search).has('stats');
  const pin = canvas.parentElement!.querySelector<HTMLElement>('.runner-pin')!;
  const names = nameplates(
    canvas.parentElement!.querySelector<HTMLElement>('.nameplates')!
  );
  let width = 0,
    height = 0;
  const renderer = new T.WebGPURenderer({
    canvas,
    antialias: true,
    forceWebGL: new URLSearchParams(location.search).has('webgl')
  });
  await renderer.init();
  canvas.dataset.backend =
    'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL2';
  console.info('Sprout Island', canvas.dataset.backend);
  renderer.shadowMap.enabled = opts.quality !== 'performance';
  renderer.shadowMap.type = T.PCFShadowMap;
  const camera = new T.PerspectiveCamera(40, 1, 0.055, 210),
    scene = new T.Scene();
  // Use the resolved scene depth, without a second draw of the island.
  const gpu = 'isWebGPUBackend' in renderer.backend;
  const { pass, vec4, mix, screenUV, smoothstep } = T.TSL;
  function ambientPipeline() {
    const scenePass = pass(scene, camera);
    const frame = scenePass.getTextureNode('output');
    // Three r187 supports null for normals reconstructed from depth.
    // @ts-expect-error The bundled typings omit the nullable overload.
    const contact = ao(scenePass.getTextureNode('depth'), null, camera);
    contact.resolutionScale = 0.45;
    contact.samples.value = 8;
    contact.radius.value = 0.46;
    contact.thickness.value = 0.72;
    // Filter only the low-resolution shadow estimate. Keep the colour
    // pass at native resolution, including leaf silhouettes and the eyes.
    const mask = contact.getTextureNode();
    const sample = (x: number, y: number) =>
      mask.sample(screenUV.add(T.TSL.vec2(x, y).div(T.TSL.screenSize))).r;
    const occlusion = mask.r
      .mul(4)
      .add(sample(1.7, 1.7))
      .add(sample(-1.7, 1.7))
      .add(sample(1.7, -1.7))
      .add(sample(-1.7, -1.7))
      .mul(0.125);
    const corners = smoothstep(0.26, 0.78, screenUV.sub(0.5).length());
    const light = mix(0.37, 1, occlusion).mul(corners.mul(-0.098).add(1.04));
    const pipeline = new T.RenderPipeline(
      renderer,
      vec4(frame.rgb.mul(light), frame.a)
    );
    return {
      pipeline,
      dispose() {
        pipeline.dispose();
        contact.dispose();
        scenePass.dispose();
      }
    };
  }
  let ambient: ReturnType<typeof ambientPipeline> | undefined;
  const sun = new T.DirectionalLight('#fff2d7', 2.52);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00032;
  sun.shadow.radius = 3.1;
  const fill = new T.DirectionalLight('#fffbdf', 2.05);
  fill.position.set(2.6, 1.6, -5);
  scene.add(
    new T.HemisphereLight('#e3eeff', '#ffe9e3', 1.48),
    sun,
    sun.target,
    fill
  );
  const keys = new Set<string>(),
    input = idle();
  let angle = 0,
    pitch = 0,
    zoom = 1,
    desiredZoom = 1,
    drag = false,
    last = 0,
    ly = 0,
    prev = performance.now(),
    acc = 0,
    aspect = 0,
    frames = 0,
    start = prev,
    mode = -1,
    lastId = 0;
  let stage = group(scene),
    update: (t: number, dt: number, w?: World) => void = () => {};
  const homePlayer = player(0, '', 0);
  const shadows = sun.shadow.camera;
  function reset(next: number) {
    stage.traverse((a) => {
      if (a instanceof T.Sprite) {
        a.material.map?.dispose();
        a.material.dispose();
      }
      if (a instanceof T.InstancedMesh) a.dispose();
      if (a instanceof T.Mesh) {
        if (
          a.material.transparent ||
          a.material.isNodeMaterial ||
          (a.material.vertexColors &&
            !a.material.map &&
            !a.geometry.userData.shared)
        )
          a.material.dispose();
        if (!a.geometry.userData.shared) a.geometry.dispose();
      }
    });
    if (scene.background instanceof T.Texture) scene.background.dispose();
    stage.removeFromParent();
    stage = group(scene);
    mode = next;
    names.clear();
    pin.hidden = true;
    angle = pitch = 0;
    lastId = 0;
    acc = 0;
    sky(scene, mode);
    sun.color.set(mode === 4 ? '#ffcf84' : mode === 2 ? '#ffdbab' : '#fff2d7');
    fill.color.set(mode === 4 ? '#ff89aa' : '#fff9d9');
    const small = aspect < 1.07;
    const reach = mode ? 15 : 4;
    Object.assign(shadows, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 0.1,
      far: 60
    });
    shadows.updateProjectionMatrix();
    if (!mode) {
      const { hero, ocean } = home(
        stage,
        aspect,
        opts.quality !== 'performance'
      );
      const mascot = sprout(hero, true);
      angle = -0.105;
      mascot.root.scale.setScalar(small ? 0.76 : 1.15);
      camera.fov = 39;
      camera.position.set(0, small ? 1.38 : 1.95, 5.72);
      camera.rotation.set(small ? -0.223 : -0.174, 0, 0);
      sun.position.set(-5, 8, 5.5);
      sun.target.position.set(0, 0, 0);
      update = (t, dt) => {
        ocean(t);
        homePlayer.color = opts.color;
        mascot.animate(homePlayer, t, dt, angle + 0.09 * Math.sin(t));
      };
    } else {
      const step =
        mode >= 5
          ? newCourse(stage, mode)
          : mode === 2
            ? orchard(stage, opts.quality !== 'performance', camera)
            : mode === 4
              ? bloom(stage)
              : mode === 3
                ? cloudCourse(stage)
                : lagoon(stage, opts.quality !== 'performance');
      const actors = new Map<number, ReturnType<typeof actor>>();
      function actor(p: Player) {
        const model = sprout(stage),
          shadow = blob(stage, 0, 0.01, 0, 0.744),
          bubble = group(stage);
        ball(
          bubble,
          new T.MeshStandardMaterial({
            transparent: true,
            opacity: 0.43,
            color: '#80ffff'
          }),
          0,
          0,
          0,
          1.04,
          1.04,
          1.04,
          22
        );
        ball(bubble, '!#ffffff', 0.5, 0.57, 0.69, 0.14);
        const marker = group(stage);
        ring(marker, '!#074063', 0, 0, 0, 0.83, 0.074);
        ring(marker, '!#fffcea', 0, 0.048, 0, 0.83, 0.041);
        marker.visible = false;
        model.root.position.set(p.x, p.y, -p.s);
        return {
          ...model,
          shadow,
          bubble,
          marker,
          prev: { ...p },
          coastStart: -1,
          finishS: 0
        };
      }
      camera.fov =
        mode === 4 || mode === 8 ? (small ? 65 : 53) : small ? 69 : 54;
      const anchor = new T.Vector3(),
        goal = new T.Vector3(),
        eye = new T.Vector3();
      let latest: World | undefined,
        finishedAt = Infinity,
        since = 0;
      const project = prediction(opts.id);
      const dust = Array.from(
        { length: opts.quality !== 'performance' ? 42 : 12 },
        () => ({
          m: ball(stage, '!#fffbdc', 0, 0, 0, 0.05),
          v: new T.Vector3(),
          life: 0
        })
      );
      let idx = 0,
        walk = 0,
        passed = false;
      update = (t, dt, w) => {
        if (!w) return;
        const me = w.people.find((p) => p.id === opts.id);
        if (me?.rank && finishedAt === Infinity) finishedAt = t;
        const watch =
          w.phase === 'end'
            ? w.people.find((p) => p.id === w.winner)
            : me && !me.out && (!me.rank || t - finishedAt < 0.55)
              ? me
              : (w.people.find(
                  (p) => p.id === opts.watch && !p.out && !p.rank
                ) ??
                w.people.find((p) => !p.out && !p.rank) ??
                w.people[0]);
        if (
          (mode === 4 || mode === 8) &&
          watch &&
          (watch.id !== lastId ||
            (w.phase === 'ready' && latest?.phase === 'run')) &&
          w.phase !== 'end'
        ) {
          angle = Math.atan2(-watch.x, -watch.s);
          pitch = 0;
        }
        const fresh = w !== latest;
        if (w.phase === 'run' && watch && latest) {
          if (mode === 1) {
            const near =
              (watch.s > 26 &&
                watch.s < 49 &&
                Math.abs(waveX(w.t) - watch.x) < 3) ||
              (watch.s > 79 && Math.abs(swell(w.t) - watch.s) < 3);
            if (near && !passed) opts.sound('wave', 0.48);
            passed = near;
          } else if (mode === 2) {
            const near = fruit(w.t).some(
              (a) => Math.hypot(a.x - watch.x, a.s - watch.s) < 6
            );
            if (near) opts.sound('roll', 0.48);
            if (
              watch.s > 51 &&
              watch.s < 65 &&
              Math.floor((w.t + 0.32) / 2) !== Math.floor((latest.t + 0.32) / 2)
            )
              opts.sound('dive', 0.43, 0.68);
            if (
              swings.some((z) => Math.abs(watch.s - z) < 5) &&
              Math.floor(w.t * 1.5) !== Math.floor(latest.t * 1.5)
            )
              opts.sound('dive', 0.54, 0.78);
          } else if (mode === 3 && crosswind(watch.s)) {
            opts.sound('wind', 0.34);
          } else if (mode === 8) {
            if (surge(w).axis !== surge(latest).axis)
              opts.sound('bell', 0.62, 1.23);
            if (tileRisk(w, watch) && !tileRisk(latest, watch))
              opts.sound('alert', 0.68);
          } else if (
            mode === 5 &&
            belts.some(
              (z) =>
                Math.abs(watch.s - z) < 3 &&
                Math.abs(
                  (latest?.people.find((p) => p.id === watch.id)?.s ?? 0) - z
                ) >= 3
            )
          ) {
            opts.sound('wind', 0.4);
          } else if (mode === 4) {
            if (w.duel && pulse(w) >= 0 && pulse(latest) < 0)
              opts.sound('bell', 0.79, 1.3);
            if (w.gust && !latest.gust) opts.sound('wind');
            if (secondSweep(w) && !secondSweep(latest)) opts.sound('alert');
            if (warning(w)[0] !== warning(latest)[0] && warning(w).length)
              opts.sound('alert', 0.86);
            if (w.dropped.length > latest.dropped.length)
              opts.sound('fall', 0.54, 0.78);
          }
        }
        latest = w;

        acc += dt;

        while (acc >= C.dt) {
          if (w.phase === 'run' && me && !me.out && !me.rank) {
            const f = Number(keys.has('KeyW')) - Number(keys.has('KeyS')),
              x = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
            input.x = x * Math.cos(angle) + f * Math.sin(angle);
            input.s = f * Math.cos(angle) - x * Math.sin(angle);
            input.g = keys.has('Space');
            opts.input(input);
          }
          input.j = input.d = false;
          acc -= C.dt;
        }
        // Predict the same ticks as the server. Keep the queue and the received
        // world immutable, and leave all results to the authoritative snapshot.
        since = fresh || w.phase !== 'run' ? 0 : Math.min(0.32, since + dt);
        const playing = me && !me.rank && !me.out;
        const display = project(
          w,
          playing ? opts.queue : [],
          playing ? 0 : since
        );
        if (stats && me)
          canvas.dataset.runner = JSON.stringify({
            r: w.round,
            t: display.t,
            p: display.people.find((p) => p.id === me.id)
          });
        if (mode === 4) {
          // Cool the light as the duel begins and bring sunset back at the podium.
          const moon = display.duel && display.phase !== 'end';
          sun.color.set(moon ? '#cceaff' : '#ffcf84');
          fill.color.set(moon ? '#e9d0ff' : '#ff89aa');
        }
        step(
          display,
          display.people.find((p) => p.id === watch?.id)?.s ?? 0,
          -camera.position.z
        );
        for (const a of actors.values())
          a.root.visible =
            a.shadow.visible =
            a.bubble.visible =
            a.marker.visible =
              false;
        for (const server of w.people) {
          if (server.out && w.phase !== 'score') continue;
          const self = server === me,
            predicted = display.people.find((p) => p.id === server.id),
            p = predicted ?? server;
          if (!actors.has(p.id)) actors.set(p.id, actor(p));
          const a = actors.get(p.id)!,
            pos = a.root.position;
          a.root.visible = true;
          goal.set(p.x, p.y, -p.s);
          if (p.rank && w.round !== 4 && w.phase === 'run') {
            // Carry momentum into the run-out area before switching cameras.
            if (a.coastStart < 0) {
              a.coastStart = t;
              a.finishS = p.s;
            }
            const u = clamp((t - a.coastStart) / 0.48, 0, 1);
            goal.z = -a.finishS - 1.48 * (1 - (1 - u) ** 3);
            if (mode === 2) goal.y += 0.108 * (-goal.z - p.s);
          } else a.coastStart = -1;
          if (p.respawn && mode === 1) {
            const u = 1 - p.respawn / 0.82,
              back = u * u * (3 - 2 * u);
            goal.x +=
              ((p.cp === 3
                ? p.id % 2
                  ? 3
                  : -3
                : ((Math.abs(p.id) % 5) - 2) * 1.25) -
                p.x) *
              back;
            goal.z += (p.s - respawnS(1, p.cp)) * back;
            goal.y = -1 + u + 2.4 * Math.sin(u * Math.PI);
          }
          const delta = pos.distanceTo(goal);
          // Near contact, give both runners the same short smoothing delay.
          // Otherwise a remote runner can visibly lag inside the local one.
          const close = display.people.some(
            (q) =>
              q.id !== p.id &&
              !q.out &&
              !q.rank &&
              !q.respawn &&
              (q.x - p.x) ** 2 + (q.s - p.s) ** 2 + (q.y - p.y) ** 2 <
                (2 * C.bodyRadius + 0.35) ** 2
          );
          const chase = close ? 36 : self ? 27 : 16;
          pos.lerp(goal, delta > 4 ? 1 : 1 - Math.exp(-dt * chase));
          const y = surface(display, pos.x, -pos.z)[1];
          a.shadow.visible = y > -5 || mode === 1;
          a.shadow.position.set(pos.x, (y < -5 ? -1 : y) + 0.026, pos.z);
          a.shadow.rotation.x =
            -Math.PI / 2 +
            (mode === 1 && p.ground === 3
              ? Math.atan(display.tilt)
              : mode === 2
                ? 0.108
                : 0);
          if (mode === 4) {
            a.shadow.visible = y > -5;
            a.shadow.rotation.order = 'YXZ';
            a.shadow.rotation.y = (-p.ground * Math.PI) / 6;
            a.shadow.rotation.x =
              -Math.PI / 2 - (p.ground === 12 || p.rank ? 0 : w.tip);
          }
          a.bubble.visible = !!p.respawn;
          if (p.respawn) a.bubble.position.copy(pos).y += 0.68;
          a.animate(
            p,
            t,
            dt,
            w.winner === p.id ? -0.12 : undefined,
            w.winner === p.id,
            w.gust ? w.dir * -0.54 : 0
          );
          if (server === watch && !p.rank && w.phase !== 'end') {
            // When airborne show the footprint only over an actual landing
            // surface, never a fake shadow in the gap between two drums.
            const airborne = p.ground < 0;
            a.marker.visible =
              !p.respawn && (!airborne || (mode !== 4 && y > -5 && pos.y >= y));
            a.marker.scale.setScalar(airborne ? 0.64 : 1);
            a.marker.position.copy(pos).y = (airborne ? y : pos.y) + 0.044;
            a.marker.quaternion.copy(a.shadow.quaternion);
            a.marker.rotateX(Math.PI / 2);
          }
          const bump = p.bumps !== a.prev.bumps,
            land = p.land > 0 && !a.prev.land;
          if (server === watch && w.phase === 'run') {
            const before = a.prev;
            if (p.respawn && !before.respawn)
              opts.sound(mode === 1 ? 'splash' : 'out');
            else if (bump) opts.sound('hit', 0.63);
            else if (land) opts.sound('land', 0.48);
            if (p.used && !before.used) opts.sound('dive');
            if (p.vy > 5 && before.vy <= 0)
              opts.sound('jump', 0.63, p.boost > 0 ? 1.32 : 1);
            if (p.flying && !before.flying) opts.sound('glide');
            if (p.jet && !before.jet) opts.sound('wind');
            if (p.cp > before.cp || (p.shortcut && !before.shortcut))
              opts.sound('checkpoint');
            if (land && mode === 7) opts.sound('count', 0.45, 1.15);
            if (land && mode === 3 && launchDrum(p.ground))
              opts.sound('count', 0.75, 1.32);
            if (land && mode === 1 && p.ground >= 3 && p.ground <= 6)
              opts.sound('water');
            const speed = Math.hypot(p.vx, p.vs);
            if (p.ground >= 0 && !p.slide && speed > 2) {
              walk += speed * dt;
              if (walk > 1.65) {
                walk = 0;
                opts.sound(
                  mode === 1 && p.ground < 3 ? 'wood' : 'grass',
                  0.22,
                  1.24 + 0.19 * Math.random()
                );
              }
            }
          }
          if (
            bump ||
            land ||
            (p.ground >= 0 &&
              Math.hypot(p.vx, p.vs) > 4 &&
              Math.random() < dt * 8)
          ) {
            for (let n = 0; n < (bump ? 8 : land ? 4 : 1); n++) {
              const d = dust[idx++ % dust.length];
              d.life = 0.35;
              d.m.position.copy(pos);
              d.m.position.y += 0.12;
              d.v.set(
                Math.random() * 3 - 1.5,
                Math.random() * 2,
                Math.random() * 3 - 1.5
              );
            }
          }
          Object.assign(a.prev, p);
        }
        dust.forEach((d) => {
          d.life -= dt;
          d.m.visible = d.life > 0;
          if (d.m.visible) {
            d.m.position.addScaledVector(d.v, dt);
            d.v.y -= 4 * dt;
            d.m.scale.setScalar(d.life * 0.32);
          }
        });
        if (!watch || (w.phase !== 'ready' && w.phase !== 'run')) {
          if (!pin.hidden) {
            pin.hidden = true;
            names.clear();
          }
          if (!watch) return;
        }
        const pos = actors.get(watch.id)!.root.position;
        if (stats) {
          canvas.dataset.drawn = String(-pos.z);
          canvas.dataset.queued = String(opts.queue.length);
        }
        goal.set(
          pos.x,
          mode === 2
            ? pos.y
            : mode === 3
              ? Math.max(0.18, pos.y * 0.42 + 0.58 * drumY(watch.drum, w.t))
              : Math.max(0.18, pos.y * 0.47),
          pos.z
        );
        anchor.lerp(
          goal,
          lastId !== watch.id || goal.distanceTo(anchor) > 6
            ? 1
            : 1 - Math.exp(-dt * 15)
        );
        lastId = watch.id;
        camera.position
          .copy(anchor)
          .add(
            goal.set(
              -Math.sin(angle) * 6.41,
              3.55 + pitch,
              Math.cos(angle) * 6.41
            )
          );
        camera.rotation.set(-0.29 - pitch * 0.105, -angle, 0, 'YXZ');
        if (mode === 2) {
          camera.rotation.x += 0.085;
          if (pos.z < -60.55 && pos.z > -67 && Math.cos(angle) > 0) {
            // Keep the camera on the forward side of the windmill.
            const ratio = clamp(
              (-60.44 - pos.z) / (camera.position.z - pos.z),
              0.33,
              1
            );
            if (ratio < 1) {
              eye.set(pos.x, pos.y + 0.88, pos.z);
              camera.position.lerp(eye, 1 - ratio);
            }
          }
          if (pos.x > 4 && pos.z < -48 && pos.z > -77) {
            const gap = clamp(
              (6.6 - pos.x) / Math.max(0.01, -Math.sin(angle)),
              1.86,
              6.41
            );
            if (Math.sin(angle) < -0.1 && pos.x < 6.6) {
              eye.set(pos.x, pos.y + 0.86, pos.z);
              camera.position.lerp(eye, 1 - gap / 6.41);
            }
          }
        }
        if (mode === 3) {
          camera.position.y += 0.78;
          camera.rotation.x -= 0.108;
        }
        if (mode === 4 || mode === 8) {
          // Keep the active sprout in the lower centre. The initial view faces the
          // hub. After that only the pointer changes yaw so WASD stays consistent.
          zoom += (desiredZoom - zoom) * (1 - Math.exp(-12 * dt));
          const elevation = clamp(0.705 + pitch * 0.112, 0.43, 1.08);
          const distance = 7.45 * zoom;
          const horizontal = distance * Math.cos(elevation);
          camera.position.set(
            anchor.x - Math.sin(angle) * horizontal,
            pos.y * 0.39 +
              anchor.y * 0.22 +
              0.52 +
              distance * Math.sin(elevation),
            anchor.z + Math.cos(angle) * horizontal
          );
          camera.rotation.set(-elevation + 0.14, -angle, 0, 'YXZ');
        }
        if (w.phase === 'ready' || w.phase === 'run') {
          camera.updateMatrixWorld();
          const ndc = eye.copy(pos);
          ndc.y += mode === 2 ? 1.78 : 1.91;
          ndc.project(camera);
          const self = watch === me;
          const p = display.people.find((a) => a.id === watch.id);
          const danger =
            mode === 8 && p
              ? tileRisk(display, p)
              : mode === 4 &&
                p &&
                w.phase === 'run' &&
                (sweepDistance(display, p) < turnSpeed(display) * 0.52 ||
                  (w.duel &&
                    Math.abs(pulse(display) - Math.hypot(p.x, p.s) + 1.05) <
                      1.16)) &&
                p.ground >= 0;
          const label =
            (self ? (opts.en ? 'YOU' : '你') : opts.en ? 'WATCHING' : '观战') +
            ' · ' +
            runnerName(watch, opts.en);
          if (pin.textContent !== label) pin.textContent = label;
          if (pin.hidden) pin.hidden = false;
          pin.classList.toggle('watching', !self);
          pin.classList.toggle('danger', self && !!danger);
          const x = ((ndc.x + 1) * width) / 2,
            y = Math.max(75, ((1 - ndc.y) * height) / 2 - 9);
          pin.style.transform =
            'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-100%)';
          names.draw(
            w.people,
            actors,
            watch,
            opts.en,
            camera,
            width,
            height,
            w.round !== 4 || w.duel,
            {
              x,
              y: y - 13,
              half: Math.max(65, label.length * 8)
            }
          );
          if (stats) canvas.dataset.yaw = String(angle);
        }
        if (w.phase === 'end') {
          camera.fov = 40;
          camera.updateProjectionMatrix();
          camera.position.copy(pos).add(goal.set(0, 2.27, 5.55));
          camera.lookAt(pos.x, pos.y + 0.62, pos.z);
        }
        sun.target.position.copy(anchor);
        sun.position.copy(anchor).add(goal.set(-8, 14, 6));
      };
    }
    camera.updateProjectionMatrix();
  }
  function down(e: KeyboardEvent) {
    if (!mode) return;
    if (e.code === 'Space' && opts.frame?.w.phase === 'run') e.preventDefault();
    if (e.repeat) return;
    opts.audio.unlock();
    keys.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      input.j = true;
    }
    if (e.code.startsWith('Shift')) input.d = true;
  }
  function up(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function blur() {
    keys.clear();
    Object.assign(input, idle());
  }
  function pointer(e: PointerEvent) {
    drag = true;
    last = e.clientX;
    ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  }
  function pan(e: PointerEvent) {
    if (drag) {
      angle += (e.clientX - last) * (mode ? -0.005 : 0.012);
      pitch = clamp(pitch + (e.clientY - ly) * 0.014, -1.7, 4);
      last = e.clientX;
      ly = e.clientY;
    }
  }
  function release() {
    drag = false;
  }
  function wheel(e: WheelEvent) {
    if (mode !== 4 && mode !== 8) return;
    e.preventDefault();
    desiredZoom = clamp(desiredZoom + e.deltaY * 0.001, 0.77, 1.42);
  }
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('pointerdown', pointer);
  canvas.addEventListener('pointermove', pan);
  canvas.addEventListener('lostpointercapture', release);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  function render(now: number) {
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    if (now - start > 1500) {
      canvas.dataset.fps = ((frames * 1000) / (now - start)).toFixed(1);
      start = now;
      frames = 0;
    }
    frames++;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const w = opts.frame?.w;
    const next = w && w.phase !== 'lobby' ? course(w) : 0;
    if (!height || !width) return;
    const scale = renderScale(
      width,
      height,
      window.devicePixelRatio,
      opts.quality
    );
    if (
      aspect !== width / height ||
      canvas.width !== Math.floor(width * scale) ||
      canvas.height !== Math.floor(height * scale) ||
      mode !== next ||
      renderer.shadowMap.enabled !== (opts.quality !== 'performance')
    ) {
      renderer.shadowMap.enabled = opts.quality !== 'performance';
      renderer.setPixelRatio(scale);
      renderer.setSize(width, height, false);
      aspect = camera.aspect = width / height;
      reset(next);
    }
    update(now * 0.001, dt, w);
    if (
      gpu &&
      (opts.quality === 'ultra' || (!mode && opts.quality === 'high'))
    ) {
      ambient ??= ambientPipeline();
      ambient.pipeline.render();
    } else {
      if (ambient) {
        ambient.dispose();
        ambient = undefined;
      }
      renderer.render(scene, camera);
    }
    if (stats) {
      canvas.dataset.calls = String(renderer.info.render.drawCalls);
      canvas.dataset.triangles = String(renderer.info.render.triangles);
    }
  }
  renderer.setAnimationLoop(render);
  return () => {
    names.clear();
    renderer.setAnimationLoop(null);
    ambient?.dispose();
    renderer.dispose();
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
    canvas.removeEventListener('wheel', wheel);
    canvas.removeEventListener('pointerdown', pointer);
    canvas.removeEventListener('pointermove', pan);
    canvas.removeEventListener('lostpointercapture', release);
  };
}
