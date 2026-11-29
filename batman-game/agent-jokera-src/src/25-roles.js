// ====================================================================
//  ROLES
//  team: who you win with. 'crew' — bat-agents, 'tr' — the Joker's agents,
//  'jest' — the Jester, who wins alone by getting arrested.
//  A special role only adds an ability; the team rules stay the same.
// ====================================================================
const ROLES = {
  crew: { team: 'crew', name: 'Бэт-агент', icon: '🦇', color: '#5aa8ff',
    desc: 'Выполняй задания, подбирай карты Джокера и анализируй их в Бэт-компьютере.' },
  det:  { team: 'crew', name: 'Детектив', icon: '🔎', color: '#5aa8ff', special: true,
    desc: 'Бэт-агент. Когда ты анализируешь улику, подозреваемых не три, а два.' },
  med:  { team: 'crew', name: 'Медик', icon: '💉', color: '#5aa8ff', special: true, ability: 'vac',
    desc: 'Бэт-агент с одной вакциной. Привитого агента (можно себя) следующее заражение не возьмёт.' },
  eng:  { team: 'crew', name: 'Инженер', icon: '🔧', color: '#5aa8ff', special: true, ability: 'rfix',
    desc: 'Бэт-агент. Видит в темноте и чинит свет откуда угодно.' },
  jest: { team: 'jest', name: 'Шутник', icon: '🤡', color: '#ffb02a', special: true,
    desc: 'Играешь сам за себя. Добейся, чтобы тебя арестовали, — и победишь в одиночку. Заданий у тебя нет.' },
  tr:   { team: 'tr', name: 'Агент Джокера', icon: '🃏', color: '#b46cff',
    desc: `Заражай агентов (Q). Через ${INF_TIME} секунд без антидота они переходят к Джокеру. Выключай свет (F).` },
  bomb: { team: 'tr', name: 'Подрывник', icon: '💣', color: '#b46cff', special: true, ability: 'trap',
    desc: 'Агент Джокера с газовой ловушкой: поставь её, и первый агент, который в неё наступит, заразится.' },
};
const SPECIALS = ['det', 'med', 'eng', 'bomb', 'jest'];
const teamOf = r => (ROLES[r] || ROLES.crew).team;

// Pick a role for every player. traitors: how many Joker agents; enabled:
// which special roles the host switched on.
function assignRoles(players, traitors, enabled) {
  const order = shuffle(players), roles = new Map();
  const tr = order.slice(0, traitors), rest = order.slice(traitors);
  tr.forEach((p, i) => roles.set(p, i === 0 && enabled.includes('bomb') ? 'bomb' : 'tr'));
  let k = 0;
  // the Jester needs a crowd to fool
  if (enabled.includes('jest') && players.length >= 6) roles.set(rest[k++], 'jest');
  for (const r of ['det', 'med', 'eng']) if (enabled.includes(r) && k < rest.length - 1) roles.set(rest[k++], r);
  for (; k < rest.length; k++) roles.set(rest[k], 'crew');
  return roles;
}
