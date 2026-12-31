/* The one list the front page is built from. To add a game: make a folder in site/, add an entry here,
   and add its leaderboard key to MAX_SCORE in netlify/functions/scores.mjs. */
window.SITE = { name: 'Back Row Arcade', line: 'Free browser games. No download, no sign-up.' };
window.GAMES = [
  { id: 'own-the-school', title: 'Own the School', path: 'own-the-school/', status: 'live', minutes: 5, boards: ['school'],
    blurb: 'Sneak out of class, dodge the teacher\'s pet and pull the biggest stunt the gym has ever seen.' },
  { id: 'staff-infection', title: 'Staff Infection', path: 'staff-infection/', status: 'test', minutes: 6, boards: ['staff'],
    blurb: 'The next Own the School game. The teachers are zombies, so wake them up with spitballs, a slingshot and whatever is lying around.' },
  { id: 'nine-lives', title: 'Nine Lives', path: 'nine-lives/', status: 'live', minutes: 1, boards: ['knock', 'laser', 'box', 'sun', 'river'],
    blurb: 'Five quick games about cats doing exactly what they want.' },
  { id: 'two-left-feet', title: 'Two Left Feet', path: 'two-left-feet/', status: 'test', minutes: 2, boards: ['feet2', 'feet1'],
    blurb: 'One ostrich, two players, one leg each. Strut to the dance contest without falling over.' },
  { id: 'capy', title: 'Everyone Sits on Capy', short: 'Capy', path: 'capy/', status: 'test', minutes: 1, boards: ['capy'],
    blurb: 'Every animal in the hot spring wants the same seat. Keep the pile up.' }
];
