const now = Date.now();

export const DUMMY_WISHES = [
  {
    _id: 'demo-1',
    name: 'Aarav',
    wish: 'Happy birthday! Wishing you a year full of calm mornings, big wins, and great coffee.',
    createdAt: new Date(now - 4 * 60 * 1000).toISOString(),
  },
  {
    _id: 'demo-2',
    name: 'Maya',
    wish: 'May your v2.0 release have zero critical bugs and lots of spontaneous adventures!',
    createdAt: new Date(now - 26 * 60 * 1000).toISOString(),
  },
  {
    _id: 'demo-3',
    name: 'Rohan',
    wish: 'Cheers to another trip around the sun! Save me a slice of that 3D cake.',
    createdAt: new Date(now - 95 * 60 * 1000).toISOString(),
  },
];
