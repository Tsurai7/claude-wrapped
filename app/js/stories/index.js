// The running order. Each entry is a story object (see docs/ARCHITECTURE.md);
// stories with a `skip(data)` that returns true are left out for this user.
import { home } from './home.js';
import { intro } from './intro.js';
import { opener } from './opener.js';
import { minutesIntro, minutes } from './minutes.js';
import { ageIntro, age } from './age.js';
import { genresIntro, genres } from './genres.js';
import { songsIntro, countdown3, countdown2, topSong, topSongs } from './songs.js';
import { artistsIntro, pack, topArtists } from './artists.js';
import { tokens, cost, usage, mantra, commits, artifacts, lineup, receipts, toolbox } from './stats.js';
import { personaIntro, persona } from './persona.js';
import { twinIntro, twin, twinConnect } from './twin.js';
import { outro, summary, party } from './outro.js';

export function storyList(data) {
  const all = [
    home,
    intro,
    opener,
    minutesIntro, minutes,
    ageIntro, age,
    genresIntro, genres,
    songsIntro, countdown3, countdown2, topSong, topSongs,
    artistsIntro, pack, topArtists,
    tokens, cost, usage,
    mantra, receipts,
    commits, artifacts, lineup, toolbox,
    twinIntro, twin, twinConnect,
    personaIntro, persona,
    outro, summary, party,
  ];
  return all.filter((s) => !s.skip || !s.skip(data));
}
