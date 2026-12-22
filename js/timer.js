/* timer.js: таймер проливов и дневник чаепитий. */

const teaSelect = document.querySelector("#timer-tea");
const steepsList = document.querySelector("#steeps");
const dial = document.querySelector(".dial");
const dialCup = dial.querySelector(".cup");
const timeText = document.querySelector("#timer-time");
const statusText = document.querySelector("#timer-status");
const startButton = document.querySelector("#timer-start");
const resetButton = document.querySelector("#timer-reset");
const pageTitle = document.title;

/* Всё состояние таймера лежит в одном объекте */
const timer = {
  tea: TEAS[0],
  steepIndex: 0,
  doneSteeps: [],
  remaining: TEAS[0].steeps[0],
  endTime: 0,
  intervalId: null,
};

let audioContext = null;

/* ---------- Отрисовка ---------- */

/* 75 → "1:15" */
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function renderTime() {
  const total = timer.tea.steeps[timer.steepIndex];
  const progress = 1 - timer.remaining / total;
  const shownTime = formatTime(Math.ceil(timer.remaining));

  timeText.textContent = shownTime;
  dial.style.setProperty("--progress", `${progress * 100}%`);
  // Чем ближе конец пролива, тем насыщеннее цвет настоя
  dialCup.style.setProperty(
    "--liquor",
    `color-mix(in srgb, ${timer.tea.color} ${15 + progress * 85}%, white)`
  );
  document.title = timer.intervalId ? `${shownTime}, ${timer.tea.name}` : pageTitle;
}

function renderSteeps() {
  const buttons = timer.tea.steeps.map((seconds, index) => {
    const item = createElement("li");
    const button = createElement("button", "steeps__button", `${seconds} с`);

    button.type = "button";
    button.dataset.index = index;
    button.prepend(createElement("small", "", `${index + 1}-й`));
    button.classList.toggle("is-done", timer.doneSteeps.includes(index));
    if (index === timer.steepIndex) button.setAttribute("aria-current", "step");

    item.append(button);
    return item;
  });

  steepsList.replaceChildren(...buttons);
}

function renderTeaInfo() {
  document.querySelector("#timer-temp").textContent = `${timer.tea.temp} °C`;
  document.querySelector("#timer-grams").textContent = `${timer.tea.grams} г на 100 мл`;
  document.querySelector("#timer-notes").textContent = timer.tea.notes.join(", ");
  document.querySelector("#journal-tea").textContent = timer.tea.name;
}

/* ---------- Управление таймером ---------- */

function startTimer() {
  // Браузер разрешает звук только после действия пользователя
  if (!audioContext && window.AudioContext) audioContext = new AudioContext();

  // Запоминаем время окончания: так таймер не отстаёт в фоновой вкладке
  timer.endTime = Date.now() + timer.remaining * 1000;
  timer.intervalId = setInterval(tick, 200);
  startButton.textContent = "Пауза";
  statusText.textContent = `Идёт пролив ${timer.steepIndex + 1} из ${timer.tea.steeps.length}`;
  renderTime();
}

function stopTimer() {
  clearInterval(timer.intervalId);
  timer.intervalId = null;
  startButton.textContent = "Старт";
}

function pauseTimer() {
  timer.remaining = Math.max(0, (timer.endTime - Date.now()) / 1000);
  stopTimer();
  startButton.textContent = "Продолжить";
  statusText.textContent = "Пауза. Если чай ещё в воде, он продолжает завариваться";
  renderTime();
}

function tick() {
  timer.remaining = Math.max(0, (timer.endTime - Date.now()) / 1000);

  if (timer.remaining === 0) {
    finishSteep();
  } else {
    renderTime();
  }
}

function finishSteep() {
  const finished = timer.steepIndex;
  const isLast = finished === timer.tea.steeps.length - 1;

  stopTimer();
  playSound();
  if (!timer.doneSteeps.includes(finished)) timer.doneSteeps.push(finished);

  // Перезапуск анимации: убрать класс, дать браузеру отрисовать, вернуть класс
  dial.classList.remove("is-ready");
  void dial.offsetWidth;
  dial.classList.add("is-ready");

  if (isLast) {
    renderSteeps();
    renderTime();
    startButton.disabled = true;
    statusText.textContent = "Это был последний пролив. Запишите чай в дневник ниже";
  } else {
    selectSteep(finished + 1);
    statusText.textContent = `Пролив ${finished + 1} готов, сливайте. Следующий: ${timer.remaining} с`;
  }
}

function selectSteep(index) {
  stopTimer();
  timer.steepIndex = index;
  timer.remaining = timer.tea.steeps[index];
  startButton.disabled = false;
  statusText.textContent = `Пролив ${index + 1} из ${timer.tea.steeps.length}`;
  renderSteeps();
  renderTime();
}

function selectTea(teaId) {
  timer.tea = findTea(teaId);
  timer.doneSteeps = [];
  renderTeaInfo();
  selectSteep(0);
}

/* Короткий сигнал через Web Audio API, без звукового файла */
function playSound() {
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const volume = audioContext.createGain();
  const now = audioContext.currentTime;

  oscillator.frequency.value = 660;
  volume.gain.setValueAtTime(0.3, now);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
  oscillator.connect(volume).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 1.2);
}

startButton.addEventListener("click", () => {
  if (timer.intervalId) {
    pauseTimer();
  } else {
    startTimer();
  }
});

resetButton.addEventListener("click", () => selectTea(timer.tea.id));
teaSelect.addEventListener("change", () => selectTea(teaSelect.value));

steepsList.addEventListener("click", (event) => {
  const button = event.target.closest(".steeps__button");
  if (!button) return;

  const index = Number(button.dataset.index);
  selectSteep(index);
  // Список перерисован, возвращаем фокус на ту же кнопку
  steepsList.children[index].firstElementChild.focus();
});

/* ---------- Дневник ---------- */

const journalForm = document.querySelector("#journal-form");
const journalList = document.querySelector("#journal-list");
const journalSummary = document.querySelector("#journal-summary");

function renderJournal() {
  const entries = loadList(STORAGE_KEYS.journal);

  if (entries.length === 0) {
    journalSummary.textContent = "Пока пусто. Оцените чай, и запись появится здесь.";
  } else {
    const sum = entries.reduce((total, entry) => total + entry.rating, 0);
    const average = (sum / entries.length).toFixed(1).replace(".", ",");
    const word = plural(entries.length, ["запись", "записи", "записей"]);
    journalSummary.textContent = `${entries.length} ${word}, средняя оценка ${average}`;
  }

  journalList.replaceChildren(
    ...entries.map((entry) =>
      createRecord(
        `${entry.teaName}, ${entry.rating} из 5`,
        `${formatDate(entry.date)}. ${entry.note}`,
        "Удалить",
        () => removeEntry(entry.id)
      )
    )
  );
}

function removeEntry(id) {
  const entries = loadList(STORAGE_KEYS.journal).filter((entry) => entry.id !== id);
  saveList(STORAGE_KEYS.journal, entries);
  renderJournal();
  showToast("Запись удалена");
}

journalForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const { rating, note } = journalForm.elements;
  const noteText = note.value.trim();
  const ratingError = rating.value ? "" : "Поставьте оценку от 1 до 5";
  const noteError = noteText.length >= 3 ? "" : "Напишите хотя бы пару слов о вкусе";

  document.querySelector("#rating-error").textContent = ratingError;
  setFieldError(note, noteError);

  if (ratingError) {
    rating[0].focus();
    return;
  }
  if (noteError) {
    note.focus();
    return;
  }

  const entry = {
    id: Date.now(),
    teaName: timer.tea.name,
    rating: Number(rating.value),
    note: noteText,
    date: toIsoDate(new Date()),
  };

  const isSaved = saveList(STORAGE_KEYS.journal, [entry, ...loadList(STORAGE_KEYS.journal)]);
  if (!isSaved) {
    showToast("Браузер не дал сохранить запись. Проверьте, разрешены ли данные сайтов");
    return;
  }

  journalForm.reset();
  renderJournal();
  showToast("Записано в дневник");
});

/* ---------- Запуск ---------- */

TEAS.forEach((tea) => teaSelect.append(new Option(tea.name, tea.id)));

// Ссылка вида timer.html?tea=sencha сразу выбирает чай
const teaFromUrl = findTea(new URLSearchParams(location.search).get("tea"));
if (teaFromUrl) teaSelect.value = teaFromUrl.id;

selectTea(teaSelect.value);
renderJournal();
