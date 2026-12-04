// Heat palettes, low → high. Stop 0 sits on the background so shapes fade into it.
// Colours were sampled from the Spotify Wrapped 2026 recording (docs/STORYBOARD.md).
export const PALETTES = {
  indigoLime: ['#1b1b1b', '#3c2ee4', '#7fb8f0', '#7aa326', '#e2f4ac'], // intro arcs
  party: ['#1b1b1b', '#2e9e48', '#e8483f', '#6a6cff', '#c4f4ff'], // outro arcs
  blobs: ['#1b1b1b', '#2f9f4c', '#ea4b3f', '#7d6bff', '#a4f5f1'], // minutes
  ribbon: ['#1b1b1b', '#d8433c', '#2db45a', '#3ec8e8', '#4a63ff'], // genres
  portal: ['#1b1b1b', '#2c8a3c', '#e2453c', '#8a5cff', '#d4c7ff'], // place ticket
  haze: ['#1b1b1b', '#271d58', '#4636a8', '#7563e3', '#b4a8ff'], // artists
  globe: ['#1b1b1b', '#2e8f3e', '#e24b3f', '#8f7dff', '#94f2e8'], // twin
  globeDim: ['#1b1b1b', '#22283a', '#353d63', '#4d5a8a', '#6b7ca6'], // opener
  ember: ['#1b1b1b', '#5a1e14', '#d9502f', '#f0a04b', '#ffe6b8'], // tokens / cost
  mint: ['#1b1b1b', '#14514a', '#2fb4a0', '#8fe8c8', '#e8fff4'], // commits
};

export const BG = '#1b1b1b';

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
