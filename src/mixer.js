const included = {};
import { cuts } from './takes.js';
export function mixer(a, runtime) {
  const $ = (id) => document.getElementById(id),
    bank = new Map(),
    channels = {};
  let context,
    bus,
    db,
    warning = '';
  const defaults = new Map(),
    voiceKeys = () => cuts.filter((c) => bank.has(c[0])).length;
  for (const [key, { name, data, delay }] of Object.entries(included)) {
    const clip = {
      file: new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], name, {
        type: 'audio/mpeg',
      }),
      delay,
      builtin: true,
    };
    defaults.set(key, clip);
    bank.set(key, clip);
  }
  // Decode the bundled track before revealing the first frame, without starting live audio.
  const decoder = new OfflineAudioContext(2, 1, 32000);
  const prepared = Promise.all([...bank.values()].map(decode));
  function decode(clip) {
    if (!clip.wait)
      clip.wait = clip.file
        .arrayBuffer()
        .then((data) => decoder.decodeAudioData(data))
        .then((b) => (clip.buffer = b))
        .catch(() => {
          clip.bad = true;
          warning = '无法解码 ' + clip.file.name;
          refresh();
        });
    return clip.wait;
  }
  function enable() {
    if (!context) {
      context = new AudioContext();
      bus = context.createDynamicsCompressor();
      Object.assign(bus.threshold, { value: -9 });
      bus.knee.value = 6;
      bus.ratio.value = 4;
      bus.attack.value = 0.004;
      bus.release.value = 0.19;
      bus.connect(context.destination);
      for (const c of bank.values()) decode(c);
    }
    if (context.state === 'suspended') context.resume();
  }
  let req;
  try {
    req = indexedDB.open('canal-standalone-v24', 1);
  } catch {
    warning = '本次载入仅在此页面有效';
    req = {};
  }
  req.onupgradeneeded = () => req.result.createObjectStore('clips');
  req.onerror = () => {
    warning = '本次载入仅在此页面有效';
    refresh();
  };
  req.onsuccess = () => {
    db = req.result;
    const c = db.transaction('clips').objectStore('clips').openCursor();
    c.onsuccess = () => {
      const row = c.result;
      if (!row) return;
      if (!bank.has(row.key) || bank.get(row.key).builtin) bank.set(row.key, { file: row.value });
      row.continue();
      refresh();
    };
  };
  function refresh() {
    const [key, title, , ep, cue] = cuts[a.id],
      name = (k) => bank.get(k)?.file.name || '无台词';
    $('cutname').textContent = String(a.id + 1).padStart(2, '0') + '  ' + title;
    $('cue').textContent = (ep ? '第 ' + ep + ' 集  ·  ' : '过渡  ·  ') + cue;
    $('levels').textContent =
      warning ||
      '人声 ' + voiceKeys() + ' 镜　' + name(key).slice(0, 18) + '　配乐 ' + name('bgm').slice(0, 18);
    [...$('takes').children].forEach((el, i) => el.toggleAttribute('data-sound', bank.has(cuts[i][0])));
  }
  function load(files, bgm = false) {
    warning = '';
    for (const file of files) {
      const i = Number(file.name.match(/^(\d{1,2})(?!\d)/)?.[1]) - 1;
      const key =
        bgm || /^(bgm|ost|配乐)/i.test(file.name)
          ? 'bgm'
          : files.length === 1
            ? cuts[a.id][0]
            : cuts[i]?.[0];
      if (!key) {
        warning = '批量台词请用 01 至 21 开头，配乐用 BGM';
        continue;
      }
      if (db) {
        const tr = db.transaction('clips', 'readwrite');
        tr.onabort = () => {
          warning = '未能保存，下次打开需重新载入';
          refresh();
        };
        tr.objectStore('clips').put(file, key);
      }
      bank.set(key, { file });
      stop(key === 'bgm' ? 'music' : 'voice');
    }
    refresh();
  }
  function stop(id, tail = 0.035) {
    const v = channels[id];
    if (!v) return;
    const now = context.currentTime;
    v.gain.gain.setTargetAtTime(0, now, tail * 0.22);
    v.src.stop(now + tail);
    delete channels[id];
  }
  function pause() {
    Object.keys(channels).forEach((id) => stop(id));
  }
  function run(id, key, pos, vol) {
    const clip = bank.get(key),
      loop = id === 'music' || id === 'sea';
    pos -= clip?.delay || 0;
    if (pos < 0) {
      stop(id);
      return false;
    }
    if (!clip || clip.bad) {
      stop(id);
      return false;
    }
    if (!clip.buffer) {
      decode(clip);
      return false;
    }
    const d = clip.buffer.duration;
    if (!loop && pos >= d) {
      stop(id);
      return false;
    }
    const now = context.currentTime;
    let v = channels[id];
    if (
      v &&
      (v.key !== key || v.rate !== a.rate || Math.abs(v.offset + (now - v.at) * v.rate - pos) > 0.31)
    ) {
      stop(id, id === 'sea' ? 0.37 : 0.051);
      v = null;
    }
    if (!v) {
      const src = context.createBufferSource(),
        gain = context.createGain();
      src.buffer = clip.buffer;
      src.loop = loop;
      src.playbackRate.value = a.rate;
      src.connect(gain).connect(bus);
      gain.gain.value = 0;
      src.start(now, pos % d);
      v = channels[id] = { src, gain, offset: pos, at: now, key, rate: a.rate };
    }
    if (v.target !== vol) {
      v.gain.gain.setTargetAtTime(vol, now, loop ? (vol < v.target ? 0.085 : 0.54) : 0.012);
      v.target = vol;
    }
    return true;
  }
  function sync() {
    if (a.live || !a.playing || !a.on) {
      pause();
      return;
    }
    if (!bank.size) return;
    enable();
    const key = cuts[a.id][0],
      speaking = run('voice', key, a.t, 0.95);
    let pos = a.t;
    for (let i = 0; i < a.id; i++) pos += bank.get('bgm').builtin ? cuts[i][2] : runtime(i);
    const voice = bank.get(key),
      cue = voice?.delay || 0;
    // Leave room for the first syllable and let the score return after the line.
    const duck = speaking || (a.t < cue && cue - a.t < 0.186);
    if (key === 'snow' && voice?.builtin) {
      // The recorded scene already contains its score, sea and fire.
      for (const id of ['music', 'sea', 'fx', 'fx2']) stop(id, 0.18);
      return;
    }
    const mood =
      {
        verdict: 0.72,
        robin: 0.67,
        yard: 0.74,
        hall: 0.39,
        ground: 0.52,
        duel: 0.53,
        call: 0.58,
        return: 0.65,
      }[key] ?? 1;
    const gain = (+$('gain').value / 100) * mood * (duck ? 0.39 : 1) * (key === 'burst' ? 1.04 : 1);
    const sea =
      {
        canal: 'wake',
        tour: 'wake',
        step: 'wake',
        robin: 'wake',
        port: 'surge',
        train: 'gale',
        call: 'gale',
        rescue: 'gale',
        burst: 'surge',
      }[key] || 'sea';
    const vol =
      {
        robin: 0.14,
        jump: 0.052,
        wide: 0.14,
        hall: 0.038,
        yard: 0.16,
        ground: 0.12,
        burst: a.t > 2.53 ? 0.08 : 0.58,
      }[key] ?? 0.52;
    if (a.sound) {
      run('sea', sea, pos, vol * (duck ? 0.57 : 1) * (key === 'snow' ? 0.59 : 1));
      run(
        'fx',
        { train: 'rail', yard: 'gate', hall: 'door', burst: 'jet' }[key],
        a.t,
        key === 'snow' && duck ? 0.32 : key === 'train' && duck ? 0.38 : 0.69,
      );
      run(
        'fx2',
        key === 'train' ? 'whistle' : key === 'burst' ? 'thrust' : null,
        a.t,
        key === 'train' && duck ? 0.38 : key === 'burst' ? 0.89 : 0.64,
      );
    } else for (const k of ['sea', 'fx', 'fx2']) stop(k);
    run('music', 'bgm', pos, gain);
  }
  for (const id of ['voice', 'score']) {
    const input = $(id + 'file');
    $(id).onclick = () => input.click();
    input.onchange = () => {
      load(input.files, id === 'score');
      input.value = '';
    };
  }
  window.addEventListener('dragover', (e) => {
    if (a.on) e.preventDefault();
  });
  window.addEventListener('drop', (e) => {
    if (a.on) {
      e.preventDefault();
      load(e.dataTransfer.files);
    }
  });
  $('original').onclick = () => {
    const key = cuts[a.id][0];
    if (defaults.has(key)) bank.set(key, defaults.get(key));
    else bank.delete(key);
    if (db) db.transaction('clips', 'readwrite').objectStore('clips').delete(key);
    stop('voice');
    warning = '';
    refresh();
  };
  return {
    prepared,
    pause,
    sync,
    enable,
    select() {
      stop('voice');
      stop('fx');
      stop('fx2');
      refresh();
    },
  };
}
