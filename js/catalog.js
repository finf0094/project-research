/* catalog.js: фильтры, поиск, сортировка и окно с подробностями. */

const filtersForm = document.querySelector("#filters");
const teaGrid = document.querySelector("#tea-grid");
const teaCount = document.querySelector("#tea-count");
const emptyMessage = document.querySelector("#tea-empty");
const cardTemplate = document.querySelector("#tea-card-template");
const teaModal = document.querySelector("#tea-modal");
const modalFavorite = teaModal.querySelector(".favorite");
let openedTeaId = null;

/* Сравнение двух чаёв для каждого варианта сортировки */
const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name, "ru"),
  temp: (a, b) => a.temp - b.temp,
  steeps: (a, b) => b.steeps.length - a.steeps.length,
};

/* ---------- Фильтрация ---------- */

/* Собирает значения формы в один объект */
function readFilters() {
  const data = new FormData(filtersForm);
  return {
    type: data.get("type"),
    query: data.get("query").trim().toLowerCase(),
    sort: data.get("sort"),
    onlyFavorites: data.has("favorites"),
  };
}

function getVisibleTeas(filters) {
  const favorites = loadList(STORAGE_KEYS.favorites);

  return TEAS.filter((tea) => {
    const searchText = [tea.name, tea.origin, ...tea.notes].join(" ").toLowerCase();
    const matchesType = filters.type === "all" || tea.type === filters.type;
    const matchesQuery = searchText.includes(filters.query);
    const matchesFavorites = !filters.onlyFavorites || favorites.includes(tea.id);

    return matchesType && matchesQuery && matchesFavorites;
  }).sort(SORTERS[filters.sort]);
}

/* ---------- Отрисовка ---------- */

function updateFavoriteButton(button, tea) {
  const pressed = isFavorite(tea.id);
  button.setAttribute("aria-pressed", String(pressed));
  button.setAttribute("aria-label", `${tea.name}: в избранном`);
}

function createTeaCard(tea) {
  const card = cardTemplate.content.cloneNode(true);

  card.querySelector(".tea-card").dataset.id = tea.id;
  card.querySelector(".cup").style.setProperty("--liquor", tea.color);
  card.querySelector(".tea-card__open").textContent = tea.name;
  card.querySelector(".tea-card__meta").textContent =
    `${TEA_TYPES[tea.type]}, ${tea.temp} °C, ` +
    `${tea.steeps.length} ${plural(tea.steeps.length, ["пролив", "пролива", "проливов"])}`;
  card.querySelector(".notes").textContent = tea.notes.join(", ");
  updateFavoriteButton(card.querySelector(".favorite"), tea);

  return card;
}

function renderCatalog() {
  const teas = getVisibleTeas(readFilters());

  teaGrid.replaceChildren(...teas.map(createTeaCard));
  teaCount.textContent = `${teas.length} ${plural(teas.length, ["чай", "чая", "чаёв"])}`;
  emptyMessage.hidden = teas.length > 0;
}

function changeFavorite(teaId) {
  const tea = findTea(teaId);
  const added = toggleFavorite(teaId);
  showToast(added ? `${tea.name} в избранном` : `${tea.name} убран из избранного`);
}

/* ---------- Модальное окно ---------- */

function openTeaModal(teaId) {
  const tea = findTea(teaId);
  openedTeaId = teaId;

  teaModal.querySelector(".cup").style.setProperty("--liquor", tea.color);
  teaModal.querySelector("h2").textContent = tea.name;
  teaModal.querySelector("#modal-description").textContent = tea.description;
  teaModal.querySelector("#modal-type").textContent = TEA_TYPES[tea.type];
  teaModal.querySelector("#modal-origin").textContent = tea.origin;
  teaModal.querySelector("#modal-temp").textContent = `${tea.temp} °C`;
  teaModal.querySelector("#modal-grams").textContent = `${tea.grams} г на 100 мл`;
  teaModal.querySelector("#modal-steeps").textContent = `${tea.steeps.join(", ")} с`;
  teaModal.querySelector("#modal-notes").textContent = tea.notes.join(", ");
  teaModal.querySelector("#modal-timer").href = `timer.html?tea=${tea.id}`;
  updateFavoriteButton(modalFavorite, tea);

  teaModal.showModal();
}

/* ---------- События ---------- */

filtersForm.addEventListener("input", renderCatalog);
filtersForm.addEventListener("submit", (event) => event.preventDefault());

document.querySelector("#filters-reset").addEventListener("click", () => {
  filtersForm.reset();
  renderCatalog();
  filtersForm.querySelector("input:checked").focus();
});

// Делегирование: один обработчик на сетку вместо обработчика на каждой карточке
teaGrid.addEventListener("click", (event) => {
  const card = event.target.closest(".tea-card");
  if (!card) return;

  const favoriteButton = event.target.closest(".favorite");

  if (favoriteButton) {
    changeFavorite(card.dataset.id);
    updateFavoriteButton(favoriteButton, findTea(card.dataset.id));
    // Если включено «Только избранное», карточка должна исчезнуть
    if (readFilters().onlyFavorites) {
      renderCatalog();
      filtersForm.elements.favorites.focus();
    }
  } else if (event.target.closest(".tea-card__open")) {
    openTeaModal(card.dataset.id);
  }
});

modalFavorite.addEventListener("click", () => {
  changeFavorite(openedTeaId);
  updateFavoriteButton(modalFavorite, findTea(openedTeaId));

  // Обновляем и карточку под окном, не перерисовывая весь список
  const card = teaGrid.querySelector(`[data-id="${openedTeaId}"]`);
  updateFavoriteButton(card.querySelector(".favorite"), findTea(openedTeaId));
});

teaModal.querySelector(".modal__close").addEventListener("click", () => teaModal.close());

// Клик по самому dialog, а не по его содержимому, это клик по фону
teaModal.addEventListener("click", (event) => {
  if (event.target === teaModal) teaModal.close();
});

teaModal.addEventListener("close", () => {
  if (readFilters().onlyFavorites) renderCatalog();
});

/* ---------- Запуск ---------- */

// Ссылка из меню вида catalog.html?type=green сразу включает фильтр
const typeFromUrl = new URLSearchParams(location.search).get("type");
if (Object.hasOwn(TEA_TYPES, typeFromUrl)) {
  filtersForm.elements.type.value = typeFromUrl;
}

renderCatalog();
