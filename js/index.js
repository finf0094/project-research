// Ближайший матч и обратный отсчёт

const nextMatchBlock = document.querySelector("#next-match");
const countdown = document.querySelector("#countdown");
let countdownTimer;

function findNextMatch() {
  const now = new Date();
  // Матчи в data.js идут по порядку, поэтому берём первый будущий
  return matches.find((match) => !isPlayed(match) && new Date(match.date) > now);
}

function showNextMatch() {
  clearInterval(countdownTimer);
  const match = findNextMatch();

  if (!match) {
    nextMatchBlock.innerHTML = "<p>Все матчи сезона сыграны.</p>";
    countdown.hidden = true;
    return;
  }

  const home = getTeam(match.home);
  const away = getTeam(match.away);

  nextMatchBlock.innerHTML = `
    <p class="next-info">${match.round}-й тур, ${formatDate(match.date)}</p>
    <div class="versus">
      <div>${getEmblem(home)}<span>${home.name}</span></div>
      <b>–</b>
      <div>${getEmblem(away)}<span>${away.name}</span></div>
    </div>`;

  updateCountdown(match);
  countdownTimer = setInterval(() => updateCountdown(match), 1000);
}

function updateCountdown(match) {
  const difference = new Date(match.date) - new Date();

  if (difference <= 0) {
    showNextMatch();
    return;
  }

  const seconds = Math.floor(difference / 1000);
  document.querySelector("#days").textContent = Math.floor(seconds / 86400);
  document.querySelector("#hours").textContent = Math.floor((seconds % 86400) / 3600);
  document.querySelector("#minutes").textContent = Math.floor((seconds % 3600) / 60);
  document.querySelector("#seconds").textContent = seconds % 60;
}

showNextMatch();

// Результаты последнего сыгранного тура

function showLastResults() {
  const played = matches.filter(isPlayed);
  const lastRound = played[played.length - 1].round;
  const list = document.querySelector("#last-results");

  document.querySelector("#last-round").textContent = lastRound + "-й тур";
  document.querySelector("#last-link").href = "pages/matches.html?round=" + lastRound;

  for (const match of played) {
    if (match.round === lastRound) {
      const item = document.createElement("li");
      item.innerHTML = `
        <span>${getTeam(match.home).name}</span>
        <b>${getScore(match)}</b>
        <span>${getTeam(match.away).name}</span>`;
      list.append(item);
    }
  }
}

showLastResults();

// Слайдер новостей

const slider = document.querySelector(".slider");
const slides = document.querySelector(".slides");
const dots = document.querySelector(".dots");
let slideNumber = 0;
let sliderTimer;

for (let i = 0; i < news.length; i++) {
  const slide = document.createElement("article");
  slide.className = "slide";
  slide.innerHTML = `
    ${getEmblem(getTeam(news[i].team))}
    <div>
      <time>${news[i].date}</time>
      <h3>${news[i].title}</h3>
      <p>${news[i].text}</p>
      <a href="${news[i].link}">${news[i].linkText}</a>
    </div>`;
  slides.append(slide);

  const dot = document.createElement("button");
  dot.type = "button";
  dot.setAttribute("aria-label", "Новость " + (i + 1));
  dot.addEventListener("click", () => showSlide(i));
  dots.append(dot);
}

function showSlide(number) {
  if (number < 0) {
    number = news.length - 1;
  }
  if (number >= news.length) {
    number = 0;
  }
  slideNumber = number;
  slides.style.transform = "translateX(-" + number * 100 + "%)";

  for (let i = 0; i < news.length; i++) {
    slides.children[i].inert = i !== number;
    dots.children[i].classList.toggle("active", i === number);
  }
}

function startSlider() {
  stopSlider();
  // Если в системе отключена анимация, сами не листаем
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    sliderTimer = setInterval(() => showSlide(slideNumber + 1), 7000);
  }
}

function stopSlider() {
  clearInterval(sliderTimer);
}

document.querySelector("#prev").addEventListener("click", () => showSlide(slideNumber - 1));
document.querySelector("#next").addEventListener("click", () => showSlide(slideNumber + 1));
slider.addEventListener("mouseenter", stopSlider);
slider.addEventListener("mouseleave", startSlider);
slider.addEventListener("focusin", stopSlider);
slider.addEventListener("focusout", startSlider);

showSlide(0);
startSlider();

// Таблица и бомбардиры

function showStandings() {
  const favorite = load("favoriteTeam", null);
  const body = document.querySelector("#standings tbody");

  getStandings().forEach((row, index) => {
    const tr = document.createElement("tr");
    if (row.team.id === favorite) {
      tr.className = "favorite-row";
    }
    tr.innerHTML = `
      <td>${index + 1}</td>
      <th scope="row">
        <a href="pages/teams.html?team=${row.team.id}">${getEmblem(row.team)}${row.team.name}</a>
      </th>
      <td>${row.games}</td>
      <td>${row.wins}</td>
      <td>${row.draws}</td>
      <td>${row.losses}</td>
      <td class="wide-only">${row.scored}–${row.missed}</td>
      <td><b>${row.points}</b></td>`;
    body.append(tr);
  });
}

function showScorers() {
  const body = document.querySelector("#scorers tbody");
  const best = getScorers().slice(0, 8);

  best.forEach((player, index) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${index + 1}</td>
      <th scope="row">${player.name}</th>
      <td>${getTeam(player.team).name}</td>
      <td><b>${player.goals}</b></td>`;
    body.append(tr);
  });
}

showStandings();
showScorers();

// Вкладки

const tabButtons = document.querySelectorAll(".tabs button");

for (const button of tabButtons) {
  button.addEventListener("click", () => {
    for (const other of tabButtons) {
      const isActive = other === button;
      other.setAttribute("aria-selected", isActive);
      document.getElementById(other.dataset.tab).hidden = !isActive;
    }
  });
}
