/* home.js: главная страница. Чашка с ползунком, слайдер, вкладки. */

/* ---------- 1. Чашка: цвет настоя зависит от времени ---------- */

// Опорные точки: на какой секунде какой цвет
const COLOR_STOPS = [
  { seconds: 5, color: [244, 226, 172] },
  { seconds: 20, color: [217, 142, 50] },
  { seconds: 45, color: [166, 63, 20] },
  { seconds: 90, color: [72, 22, 10] },
];

const TASTE_STAGES = [
  { max: 9, title: "Слабо.", text: "Вода окрасилась, но вкус ещё остался в листе." },
  { max: 25, title: "В самый раз.", text: "Мёд, чернослив и немного какао." },
  { max: 50, title: "Крепко.", text: "Какао стало горьким шоколадом, язык слегка вяжет." },
  { max: 90, title: "Перестоял.", text: "Горечь закрыла всё остальное. Следующий пролив сделайте короче." },
];

/* Находит две соседние точки и смешивает их цвета */
function getLiquorColor(seconds) {
  for (let i = 1; i < COLOR_STOPS.length; i++) {
    const start = COLOR_STOPS[i - 1];
    const end = COLOR_STOPS[i];

    if (seconds <= end.seconds) {
      const share = (seconds - start.seconds) / (end.seconds - start.seconds);
      const mixed = start.color.map((channel, index) =>
        Math.round(channel + (end.color[index] - channel) * share)
      );
      return `rgb(${mixed.join(", ")})`;
    }
  }
}

const steepRange = document.querySelector("#steep-range");
const steepValue = document.querySelector("#steep-value");
const steepResult = document.querySelector("#steep-result");
const heroCup = document.querySelector("#hero-cup");

function updateHeroCup() {
  const seconds = Number(steepRange.value);
  const stage = TASTE_STAGES.find((item) => seconds <= item.max);

  heroCup.style.setProperty("--liquor", getLiquorColor(seconds));
  steepValue.textContent = `${seconds} с`;
  steepRange.setAttribute("aria-valuetext", `${seconds} секунд`);
  steepResult.replaceChildren(createElement("strong", "", stage.title), ` ${stage.text}`);
}

steepRange.addEventListener("input", updateHeroCup);
updateHeroCup();

/* ---------- 2. Слайдер ---------- */

const slider = document.querySelector(".slider");
const sliderTrack = document.querySelector(".slider__track");
const sliderDots = document.querySelector(".slider__dots");
const slideTemplate = document.querySelector("#slide-template");
let currentSlide = 0;

FEATURED.forEach((item, index) => {
  const tea = findTea(item.teaId);
  const slide = slideTemplate.content.cloneNode(true);

  slide.querySelector(".cup").style.setProperty("--liquor", tea.color);
  slide.querySelector("h3").textContent = tea.name;
  slide.querySelector(".slide__reason").textContent = item.reason;
  slide.querySelector(".notes").textContent = `Во вкусе: ${tea.notes.join(", ")}`;
  slide.querySelector("a").href = `pages/timer.html?tea=${tea.id}`;
  sliderTrack.append(slide);

  const dot = createElement("button", "slider__dot");
  dot.type = "button";
  dot.setAttribute("aria-label", `Слайд ${index + 1}: ${tea.name}`);
  dot.addEventListener("click", () => showSlide(index));
  sliderDots.append(dot);
});

function showSlide(index) {
  // Остаток от деления замыкает слайды в круг
  currentSlide = (index + FEATURED.length) % FEATURED.length;
  sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`;

  [...sliderTrack.children].forEach((slide, i) => {
    // inert убирает скрытые слайды из навигации по Tab
    slide.inert = i !== currentSlide;
  });
  [...sliderDots.children].forEach((dot, i) => {
    dot.setAttribute("aria-current", String(i === currentSlide));
  });
}

document.querySelector("#slider-prev").addEventListener("click", () => showSlide(currentSlide - 1));
document.querySelector("#slider-next").addEventListener("click", () => showSlide(currentSlide + 1));

slider.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showSlide(currentSlide - 1);
  if (event.key === "ArrowRight") showSlide(currentSlide + 1);
});

// Перелистывание пальцем на телефоне
let touchStartX = 0;
let touchStartY = 0;

sliderTrack.addEventListener("touchstart", (event) => {
  touchStartX = event.touches[0].clientX;
  touchStartY = event.touches[0].clientY;
}, { passive: true });

sliderTrack.addEventListener("touchend", (event) => {
  const shiftX = event.changedTouches[0].clientX - touchStartX;
  const shiftY = event.changedTouches[0].clientY - touchStartY;

  // Короткое касание и вертикальную прокрутку пропускаем
  if (Math.abs(shiftX) < 50 || Math.abs(shiftX) < Math.abs(shiftY)) return;
  showSlide(currentSlide + (shiftX < 0 ? 1 : -1));
});

showSlide(0);

/* ---------- 3. Вкладки ---------- */

const tabs = [...document.querySelectorAll(".tabs__tab")];

function selectTab(selectedTab) {
  tabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));

    tab.setAttribute("aria-selected", String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    panel.hidden = !isSelected;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));

  // Стрелки переключают вкладки с клавиатуры
  tab.addEventListener("keydown", (event) => {
    let step = 0;
    if (event.key === "ArrowRight") step = 1;
    if (event.key === "ArrowLeft") step = -1;
    if (step === 0) return;

    const nextTab = tabs[(index + step + tabs.length) % tabs.length];
    selectTab(nextTab);
    nextTab.focus();
  });
});
