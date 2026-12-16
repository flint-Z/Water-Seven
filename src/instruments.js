import { changeCar } from './meetings.js';
import { blocks, market, yardX, yardZ } from './plan.js';
import { walls } from './river.js';
// The transparent canvas contains only the game's instrument panel and input feedback.
export function instruments() {
  let compact = false;
  const canvas = document.getElementById('logbook'),
    ctx = canvas.getContext('2d');
  const ink = '#0a2739',
    paper = '#fffbea',
    gold = '#ffcd5e',
    aqua = '#6df3e3',
    ink2 = 'rgba(6,27,40,.84)',
    pi = Math.PI;
  let show = true,
    regions = [],
    ratio = 1;
  function hit(x, y) {
    return regions.find(
      ([l, t, w, h]) => x >= l * ratio && x < (l + w) * ratio && y >= t * ratio && y < (t + h) * ratio,
    )?.[4];
  }
  const names = [
    '拱桥水街',
    '东岸码头',
    '柠檬港',
    '屋顶飞跃',
    '海上列车',
    '送别海湾',
    '桑尼号',
    '全城环视',
    '钟楼屋顶',
  ];
  const box = (x, y, w, h, r, col) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = col;
    ctx.fill();
  };
  function arc(x, y, r, a, b, color, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, a, b);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function text(t, x, y, size, col = paper, align = 'left', weight = 700) {
    ctx.font = weight + ' ' + size + 'px "Microsoft YaHei UI","Microsoft YaHei",Arial';
    ctx.fillStyle = col;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x, y);
  }
  function disk(x, y, r, c) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, pi * 2);
    ctx.fillStyle = c;
    ctx.fill();
  }
  function line(x, y, X, Y, col, k = 1) {
    ctx.strokeStyle = col;
    ctx.lineWidth = k;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    ctx.stroke();
  }
  function map(s, b) {
    const person = s.dive || b.foot || b.player;
    ctx.save();
    ctx.translate(142, 922);
    disk(0, 0, 99, '#0a2236ba');
    arc(0, 0, 96, 0, pi * 2, '#f5db99', 2);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 89, 0, pi * 2);
    ctx.clip();
    ctx.fillStyle = '#145267ca';
    ctx.fillRect(-90, -90, 180, 180);
    ctx.scale(2.65, 2.65);
    ctx.translate(-person.x, -person.z);
    for (const [l, r, n, f] of walls)
      if (Math.abs((l + r) / 2 - person.x) < 100 && Math.abs((n + f) / 2 - person.z) < 100) {
        ctx.fillStyle = '#e6d9b9';
        ctx.fillRect(l, n, r - l, f - n);
        ctx.fillStyle = '#bc8963';
        ctx.fillRect(l + 1.2, n + 1.2, r - l - 2.4, f - n - 2.4);
      }
    if (s.mode === 3) {
      const o = blocks.find((v) => v.id === 12),
        m = market(o);
      ctx.fillStyle = '#f5d190';
      ctx.fillRect(o.x + m.offset - 3.8, o.n, 7.6, o.d);
    } else for (let t of b.fleet.slice(1)) disk(t.x, t.z, 1.15, paper);
    if (s.dive) {
      for (const f of s.marks) disk(f.x, f.z, 1.5, gold);
      disk(b.player.x, b.player.z, 1.4, aqua);
    }
    ctx.restore();
    ctx.rotate(s.dir);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 9);
    ctx.lineTo(0, 5);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.restore();
    text('N', 142, 812, 21, paper, 'center');
  }
  function draw(s, w, b, held, press, total, c, muted, journal) {
    let width = innerWidth,
      height = innerHeight;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    regions = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!show && !s.paused) return;
    let scale = Math.min(width / 1580, height / 1080),
      right = width / scale,
      bottom = height / scale;
    ratio = scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.save();
    ctx.shadowColor = '#001b29df';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;
    if (!compact || s.status !== '石阶码头') {
      const grad = ctx.createLinearGradient(0, 0, 485, 0);
      grad.addColorStop(0, 'rgba(3,24,35,.83)');
      grad.addColorStop(1, 'rgba(3,24,35,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 43, 486, 98);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      box(44, 51, 5, 80, 2, gold);
      text('水 之 都     /    WATER  7', 70, 68, 20, gold);
      text(s.status || names[s.mode - 1], 69, 108, 34);
    }
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const rx = right - 54;
    if (!compact) {
      const picks = ['长跳', '列车', '点火', '喷射'];
      for (let j = 0; j < picks.length; j++) {
        const x = rx - 485 + j * 123,
          digit = 4 + j,
          active = s.mode === digit;
        regions.push([x, 43, 116, 52, 'Digit' + digit]);
        box(x, 43, 116, 51, 10, active ? gold : ink2);
        box(x + 8, 51, 35, 35, 7, active ? ink : '#fff6d8');
        text(digit, x + 25, 69, 22, active ? gold : ink, 'center');
        text(picks[j], x + 76, 69, 23, active ? ink : paper, 'center');
      }
      regions.push([rx - 283, 100, 283, 46, 'KeyP']);
      box(rx - 283, 101, 283, 43, 9, 'rgba(6,27,40,.76)');
      text('1–9 / 0   切换地点', rx - 267, 123, 19, paper);
      text('P   航线', rx - 16, 123, 21, gold, 'right');
    }
    ctx.translate(0, bottom - 1080);
    if (!compact && s.mode <= 3) map(s, b);
    if (s.mode >= 4 && s.mode !== 9 && (!compact || (s.mode === 7 && s.spooling))) {
      let label = ['', '', '', '', '飞跃高度', '列车时速', '点火进度', '航行速度', '全景高度'][s.mode];
      let value = Math.round(
        s.mode === 4 || s.mode === 8
          ? w.camera.position.y
          : s.mode === 6
            ? s.burn >= 0
              ? 100
              : s.power * 100
            : s.speed * 3.6,
      );
      let unit = s.mode === 6 ? '%' : s.mode === 4 || s.mode === 8 ? 'm' : 'km/h';
      if (s.mode === 7 && s.spooling) {
        label = '风来喷射';
        value = Math.round(s.power * 100);
        unit = '%';
      }
      const x = 147,
        y = 921;
      disk(x, y, 96, '#071d32bd');
      arc(x, y, 87, 0.76 * pi, 2.24 * pi, '#fdf1d475', 6);
      arc(
        x,
        y,
        87,
        0.76 * pi,
        0.76 * pi +
          1.48 *
            pi *
            Math.min(1, value / (unit === '%' ? 100 : unit === 'm' ? (s.mode === 8 ? 800 : 204) : 128)),
        unit === '%' ? gold : aqua,
        7,
      );
      text(value, x, y - 7, 58, paper, 'center');
      text(unit, x, y + 37, 21, gold, 'center');
      text(label, x, y + 71, 20, paper, 'center');
    }
    let hints = s.dive
      ? s.dive.call
        ? ['W', 'Q', 'U', 'E']
        : ['W', 'A', 'S', 'D', 'Shift', 'Q', '空格', 'F', 'U', 'E']
      : s.mode === 9
        ? ['E']
        : s.mode === 8
          ? ['A', 'D', 'W', 'S', 'Shift', 'E', 'M']
          : s.mode === 1
            ? ['W', 'A', 'S', 'D', 'Shift', 'C', 'X', 'U']
            : s.workshop
              ? ['W', 'A', 'S', 'D', 'Shift', 'C', 'E']
              : s.mode === 2
                ? ['W', '空格', 'E', 'U']
                : s.mode === 3
                  ? ['W', 'A', 'S', 'D', 'Shift', 'C', 'F', 'E']
                  : s.mode === 7
                    ? ['W', 'A', 'D', 'C', '空格']
                    : s.mode === 5 && s.seated
                      ? ['C', 'E']
                      : s.mode === 5
                        ? ['E', 'Shift', 'W', 'S', 'A', 'D', 'C']
                        : s.mode === 6
                          ? ['W', 'E']
                          : ['E'];
    let x = right - 48;
    ctx.shadowBlur = 0;
    for (let key of compact ? [] : hints.reverse()) {
      let code = key === '空格' ? 'Space' : key === 'Shift' ? 'ShiftLeft' : 'Key' + key;
      let hot = held.has(code) || total - press[code] < 0.28;
      let width = key.length > 1 ? 85 : 48;
      x -= width;
      regions.push([x, bottom - 111, width, 46, code]);
      box(x, 969, width, 46, 9, hot ? gold : ink2);
      text(key, x + width / 2, 992, 23, hot ? ink : paper, 'center');
      x -= 7;
    }
    const msg =
      s.notice && s.end > s.time && !s.charging && !s.lighting && !s.spooling ? s.notice : s.task;
    if (msg && msg.includes('  ')) {
      const [key, ...parts] = msg.split('  '),
        name = parts.join('  ');
      const code =
        key === '空格'
          ? 'Space'
          : key === 'Shift'
            ? 'ShiftLeft'
            : /^\d$/.test(key)
              ? 'Digit' + key
              : 'Key' + key;
      const heldNow = held.has(code);
      ctx.font = '700 30px "Microsoft YaHei"';
      const longPress = name.startsWith('按住'),
        tw = ctx.measureText(name).width,
        kw = key.length === 1 ? 52 : 83;
      const wid = tw + kw + 68,
        xx = right - 48 - wid;
      regions.push([xx, bottom - 219, wid, 88, code]);
      box(xx, 861, wid, 88, 15, ink2);
      const left = xx + 19 + (longPress ? 64 : 0),
        px = left + kw / 2,
        py = 905;
      if (longPress) text('按住', xx + 10, py, 28, paper);
      box(left, 881, kw, 48, 9, heldNow ? gold : paper);
      text(key, px, py, 26, ink, 'center');
      text(longPress ? name.slice(2) : name, left + kw + 22, py, 30, paper);
      if (key === 'E' && (name.startsWith('按住') || s.charging || s.lighting)) {
        arc(px, py, 37, 0, pi * 2, '#ffffff50', 4);
        arc(px, py, 37, -pi / 2, pi * (2 * s.power - 0.5), gold, 6);
      }
      if (key === '空格' && s.mode === 7) {
        box(xx + 12, 942, wid - 24, 5, 2, '#ffffff32');
        box(xx + 12, 942, (wid - 24) * s.power, 5, 2, gold);
      }
    } else if (msg) {
      ctx.font = '700 28px "Microsoft YaHei"';
      let size = ctx.measureText(msg).width + 51;
      box(rx + 6 - size, 897, size, 57, 10, ink2);
      box(rx + 1, 903, 5, 45, 2, gold);
      text(msg, rx - 17, 925, 28, gold, 'right');
    }
    if (
      !compact &&
      s.mode === 5 &&
      s.board > 1.46 &&
      !s.view &&
      !s.seated &&
      !s.seat &&
      !s.task.includes('号车厢') &&
      s.along >= -5.14
    ) {
      text(s.along < changeCar ? 'W  往二号车厢' : 'S  往一号车厢', right - 52, 823, 23, paper, 'right');
    }
    if (s.dive && !compact) {
      box(256, 921, 258, 94, 12, ink2);
      text('深度   ' + Math.max(0, -s.dive.y).toFixed(1) + ' m', 278, 949, 26, paper);
      text('水下发现    ' + s.picked + ' / 3', 278, 987, 23, aqua);
      text(
        s.dive.entry < 1
          ? ''
          : s.dive.y < 0.69
            ? 'Q 下潜     空格 上浮'
            : s.dive.call
              ? s.dive.call.mount
                ? ''
                : s.dive.call.ready
                  ? 'E 上鞍     U 取消'
                  : 'U 取消'
              : 'Q 下潜     U 呼唤布鲁',
        right - 51,
        829,
        24,
        paper,
        'right',
      );
    } else if (!compact && s.mode < 3 && !b.foot) {
      let knots = (b.player.speed * 1.94384).toFixed(1);
      box(258, 969, 147, 46, 8, ink2);
      text(knots + '  节', 332, 993, 24, paper, 'center');
    }
    if (s.talk && s.time < s.talkEnd) {
      const ww = 456;
      const y = 173;
      box(46, y, ww, 112, 16, 'rgba(4,26,40,.85)');
      box(46, y + 12, 4, 88, 2, gold);
      text(s.speaker, 69, y + 31, 24, gold);
      text(s.talk, 69, y + 76, 26, paper);
    }
    if (muted) text('静音', 57, 752, 23, gold);
    if (!compact && ((s.mode >= 1 && s.mode <= 3) || (s.mode === 7 && s.view === 0 && s.air < 0))) {
      arc(right / 2, 540, 4, 0, pi * 2, '#ffffffce', 2);
    }
    ctx.restore();
    if (s.paused) {
      regions = [];
      const mx = right / 2,
        my = bottom / 2;
      ctx.save();
      const reveal = Math.min(1, s.menuTime * 5);
      ctx.globalAlpha = reveal;
      box(0, 0, right, bottom, 0, 'rgba(2,17,28,.65)');
      ctx.translate(0, (1 - reveal) * 19);
      box(mx - 612, my - 426, 1224, 852, 26, 'rgba(7,30,45,.94)');
      text('水之都   /   航线选择', mx - 542, my - 345, 44, paper);
      text('船长  ·  路飞', mx + 545, my - 345, 26, gold, 'right');
      line(mx - 546, my - 292, mx + 546, my - 292, '#fffbea33', 2);
      const hints = [
        'U  入水探索',
        '靠岸上街',
        '沿街漫步',
        '按住 E 长跳，落地接跳',
        'E 上车，W 穿过车厢',
        'W 靠近，按住 E 点火',
        '按住空格，松开喷射',
        '俯瞰水城',
        '索隆 · 乔巴',
      ];
      names.forEach((name, j) => {
        const col = j % 3,
          row = Math.floor(j / 3),
          x = mx - 547 + col * 371,
          y = my - 258 + row * 120;
        const active = j + 1 === s.cursor;
        regions.push([x, y, 349, 103, 'Digit' + (j + 1)]);
        if (active) {
          box(x - 3, y - 3, 355, 109, 15, gold);
        }
        box(x, y, 349, 103, 12, active ? '#175263' : '#102f43');
        box(x + 18, y + 23, 51, 56, 8, active ? gold : '#1b4254');
        text(j + 1, x + 43, y + 52, 27, active ? ink : paper, 'center');
        text(name, x + 90, y + 32, 28, active ? gold : paper);
        text(hints[j], x + 90, y + 72, 22, '#a8c9d2', 'left', 500);
      });
      text('快速旅行', mx - 545, my + 156, 26, gold);
      text(
        (s.workshop ? '拆船码头' : s.status) + '   →   ' + names[s.cursor - 1],
        mx - 371,
        my + 156,
        25,
        paper,
      );
      text('方向键选择    Enter 前往', mx + 545, my + 156, 24, aqua, 'right');
      line(mx - 546, my + 217, mx + 546, my + 217, '#fffbea33', 2);
      text(
        'WASD  移动     E  互动     F  查看     C  视角     R  重来     J  精简    H  界面     N  环境声',
        mx,
        my + 273,
        23,
        paper,
        'center',
      );
      box(mx - 548, my + 313, 516, 79, 11, s.workshop ? '#175263' : '#102f43');
      text('0    拆船码头', mx - 291, my + 352, 28, gold, 'center');
      regions.push([mx - 548, my + 313, 516, 79, 'Digit0']);
      text('P   继续游戏', mx + 254, my + 352, 31, aqua, 'center');
      regions.push([mx + 50, my + 313, 408, 79, 'KeyP']);
      ctx.restore();
    }
  }
  return {
    draw,
    canvas,
    hit,
    trim() {
      compact = !compact;
    },
    toggle() {
      show = !show;
    },
  };
}
