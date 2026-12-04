// "You listened a lot this year" → the minutes counter.
import { h } from '../core/dom.js';
import { statement, bigNumber } from './templates.js';
import { num, dayMonth } from '../core/format.js';
import { tr } from '../i18n/index.js';
import { reveal } from '../core/anim.js';

export const minutesIntro = statement({
  id: 'minutes-intro',
  scene: 'blobs', palette: 'blobs', color: 'c-lime',
  title: () => tr('minutes.introTitle'),
  sub: () => tr('minutes.introSub'),
  mood: { energy: 0.55, prog: 0 },
});
minutesIntro.skip = (d) => !d.minutes?.total;

export const minutes = (() => {
  const base = bigNumber({
    id: 'minutes',
    scene: 'blobs', palette: 'blobs', color: 'c-cyan',
    label: () => tr('minutes.label'),
    value: (d) => d.minutes.total,
    format: num,
    caption: (d) => tr('minutes.caption', { n: d.minutes.total }),
    mood: { energy: 0.7 },
    duration: 7200,
  });
  return {
    ...base,
    skip: (d) => !d.minutes?.total,
    build(ctx) {
      const el = base.build(ctx);
      const m = ctx.data.minutes;
      const hours = Math.round((m.busiestDay?.minutes || 0) / 60);
      const busiest = m.busiestDay?.date && hours >= 1 ? ` ${tr('minutes.busiest', { date: dayMonth(new Date(m.busiestDay.date)), hours })}` : '';
      const note = h('p.sub.c-cyan.dim.minutes-note',
        `${tr('minutes.days', { days: m.activeDays })}${busiest}`);
      note.style.opacity = 0;
      el.append(note);
      el.refs.note = note;
      return el;
    },
    async play(ctx) {
      await base.play(ctx);
      const { note } = ctx.el.querySelector('.bignum').refs;
      await reveal(note, { delay: 200, gap: 30 }, ctx.signal);
    },
  };
})();
