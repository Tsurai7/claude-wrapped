// Jump to any screen: a rail of marks beside the app on wide screens (hover shows the
// name), a list behind a top-bar button on phones. Names: `screen.<id>` in both dictionaries.
import { h } from '../core/dom.js';
import { tr } from '../i18n/index.js';
import { ico } from './chrome.js';

export function screenNav({ stories, onGo }) {
  const name = (s) => tr(`screen.${s.id}`);
  const marks = stories.map((s, i) => h('button.rail-mark', { type: 'button', 'aria-label': name(s), dataset: { name: name(s) }, onclick: () => onGo(i) }));
  const rail = h('nav.rail', { 'aria-label': tr('nav.screens') }, marks);

  const items = stories.map((s, i) => h('button.screen-item', { type: 'button', onclick: () => { close(); onGo(i); } },
    h('span', String(i + 1)), name(s)));
  const list = h('nav.screen-list', { hidden: true, 'aria-label': tr('nav.screens'), dataset: { scroll: '' } }, items);
  const toggle = h('button.icon-btn.menu', { type: 'button', 'aria-label': tr('nav.screens'), 'aria-expanded': 'false', onclick: () => (list.hidden ? open() : close()) }, ico('menu'));

  function open() {
    list.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    const current = list.querySelector('[aria-current]');
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: 'center' });
  }
  function close() {
    if (list.contains(document.activeElement)) toggle.focus(); // or focus falls to <body>
    list.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) close(); });

  return {
    rail, list, toggle,
    get open() { return !list.hidden; },
    /** Marks the current screen; `visible` is false where the story hides its chrome (home). */
    set(i, visible) {
      for (const [k, el] of [...marks.entries(), ...items.entries()]) {
        if (k === i) el.setAttribute('aria-current', 'step'); // an empty aria-current reads as false
        else el.removeAttribute('aria-current');
      }
      rail.classList.toggle('off', !visible);
      rail.inert = !visible; // invisible marks stay out of the tab order
      if (!visible) close();
    },
  };
}
