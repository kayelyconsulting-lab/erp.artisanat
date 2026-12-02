import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import TL from './tuto-timeline.json';
import BX from './tuto-boxes.json';

/* ---------- charte ---------- */
const C = {navy: '#1F3864', deep: '#0E1D3A', ink: '#15294D', orange: '#E8720C', orange2: '#FFA94D', soft: '#C9D6EE', green: '#1E9E6A'};
const FONT = 'Inter, "Inter Display", sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (f: number, a: number, b: number, e = Easing.out(Easing.cubic)) => interpolate(f, [a, b], [0, 1], {...clamp, easing: e});
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/* ---------- chronologie (calée sur la voix off) ---------- */
const SC = TL.scenes;
const st = (i: number) => SC[i].start;
const at = (i: number, s: number) => Math.round(SC[i].voice + s * 30);
type Rect = number[];
const B = BX as unknown as Record<string, Record<string, Rect & Rect[]>>;
const box = (shot: string, k: string, idx?: number): Rect => (idx === undefined ? B[shot][k] : (B[shot][k] as unknown as Rect[])[idx]);
const ctr = (r: Rect) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
const COL = (BX as any).colors as Record<string, string>;

/* ---------- petits composants ---------- */
const Words: React.FC<{text: string; start: number; stagger?: number; style?: React.CSSProperties; hl?: string[]}> = ({text, start, stagger = 2, style, hl = []}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', columnGap: '0.27em', ...style}}>
      {text.split(' ').map((w, i) => {
        const p = spring({frame: f - start - i * stagger, fps, config: {damping: 16, stiffness: 160, mass: 0.6}});
        return (
          <span key={i} style={{display: 'inline-block', overflow: 'hidden', padding: '0.05em 0 0.1em'}}>
            <span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 110}%)`, color: hl.includes(w) ? C.orange2 : undefined}}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

const LOGO_R = 729 / 206;
const SYM = 238 / 729;
const Logo: React.FC<{w: number; at: number; wordAt: number}> = ({w, at: a, wordAt}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const h = w / LOGO_R;
  const p = spring({frame: f - a, fps, config: {damping: 10, stiffness: 110, mass: 0.8}});
  const r = interpolate(f, [wordAt, wordAt + 20], [0, 1], {...clamp, easing: ease});
  const img = {position: 'absolute', left: 0, top: 0, width: w, height: h} as const;
  return (
    <div style={{position: 'relative', width: w, height: h}}>
      <Img src={staticFile('logo-white.png')} style={{...img, clipPath: `inset(0 ${(1 - SYM) * 100}% 0 0)`, transformOrigin: `${SYM * 45}% 60%`,
        transform: `translateX(${(1 - r) * w * 0.33}px) scale(${p}) rotate(${(1 - p) * -30}deg)`}} />
      <Img src={staticFile('logo-white.png')} style={{...img, clipPath: `inset(0 ${(1 - r) * (1 - SYM) * 100}% 0 ${SYM * 100}%)`, opacity: r}} />
    </div>
  );
};

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const g = 46;
  return (
    <AbsoluteFill style={{background: `radial-gradient(120% 90% at 70% 15%, #2B4C86 0%, ${C.navy} 40%, ${C.deep} 100%)`}}>
      <svg width={1920} height={1080} style={{position: 'absolute', opacity: 0.18}}>
        <defs>
          <pattern id="dots" width={g} height={g} patternUnits="userSpaceOnUse" patternTransform={`translate(${(f * 0.4) % g} ${(f * 0.25) % g})`}>
            <circle cx={g / 2} cy={g / 2} r={1.6} fill="#9FB4DD" />
          </pattern>
        </defs>
        <rect width={1920} height={1080} fill="url(#dots)" />
      </svg>
      <div style={{position: 'absolute', width: 900, height: 900, borderRadius: '50%', background: C.orange, filter: 'blur(160px)', opacity: 0.25,
        left: -350 + Math.sin(f / 70) * 120, top: 620 + Math.cos(f / 80) * 80}} />
      <div style={{position: 'absolute', width: 800, height: 800, borderRadius: '50%', background: '#4F78C4', filter: 'blur(160px)', opacity: 0.3,
        right: -250 + Math.cos(f / 75) * 100, top: -300 + Math.sin(f / 65) * 90}} />
    </AbsoluteFill>
  );
};

/* ---------- caméra, curseur, surbrillances ---------- */
type Cam = {f: number; d: number; cx: number; cy: number; s: number};
type Pt = {f: number; d: number; x: number; y: number};
type Hl = {f: number; d: number; r: Rect; label?: string};
type Mask = {from: number; f: number; d: number; r: Rect; color: string; padL: number};
type Shot = {f: number; src: string};

const camAt = (moves: Cam[], f: number) => {
  let s = {cx: 0.5, cy: 0.5, s: 1};
  for (const m of moves) {
    if (f < m.f) break;
    const p = ease(Math.min(1, (f - m.f) / m.d));
    s = {cx: lerp(s.cx, m.cx, p), cy: lerp(s.cy, m.cy, p), s: lerp(s.s, m.s, p)};
  }
  return s;
};
const ptAt = (moves: Pt[], f: number) => {
  let s = {x: 0.5, y: 0.62};
  for (const m of moves) {
    if (f < m.f) break;
    const p = ease(Math.min(1, (f - m.f) / m.d));
    s = {x: lerp(s.x, m.x, p), y: lerp(s.y, m.y, p)};
  }
  return s;
};
const camTransform = (c: {cx: number; cy: number; s: number}, W: number, H: number) => {
  const tx = Math.min(0, Math.max(W - W * c.s, W / 2 - c.cx * W * c.s));
  const ty = Math.min(0, Math.max(H - H * c.s, H / 2 - c.cy * H * c.s));
  return {tx, ty, s: c.s, map: (x: number, y: number) => [x * W * c.s + tx, y * H * c.s + ty]};
};

/* Écran : captures + saisie simulée + surbrillances + curseur/doigt */
const Screen: React.FC<{W: number; H: number; shots: Shot[]; cam: Cam[]; cursor?: Pt[]; clicks?: number[]; hls?: Hl[]; masks?: Mask[];
  cursorOn?: number[][]; touch?: boolean; custom?: (f: number, W: number, H: number) => React.ReactNode}> = ({W, H, shots, cam, cursor = [], clicks = [], hls = [], masks = [], cursorOn = [], touch, custom}) => {
  const f = useCurrentFrame();
  const c = camTransform(camAt(cam, f), W, H);
  const visible = shots.filter((s, i) => f >= s.f - 1 && (i === shots.length - 1 || f < shots[i + 1].f + 10));
  const cur = ptAt(cursor, f);
  const [px, py] = c.map(cur.x, cur.y);
  const showCursor = cursorOn.some(([a, b]) => f >= a && f < b);
  const lastClick = [...clicks].reverse().find((k) => f >= k && f < k + 18);
  const press = lastClick !== undefined ? Math.sin(Math.min(1, (f - lastClick) / 8) * Math.PI) : 0;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#F5F8FC'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${c.tx}px, ${c.ty}px) scale(${c.s})`}}>
        {visible.map((s) => {
          const o = interpolate(f, [s.f, s.f + 8], [0, 1], clamp);
          if (s.src === 'blank') {
            return (
              <div key={s.f} style={{position: 'absolute', inset: 0, opacity: o, background: '#F1F3F6', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#9AA4B5', fontFamily: FONT, fontSize: W * 0.022, fontWeight: 600}}>Nouvel onglet</div>
            );
          }
          if (s.src.startsWith('custom')) return <div key={s.f} style={{position: 'absolute', inset: 0, opacity: o}}>{custom?.(f, W, H)}</div>;
          return <Img key={s.f} src={staticFile(`tuto/${s.src}.jpg`)} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: o}} />;
        })}
        {masks.filter((m) => f >= m.from && f < m.f + m.d).map((m, i) => {
          const p = interpolate(f, [m.f, m.f + m.d], [0, 1], clamp);
          const [x, y, w, h] = m.r;
          const left = x + w * m.padL + (w * (0.97 - m.padL)) * p;
          return <div key={i} style={{position: 'absolute', left: left * W, top: (y + h * 0.2) * H, width: Math.max(0, (x + w * 0.97 - left) * W), height: h * 0.6 * H, background: m.color}} />;
        })}
      </div>
      {hls.filter((h) => f >= h.f && f < h.f + h.d).map((h, i) => {
        const p = spring({frame: f - h.f, fps: 30, config: {damping: 12, stiffness: 160}});
        const out = ramp(f, h.f + h.d - 8, h.f + h.d);
        const [x1, y1] = c.map(h.r[0], h.r[1]);
        const [x2, y2] = c.map(h.r[0] + h.r[2], h.r[1] + h.r[3]);
        const pad = 8;
        const pulse = 0.5 + 0.5 * Math.sin((f - h.f) / 5);
        return (
          <div key={i} style={{position: 'absolute', left: x1 - pad, top: y1 - pad, width: x2 - x1 + pad * 2, height: y2 - y1 + pad * 2, borderRadius: 14,
            border: `4px solid ${C.orange}`, boxShadow: `0 0 ${18 + pulse * 22}px rgba(232,114,12,.65), inset 0 0 ${10 * pulse}px rgba(232,114,12,.25)`,
            opacity: p * (1 - out), transform: `scale(${1.15 - 0.15 * p})`}}>
            {h.label && (
              <div style={{position: 'absolute', left: '50%', top: y1 > 140 ? -54 : y2 - y1 + pad * 2 + 10, transform: 'translateX(-50%)', whiteSpace: 'nowrap',
                background: C.orange, color: '#fff', fontFamily: FONT, fontWeight: 800, fontSize: 24, padding: '8px 18px', borderRadius: 999,
                boxShadow: '0 10px 30px rgba(0,0,0,.3)'}}>{h.label}</div>
            )}
          </div>
        );
      })}
      {showCursor && lastClick !== undefined && (() => {
        const p = (f - lastClick) / 18;
        return <div style={{position: 'absolute', left: px - 40 * p - 6, top: py - 40 * p - 6, width: 80 * p + 12, height: 80 * p + 12, borderRadius: '50%',
          border: `4px solid ${C.orange}`, opacity: 1 - p}} />;
      })()}
      {showCursor && !touch && (
        <svg width={40} height={40} viewBox="0 0 24 24" style={{position: 'absolute', left: px - 6, top: py - 3, transform: `scale(${1 - press * 0.15})`,
          filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.4))'}}>
          <path d="M5 2l14 11.5-6.2.8 3.6 7.2-3 1.4-3.5-7.2L5 20z" fill="#fff" stroke="#111" strokeWidth={1.4} strokeLinejoin="round" />
        </svg>
      )}
      {showCursor && touch && (
        <div style={{position: 'absolute', left: px - 26, top: py - 26, width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,255,255,.55)',
          border: '3px solid rgba(21,41,77,.55)', transform: `scale(${1 - press * 0.25})`, boxShadow: '0 6px 16px rgba(0,0,0,.3)'}} />
      )}
    </div>
  );
};

/* ---------- cadres : navigateur et téléphone ---------- */
const Browser: React.FC<{x: number; y: number; W: number; url: string; typed: number; urlGlow: number; children: React.ReactNode; style?: React.CSSProperties}> = ({x, y, W, url, typed, urlGlow, children, style}) => {
  const H = W * 900 / 1440;
  const BAR = 50;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: W, height: H + BAR, borderRadius: 18, overflow: 'hidden', background: '#E9EDF3',
      boxShadow: '0 40px 100px rgba(0,0,0,.5)', ...style}}>
      <div style={{height: BAR, display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px', background: '#E3E8EF', fontFamily: FONT}}>
        {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{width: 14, height: 14, borderRadius: 99, background: c}} />)}
        <div style={{marginLeft: 18, flex: 1, height: 32, borderRadius: 99, background: '#fff', display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px',
          fontSize: 18, color: typed > 0 ? '#1d2433' : '#98A1B2', boxShadow: urlGlow > 0 ? `0 0 0 ${3 * urlGlow}px ${C.orange}, 0 0 ${24 * urlGlow}px rgba(232,114,12,.6)` : undefined}}>
          <span style={{fontSize: 15}}>🔒</span>
          {typed > 0 ? url.slice(0, Math.round(typed)) : 'Rechercher ou saisir une adresse'}
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, top: BAR, width: W, height: H}}>{children}</div>
    </div>
  );
};
const Phone: React.FC<{cx: number; y: number; PW: number; children: React.ReactNode; style?: React.CSSProperties}> = ({cx, y, PW, children, style}) => {
  const PH = PW * 844 / 390;
  const b = 14;
  return (
    <div style={{position: 'absolute', left: cx - PW / 2 - b, top: y - b, width: PW + 2 * b, height: PH + 2 * b, borderRadius: 64, background: '#0b0f17',
      boxShadow: '0 40px 100px rgba(0,0,0,.55), inset 0 0 0 2px #2a3242', ...style}}>
      <div style={{position: 'absolute', left: b, top: b, width: PW, height: PH, borderRadius: 50, overflow: 'hidden', background: '#fff'}}>
        {children}
        <div style={{position: 'absolute', left: '50%', top: 10, width: 120, height: 32, marginLeft: -60, borderRadius: 20, background: '#0b0f17'}} />
      </div>
    </div>
  );
};

/* ---------- panneau de gauche : numéro et consigne ---------- */
const PANEL: Record<number, {k: string; n?: string; ic?: string; t: string; d: string; chip?: string}> = {
  1: {k: 'AVANT DE COMMENCER', ic: '📋', t: "Ce qu'il vous faut", d: 'Ces informations vous sont transmises par Kayely Group.'},
  2: {k: 'ACCÈS · ORDINATEUR', n: '1', t: 'Ouvrir le site', d: 'Dans votre navigateur (Chrome, Edge, Safari…), saisissez l’adresse :', chip: 'erp.kayelygroup.com'},
  3: {k: 'ACCÈS · ORDINATEUR', n: '2', t: 'Code société', d: 'Saisissez le code de votre société, puis « Accéder à mon espace ».'},
  4: {k: 'ACCÈS · ORDINATEUR', n: '3', t: 'Se connecter', d: 'Votre identifiant et votre code provisoire, puis « Se connecter ».'},
  5: {k: 'ACCÈS · ORDINATEUR', n: '4', t: 'Nouveau code secret', d: 'À la 1re connexion, choisissez votre code : 8 caractères minimum.', chip: '🔒 Ne le partagez pas'},
  6: {k: 'ACCÈS · ORDINATEUR', n: '5', t: 'Tableau de bord', d: 'Chiffres clés et graphiques en temps réel. Le menu à gauche ouvre tous les modules.'},
  7: {k: 'ACCÈS · ORDINATEUR', n: '6', t: 'Activer la licence', d: 'Essai de 15 jours offert. Cliquez sur « Activer maintenant » et collez votre clé.', chip: '🔑 Clé fournie par Kayely Group'},
  8: {k: 'UTILISATION', n: '7', t: 'Créer une facture', d: 'Facturation → Factures de vente → « + Nouveau ».'},
  9: {k: 'UTILISATION', n: '7', t: 'Créer une facture', d: 'Client, articles, quantités : les totaux se calculent seuls. Stock et comptabilité suivent automatiquement.'},
  10: {k: 'UTILISATION', n: '8', t: 'Tous vos modules', d: 'Stocks, trésorerie, états financiers SYSCOHADA : tout est à un clic.'},
  11: {k: 'UTILISATION', n: '9', t: 'Sécuriser le compte', d: 'Paramètres → Double authentification : un code à 6 chiffres en plus du code secret.', chip: '📱 Recommandé'},
  12: {k: 'SUR MOBILE', ic: '📱', t: 'Sur votre téléphone', d: 'Même adresse et mêmes étapes, dans le navigateur du téléphone.', chip: 'erp.kayelygroup.com'},
  13: {k: 'SUR MOBILE', ic: '☰', t: 'Le menu', d: 'Touchez ☰ en haut à gauche pour ouvrir les modules. Créez une facture où que vous soyez.'},
  14: {k: 'ASTUCE', ic: '⭐', t: 'Comme une application', d: 'Android : menu ⋮ → « Ajouter à l’écran d’accueil ». iPhone : Partager → « Sur l’écran d’accueil ».'},
  15: {k: 'POUR FINIR', ic: '🚪', t: 'Se déconnecter', d: 'Menu → « Déconnexion », surtout sur un appareil partagé.'},
};
const Panel: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame();
  const p = PANEL[i];
  const s0 = st(i);
  const enter = spring({frame: f - s0, fps: 30, config: {damping: 14, stiffness: 120}});
  const prev = PANEL[i - 1];
  const sameNum = prev && prev.n && prev.n === p.n;
  return (
    <div style={{position: 'absolute', left: 80, top: 200, width: 460, fontFamily: FONT, color: '#fff'}}>
      <div style={{fontSize: 22, fontWeight: 800, letterSpacing: '0.16em', color: C.orange2, opacity: ramp(f, s0, s0 + 12)}}>{p.k}</div>
      <div style={{fontSize: p.n ? 220 : 150, fontWeight: 900, lineHeight: 1, marginTop: 10, color: C.orange,
        transform: `scale(${sameNum ? 1 : enter}) rotate(${sameNum ? 0 : (1 - enter) * -20}deg)`, transformOrigin: 'left center', textShadow: '0 20px 60px rgba(232,114,12,.35)'}}>
        {p.n ?? p.ic}
      </div>
      <Words text={p.t} start={s0 + 4} style={{fontSize: 56, fontWeight: 900, lineHeight: 1.1, marginTop: 10}} />
      <Words text={p.d} start={s0 + 10} stagger={1} style={{fontSize: 30, fontWeight: 500, color: C.soft, lineHeight: 1.35, marginTop: 18}} />
      {p.chip && (
        <div style={{display: 'inline-block', marginTop: 26, background: `linear-gradient(90deg, ${C.orange}, ${C.orange2})`, color: '#fff', fontWeight: 800, fontSize: 30,
          padding: '12px 26px', borderRadius: 999, boxShadow: '0 14px 40px rgba(232,114,12,.4)', transform: `scale(${spring({frame: f - s0 - 22, fps: 30, config: {damping: 12, stiffness: 150}})})`,
          transformOrigin: 'left center'}}>{p.chip}</div>
      )}
    </div>
  );
};

/* ---------- données des écrans ---------- */
const DSW = 1260, DSH = DSW * 900 / 1440;
const dm = (shot: string, k: string, from: number, f: number, d: number, padL: number): Mask => ({from, f, d, r: box(shot, k), color: COL[`${shot}.${k}`], padL});
const c2 = (shot: string, k: string, f: number, d = 18, idx?: number): Pt => { const [x, y] = ctr(box(shot, k, idx)); return {f, d, x, y}; };

const D_SHOTS: Shot[] = [
  {f: st(2), src: 'blank'}, {f: at(2, 6.0), src: 'd02'}, {f: at(3, 4.4), src: 'd04'}, {f: at(4, 5.0), src: 'd05'}, {f: at(5, 6.6), src: 'd06'},
  {f: at(7, 3.2), src: 'd07'}, {f: st(8), src: 'd09'}, {f: at(8, 6.0), src: 'd10'}, {f: at(9, 5.6), src: 'd12'},
  {f: st(10), src: 'd13'}, {f: at(10, 2.4), src: 'd14'}, {f: at(10, 3.9), src: 'd15'}, {f: st(11), src: 'd16'},
];
const D_MASKS: Mask[] = [
  dm('d02', 'code', at(2, 5.9), at(3, 1.0), 40, 0.02),
  dm('d04', 'user', at(3, 4.3), at(4, 0.9), 24, 0.1), dm('d04', 'pass', at(3, 4.3), at(4, 2.2), 32, 0.1),
  dm('d05', 'p1', at(4, 4.9), at(5, 2.8), 34, 0.1), dm('d05', 'p2', at(4, 4.9), at(5, 4.3), 30, 0.1),
];
const D_CAM: Cam[] = [
  {f: at(3, 0.0), d: 25, cx: 0.5, cy: 0.52, s: 1.7}, {f: at(3, 4.0), d: 15, cx: 0.5, cy: 0.5, s: 1},
  {f: at(4, -0.3), d: 25, cx: 0.808, cy: 0.53, s: 1.7}, {f: at(4, 4.7), d: 15, cx: 0.5, cy: 0.5, s: 1},
  {f: at(5, 0.6), d: 25, cx: 0.808, cy: 0.58, s: 1.7}, {f: at(5, 6.3), d: 15, cx: 0.5, cy: 0.5, s: 1},
  {f: at(6, 1.0), d: 30, cx: 0.587, cy: 0.36, s: 1.3}, {f: at(6, 4.0), d: 35, cx: 0.385, cy: 0.62, s: 1.55}, {f: at(6, 6.0), d: 25, cx: 0.5, cy: 0.5, s: 1},
  {f: at(7, 0.9), d: 25, cx: 0.64, cy: 0.05, s: 1.9}, {f: at(7, 3.0), d: 12, cx: 0.5, cy: 0.5, s: 1}, {f: at(7, 3.6), d: 25, cx: 0.5, cy: 0.5, s: 1.5}, {f: st(8) - 12, d: 12, cx: 0.5, cy: 0.5, s: 1},
  {f: at(8, 2.0), d: 25, cx: 0.15, cy: 0.5, s: 1.5}, {f: at(8, 4.4), d: 25, cx: 0.8, cy: 0.25, s: 1.5}, {f: at(8, 5.9), d: 12, cx: 0.5, cy: 0.5, s: 1},
  {f: at(9, 0.1), d: 25, cx: 0.5, cy: 0.25, s: 1.6}, {f: at(9, 1.8), d: 25, cx: 0.5, cy: 0.78, s: 1.6}, {f: at(9, 4.5), d: 20, cx: 0.6, cy: 0.9, s: 1.6},
  {f: at(9, 5.7), d: 20, cx: 0.76, cy: 0.93, s: 1.7}, {f: st(10) - 12, d: 12, cx: 0.5, cy: 0.5, s: 1},
  {f: at(11, 0.6), d: 25, cx: 0.42, cy: 0.3, s: 1.6},
];
const D_CURSOR: Pt[] = [
  {f: st(3) - 20, d: 1, x: 0.52, y: 0.75}, c2('d02', 'code', at(3, 0.2)), c2('d02', 'btn', at(3, 2.6)),
  c2('d04', 'user', at(4, 0.1)), c2('d04', 'pass', at(4, 1.6)), c2('d04', 'btn', at(4, 3.4)),
  c2('d05', 'p1', at(5, 2.0)), c2('d05', 'p2', at(5, 3.8)), c2('d05', 'btn', at(5, 5.4)),
  c2('d06', 'nav', at(6, 6.0), 24),
  c2('d06', 'banner', at(7, 1.4)), c2('d07', 'inputs', at(7, 4.0), 18, 1),
  c2('d09', 'navFact', at(8, 2.6)), c2('d09', 'nouveau', at(8, 4.8)),
  c2('d10', 'client', at(9, 0.3)), c2('d10', 'lignes', at(9, 1.9)), c2('d10', 'save', at(9, 4.6)),
  c2('d16', 'btn2fa', at(11, 1.2)),
];
const D_CLICKS = [at(3, 0.8), at(3, 3.4), at(4, 0.7), at(4, 2.0), at(4, 4.2), at(5, 2.6), at(5, 4.2), at(5, 6.0), at(7, 2.8), at(7, 4.6), at(8, 3.6), at(8, 5.6), at(9, 5.2), at(11, 2.4)];
const hl = (shot: string, k: string, f: number, d: number, label?: string, idx?: number): Hl => ({f, d, r: box(shot, k, idx), label});
const D_HLS: Hl[] = [
  hl('d02', 'code', at(3, 0.6), 50), hl('d02', 'btn', at(3, 2.8), 30),
  hl('d04', 'user', at(4, 0.5), 40), hl('d04', 'pass', at(4, 1.9), 42), hl('d04', 'btn', at(4, 3.6), 26),
  hl('d05', 'p1', at(5, 2.3), 48), hl('d05', 'p2', at(5, 4.0), 42), hl('d05', 'btn', at(5, 5.6), 24),
  hl('d06', 'kpi', at(6, 1.6), 72, 'Chiffres clés'), hl('d06', 'chartCard', at(6, 4.6), 42), hl('d06', 'nav', at(6, 6.6), 80, 'Menu des modules'),
  hl('d06', 'banner', at(7, 1.3), 48), hl('d07', 'inputs', at(7, 4.2), 90, 'Collez votre clé ici', 1),
  hl('d09', 'navFact', at(8, 3.0), 40), hl('d09', 'nouveau', at(8, 5.0), 26),
  hl('d10', 'client', at(9, 0.5), 40, 'Client'), hl('d10', 'lignes', at(9, 2.1), 52, 'Articles et quantités'), hl('d10', 'ht', at(9, 3.9), 30, 'Calculé automatiquement'),
  hl('d12', 'toast', at(9, 6.1), 85, 'Stock et comptabilité mis à jour'),
  hl('d16', 'btn2fa', at(11, 1.2), 90),
];

const M_SHOTS: Shot[] = [
  {f: st(12), src: 'm02'}, {f: at(12, 2.8), src: 'm04'}, {f: at(12, 4.3), src: 'm06'},
  {f: at(13, 1.0), src: 'm07'}, {f: at(13, 3.3), src: 'm09'}, {f: at(13, 4.4), src: 'm10'}, {f: at(13, 6.0), src: 'm12'},
  {f: st(14), src: 'custom'}, {f: at(14, 5.4), src: 'm06'}, {f: st(15), src: 'm17'},
];
const mm = (shot: string, k: string, from: number, f: number, d: number, padL: number): Mask => ({from, f, d, r: box(shot, k), color: COL[`${shot}.${k}`], padL});
const M_MASKS: Mask[] = [mm('m02', 'code', st(12) - 2, at(12, 0.8), 24, 0.03), mm('m04', 'user', at(12, 2.7), at(12, 2.9), 10, 0.12), mm('m04', 'pass', at(12, 2.7), at(12, 3.25), 12, 0.12)];
const M_CURSOR: Pt[] = [
  {f: st(12), d: 1, x: 0.5, y: 0.75}, c2('m02', 'code', at(12, 0.3), 12), c2('m02', 'btn', at(12, 1.8)), c2('m04', 'btn', at(12, 3.4)),
  c2('m06', 'burger', at(13, 0.2)), c2('m09', 'nouveau', at(13, 3.5)), c2('m10', 'save', at(13, 5.1)),
  {f: at(14, 1.6), d: 15, x: 0.5, y: 0.83}, {f: at(14, 4.2), d: 15, x: 0.375, y: 0.545},
  c2('m17', 'logout', at(15, 0.4)),
];
const M_CLICKS = [at(12, 0.6), at(12, 2.3), at(12, 3.8), at(13, 0.6), at(13, 3.9), at(13, 5.6), at(14, 2.2), at(14, 4.8), at(15, 1.0)];
const M_HLS: Hl[] = [hl('m06', 'burger', at(13, 0.1), 30), hl('m09', 'nouveau', at(13, 3.6), 22), hl('m12', 'toast', at(13, 6.2), 50), hl('m17', 'logout', at(15, 0.5), 70)];

/* Partage → écran d'accueil (scène astuce) */
const HomeTrick = (f: number, W: number, H: number) => {
  const sheet = spring({frame: f - at(14, 0.8), fps: 30, config: {damping: 15, stiffness: 120}});
  const home = f >= at(14, 2.8);
  const icon = spring({frame: f - at(14, 3.3), fps: 30, config: {damping: 9, stiffness: 160}});
  const apps = ['#34C759', '#0A84FF', '#FF9F0A', '#FF375F', '#5E5CE6', '#64D2FF', '#8E8E93', '#30D158', '#FFD60A', '#BF5AF2', '#FF453A'];
  const names = ['Téléphone', 'Messages', 'Photos', 'Musique', 'Agenda', 'Météo', 'Réglages', 'Plans', 'Notes', 'Podcasts', 'Horloge'];
  const cell = W / 4;
  if (!home) {
    return (
      <div style={{position: 'absolute', inset: 0}}>
        <Img src={staticFile('tuto/m06.jpg')} style={{position: 'absolute', width: W, height: H}} />
        <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${0.45 * sheet})`}} />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.42, background: '#F2F2F7', borderRadius: '28px 28px 0 0',
          transform: `translateY(${(1 - sheet) * 100}%)`, fontFamily: FONT, padding: '22px 22px'}}>
          <div style={{width: 60, height: 6, borderRadius: 9, background: '#C7C7CC', margin: '0 auto 18px'}} />
          <div style={{fontWeight: 800, fontSize: 24, color: '#1c1c1e', marginBottom: 14}}>Partager · erp.kayelygroup.com</div>
          {[['📋', 'Copier le lien'], ['⭐', 'Ajouter aux favoris'], ['➕', 'Sur l’écran d’accueil']].map(([ic, t], i) => {
            const on = i === 2 && f >= at(14, 1.7);
            return (
              <div key={t} style={{display: 'flex', alignItems: 'center', gap: 16, background: on ? '#FFE7D1' : '#fff', borderRadius: 16, padding: '16px 18px', marginBottom: 10,
                fontSize: 23, fontWeight: 600, color: '#1c1c1e', boxShadow: on ? `0 0 0 3px ${C.orange}` : undefined}}>
                <span style={{fontSize: 26}}>{ic}</span>{t}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  const open = ramp(f, at(14, 5.0), at(14, 5.6), Easing.inOut(Easing.cubic));
  return (
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(160deg, #22406f 0%, #1F3864 45%, #b8571a 100%)', fontFamily: FONT}}>
      <div style={{position: 'absolute', top: 16, left: 34, color: '#fff', fontWeight: 700, fontSize: 20}}>09:41</div>
      {[...apps, 'kayely'].map((c, i) => {
        const x = (i % 4) * cell + cell * 0.18;
        const y = 90 + Math.floor(i / 4) * (cell * 1.25);
        const me = c === 'kayely';
        const s = me ? icon : 1;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: cell * 0.64, textAlign: 'center', transform: `scale(${s})`}}>
            <div style={{width: cell * 0.64, height: cell * 0.64, borderRadius: cell * 0.16, background: me ? '#fff' : c, display: 'flex', alignItems: 'center',
              justifyContent: 'center', boxShadow: me ? `0 0 0 ${3 + 3 * Math.sin(f / 4)}px ${C.orange2}` : '0 4px 10px rgba(0,0,0,.25)'}}>
              {me && <Img src={staticFile('symbol-color.png')} style={{width: cell * 0.48, height: cell * 0.48 * 199 / 240}} />}
            </div>
            <div style={{color: '#fff', fontSize: 15, marginTop: 6, fontWeight: me ? 800 : 500, whiteSpace: 'nowrap', marginLeft: -20, marginRight: -20}}>{me ? 'KAYELY ERP' : names[i]}</div>
          </div>
        );
      })}
      {open > 0 && (
        <Img src={staticFile('tuto/m06.jpg')} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '37.5% 54%',
          transform: `scale(${lerp(0.12, 1, open)})`, opacity: open, borderRadius: 40 * (1 - open)}} />
      )}
    </div>
  );
};

/* ---------- scène 0 : intro ---------- */
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const out = ramp(f, st(1) - 12, st(1));
  const lap = spring({frame: f - 70, fps: 30, config: {damping: 14, stiffness: 90}});
  const ph = spring({frame: f - 84, fps: 30, config: {damping: 14, stiffness: 90}});
  return (
    <AbsoluteFill style={{fontFamily: FONT, opacity: 1 - out}}>
      <div style={{position: 'absolute', top: 90, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}><Logo w={560} at={4} wordAt={18} /></div>
      <div style={{position: 'absolute', top: 290, left: 0, right: 0, textAlign: 'center', color: '#fff'}}>
        <Words text="Accéder à KAYELY GESTION PRO" start={34} hl={['KAYELY', 'GESTION', 'PRO']} style={{justifyContent: 'center', fontSize: 72, fontWeight: 900}} />
        <Words text="Tutoriel pas à pas · ordinateur et mobile" start={50} style={{justifyContent: 'center', fontSize: 36, fontWeight: 500, color: C.soft, marginTop: 8}} />
      </div>
      <div style={{position: 'absolute', left: 400, top: 530, transform: `translateY(${(1 - lap) * 500}px)`}}>
        <Browser x={0} y={0} W={760} url="erp.kayelygroup.com/akwaba/" typed={99} urlGlow={0}>
          <Img src={staticFile('tuto/d06.jpg')} style={{width: 760, height: 475}} />
        </Browser>
      </div>
      <div style={{transform: `translateY(${(1 - ph) * 600}px)`}}>
        <Phone cx={1380} y={500} PW={230}><Img src={staticFile('tuto/m06.jpg')} style={{width: 230, height: 230 * 844 / 390}} /></Phone>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- scène 1 : ce qu'il vous faut ---------- */
const Prereq: React.FC = () => {
  const f = useCurrentFrame();
  const items = [
    {ic: '🌐', l: 'Adresse du site', v: 'erp.kayelygroup.com', t: at(1, 4.2)},
    {ic: '🏢', l: 'Code société', v: 'ex. akwaba', t: at(1, 5.4)},
    {ic: '👤', l: 'Identifiant', v: 'ex. admin', t: at(1, 6.7)},
    {ic: '🔑', l: 'Code provisoire', v: 'à changer à la 1re connexion', t: at(1, 7.8)},
  ];
  const out = ramp(f, st(2) - 10, st(2));
  return (
    <AbsoluteFill style={{fontFamily: FONT, opacity: 1 - out}}>
      <div style={{position: 'absolute', left: 640, top: 180, width: 1200, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 34}}>
        {items.map((it, i) => {
          const p = spring({frame: f - it.t, fps: 30, config: {damping: 13, stiffness: 140}});
          return (
            <div key={i} style={{background: 'rgba(255,255,255,.08)', border: '2px solid rgba(255,255,255,.18)', borderRadius: 28, padding: '34px 34px', minHeight: 250,
              opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 60}px) scale(${0.9 + 0.1 * p})`}}>
              <div style={{width: 84, height: 84, borderRadius: 22, background: `linear-gradient(135deg, ${C.orange}, ${C.orange2})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 46}}>{it.ic}</div>
              <div style={{color: C.soft, fontSize: 28, fontWeight: 600, marginTop: 22}}>{it.l}</div>
              <div style={{color: '#fff', fontSize: i === 3 ? 34 : 42, fontWeight: 900, marginTop: 6}}>{it.v}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- scène 10 : étiquette du module affiché ---------- */
const ModuleTag: React.FC = () => {
  const f = useCurrentFrame();
  const tags = [{f: st(10), t: '📦 Stocks'}, {f: at(10, 2.4), t: '💰 Trésorerie'}, {f: at(10, 3.9), t: '📚 États financiers SYSCOHADA'}];
  if (f < st(10) || f >= st(11)) return null;
  const cur = [...tags].reverse().find((x) => f >= x.f)!;
  const p = spring({frame: f - cur.f, fps: 30, config: {damping: 12, stiffness: 160}});
  return (
    <div style={{position: 'absolute', right: 90, top: 180, zIndex: 20, background: C.orange, color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 40,
      padding: '16px 34px', borderRadius: 999, boxShadow: '0 20px 50px rgba(0,0,0,.4)', transform: `scale(${p})`, transformOrigin: 'right center'}}>{cur.t}</div>
  );
};

/* ---------- fin ---------- */
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = at(15, 2.6);
  if (f < s0 - 12) return null;
  const o = ramp(f, s0 - 12, s0);
  const rows = [['📞', '05 00 70 65 60'], ['✉️', 'contact@kayelygroup.com'], ['🌐', 'erp.kayelygroup.com']];
  return (
    <AbsoluteFill style={{opacity: o, fontFamily: FONT, zIndex: 30}}>
      <Background />
      <div style={{position: 'absolute', top: 130, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}><Logo w={620} at={s0} wordAt={s0 + 8} /></div>
      <div style={{position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', color: '#fff'}}>
        <Words text="Besoin d’aide ? Nous sommes là." start={s0 + 14} hl={['aide', '?']} style={{justifyContent: 'center', fontSize: 64, fontWeight: 900}} />
      </div>
      <div style={{position: 'absolute', top: 500, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
        {rows.map(([ic, t], i) => {
          const p = spring({frame: f - s0 - 26 - i * 6, fps: 30, config: {damping: 13, stiffness: 150}});
          return (
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 20, opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 40}px)`,
              background: 'rgba(255,255,255,.08)', border: '2px solid rgba(255,255,255,.18)', borderRadius: 999, padding: '14px 40px 14px 16px', minWidth: 640}}>
              <div style={{width: 64, height: 64, borderRadius: 99, background: `linear-gradient(135deg, ${C.orange}, ${C.orange2})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32}}>{ic}</div>
              <div style={{color: '#fff', fontWeight: 800, fontSize: 44}}>{t}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- sous-titres et progression ---------- */
const Subtitles: React.FC = () => {
  const f = useCurrentFrame();
  const all = SC.flatMap((s) => s.subs);
  const cur = all.find((s) => f >= s.s - 3 && f < s.e + 8);
  if (!cur) return null;
  const o = Math.min(ramp(f, cur.s - 3, cur.s + 4), 1 - ramp(f, cur.e + 2, cur.e + 8));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 34, display: 'flex', justifyContent: 'center', zIndex: 40, opacity: o}}>
      <div style={{maxWidth: 1560, background: 'rgba(8,16,34,.82)', color: '#fff', fontFamily: FONT, fontWeight: 600, fontSize: 32, lineHeight: 1.3,
        padding: '12px 30px', borderRadius: 16, textAlign: 'center', border: '1px solid rgba(255,255,255,.12)'}}>{cur.t}</div>
    </div>
  );
};
const Progress: React.FC = () => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', left: 0, bottom: 0, height: 6, width: `${(f / TL.total) * 100}%`, background: `linear-gradient(90deg, ${C.orange}, ${C.orange2})`, zIndex: 50}} />;
};

/* ======================= COMPOSITION ======================= */
export const Tuto: React.FC = () => {
  const f = useCurrentFrame();
  const sceneIdx = SC.findIndex((s, i) => f >= s.start && (i === SC.length - 1 || f < SC[i + 1].start));
  const dIn = spring({frame: f - st(2), fps: 30, config: {damping: 16, stiffness: 90}});
  const dOut = ramp(f, st(12) - 6, st(12) + 14, Easing.in(Easing.cubic));
  const pIn = spring({frame: f - st(12) - 4, fps: 30, config: {damping: 15, stiffness: 90}});
  const typed = interpolate(f, [at(2, 3.3), at(2, 6.0)], [0, 19], clamp);
  const url = f >= at(3, 4.4) ? 'erp.kayelygroup.com/akwaba/' : 'erp.kayelygroup.com';
  const urlGlow = f >= at(2, 2.6) && f < at(2, 7) ? Math.min(ramp(f, at(2, 2.6), at(2, 3.0)), 1 - ramp(f, at(2, 6.4), at(2, 7))) : 0;
  const PW = 400;
  const PH = PW * 844 / 390;
  return (
    <AbsoluteFill style={{background: C.deep, fontFamily: FONT}}>
      <Background />
      {f < st(1) + 2 && <Intro />}
      {f >= st(1) - 2 && f < st(2) + 2 && <Prereq />}
      {sceneIdx >= 1 && sceneIdx <= 15 && f < at(15, 2.6) && <Panel i={sceneIdx} />}
      {f >= st(2) - 2 && f < st(12) + 20 && (
        <Browser x={600 + (1 - dIn) * 1400 - dOut * 1500} y={92} W={DSW} url={url} typed={typed} urlGlow={urlGlow} style={{opacity: 1 - dOut * 0.6}}>
          <Screen W={DSW} H={DSH} shots={D_SHOTS} cam={D_CAM} cursor={D_CURSOR} clicks={D_CLICKS} hls={D_HLS} masks={D_MASKS}
            cursorOn={[[st(3) - 15, st(10)], [st(11), st(12)]]} />
        </Browser>
      )}
      <ModuleTag />
      {f >= st(12) - 2 && f < at(15, 2.6) && (
        <>
          <div style={{position: 'absolute', left: 1230 - 220, top: 40, width: 440, textAlign: 'center', zIndex: 5, opacity: pIn * (1 - ramp(f, st(13), st(13) + 10))}}>
            <span style={{background: '#fff', color: C.ink, fontWeight: 800, fontSize: 22, padding: '8px 18px', borderRadius: 999}}>🔒 erp.kayelygroup.com</span>
          </div>
          <Phone cx={1230} y={(1080 - PH) / 2 + (1 - pIn) * 900} PW={PW}>
            <Screen W={PW} H={PH} shots={M_SHOTS} cam={[]} cursor={M_CURSOR} clicks={M_CLICKS} hls={M_HLS} masks={M_MASKS}
              cursorOn={[[st(12) + 6, at(15, 2.6)]]} touch custom={HomeTrick} />
          </Phone>
        </>
      )}
      <EndCard />
      {f >= st(1) && f < at(15, 2.6) && (
        <Img src={staticFile('logo-white.png')} style={{position: 'absolute', right: 50, top: 28, height: 52, width: 52 * LOGO_R, opacity: 0.9 * ramp(f, st(1), st(1) + 15), zIndex: 10}} />
      )}
      <Subtitles />
      <Progress />
      <AbsoluteFill style={{background: C.deep, opacity: ramp(f, TL.total - 15, TL.total), pointerEvents: 'none', zIndex: 60}} />
      <Audio src={staticFile('tuto/audio.m4a')} />
    </AbsoluteFill>
  );
};
