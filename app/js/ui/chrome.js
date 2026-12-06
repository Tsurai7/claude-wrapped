// Top bar (back · logo / now-playing pill · sound) and small shared pieces.
import { h } from '../core/dom.js';
import { spark } from './logo.js';
import { tr } from '../i18n/index.js';

const icon = (path, cls = '') => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  if (cls) s.setAttribute('class', cls);
  s.innerHTML = path;
  return s;
};
export const ICONS = {
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  sound: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  muted: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 9.5l5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  share: '<path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  replay: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v3.5H8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  menu: '<path d="M5 7h14M5 12h14M5 17h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
};
export const ico = (name, cls) => icon(ICONS[name], cls);

/** The animated "now playing" equaliser (▮▮▮). */
export function eq(bars = 3) {
  return h('span.eq', Array.from({ length: bars }, (_, i) => h('i', { style: { animationDelay: `${-i * 0.27}s` } })));
}

export function topBar({ onBack, onMute, menu }) {
  const back = h('button.icon-btn.back', { type: 'button', 'aria-label': tr('nav.back'), onclick: onBack }, ico('back'));
  const logo = h('div.bar-logo', spark({ size: 26 }));
  const trackText = h('span.track-text');
  const pill = h('div.track-pill', eq(), h('span.track-viewport', trackText));
  const center = h('div.bar-center', logo, pill);
  const soundIcon = h('span.sound-icon', ico('sound'));
  const mute = h('button.icon-btn.mute', { type: 'button', 'aria-label': tr('nav.sound'), onclick: () => setMuted(onMute()) }, soundIcon);
  const el = h('header.topbar', back, center, h('div.bar-right', menu, mute));

  function setMuted(m) {
    soundIcon.replaceChildren(ico(m ? 'muted' : 'sound'));
  }
  return {
    el,
    setMuted,
    setBackVisible(v) { back.style.visibility = v ? 'visible' : 'hidden'; },
    /** Show the logo, or a pill with the "track" (a session title) playing. */
    setTrack(title) {
      if (!title) { center.classList.remove('has-track'); return; }
      trackText.textContent = title;
      center.classList.add('has-track');
      trackText.classList.toggle('marquee', title.length > 22);
    },
  };
}
