/* ui.js: общие функции и поведение шапки. Подключён на всех страницах. */

/* ---------- Вспомогательные функции ---------- */

/* Создаёт элемент. Текст вставляется через textContent,
   поэтому введённые пользователем теги не выполнятся как HTML. */
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/* Выбирает форму слова: plural(3, ["чай", "чая", "чаёв"]) → "чая" */
function plural(number, forms) {
  const lastTwo = number % 100;
  const last = number % 10;

  if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
  if (last === 1) return forms[0];
  if (last >= 2 && last <= 4) return forms[1];
  return forms[2];
}

/* "2026-03-05" → "5 марта, чт" */
function formatDate(isoDate) {
  const date = new Date(`${isoDate}T00:00`);
  const day = date.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  const weekday = date.toLocaleDateString("ru-RU", { weekday: "short" });
  return `${day}, ${weekday}`;
}

/* Дата в формате поля <input type="date"> по местному времени */
function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/* Показывает ошибку под полем или убирает её, если message пустой */
function setFieldError(input, message) {
  const errorElement = document.getElementById(`${input.name}-error`);
  errorElement.textContent = message;

  if (message) {
    input.setAttribute("aria-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
  }
}

/* Строка сохранённой записи с кнопкой удаления */
function createRecord(title, text, buttonText, onRemove) {
  const item = createElement("li", "record");
  const content = createElement("div");
  const button = createElement("button", "link-button", buttonText);

  button.type = "button";
  button.setAttribute("aria-label", `${buttonText}: ${title}`);
  button.addEventListener("click", onRemove);

  content.append(createElement("p", "record__title", title), createElement("p", "record__text", text));
  item.append(content, button);
  return item;
}

/* ---------- Всплывающее сообщение ---------- */

let toastTimeoutId = null;

function showToast(message) {
  let toast = document.querySelector(".toast");

  if (!toast) {
    toast = createElement("div", "toast");
    toast.setAttribute("role", "status");
  }

  // Открытый dialog лежит выше всей страницы, поэтому сообщение кладём внутрь него
  const parent = document.querySelector("dialog[open]") || document.body;
  if (toast.parentElement !== parent) parent.append(toast);

  toast.textContent = message;
  // Чтение offsetWidth заставляет браузер отрисовать элемент до начала перехода
  void toast.offsetWidth;
  toast.classList.add("is-visible");

  clearTimeout(toastTimeoutId);
  toastTimeoutId = setTimeout(() => toast.classList.remove("is-visible"), 3000);
}

/* ---------- Бургер-меню и выпадающий список ---------- */

const burger = document.querySelector(".burger");
const nav = document.querySelector(".nav");
const dropdown = document.querySelector(".dropdown");
const dropdownToggle = document.querySelector(".dropdown__toggle");
const dropdownMenu = document.querySelector(".dropdown__menu");

function setMenuOpen(isOpen) {
  nav.classList.toggle("is-open", isOpen);
  burger.setAttribute("aria-expanded", String(isOpen));
  burger.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
}

function setDropdownOpen(isOpen) {
  dropdownMenu.classList.toggle("is-open", isOpen);
  dropdownToggle.setAttribute("aria-expanded", String(isOpen));
}

burger.addEventListener("click", () => {
  setMenuOpen(!nav.classList.contains("is-open"));
});

dropdownToggle.addEventListener("click", () => {
  setDropdownOpen(!dropdownMenu.classList.contains("is-open"));
});

// Клик мимо меню закрывает список
document.addEventListener("click", (event) => {
  if (!dropdown.contains(event.target)) setDropdownOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  if (dropdownMenu.classList.contains("is-open")) {
    setDropdownOpen(false);
    dropdownToggle.focus();
  } else if (nav.classList.contains("is-open")) {
    setMenuOpen(false);
    burger.focus();
  }
});
