/** Brand colours as hex, for canvas drawing and Three.js (CSS variables don't reach WebGL). */
export const HEX = {
  ink: '#111126',
  inkRaised: '#1B1B38',
  cream: '#F5F0E8',
  violet: '#7357FF',
  pink: '#FF4F8B',
  orange: '#FF713B',
  lime: '#C8F169',
};

/** Text colour that reads on each accent (white fails contrast on lime, pink and orange). */
export const ON_ACCENT = { violet: '#FFFFFF', pink: HEX.ink, orange: HEX.ink, lime: HEX.ink };
