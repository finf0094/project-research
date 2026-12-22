// Функции, которые нужны на всех страницах

function getTeam(id) {
  return teams.find((team) => team.id === id);
}

function isPlayed(match) {
  return match.goals !== undefined;
}

// Сколько голов забила команда в матче
function countGoals(match, teamId) {
  let count = 0;
  for (const goal of match.goals) {
    if (goal.team === teamId) {
      count++;
    }
  }
  return count;
}

function getScore(match) {
  if (!isPlayed(match)) {
    return "– : –";
  }
  return countGoals(match, match.home) + " : " + countGoals(match, match.away);
}

// 26 декабря, 10:00
function formatDate(dateString) {
  const date = new Date(dateString);
  const day = date.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  const time = date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  return day + ", " + time;
}

// Эмблема команды рисуется из двух цветов и рисунка
function getEmblem(team) {
  const shield = "M4 3h40v24c0 11-9 17-20 22C13 44 4 38 4 27z";
  let pattern = "";

  if (team.pattern === "stripes") {
    pattern = '<path d="M12 0h8v52h-8zM28 0h8v52h-8z"/>';
  } else if (team.pattern === "half") {
    pattern = '<path d="M24 0h24v52H24z"/>';
  } else if (team.pattern === "sash") {
    pattern = '<path d="M0 30 38 0h14L0 44z"/>';
  }

  // У каждой эмблемы свой id, иначе все обрежутся по первой
  const clipId = "shield-" + Math.random().toString(36).slice(2);

  return `
    <svg class="emblem" viewBox="0 0 48 52" aria-hidden="true">
      <clipPath id="${clipId}"><path d="${shield}"/></clipPath>
      <g clip-path="url(#${clipId})">
        <rect width="48" height="52" fill="${team.color}"/>
        <g fill="${team.color2}">${pattern}</g>
      </g>
      <path d="${shield}" fill="none" stroke="#1c2420" stroke-width="2"/>
    </svg>`;
}

// Турнирная таблица считается по сыгранным матчам
function getStandings() {
  const table = teams.map((team) => ({
    team: team,
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    scored: 0,
    missed: 0,
    points: 0,
  }));

  for (const match of matches) {
    if (!isPlayed(match)) {
      continue;
    }

    const home = table.find((row) => row.team.id === match.home);
    const away = table.find((row) => row.team.id === match.away);
    const homeGoals = countGoals(match, match.home);
    const awayGoals = countGoals(match, match.away);

    addResult(home, homeGoals, awayGoals);
    addResult(away, awayGoals, homeGoals);
  }

  // Сначала очки, потом разница мячей, потом забитые
  table.sort((a, b) => {
    if (a.points !== b.points) {
      return b.points - a.points;
    }
    const diffA = a.scored - a.missed;
    const diffB = b.scored - b.missed;
    if (diffA !== diffB) {
      return diffB - diffA;
    }
    return b.scored - a.scored;
  });

  return table;
}

function addResult(row, scored, missed) {
  row.games++;
  row.scored += scored;
  row.missed += missed;

  if (scored > missed) {
    row.wins++;
    row.points += 3;
  } else if (scored === missed) {
    row.draws++;
    row.points += 1;
  } else {
    row.losses++;
  }
}

// Список бомбардиров: [{ name, team, goals }]
function getScorers() {
  const scorers = [];

  for (const match of matches) {
    if (!isPlayed(match)) {
      continue;
    }
    for (const goal of match.goals) {
      const found = scorers.find((item) => item.name === goal.player && item.team === goal.team);
      if (found) {
        found.goals++;
      } else {
        scorers.push({ name: goal.player, team: goal.team, goals: 1 });
      }
    }
  }

  return scorers.sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name));
}

// LocalStorage

function load(key, defaultValue) {
  const saved = localStorage.getItem(key);
  if (saved === null) {
    return defaultValue;
  }
  try {
    return JSON.parse(saved);
  } catch (error) {
    return defaultValue;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Меню

const menuButton = document.querySelector(".menu-button");
const menu = document.querySelector(".menu");
const dropdown = document.querySelector(".dropdown");
const dropdownButton = document.querySelector(".dropdown-button");

function closeDropdown() {
  dropdown.classList.remove("open");
  dropdownButton.setAttribute("aria-expanded", "false");
}

menuButton.addEventListener("click", () => {
  const isOpen = menu.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", isOpen);
});

dropdownButton.addEventListener("click", () => {
  const isOpen = dropdown.classList.toggle("open");
  dropdownButton.setAttribute("aria-expanded", isOpen);
});

document.addEventListener("click", (event) => {
  if (!dropdown.contains(event.target)) {
    closeDropdown();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeDropdown();
  }
});
