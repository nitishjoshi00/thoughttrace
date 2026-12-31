// Drawn with one pencil, like everything else here.
const SHAPES = {
  plus: 'M12 5v14M5 12h14',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.3 15.3 20 20',
  menu: 'M4 7h16M4 12.5h12M4 18h16',
  close: 'M6 6l12 12M18 6 6 18',
  pages: 'M7 3.5h8l4 4V20H7zM15 3.5V8h4M10 12h6M10 15.5h6',
  again: 'M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4',
  chart: 'M4 20V4M4 20h16M8.5 16v-4M13 16V8M17.5 16v-6',
  parts: 'M4 5h6v5H4zM14 14h6v5h-6zM10 7.5h7V14M7 10v6.5h7',
  pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7',
  copy: 'M8 8h11v12H8zM5 16V4h11',
  bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
  mic: 'M12 4a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0v-5A2.5 2.5 0 0 0 12 4M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5',
  share: 'M12 15V4M8 7.5 12 3.5l4 4M6 12v8h12v-8',
  coin: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M14.8 9.2a3.2 3.2 0 1 0 0 5.6M8 11h5M8 13h5',
  film: 'M4 6h16v12H4zM10 9.5v5l4.5-2.5z',
  play: 'M8 5l11 7-11 7z',
  pause: 'M9 5v14M15 5v14',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4',
  moon: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z',
  letters: 'M3 18 8.5 5.5h1L15 18M5 14h8M20.5 12v6M20.5 15a2.6 2.9 0 1 0-5.2 0 2.6 2.9 0 0 0 5.2 0',
  send: 'M4 12l16-7-6 15-3-6z',
  broken: 'M5 6h14v8.5l-2.5 2-2-2.5-2.5 2.5-2.5-2.5-2 2.5L5 14.5zM5 18.5l2.5 1.5M19 18.5 16.5 20M9 10h.01M15 10h.01'
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={SHAPES[name]} />
    </svg>
  );
}
