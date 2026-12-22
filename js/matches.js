const filterForm = document.querySelector("#filter");
const matchList = document.querySelector("#match-list");
const modal = document.querySelector("#match-modal");
const roundSelect = filterForm.elements.round;
const teamSelect = filterForm.elements.team;

// Заполняем списки в фильтре
const roundsCount = matches[matches.length - 1].round;
for (let i = 1; i <= roundsCount; i++) {
  roundSelect.append(new Option(i + "-й тур", i));
}
for (const team of teams) {
  teamSelect.append(new Option(team.name, team.id));
}

function filterMatches() {
  const round = roundSelect.value;
  const team = teamSelect.value;
  const status = filterForm.elements.status.value;

  return matches.filter((match) => {
    if (round && match.round !== Number(round)) {
      return false;
    }
    if (team && match.home !== team && match.away !== team) {
      return false;
    }
    if (status === "played" && !isPlayed(match)) {
      return false;
    }
    if (status === "future" && isPlayed(match)) {
      return false;
    }
    return true;
  });
}

function showMatches() {
  const found = filterMatches();
  matchList.innerHTML = "";

  if (found.length === 0) {
    matchList.innerHTML = "<p>Таких матчей нет. Измените фильтр.</p>";
    return;
  }

  let currentRound = 0;
  let list;

  for (const match of found) {
    // Начался новый тур: добавляем заголовок и новый список
    if (match.round !== currentRound) {
      currentRound = match.round;
      const title = document.createElement("h2");
      title.textContent = currentRound + "-й тур";
      list = document.createElement("ul");
      list.className = "matches";
      matchList.append(title, list);
    }

    const home = getTeam(match.home);
    const away = getTeam(match.away);
    const item = document.createElement("li");
    item.innerHTML = `
      <button type="button" data-id="${match.id}">
        <time datetime="${match.date}">${formatDate(match.date)}</time>
        <span class="home">${home.name} ${getEmblem(home)}</span>
        <b>${getScore(match)}</b>
        <span class="away">${getEmblem(away)} ${away.name}</span>
      </button>`;
    list.append(item);
  }
}

function openMatch(match) {
  const home = getTeam(match.home);
  const away = getTeam(match.away);
  let details;

  if (!isPlayed(match)) {
    details = "<p>Матч ещё не сыгран. Приходите поболеть, вход свободный.</p>";
  } else {
    details = '<ul class="goals">';
    for (const goal of match.goals) {
      const side = goal.team === match.home ? "goal-home" : "goal-away";
      details += `<li class="${side}">${goal.minute}' ${goal.player}</li>`;
    }
    details += "</ul>";
  }

  document.querySelector("#modal-content").innerHTML = `
    <p>${match.round}-й тур, ${formatDate(match.date)}, зал третьей школы</p>
    <h2 id="modal-title" class="modal-score">
      <span>${getEmblem(home)}${home.name}</span>
      <b>${getScore(match)}</b>
      <span>${getEmblem(away)}${away.name}</span>
    </h2>
    ${details}`;
  modal.showModal();
}

filterForm.addEventListener("input", showMatches);
filterForm.addEventListener("reset", () => {
  // Поля очищаются сразу после события, поэтому ждём
  setTimeout(showMatches, 0);
});

matchList.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) {
    openMatch(matches.find((match) => match.id === Number(button.dataset.id)));
  }
});

document.querySelector("#modal-close").addEventListener("click", () => modal.close());
modal.addEventListener("click", (event) => {
  // Клик по тёмному фону вокруг окна
  if (event.target === modal) {
    modal.close();
  }
});

// Фильтр можно передать в ссылке: matches.html?round=4
const params = new URLSearchParams(location.search);
if (Number(params.get("round")) >= 1 && Number(params.get("round")) <= roundsCount) {
  roundSelect.value = Number(params.get("round"));
}
if (params.get("team") && getTeam(params.get("team"))) {
  teamSelect.value = params.get("team");
}
if (params.get("status") === "future") {
  filterForm.elements.status.value = "future";
}

showMatches();
