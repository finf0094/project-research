const form = document.querySelector("#registration-form");
const fields = form.elements;
const playersBlock = document.querySelector("#players-fields");
const addPlayerButton = document.querySelector("#add-player");
const applicationsList = document.querySelector("#applications");
const formMessage = document.querySelector("#form-message");

const MIN_PLAYERS = 5;
const MAX_PLAYERS = 10;

// Поля игроков

function addPlayerField() {
  const row = document.createElement("div");
  row.className = "player-row";
  row.innerHTML = `
    <input type="text" name="player" maxlength="40">
    <button type="button" class="remove-player">Убрать</button>`;
  playersBlock.append(row);
  updatePlayerFields();
  return row;
}

function updatePlayerFields() {
  const rows = playersBlock.children;

  for (let i = 0; i < rows.length; i++) {
    const input = rows[i].querySelector("input");
    const button = rows[i].querySelector("button");
    input.placeholder = "Игрок " + (i + 1);
    input.setAttribute("aria-label", "Фамилия игрока " + (i + 1));
    button.setAttribute("aria-label", "Убрать игрока " + (i + 1));
    button.hidden = rows.length <= MIN_PLAYERS;
  }

  addPlayerButton.hidden = rows.length >= MAX_PLAYERS;
}

function resetPlayerFields() {
  playersBlock.innerHTML = "";
  for (let i = 0; i < MIN_PLAYERS; i++) {
    addPlayerField();
  }
}

addPlayerButton.addEventListener("click", () => {
  addPlayerField().querySelector("input").focus();
});

playersBlock.addEventListener("click", (event) => {
  if (event.target.className === "remove-player") {
    event.target.parentElement.remove();
    updatePlayerFields();
    addPlayerButton.focus();
  }
});

// Эмблема меняется вместе с цветами в форме

function getEmblemFromForm() {
  return {
    color: fields.color.value,
    color2: fields.color2.value,
    pattern: fields.pattern.value,
  };
}

function showPreview() {
  document.querySelector("#preview").innerHTML = getEmblem(getEmblemFromForm());
  document.querySelector("#preview-name").textContent = fields.teamName.value.trim() || "Ваша команда";
}

// Проверка полей. Каждая функция возвращает текст ошибки или пустую строку.

function checkTeamName() {
  const value = fields.teamName.value.trim();
  if (value.length < 3) {
    return "Название должно быть не короче 3 символов";
  }
  if (teams.some((team) => team.name.toLowerCase() === value.toLowerCase())) {
    return "Такая команда уже играет в лиге";
  }
  return "";
}

function checkCaptain() {
  const value = fields.captain.value.trim();
  if (value === "") {
    return "Укажите капитана";
  }
  if (/\d/.test(value)) {
    return "В имени не должно быть цифр";
  }
  return "";
}

function checkPhone() {
  const value = fields.phone.value.trim();
  const digits = value.replace(/\D/g, "");
  if (value === "") {
    return "Укажите телефон";
  }
  if (/[^\d\s()+-]/.test(value) || digits.length < 10 || digits.length > 15) {
    return "Проверьте номер, например +7 700 123 45 67";
  }
  return "";
}

function checkEmail() {
  const value = fields.email.value.trim();
  if (value === "") {
    return "Укажите почту";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "Почта введена с ошибкой";
  }
  return "";
}

function getPlayers() {
  const inputs = playersBlock.querySelectorAll("input");
  const names = [];
  for (const input of inputs) {
    if (input.value.trim() !== "") {
      names.push(input.value.trim());
    }
  }
  return names;
}

function checkPlayers() {
  const players = getPlayers();
  if (players.length < MIN_PLAYERS) {
    return "Нужно минимум " + MIN_PLAYERS + " игроков, сейчас " + players.length;
  }
  return "";
}

function checkRules() {
  return fields.rules.checked ? "" : "Нужно согласиться с правилами";
}

const checks = {
  teamName: checkTeamName,
  captain: checkCaptain,
  phone: checkPhone,
  email: checkEmail,
  players: checkPlayers,
  rules: checkRules,
};

function showError(name) {
  const error = checks[name]();
  document.querySelector("#" + name + "-error").textContent = error;

  if (fields[name]) {
    fields[name].classList.toggle("invalid", error !== "");
    fields[name].setAttribute("aria-invalid", error !== "");
  }
  return error === "";
}

// Поле проверяется, когда из него вышли
for (const name of ["teamName", "captain", "phone", "email", "rules"]) {
  fields[name].addEventListener("change", () => showError(name));
}

// Отправленные заявки

function showApplications() {
  const applications = load("applications", []);
  applicationsList.innerHTML = "";
  document.querySelector("#no-applications").hidden = applications.length > 0;

  for (const application of applications) {
    const item = document.createElement("li");
    item.innerHTML = `
      ${getEmblem(application.emblem)}
      <div>
        <b></b>
        <p></p>
      </div>
      <button type="button">Отозвать</button>`;
    // Текст от пользователя вставляем через textContent, чтобы он не сработал как HTML
    item.querySelector("b").textContent = application.name;
    item.querySelector("p").textContent =
      "Капитан: " + application.captain + ". Состав: " + application.players.join(", ");
    item.querySelector("button").addEventListener("click", () => removeApplication(application.id));
    applicationsList.append(item);
  }
}

function removeApplication(id) {
  const applications = load("applications", []);
  save("applications", applications.filter((application) => application.id !== id));
  showApplications();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";
  let firstWrong = null;

  for (const name in checks) {
    if (!showError(name) && firstWrong === null) {
      firstWrong = name;
    }
  }

  if (firstWrong === "players") {
    const inputs = [...playersBlock.querySelectorAll("input")];
    inputs.find((input) => input.value.trim() === "").focus();
    return;
  }
  if (firstWrong !== null) {
    fields[firstWrong].focus();
    return;
  }

  const applications = load("applications", []);
  applications.push({
    id: Date.now(),
    name: fields.teamName.value.trim(),
    captain: fields.captain.value.trim(),
    phone: fields.phone.value.trim(),
    email: fields.email.value.trim(),
    level: fields.level.value,
    comment: fields.comment.value.trim(),
    players: getPlayers(),
    emblem: getEmblemFromForm(),
  });
  save("applications", applications);

  form.reset();
  resetPlayerFields();
  showPreview();
  showApplications();
  formMessage.textContent = "Заявка сохранена. Она появилась в списке заявок.";
});

form.addEventListener("input", showPreview);

resetPlayerFields();
showPreview();
showApplications();
