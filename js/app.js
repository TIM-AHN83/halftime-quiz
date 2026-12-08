// 하프타임 축구 퀴즈 — 화면 흐름, 소리, 비디오 판독 장면
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const IMG = window.HTQ_IMG || {};
  const Q = (window.HTQ_Q || []).map(([id, t, c, d, q, a, x]) => ({ id, t, c, d, q, a, x }));
  const SCENES = window.HTQ_SCENES || [];

  // ---------------------------------------------------------------- 저장 (이 휴대폰에만)
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 게임은 된다 */ } },
  };
  document.querySelectorAll('img[data-img]').forEach((im) => { im.src = IMG[im.dataset.img] || ''; });
  $('#bank-count').textContent = `문제 ${Q.length + SCENES.length}개`;

  const COLORS = ['var(--p1)', 'var(--p2)', 'var(--p3)', 'var(--p4)', 'var(--p5)', 'var(--p6)'];
  const HOSTS = { kid: '꼬마 선수', dad: '축구 아빠', scout: '스카우터' };
  const CAT = { rule: '규칙', wc: '월드컵', player: '선수', skill: '기술', fun: '재미 상식' };
  const S = Object.assign({ players: ['', ''], level: 2, mode: 'turn', len: 'm', voice: true, crowd2: false, muted: false }, store.get('htq_setup', {}));
  S.crowd = !!S.crowd2; // 계속 나는 관중 배경 소리는 기본으로 끔 (2026-12-07 사장님 요청). 예전 저장값은 무시
  const saveSetup = () => store.set('htq_setup', { players: S.players, level: S.level, mode: S.mode, len: S.len, voice: S.voice, crowd2: S.crowd, muted: S.muted });

  // ---------------------------------------------------------------- 화면 전환
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('show', s.id === id));
    document.body.classList.toggle('playing', id === 'scr-play');
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------------------------------------------------------------- 소리 (모두 직접 합성)
  const AU = { ctx: null, master: null, crowd: null };
  const SILENT_MP3 = 'data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYzLjEuMTAyAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAWAAAJsQAdHR0dKCgoKCgzMzMzPT09PT1ISEhIU1NTU1NeXl5eaWlpaWlzc3Nzfn5+fn6JiYmJlJSUlJSenp6enqmpqam0tLS0tL+/v7/KysrKytTU1NTf39/f3+rq6ur19fX19f////8AAAAATGF2YzYzLjEuAAAAAAAAAAAAAAAAJAQvAAAAAAAACbHI4Tp5AAAAAAAAAAAAAAAAAP/zQMQAAAADSAAAAABMQU1FMy4xMDBVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxFsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
  function au() {
    if (!AU.ctx) {
      try {
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* 아이폰 무음 스위치에서도 소리 나게 (지원 기기만) */ }
        AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
        AU.master = AU.ctx.createGain(); AU.master.gain.value = S.muted ? 0 : 0.9; AU.master.connect(AU.ctx.destination);
        // 아이폰: 무음 스위치가 켜져 있으면 게임 소리가 안 난다 → 소리 없는 음악 파일을 같이 틀어 두면 소리가 난다
        try {
          const a = new Audio(SILENT_MP3); a.loop = true; a.setAttribute('playsinline', ''); a.play().catch(() => {}); AU.unlock = a;
          document.addEventListener('visibilitychange', () => { if (document.hidden) a.pause(); else if (G) a.play().catch(() => {}); });
        } catch (e) { /* 없어도 됨 */ }
      } catch (e) { return null; }
    }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
    return AU.ctx;
  }
  function tone(f, dur, { type = 'sine', vol = 0.18, at = 0, to = null, attack = 0.005 } = {}) {
    const c = au(); if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
  }
  let NOISE = null;
  function noiseBuf() {
    const c = au(); if (!c) return null;
    if (!NOISE) { NOISE = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = NOISE.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = b * 6; } }
    return NOISE;
  }
  function noise(dur, { vol = 0.2, f = 1200, q = 0.8, at = 0, type = 'bandpass', swell = false } = {}) {
    const c = au(); if (!c) return;
    const t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf(); s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(0, t);
    if (swell) { g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur); }
    else { g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); }
    s.connect(fl); fl.connect(g); g.connect(AU.master); s.start(t); s.stop(t + dur + 0.05);
  }
  const sfx = {
    whistle() { // 심판 호루라기: 짧게 + 길게
      for (const [at, d] of [[0, 0.14], [0.22, 0.5]]) {
        const c = au(); if (!c) return;
        const t = c.currentTime + at, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
        o.type = 'triangle'; o.frequency.value = 2650; lfo.frequency.value = 34; lg.gain.value = 140; lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.setValueAtTime(0.12, t + d - 0.04); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(g); g.connect(AU.master); o.start(t); lfo.start(t); o.stop(t + d + 0.02); lfo.stop(t + d + 0.02);
      }
    },
    right() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.32, { type: 'triangle', vol: 0.14, at: i * 0.07 })); cheer(0.32); },
    wrong() { tone(196, 0.42, { type: 'sawtooth', vol: 0.09, to: 120 }); tone(147, 0.42, { type: 'square', vol: 0.05, to: 98 }); },
    tick() { tone(1500, 0.05, { type: 'square', vol: 0.05 }); },
    tap() { tone(660, 0.06, { type: 'triangle', vol: 0.07 }); },
    swoosh() { noise(0.45, { vol: 0.14, f: 2400, q: 0.6, type: 'highpass', swell: true }); tone(220, 0.4, { vol: 0.05, to: 660 }); },
    kick() { tone(130, 0.16, { vol: 0.3, to: 48 }); noise(0.06, { vol: 0.12, f: 2500, q: 1 }); },
    net() { noise(0.35, { vol: 0.1, f: 600, q: 0.7 }); cheer(0.5); },
    drum() { for (let i = 0; i < 10; i++) noise(0.06, { vol: 0.06 + i * 0.008, f: 200, q: 0.9, at: i * 0.055 }); },
    fanfare() { [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.42], [784, 0.62], [1047, 0.76]].forEach(([f, at]) => { tone(f, 0.5, { type: 'sawtooth', vol: 0.06, at }); tone(f * 2, 0.4, { type: 'triangle', vol: 0.05, at }); }); cheer(0.55); },
  };
  // ---------------------------------------------------------------- 녹음 소리 (관중 · 환호 · 진행자 목소리)
  // 휴대폰·카카오톡 안 브라우저는 '읽어 주기' 기능이 없는 경우가 많아서, 미리 녹음한 파일을 Web Audio로 튼다.
  const SND = window.HTQ_SND || {}, VOICE = window.HTQ_VOICE || {};
  const BUF = {};
  const CROWD_VOL = 0.11;
  function loadBuf(url) {
    if (!url) return Promise.resolve(null);
    if (!BUF[url]) {
      // 한 파일 미리보기(data:)는 fetch가 막히는 곳이 있어서 직접 풀어서 쓴다
      const bytes = url.startsWith('data:')
        ? Promise.resolve().then(() => { const b = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; })
        : fetch(url).then((r) => r.arrayBuffer());
      BUF[url] = bytes.then((ab) => new Promise((res) => {
        const c = au(); if (!c) { res(null); return; }
        try { c.decodeAudioData(ab, res, () => res(null)); } catch (e) { res(null); }
      })).catch(() => null);
    }
    return BUF[url];
  }
  function loopify(b) { // 끝 2초를 앞 2초에 겹쳐서 이음새 없이 반복되게
    const c = AU.ctx, sr = b.sampleRate, trim = Math.floor(0.08 * sr), fade = Math.floor(2 * sr);
    const n = b.length - 2 * trim - fade; if (n < sr * 4) return b;
    const src = b.getChannelData(0), out = c.createBuffer(1, n, sr), d = out.getChannelData(0);
    for (let i = 0; i < n; i++) { let v = src[trim + i]; if (i < fade) { const t = i / fade; v = v * Math.sqrt(t) + src[trim + n + i] * Math.sqrt(1 - t); } d[i] = v; }
    return out;
  }
  function crowd(on) {
    const c = au(); if (!c) return;
    if (on && !AU.crowd && S.crowd) {
      const g = c.createGain(); g.gain.value = 0; g.connect(AU.master);
      const cr = { g, s: null, off: false }; AU.crowd = cr;
      loadBuf(SND.crowd).then((b) => {
        if (!b || cr.off) return;
        if (!AU.crowdLoop) AU.crowdLoop = loopify(b);
        const s = c.createBufferSource(); s.buffer = AU.crowdLoop; s.loop = true; s.connect(g); s.start(); cr.s = s;
        g.gain.setTargetAtTime(CROWD_VOL * (AU.vo ? 0.45 : 1), c.currentTime, 0.8);
      });
    } else if (!on && AU.crowd) {
      const cr = AU.crowd; cr.off = true; AU.crowd = null;
      try { cr.g.gain.setTargetAtTime(0, c.currentTime, 0.3); if (cr.s) cr.s.stop(c.currentTime + 1.5); } catch (e) { /* 이미 멈춤 */ }
    }
  }
  function duck(on) { AU.vo = on; if (AU.crowd && AU.ctx) AU.crowd.g.gain.setTargetAtTime(CROWD_VOL * (on ? 0.45 : 1), AU.ctx.currentTime, 0.15); }
  function cheer(vol) {
    const c = au(); if (!c) return;
    loadBuf(SND.cheer).then((b) => { if (!b) return; const s = c.createBufferSource(), g = c.createGain(); g.gain.value = vol; s.buffer = b; s.connect(g); g.connect(AU.master); s.start(); });
  }
  let vSeq = 0;
  function stopVoice() {
    vSeq++;
    if (AU.vsrc) { try { AU.vsrc.stop(); } catch (e) { /* 이미 끝남 */ } AU.vsrc = null; }
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) { /* 없음 */ } }
    duck(false);
  }
  // 목소리 파일을 차례로 튼다. 파일이 없으면 기기 읽어 주기(있을 때만)로 대신한다. 다 끝나면 끝남.
  async function say(keys, fallbackText) {
    stopVoice(); const my = vSeq;
    if (!S.voice || S.muted) return;
    const list = [].concat(keys).filter((k) => VOICE[k]);
    if (!list.length) { if (fallbackText) speak(fallbackText); return; }
    const c = au(); if (!c) return;
    duck(true);
    for (const k of list) {
      const b = await loadBuf(VOICE[k]);
      if (my !== vSeq) return;
      if (!b) continue;
      await new Promise((res) => {
        const s = c.createBufferSource(); s.buffer = b; s.connect(AU.master); s.onended = res; s.start(); AU.vsrc = s;
        setTimeout(res, b.duration * 1000 + 400); // 화면이 꺼져 onended가 안 와도 멈추지 않게
      });
      if (my !== vSeq) return;
    }
    AU.vsrc = null; duck(false);
  }
  const sayFor = (keys, maxMs) => Promise.race([say(keys), sleep(maxMs)]);
  function speak(text) {
    if (!S.voice || S.muted || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[·「」"]/g, ' ').replace(/○+/g, '무엇'));
      u.lang = 'ko-KR'; u.rate = 1.04; u.pitch = 1.05;
      const v = speechSynthesis.getVoices().find((x) => /^ko/i.test(x.lang)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* 목소리 기능이 없는 기기 */ }
  }
  function setMuted(m) {
    S.muted = m; document.body.classList.toggle('muted', m); saveSetup();
    if (AU.master) AU.master.gain.value = m ? 0 : 0.9;
    if (m) stopVoice();
  }
  setMuted(!!S.muted);
  $('#btn-sound-t').onclick = $('#btn-sound-p').onclick = () => { au(); setMuted(!S.muted); };

  // ---------------------------------------------------------------- 색종이
  const CF = { cv: $('#confetti'), p: [], raf: 0 };
  function confetti(n = 80, from = 'top') {
    const cv = CF.cv, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    const cols = ['#ffc93c', '#f4f6fb', '#38d27a', '#5cc8ff', '#ff7a6b'];
    for (let i = 0; i < n; i++) {
      CF.p.push({ x: from === 'top' ? Math.random() * innerWidth : innerWidth / 2 + (Math.random() - 0.5) * 80, y: from === 'top' ? -20 - Math.random() * 120 : innerHeight * 0.55,
        vx: (Math.random() - 0.5) * (from === 'top' ? 2 : 9), vy: from === 'top' ? 1 + Math.random() * 2 : -6 - Math.random() * 6,
        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: pick(cols), life: 0 });
    }
    if (!CF.raf) loop();
    function loop() {
      const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
      CF.p = CF.p.filter((p) => p.y < innerHeight + 30 && p.life < 240);
      for (const p of CF.p) {
        p.life++; p.vy += 0.12; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); ctx.restore();
      }
      CF.raf = CF.p.length ? requestAnimationFrame(loop) : 0;
      if (!CF.raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
  }

  // ---------------------------------------------------------------- 첫 화면 · 방법
  $('#btn-start').onclick = () => { au(); sfx.tap(); renderSetup(); show('scr-setup'); };
  $('#btn-how').onclick = () => { au(); sfx.tap(); show('scr-how'); };
  $('#btn-how-ok').onclick = $('#btn-how-back').onclick = () => { sfx.tap(); show('scr-title'); };
  $('#btn-setup-back').onclick = () => { sfx.tap(); show('scr-title'); };

  // ---------------------------------------------------------------- 선수 등록
  const jersey = (i, cls = 'jersey') => `<span class="${cls}" style="background:${COLORS[i]}">${i + 1}</span>`;
  const nameOf = (i) => (S.players[i] || '').trim() || `${i + 1}번 선수`;
  function renderSetup() {
    const ul = $('#players');
    ul.innerHTML = S.players.map((n, i) => `<li>${jersey(i)}<input id="pl-${i}" maxlength="8" autocomplete="off" placeholder="${i + 1}번 선수 (별명)" value="${(n || '').replace(/"/g, '&quot;')}" aria-label="${i + 1}번 선수 별명">${S.players.length > 1 ? `<button class="rm" type="button" data-rm="${i}" aria-label="${i + 1}번 선수 빼기">×</button>` : ''}</li>`).join('');
    ul.querySelectorAll('input').forEach((inp, i) => { inp.oninput = () => { S.players[i] = inp.value; saveSetup(); }; });
    ul.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { S.players.splice(+b.dataset.rm, 1); sfx.tap(); saveSetup(); renderSetup(); }; });
    $('#btn-add').hidden = S.players.length >= 6;
    $('#pl-count').textContent = `${S.players.length}명 · 최대 6명`;
    for (const [id, key] of [['#seg-level', 'level'], ['#seg-mode', 'mode'], ['#seg-len', 'len']]) {
      document.querySelectorAll(`${id} button`).forEach((b) => {
        const v = key === 'level' ? +b.dataset.v : b.dataset.v;
        b.setAttribute('aria-checked', String(S[key] === v));
        b.onclick = () => { S[key] = v; sfx.tap(); saveSetup(); renderSetup(); };
      });
    }
    $('#opt-voice').checked = S.voice; $('#opt-crowd').checked = S.crowd;
  }
  $('#btn-add').onclick = () => { if (S.players.length < 6) { S.players.push(''); sfx.tap(); saveSetup(); renderSetup(); const el = $(`#pl-${S.players.length - 1}`); if (el) el.focus(); } };
  $('#opt-voice').onchange = (e) => { S.voice = e.target.checked; saveSetup(); };
  $('#opt-crowd').onchange = (e) => { S.crowd = e.target.checked; saveSetup(); if (!S.crowd) crowd(false); };

  // ---------------------------------------------------------------- 문제 고르기
  const ROUNDS = [
    { title: '몸풀기 OX', sub: 'O일까, X일까? 감으로 맞혀 봐요', host: 'kid', time: 15, f: (q) => q.t === 'ox' },
    { title: '축구 상식', sub: '규칙 · 기술 · 재미 상식 4지선다', host: 'scout', time: 20, f: (q) => q.t === 'mc' && ['rule', 'skill', 'fun'].includes(q.c) },
    { title: '비디오 판독', sub: '장면을 보고 심판이 되어 보세요', host: 'scout', time: 20, scene: true },
    { title: '월드컵 & 선수', sub: '전설과 스타, 얼마나 알고 있나요?', host: 'dad', time: 20, f: (q) => ['wc', 'player'].includes(q.c) },
    { title: '스피드 퀴즈', sub: '10초! 빨리 맞힐수록 보너스 점수', host: 'kid', time: 10, speed: true, f: (q) => q.t === 'mc' },   // OX는 1라운드에 아껴 둠(중복 줄이기)
    { title: '결승전', sub: '모든 점수 2배! 마지막 역전 찬스', host: 'dad', time: 25, double: true, hard: true, f: (q) => q.t === 'mc' },
  ];
  const LENS = { s: [3, 3, 3, 3, 0, 3], m: [5, 5, 4, 5, 5, 3], l: [7, 7, 6, 7, 7, 5] };
  const WEIGHT = { 1: { 1: 4, 2: 1 }, 2: { 1: 1.2, 2: 3, 3: 0.8 }, 3: { 1: 0.4, 2: 2, 3: 3 } };

  // 나온 문제 기록: 휴대폰 저장소 + 이 화면 메모리 둘 다 (저장이 막힌 앱 안 브라우저에서도 연속 판 중복을 막음)
  const SEEN_MEM = {};
  function seenList(key) { const a = store.get(key, null), m = SEEN_MEM[key] || []; return Array.isArray(a) && a.length >= m.length ? a : m; }
  function saveSeen(key, list) { SEEN_MEM[key] = list; store.set(key, list); }
  /** 안 나온 문제부터 고른다. 모자라면 가장 오래전에 나온 문제부터 채운다(방금 판에 나온 문제는 맨 나중). (2026-12-08) */
  function sample(cands, n, weightOf, seenKey) {
    const order = new Map(seenList(seenKey).map((id, i) => [id, i]));   // 숫자가 작을수록 오래전에 나온 문제
    const pool = cands.filter((x) => !order.has(x.id)), out = [];
    while (out.length < n && pool.length) {
      const w = pool.map(weightOf), tot = w.reduce((a, b) => a + b, 0);
      let r = Math.random() * tot, i = 0;
      for (; i < pool.length - 1; i++) { r -= w[i]; if (r <= 0) break; }
      out.push(pool.splice(i, 1)[0]);
    }
    if (out.length < n) {
      const old = cands.filter((x) => order.has(x.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
      while (out.length < n && old.length) out.push(old.splice(Math.floor(Math.random() * Math.min(old.length, Math.max(2, Math.ceil(old.length / 3)))), 1)[0]);
    }
    return shuffle(out);
  }
  function buildItems(def, n, used) {
    if (!n) return [];
    const W = WEIGHT[S.level];
    if (def.scene) {
      const c = SCENES.filter((s) => s.d <= S.level + 1 && !used.has(s.id));
      return sample(c, n, (s) => (s.d <= S.level ? 3 : 1), 'htq_seen_v').map((s) => { used.add(s.id); return sceneItem(s); });
    }
    const c = Q.filter((q) => def.f(q) && !used.has(q.id) && (W[q.d] || 0) > 0);
    return sample(c, n, (q) => (W[q.d] || 0) * (def.hard ? q.d * q.d : 1), 'htq_seen').map((q) => { used.add(q.id); return quizItem(q); });
  }
  function quizItem(q) {
    if (q.t === 'ox') return { id: q.id, c: q.c, kind: 'ox', text: q.q, opts: [{ t: 'O', ok: q.a === true }, { t: 'X', ok: q.a === false }], ex: q.x };
    return { id: q.id, c: q.c, kind: 'mc', text: q.q, opts: shuffle(q.a.map((t, i) => ({ t, ok: i === 0 }))), ex: q.x };
  }
  function sceneItem(s) { return { id: s.id, kind: 'scene', scene: s, text: s.title, opts: shuffle(s.o.map((t, i) => ({ t, ok: i === 0 }))), ex: s.x }; }
  function markSeen(item) {
    const key = item.kind === 'scene' ? 'htq_seen_v' : 'htq_seen';
    const list = seenList(key).filter((id) => id !== item.id); list.push(item.id); saveSeen(key, list.slice(-400));
  }

  // ---------------------------------------------------------------- 경기 진행
  let G = null;
  $('#btn-kickoff').onclick = () => { au(); startGame(); };
  function startGame() {
    const used = new Set();
    const lens = LENS[S.len];
    // 차례대로: 라운드마다 문제 수를 인원수의 배수로 맞춰서 모두 똑같은 수만큼 풀게 한다 (2026-12-07 점수 차이 수정)
    const n = S.players.length, turnMode = S.mode === 'turn' && n > 1;
    const want = (k) => (!k ? 0 : turnMode ? n * Math.max(1, S.len === 'l' ? Math.ceil(k / n) : Math.round(k / n)) : k);
    const rounds = ROUNDS.map((def, i) => ({ def, items: buildItems(def, want(lens[i]), used) }))
      .map((r) => (turnMode ? { def: r.def, items: r.items.slice(0, Math.floor(r.items.length / n) * n) } : r))
      .filter((r) => r.items.length);
    G = { rounds, ri: 0, qi: 0, turn: 0, scores: S.players.map(() => 0), total: rounds.reduce((a, r) => a + r.items.length, 0), n: 0, locked: false, timer: null };
    $('#bug-qt').textContent = G.total;
    document.body.classList.toggle('mode-all', S.mode === 'all');
    show('scr-play'); clearPlay();
    // 첫 문제 전 화면: 빈 칸 대신 진행자 인사와 오늘 선수 소개
    G.cur = -1; renderMini(); setHost('dad', 'happy', '진행');
    $('#kick-sub').textContent = `${rounds.length}라운드 · ${G.total}문제 · ${S.players.length}명`; $('#kick').hidden = false;
    typeText(S.players.length > 1 ? `자, 하프타임 퀴즈 시작합니다! 오늘 선수는 ${S.players.map((_, i) => nameOf(i)).join(', ')}!` : '자, 하프타임 퀴즈 시작합니다! 오늘도 화이팅!');
    crowd(true);
    rounds.forEach((r) => r.items.forEach((it) => loadBuf(VOICE['q_' + it.id]))); // 이번 판 목소리 미리 받기
    Promise.all([sayFor('kickoff', 2600), sleep(2000)]).then(() => { if (G && G.rounds === rounds) roundIntro(); });
  }
  function renderMini(bump = -1) {
    if (!G) return;
    $('#mini').innerHTML = S.players.map((_, i) => `<span class="${i === G.cur && S.mode === 'turn' ? 'on' : ''}${i === bump ? ' bump' : ''}"><i style="background:${COLORS[i]}">${i + 1}</i>${nameOf(i)}<b>${G.scores[i]}</b></span>`).join('');
  }
  function clearPlay() {
    $('#answers').innerHTML = ''; $('#reveal').hidden = true; $('#all-ctrl').hidden = true; $('#q-text').textContent = '';
    $('#scene-wrap').hidden = true; $('#stage').classList.remove('has-scene'); stopTimer(); stopScene();
    $('#timer').classList.add('idle'); $('#kick').hidden = true; $('#tcall').hidden = true;
    $('#count').hidden = true; if (G) G.counting = false;
  }
  function setHost(who, pose, tag) {
    const im = $('#host-img'), key = `bust_${who}_${pose}`;
    if (im.dataset.k !== key) { im.src = IMG[key] || ''; im.dataset.k = key; im.classList.remove('swap'); void im.offsetWidth; im.classList.add('swap'); }
    $('#host-name').textContent = HOSTS[who] + (tag ? ` · ${tag}` : '');
  }
  async function roundIntro() {
    const r = G.rounds[G.ri], realNo = ROUNDS.indexOf(r.def) + 1;
    $('#bug-round').textContent = `R${G.ri + 1}`; $('#bug-title').textContent = r.def.title;
    $('#rc-no').textContent = `ROUND ${G.ri + 1}${r.def.double ? ' · ×2' : ''}`;
    $('#rc-title').textContent = r.def.title; $('#rc-sub').textContent = r.def.sub;
    $('#rc-host').src = IMG[`bust_${r.def.host}_happy`] || '';
    const tm = S.mode === 'turn' && S.players.length > 1;
    $('#rc-first').hidden = !tm; if (tm) $('#rc-first').innerHTML = `첫 차례 ${jersey(0, 'jersey rc-jersey')} <b>${nameOf(0)}</b>`;
    const rc = $('#roundcard'); rc.hidden = false;
    sfx.swoosh(); setTimeout(() => sfx.whistle(), 350);
    const t0 = Date.now(), g0 = G;
    let done = false;
    const go = () => { if (done || G !== g0) return; done = true; rc.hidden = true; rc.onclick = null; ask(); };
    rc.onclick = go;
    await sleep(500); if (done || G !== g0) return;
    await sayFor('r' + realNo, 6000);
    setTimeout(go, Math.max(0, 3200 - (Date.now() - t0)) + 300);
  }
  async function ask() {
    clearPlay();
    const r = G.rounds[G.ri], item = r.items[G.qi];
    G.item = item; G.locked = false; G.n++;
    markSeen(item);
    $('#bug-qn').textContent = G.n;
    const turnMode = S.mode === 'turn' && S.players.length > 1;
    if (S.mode === 'turn') {
      G.cur = G.qi % S.players.length; G.turn++; // 매 라운드 1번 선수부터 같은 순서 (사장님 결정 2026-12-07)
      $('#turn').hidden = false; $('#turn-name').textContent = nameOf(G.cur); $('#turn-dot').style.background = COLORS[G.cur];
      $('#turn').style.animation = 'none'; void $('#turn').offsetWidth; $('#turn').style.animation = '';
    } else { $('#turn').hidden = true; }
    void turnMode;
    renderMini();
    G.vh = voiceHost(item);
    setHost(G.vh, item.kind === 'scene' ? 'think' : 'talk', item.kind === 'scene' ? '비디오 판독' : CAT[item.c]);
    if (turnMode) { // 문제마다 누구 차례인지 크게 보여 주고 불러 준다
      const g0 = G, tc = $('#tcall');
      $('#tc-shirt').innerHTML = jersey(G.cur, 'jersey tc-jersey'); $('#tc-name').textContent = nameOf(G.cur);
      tc.hidden = false; typeText(`${nameOf(G.cur)} 차례예요!`);
      await Promise.all([sayFor(`turn${G.cur + 1}_${G.vh}`, 2200), sleep(1300)]);
      tc.hidden = true;
      if (G !== g0 || G.item !== item) return;
    }
    let spoken = item.text + (item.kind === 'ox' ? ' 오일까요, 엑스일까요?' : '');
    if (r.def.double && G.qi === 0) spoken = '결승전 첫 문제! ' + spoken;
    if (item.kind === 'scene') {
      $('#scene-wrap').hidden = false; $('#stage').classList.add('has-scene');
      typeText('장면을 잘 보세요! 심판은 여러분이에요.');
      say('look');
      await playScene(item.scene);
      if (!G || G.item !== item) return;
      typeText(item.text); say('q_' + item.id, item.text);
      $('#btn-replay').hidden = false;
    } else {
      typeText(item.text); say(r.def.double && G.qi === 0 ? ['final1', 'q_' + item.id] : ['q_' + item.id], spoken);
    }
    renderAnswers(item);
    if (S.mode === 'all') { G.picks = S.players.map(() => -1); G.pcur = 0; G.counted = false; renderPicks(); $('#all-ctrl').hidden = false; }
    startTimer(r.def.time);
  }
  let typeTimer = 0;
  function typeText(t) {   // 전체 글자 자리를 먼저 잡고(보이지 않게) 앞에서부터 보여 줌 → 타자 중에 단어가 다음 줄로 튀지 않음
    clearInterval(typeTimer);
    const el = $('#q-text'), on = document.createElement('span'), off = document.createElement('span'); let i = 0;
    off.className = 'tt-rest'; off.textContent = t; el.replaceChildren(on, off);
    typeTimer = setInterval(() => { i += 2; on.textContent = t.slice(0, i); off.textContent = t.slice(i); if (i >= t.length) clearInterval(typeTimer); }, 28);
    el.onclick = () => { clearInterval(typeTimer); on.textContent = t; off.textContent = ''; };
  }
  const OX_SVG = {
    O: '<svg class="ox-mark" viewBox="0 0 60 60"><circle cx="30" cy="30" r="21" fill="none" stroke="currentColor" stroke-width="9"/></svg>',
    X: '<svg class="ox-mark" viewBox="0 0 60 60"><path d="M12 12 48 48M48 12 12 48" stroke="currentColor" stroke-width="9" stroke-linecap="square"/></svg>',
  };
  function renderAnswers(item) {
    const box = $('#answers'); box.className = 'answers' + (item.kind === 'ox' ? ' ox' : '') + (item.opts.length === 3 ? ' three' : '');
    box.innerHTML = item.opts.map((o, i) => item.kind === 'ox'
      ? `<button class="ans" type="button" data-i="${i}" style="animation-delay:${i * 60}ms;color:${o.t === 'O' ? 'var(--good)' : 'var(--threat)'}">${OX_SVG[o.t]}<span style="color:var(--chalk)">${o.t === 'O' ? '맞아요' : '아니에요'}</span><span class="pk"></span></button>`
      : `<button class="ans" type="button" data-i="${i}" style="animation-delay:${i * 60}ms"><span class="n">${i + 1}</span><span>${o.t}</span><span class="pk"></span></button>`).join('');
    box.querySelectorAll('.ans').forEach((b) => {
      b.onclick = () => { if (S.mode === 'turn') choose(+b.dataset.i); else assignPick(+b.dataset.i); };
    });
  }
  // ---------------------------------------------------------------- 다 같이: 각자 고른 답을 사회자가 지정
  const pickLabel = (k) => (G.item.kind === 'ox' ? G.item.opts[k].t : String(k + 1));
  function renderPicks() {
    const row = $('#pick-row');
    row.innerHTML = S.players.map((_, i) => `<button class="pchip${i === G.pcur ? ' on' : ''}${G.picks[i] >= 0 ? ' set' : ''}" type="button" data-i="${i}"><i style="background:${COLORS[i]}"></i>${nameOf(i)}<b>${G.picks[i] >= 0 ? pickLabel(G.picks[i]) : '?'}</b></button>`).join('');
    row.querySelectorAll('.pchip').forEach((c) => { c.onclick = () => { if (G.locked) return; G.pcur = +c.dataset.i; sfx.tap(); renderPicks(); }; });
    const on = row.querySelector('.pchip.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    $('#answers').querySelectorAll('.ans').forEach((b) => {
      const k = +b.dataset.i;
      b.querySelector('.pk').innerHTML = S.players.map((_, i) => (G.picks[i] === k ? `<i style="background:${COLORS[i]}"></i>` : '')).join('');
    });
  }
  function assignPick(k) {
    if (!G || G.locked || S.mode !== 'all' || !G.picks) return;
    G.picks[G.pcur] = k; sfx.tap();
    const n = S.players.length;
    for (let s = 1; s <= n; s++) { const j = (G.pcur + s) % n; if (G.picks[j] < 0) { G.pcur = j; break; } }
    renderPicks();
  }
  async function handsCountdown() {
    if (!G || G.locked || G.counting) return;
    G.counting = true; G.counted = true; stopTimer(); stopVoice(); $('#timer').classList.add('off');
    const box = $('#count'), n = $('#count-n'), g0 = G;
    box.hidden = false;
    for (const t of ['3', '2', '1', '답!']) {
      if (G !== g0) break;
      n.textContent = t; n.className = t === '답!' ? 'go' : ''; n.style.animation = 'none'; void n.offsetWidth; n.style.animation = '';
      if (t === '답!') { tone(1568, 0.25, { type: 'square', vol: 0.08 }); tone(2093, 0.3, { type: 'triangle', vol: 0.08, at: 0.05 }); } else tone(880, 0.12, { type: 'square', vol: 0.07 });
      await sleep(t === '답!' ? 900 : 750);
    }
    box.hidden = true; if (G) G.counting = false;
  }
  $('#btn-count').onclick = () => handsCountdown();
  // 타이머
  function startTimer(sec) {
    stopTimer();
    const bar = $('#timer-bar'), num = $('#timer-num'), wrap = $('#timer');
    const t0 = performance.now(), T = sec * 1000; let lastS = sec;
    wrap.classList.remove('low', 'off', 'idle'); num.textContent = sec; bar.style.transform = 'scaleX(1)';
    G.tStart = t0; G.tLen = T;
    const step = () => {
      const left = Math.max(0, T - (performance.now() - t0)), s = Math.ceil(left / 1000);
      bar.style.transform = `scaleX(${left / T})`;
      if (s !== lastS) { lastS = s; num.textContent = s; if (s <= 5 && s > 0) { wrap.classList.add('low'); sfx.tick(); } }
      if (left <= 0) { G.timer = null; timeUp(); return; }
      G.timer = requestAnimationFrame(step);
    };
    G.timer = requestAnimationFrame(step);
  }
  function stopTimer() { if (G && G.timer) { cancelAnimationFrame(G.timer); G.timer = null; } }
  function timeUp() { if (G.locked) return; if (S.mode === 'turn') choose(-1); else if (!G.counted) handsCountdown(); }
  $('#btn-open').onclick = () => { if (!G.locked) { sfx.drum(); setTimeout(openAnswer, 520); G.locked = true; stopTimer(); } };

  function scoreFor(def, leftRatio) {
    let p = 100;
    if (def.speed) p += Math.round(100 * leftRatio);
    if (def.double) p *= 2;
    return p;
  }
  function choose(i) {
    if (G.locked) return; G.locked = true;
    const def = G.rounds[G.ri].def, item = G.item;
    const leftRatio = G.tStart ? Math.max(0, 1 - (performance.now() - G.tStart) / G.tLen) : 0;
    stopTimer(); stopVoice();
    const ok = i >= 0 && item.opts[i].ok;
    let pts = 0;
    if (ok) { pts = scoreFor(def, leftRatio); G.scores[G.cur] += pts; renderMini(G.cur); }
    paintAnswers(i);
    setHost(G.vh, ok ? 'happy' : 'oops');
    const v = $('#verdict');
    v.textContent = i < 0 ? '시간 끝!' : ok ? pick(['정답!', '딩동댕!', '맞았어요!']) : '아쉬워요!';
    v.className = 'verdict ' + (ok ? 'ok' : 'no');
    $('#pts').textContent = ok ? `+${pts}  ${nameOf(G.cur)}` : '';
    if (ok) { sfx.right(); confetti(40, 'mid'); say(pick(['ok1', 'ok2', 'ok3']) + '_' + G.vh); } else { sfx.wrong(); say([(i < 0 ? 'time_' : 'no_') + G.vh, ansKey()], (i < 0 ? '시간이 끝났어요. ' : '아쉬워요. ') + '정답은 ' + correctLabel() + '!'); }
    showReveal(false);
  }
  function voiceHost(item) { // 목소리 파일과 같은 진행자 (작업/tools/make_voice.py host_of와 같게)
    if (item.kind === 'scene') return 'scout';
    if (item.kind === 'ox' || item.c === 'fun') return 'kid';
    return item.c === 'wc' || item.c === 'player' ? 'dad' : 'scout';
  }
  function ansKey() { const item = G.item, k = item.opts.findIndex((o) => o.ok); return 'ans' + (item.kind === 'ox' ? item.opts[k].t : k + 1) + '_' + G.vh; }
  function correctLabel() { const item = G.item, k = item.opts.findIndex((o) => o.ok); return item.kind === 'ox' ? (item.opts[k].t === 'O' ? '오' : '엑스') : `${k + 1}번, ${item.opts[k].t}`; }
  function openAnswer() {
    G.locked = true; stopTimer(); stopVoice();
    const def = G.rounds[G.ri].def;
    paintAnswers(-2);
    setHost(G.vh, 'happy');
    const nOk = S.players.filter((_, i) => G.picks && G.picks[i] >= 0 && G.item.opts[G.picks[i]].ok).length;
    const v = $('#verdict'); v.textContent = nOk ? `정답 공개! ${nOk}명 정답` : '정답 공개!'; v.className = 'verdict ok';
    $('#pts').textContent = `+${scoreFor(def, def.speed ? 0.5 : 0)}점`;
    sfx.right(); say(ansKey(), '정답은 ' + correctLabel() + '!');
    showReveal(true);
  }
  function paintAnswers(chosen) {
    $('#all-ctrl').hidden = true;
    $('#answers').querySelectorAll('.ans').forEach((b, i) => {
      b.disabled = true;
      if (G.item.opts[i].ok) b.classList.add('right');
      else if (i === chosen) b.classList.add('wrong');
      else b.classList.add('dim');
    });
  }
  function showReveal(all) {
    $('#explain').textContent = G.item.ex;
    const wr = $('#who-right');
    if (all) {
      wr.hidden = false; G.marks = S.players.map((_, i) => !!(G.picks && G.picks[i] >= 0 && G.item.opts[G.picks[i]].ok));
      $('#chips').innerHTML = S.players.map((_, i) => `<button class="chip" type="button" aria-pressed="${G.marks[i]}" data-i="${i}"><i style="background:${COLORS[i]}"></i>${nameOf(i)}${G.picks && G.picks[i] >= 0 ? ` · ${pickLabel(G.picks[i])}` : ''}</button>`).join('');
      $('#chips').querySelectorAll('.chip').forEach((c) => { c.onclick = () => { const i = +c.dataset.i; G.marks[i] = !G.marks[i]; c.setAttribute('aria-pressed', String(G.marks[i])); sfx.tap(); }; });
    } else wr.hidden = true;
    const last = G.qi === G.rounds[G.ri].items.length - 1;
    $('#btn-next').querySelector('span').textContent = last ? (G.ri === G.rounds.length - 1 ? '시상식으로' : '점수 보기') : '다음 문제';
    $('#reveal').hidden = false;
    $('#btn-replay').hidden = true;
  }
  $('#btn-next').onclick = () => {
    sfx.tap();
    const def = G.rounds[G.ri].def;
    if (S.mode === 'all' && G.marks) {
      const p = scoreFor(def, def.speed ? 0.5 : 0);
      G.marks.forEach((m, i) => { if (m) G.scores[i] += p; }); G.marks = null;
    }
    G.qi++;
    if (G.qi >= G.rounds[G.ri].items.length) {
      G.qi = 0;
      if (G.ri >= G.rounds.length - 1) return finale();
      return board();
    }
    ask();
  };
  $('#btn-replay').onclick = () => { if (G.item && G.item.kind === 'scene') { sfx.tap(); playScene(G.item.scene, true); } };

  // 점수판
  function ranking() { return G.scores.map((s, i) => ({ i, s })).sort((a, b) => b.s - a.s || a.i - b.i); }
  function rankHTML(list, max) {
    return list.map((r, k) => `<li><i class="bar" data-w="${max ? (r.s / max) * 100 : 0}"></i><span class="pos">${k + 1}</span>${jersey(r.i)}<span class="nm">${nameOf(r.i)}</span><span class="sc">${r.s}</span></li>`).join('');
  }
  function board() {
    clearPlay(); show('scr-board');
    const list = ranking(), max = Math.max(1, list[0].s), next = G.rounds[G.ri + 1].def;
    $('#board-title').textContent = `${G.ri + 1}라운드 끝!`;
    const hostK = pick(['dad', 'scout', 'kid']);
    $('#board-host').src = IMG[`full_${hostK}_talk`] || '';
    const tie = list.length > 1 && list[0].s === list[1].s;
    const line = S.players.length === 1 ? `지금까지 ${list[0].s}점! 다음은 ${next.title}이에요.`
      : tie ? `지금 공동 1등이 있어요! 다음 ${next.title}에서 승부가 갈려요.`
      : `지금 1등은 ${nameOf(list[0].i)}! 다음은 ${next.title}${next.double ? ', 점수 2배라 아직 몰라요!' : '이에요.'}`;
    $('#board-line').textContent = line;
    say(`bd${S.players.length === 1 ? 4 : tie ? 2 : next.double ? 3 : 1}_${hostK}`, line);
    $('#rank').innerHTML = rankHTML(list, max);
    requestAnimationFrame(() => setTimeout(() => document.querySelectorAll('#rank .bar').forEach((b) => { b.style.width = b.dataset.w + '%'; }), 60));
    sfx.drum();
  }
  $('#btn-board-next').onclick = () => { sfx.tap(); G.ri++; show('scr-play'); roundIntro(); };

  // 시상식
  function finale() {
    clearPlay(); crowd(false); show('scr-final');
    const list = ranking(), top = list[0].s, winners = list.filter((r) => r.s === top);
    const name = winners.length > 1 ? `${winners.map((w) => nameOf(w.i)).join(' · ')} 공동 우승!` : `${nameOf(winners[0].i)} 우승!`;
    $('#final-name').textContent = S.players.length === 1 ? `${top}점 완주!` : name;
    $('#final-score').textContent = `${top}점`;
    $('#final-rank').innerHTML = S.players.length > 1 ? rankHTML(list, Math.max(1, top)) : '';
    requestAnimationFrame(() => setTimeout(() => document.querySelectorAll('#final-rank .bar').forEach((b) => { b.style.width = b.dataset.w + '%'; }), 60));
    sfx.fanfare(); confetti(160, 'top'); setTimeout(() => confetti(80, 'mid'), 700);
    setTimeout(() => say(S.players.length === 1 ? 'fin_solo' : 'fin_win'), 900);
  }
  $('#btn-again').onclick = () => { sfx.tap(); startGame(); };
  $('#btn-home').onclick = () => { sfx.tap(); show('scr-title'); };
  $('#btn-quit').onclick = () => { sfx.tap(); $('#dlg-quit').hidden = false; };
  $('#btn-quit-no').onclick = () => { sfx.tap(); $('#dlg-quit').hidden = true; };
  $('#btn-quit-yes').onclick = () => { $('#dlg-quit').hidden = true; clearPlay(); crowd(false); stopVoice(); $('#roundcard').hidden = true; G = null; show('scr-title'); };

  // ---------------------------------------------------------------- 비디오 판독 장면 (캔버스)
  const VX0 = -3, VX1 = 71, VY0 = -5;                         // 보이는 범위 (m), 아래쪽 끝은 장면마다 정한다
  const SCN = { raf: 0, cv: $('#scene'), token: 0 };
  function stopScene() { SCN.token++; if (SCN.raf) cancelAnimationFrame(SCN.raf); SCN.raf = 0; $('#scene-label').hidden = true; if (SCN.resolve) { const r = SCN.resolve; SCN.resolve = null; r(); } }
  function fitScene(VY1) {
    const cv = SCN.cv, wrap = $('#scene-wrap');
    const maxW = wrap.clientWidth || 340, maxH = Math.min(wrap.clientHeight || 9999, innerHeight * 0.46);
    let w = maxW, h = w * (VY1 - VY0) / (VX1 - VX0);
    if (h > maxH) { h = maxH; w = h * (VX1 - VX0) / (VY1 - VY0); }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    return { k: cv.width / (VX1 - VX0), dpr };
  }
  const ease = (u) => u * u * (3 - 2 * u);
  function at(path, t, smooth = true) {
    if (t <= path[0][0]) return [path[0][1], path[0][2]];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      if (t <= b[0]) { let u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); if (smooth) u = ease(u); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
    }
    const l = path[path.length - 1]; return [l[1], l[2]];
  }
  window.HTQ_DEBUG = { plan() { return G && { rounds: G.rounds.map((r) => r.items.length), total: G.total }; }, endScene() { if (SCN.resolve) { const r = SCN.resolve; SCN.resolve = null; if (SCN.raf) cancelAnimationFrame(SCN.raf); SCN.raf = 0; r(); } }, scene(id, t, freeze) { const sc = SCENES.find((x) => x.id === id); $('#scene-wrap').hidden = false; $('#stage').classList.add('has-scene'); setHost('scout', 'think', '비디오 판독'); $('#q-text').textContent = sc.title; renderAnswers(sceneItem(sc)); playScene(sc, false, { t, freeze }); } };
  function playScene(sc, replay = false, dbg = null) {
    stopScene();
    const token = SCN.token, cv = SCN.cv, ctx = cv.getContext('2d');
    const allY = [...sc.actors.flatMap((a) => a.p.map((q) => q[2])), ...sc.ball.map((q) => q[2])];
    const VY1 = Math.min(66, Math.max(36, Math.max(...allY) + 6));
    const { k } = fitScene(VY1);
    const X = (x) => (x - VX0) * k, Y = (y) => (y - VY0) * k, M = (m) => m * k;
    const end = Math.max(...sc.actors.map((a) => a.p[a.p.length - 1][0]), sc.ball[sc.ball.length - 1][0]) + 0.5;
    const kicks = []; for (let i = 1; i < sc.ball.length - 1; i++) { const a = sc.ball[i], b = sc.ball[i + 1]; if (Math.hypot(b[1] - a[1], b[2] - a[2]) > 3) kicks.push(a[0]); }
    if (Math.hypot(sc.ball[1][1] - sc.ball[0][1], sc.ball[1][2] - sc.ball[0][2]) > 3) kicks.unshift(sc.ball[0][0]);
    const lastB = sc.ball[sc.ball.length - 1], goalT = (sc.goal && lastB[2] < 0) ? lastB[0] - 0.05 : null;
    const FREEZE = 1.7;
    let st = 0, prev = performance.now(), frozen = 0, didFreeze = false, firedK = new Set(), firedGoal = false;
    const trail = [];
    const label = $('#scene-label');
    if (dbg) { stopScene(); draw(dbg.t, dbg.freeze ? sc.freeze : null, 0, !dbg.freeze && dbg.t >= end); return Promise.resolve(); }
    return new Promise((resolve) => {
      SCN.resolve = resolve;
      const frame = (now) => {
        if (token !== SCN.token) return resolve();
        const dt = Math.min(0.5, (now - prev) / 1000); prev = now;
        if (frozen > 0) { frozen -= dt; if (frozen <= 0) label.hidden = true; }
        else st += dt;
        const fr = sc.freeze;
        if (fr && !didFreeze && st >= fr.t) { st = fr.t; didFreeze = true; frozen = FREEZE; label.textContent = fr.label; label.hidden = false; label.style.animation = 'none'; void label.offsetWidth; label.style.animation = ''; sfx.whistle(); }
        for (const kt of kicks) if (st >= kt && !firedK.has(kt)) { firedK.add(kt); sfx.kick(); }
        if (goalT !== null && st >= goalT && !firedGoal) { firedGoal = true; sfx.net(); label.textContent = '골인…?'; label.hidden = false; }
        draw(st, frozen > 0 ? fr : null, now);
        if (st >= end) { draw(end, null, now, true); SCN.raf = 0; SCN.resolve = null; return resolve(); }
        SCN.raf = requestAnimationFrame(frame);
      };
      SCN.raf = requestAnimationFrame(frame);
    });

    function draw(t, fr, now, final) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // 잔디
      for (let y = VY0, n = 0; y < VY1; y += 5.25, n++) { ctx.fillStyle = n % 2 ? '#246743' : '#1f5a3a'; ctx.fillRect(0, Y(y), cv.width, M(5.25) + 1); }
      ctx.strokeStyle = 'rgba(244,246,251,.85)'; ctx.lineWidth = Math.max(1, M(0.14)); ctx.lineJoin = 'miter';
      const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); };
      line(0, 0, 68, 0); line(0, 0, 0, VY1); line(68, 0, 68, VY1); line(0, 52.5, 68, 52.5);
      ctx.strokeRect(X(13.84), Y(0), M(40.32), M(16.5)); ctx.strokeRect(X(24.84), Y(0), M(18.32), M(5.5));
      ctx.beginPath(); ctx.arc(X(34), Y(52.5), M(9.15), Math.PI, 2 * Math.PI); ctx.stroke();
      ctx.beginPath(); const ang = Math.acos(5.5 / 9.15); ctx.arc(X(34), Y(11), M(9.15), Math.PI / 2 - ang, Math.PI / 2 + ang); ctx.stroke();
      ctx.fillStyle = 'rgba(244,246,251,.9)'; ctx.beginPath(); ctx.arc(X(34), Y(11), M(0.3), 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(X(34), Y(52.5), M(0.3), 0, 7); ctx.fill();
      // 골대 + 그물
      ctx.fillStyle = 'rgba(11,20,40,.35)'; ctx.fillRect(X(30.34), Y(-2.2), M(7.32), M(2.2));
      ctx.strokeStyle = 'rgba(244,246,251,.35)'; ctx.lineWidth = 1;
      for (let x = 30.34; x <= 37.7; x += 0.6) line(x, -2.2, x, 0);
      for (let y = -2.2; y < 0; y += 0.6) line(30.34, y, 37.66, y);
      ctx.strokeStyle = '#f4f6fb'; ctx.lineWidth = Math.max(2, M(0.25)); ctx.strokeRect(X(30.34), Y(-2.2), M(7.32), M(2.2));
      // 페널티 박스 강조
      if (fr && fr.box) { ctx.strokeStyle = `rgba(255,201,60,${0.55 + 0.45 * Math.sin(now / 120)})`; ctx.lineWidth = Math.max(3, M(0.45)); ctx.strokeRect(X(13.84), Y(0), M(40.32), M(16.5)); }
      // 오프사이드 선 / 하프라인
      if (fr && fr.line) {
        let ly;
        if (fr.line === 'half') ly = 52.5;
        else { const ds = sc.actors.filter((a) => a.team === 'D').map((a) => at(a.p, t)[1]); ly = Math.min(...ds); }
        ctx.save(); ctx.setLineDash([M(1.2), M(0.8)]); ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = Math.max(2, M(0.35)); line(0, ly, 68, ly); ctx.restore();
        ctx.fillStyle = '#ffc93c'; ctx.font = `900 ${Math.max(11, M(2.2))}px 'Noto Sans KR',sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText(fr.line === 'half' ? '하프라인' : '마지막 수비수 선', X(1), Y(ly) - M(0.6));
      }
      // 선수
      const R = 1.9;
      for (const a of sc.actors) {
        const [x, y] = at(a.p, t);
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(X(x + 0.35), Y(y + 0.45), M(R), M(R * 0.8), 0, 0, 7); ctx.fill();
        ctx.fillStyle = a.team === 'A' ? '#ffc93c' : a.team === 'K' ? '#38d27a' : '#f4f6fb';
        ctx.strokeStyle = '#0b1428'; ctx.lineWidth = Math.max(1.5, M(0.22));
        ctx.beginPath(); ctx.arc(X(x), Y(y), M(R), 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0b1428'; ctx.font = `800 ${Math.max(11, M(2.4))}px 'Barlow Condensed',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(a.n), X(x), Y(y) + M(0.1));
        if (fr && fr.ids && fr.ids.includes(a.id)) {
          ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = Math.max(2, M(0.3));
          ctx.beginPath(); ctx.arc(X(x), Y(y), M(R + 1 + 0.5 * Math.sin(now / 110)), 0, 7); ctx.stroke();
        }
      }
      // 공 + 꼬리
      const [bx, by] = at(sc.ball, t, false);
      trail.push([bx, by]); if (trail.length > 9) trail.shift();
      trail.forEach(([x, y], i) => { ctx.fillStyle = `rgba(244,246,251,${(i / trail.length) * 0.35})`; ctx.beginPath(); ctx.arc(X(x), Y(y), M(0.6), 0, 7); ctx.fill(); });
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0b1428'; ctx.lineWidth = Math.max(1, M(0.12));
      ctx.beginPath(); ctx.arc(X(bx), Y(by), M(0.95), 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b1428'; ctx.beginPath(); ctx.arc(X(bx), Y(by), M(0.34), 0, 7); ctx.fill();
      // 확대 화면 (공이 선에 걸쳤는지)
      const zoomOn = (fr && fr.zoom) || (final && sc.freeze && sc.freeze.zoom);
      if (zoomOn) {
        const [zx, zy] = sc.freeze.zoom, cx = X(57), cy = Y(10), rr = M(9.5), Z = rr / 0.55;
        const P = (x, y) => [cx + (x - zx) * Z, cy + (y - zy) * Z];
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fillStyle = '#246743'; ctx.fill(); ctx.clip();
        const gy0 = P(0, -0.12)[1], gy1 = P(0, 0)[1];
        ctx.fillStyle = 'rgba(11,20,40,.45)'; ctx.fillRect(cx - rr, cy - rr, rr * 2, gy0 - (cy - rr));
        ctx.fillStyle = '#f4f6fb'; ctx.fillRect(cx - rr, gy0, rr * 2, gy1 - gy0);
        const [zbx, zby] = P(zx, 0.05);
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(zbx + 4, zby + 5, 0.11 * Z, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0b1428'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(zbx, zby, 0.11 * Z, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0b1428'; ctx.beginPath(); ctx.arc(zbx, zby, 0.04 * Z, 0, 7); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke();
        ctx.fillStyle = '#ffc93c'; ctx.font = `900 ${Math.max(11, M(1.9))}px 'Noto Sans KR',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('확대 · 골라인', cx, cy + rr + M(0.5));
      }
    }
  }
  window.addEventListener('resize', () => { if (G && G.item && G.item.kind === 'scene' && !SCN.raf) { /* 멈춘 장면은 다시 그릴 필요 없음 */ } });
  if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } catch (e) { /* 무시 */ } }
})();
