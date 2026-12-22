const teamList = document.querySelector("#team-list");
const favoriteButton = document.querySelector("#favorite");
const pitch = document.querySelector("#pitch");
let currentTeam;

for (const team of teams) {
  const item = document.createElement("li");
  item.innerHTML = `
    <button type="button" data-id="${team.id}">
      ${getEmblem(team)}
      <span>${team.name}</span>
    </button>`;
  teamList.append(item);
}

function showTeam(id) {
  currentTeam = getTeam(id);

  for (const button of teamList.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", button.dataset.id === id);
  }

  const table = getStandings();
  const place = table.findIndex((row) => row.team.id === id) + 1;
  const row = table[place - 1];

  document.querySelector("#team-emblem").innerHTML = getEmblem(currentTeam);
  document.querySelector("#team-name").textContent = currentTeam.name;
  document.querySelector("#team-about").textContent = currentTeam.about;
  document.querySelector("#team-place").textContent = place;
  document.querySelector("#team-points").textContent = row.points;
  document.querySelector("#team-goals").textContent = row.scored + "–" + row.missed;
  document.querySelector("#team-year").textContent = currentTeam.year;
  document.querySelector("#team-matches").href = "matches.html?team=" + id;

  showPitch();
  showPlayers();
  showFavorite();
}

// Первые пять игроков в списке выходят в стартовом составе
function showPitch() {
  pitch.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const player = currentTeam.players[i];
    const item = document.createElement("li");
    item.className = "place-" + (i + 1);
    item.innerHTML = `
      <span class="shirt" style="background: ${currentTeam.color}; border-color: ${currentTeam.color2}">
        ${player.number}
      </span>
      ${player.name}`;
    pitch.append(item);
  }
}

function showPlayers() {
  const scorers = getScorers();
  const body = document.querySelector("#players tbody");
  body.innerHTML = "";

  for (const player of currentTeam.players) {
    const scorer = scorers.find((item) => item.name === player.name && item.team === currentTeam.id);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${player.number}</td>
      <th scope="row">${player.name}</th>
      <td>${player.position}</td>
      <td>${scorer ? scorer.goals : 0}</td>`;
    body.append(tr);
  }
}

function showFavorite() {
  const isFavorite = load("favoriteTeam", null) === currentTeam.id;
  favoriteButton.textContent = isFavorite ? "Вы болеете за эту команду" : "Болеть за эту команду";
  favoriteButton.setAttribute("aria-pressed", isFavorite);
}

teamList.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) {
    showTeam(button.dataset.id);
  }
});

favoriteButton.addEventListener("click", () => {
  if (load("favoriteTeam", null) === currentTeam.id) {
    save("favoriteTeam", null);
  } else {
    save("favoriteTeam", currentTeam.id);
  }
  showFavorite();
});

// Команда из ссылки, потом любимая, потом первая по списку
const teamFromLink = getTeam(new URLSearchParams(location.search).get("team"));
const favoriteTeam = getTeam(load("favoriteTeam", null));
showTeam((teamFromLink || favoriteTeam || teams[0]).id);
