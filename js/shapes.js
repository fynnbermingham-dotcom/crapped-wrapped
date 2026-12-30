// Our own drawings and names. They are not the Bristol chart, whose rights are claimed.
export const SHAPES = [
 {
  "type": 1,
  "name": "Pebbles",
  "cue": "Separate hard lumps",
  "d": "M11 40a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM30 27a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM47 43a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM66 28a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM75 45a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z",
  "k": "M15 37q3-4 7-3M34 23q4-4 8-3M52 39q3-3 6-2M70 25q3-3 6-2"
 },
 {
  "type": 2,
  "name": "Knobbly",
  "cue": "One log, all lumps",
  "d": "M10 34C8 22 20 16 27 21C31 13 43 13 47 20C52 12 65 13 68 21C76 14 91 20 90 32C91 45 77 49 70 43C65 51 53 50 49 44C44 51 32 50 28 43C20 48 10 44 10 34Z",
  "k": "M28 22q4 5 2 10M48 21q4 5 1 11M69 22q3 5 0 10"
 },
 {
  "type": 3,
  "name": "Cracked",
  "cue": "Log with cracks on top",
  "d": "M22 20H78A12 12 0 0 1 78 44H22A12 12 0 0 1 22 20Z",
  "k": "M30 21l4 7-3 5M48 21l-3 6 5 6M66 21l3 7-4 4"
 },
 {
  "type": 4,
  "name": "Smooth",
  "cue": "Soft, holds together",
  "d": "M11 34C10 22 25 19 35 24C48 31 58 29 68 20C80 10 95 20 87 33C76 50 47 50 29 45C17 43 11 41 11 34Z",
  "k": "M20 29q9-4 19 2q14 6 26-1"
 },
 {
  "type": 5,
  "name": "Soft blobs",
  "cue": "Small, clean edges",
  "d": "M10 38C9 27 21 23 29 28C38 34 33 47 22 47C15 47 10 44 10 38ZM39 26C41 15 56 15 60 23C63 32 55 38 47 36C41 35 38 31 39 26ZM60 43C62 34 77 31 85 37C92 44 85 51 74 51C65 51 59 49 60 43Z",
  "k": "M17 34q4-3 8-1M47 22q4-2 7 1M69 40q5-2 9 0"
 },
 {
  "type": 6,
  "name": "Mush",
  "cue": "Ragged, falls apart",
  "d": "M8 46C6 39 14 38 17 35C14 27 26 26 30 28C32 17 46 16 50 23C57 16 69 20 67 28C76 25 84 31 80 37C90 37 95 45 88 49C70 54 25 54 8 46Z",
  "k": "M26 38q8-4 15 0M50 34q7-4 13 1M42 45q9-3 17 0"
 },
 {
  "type": 7,
  "name": "Water",
  "cue": "No solid bits",
  "d": "M6 42C8 33 28 37 34 33C42 28 60 29 66 34C74 38 94 34 95 43C95 52 70 53 50 53C28 53 5 51 6 42ZM30 12q6 9 0 12q-7-3 0-12ZM62 8q7 10 0 14q-7-4 0-14Z",
  "k": "M24 43q12-4 24 0M58 45q9-3 18 0"
 }
];
export const GROUPS = { hard: [1, 2], normal: [3, 4, 5], loose: [6, 7] };
export const COLOURS = { brown: ['Brown', '#7a4a26'], green: ['Green', '#5d6b2a'], pale: ['Pale', '#d9cfb8'], black: ['Black', '#1d1a19'], red: ['Red', '#a3201d'] };
export const shapeOf = (type) => SHAPES[type - 1];
export const groupOf = (type) => (type <= 2 ? 'hard' : type >= 6 ? 'loose' : 'normal');
export const drawing = (type) => {
  const s = shapeOf(type);
  return `<svg aria-hidden="true" viewBox="0 0 100 60"><path d="${s.d}" fill="#8a5128"/><path d="${s.k}" fill="none" stroke="#4f2a12" stroke-width="2.5" stroke-linecap="round"/></svg>`;
};
