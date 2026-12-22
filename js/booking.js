/* booking.js: форма записи на дегустацию и список своих записей. */

const bookingForm = document.querySelector("#booking-form");
const fields = bookingForm.elements;
const bookingsList = document.querySelector("#bookings-list");
const bookingsEmpty = document.querySelector("#bookings-empty");
const MAX_DAYS_AHEAD = 60;

/* ---------- Границы календаря ---------- */

/* Дата через days дней от сегодняшней */
function getDateAfter(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

fields.date.min = getDateAfter(1);
fields.date.max = getDateAfter(MAX_DAYS_AHEAD);

/* ---------- Проверка полей ----------
   Каждая функция получает значение и возвращает
   текст ошибки или пустую строку, если всё верно. */

const VALIDATORS = {
  name(value) {
    if (value === "") return "Напишите, как к вам обращаться";
    if (value.length < 2) return "Имя слишком короткое";
    if (!/^[\p{L}\s'-]+$/u.test(value)) return "В имени могут быть только буквы, пробел и дефис";
    return "";
  },

  email(value) {
    if (value === "") return "Укажите почту";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return "Почта должна быть вида name@example.com";
    return "";
  },

  phone(value) {
    const digits = value.replace(/\D/g, "");
    if (value === "") return "Укажите телефон";
    if (!/^\+?[\d\s()-]+$/.test(value)) return "В номере могут быть только цифры, пробелы, скобки и дефисы";
    if (digits.length < 10 || digits.length > 15) return "В номере должно быть от 10 до 15 цифр";
    return "";
  },

  date(value) {
    if (value === "") return "Выберите дату";
    // Даты вида ГГГГ-ММ-ДД можно сравнивать как строки
    if (value < fields.date.min) return "Записаться можно начиная с завтрашнего дня";
    if (value > fields.date.max) return `Записаться можно не дальше чем на ${MAX_DAYS_AHEAD} дней вперёд`;
    if (new Date(`${value}T00:00`).getDay() === 1) return "По понедельникам клуб закрыт, выберите другой день";
    return "";
  },

  guests(value) {
    const number = Number(value);
    if (value === "") return "Укажите число гостей";
    if (!Number.isInteger(number) || number < 1 || number > 6) return "За столом помещается от 1 до 6 гостей";
    return "";
  },
};

function validateField(name) {
  const input = fields[name];
  const message = VALIDATORS[name](input.value.trim());
  setFieldError(input, message);
  return message === "";
}

function validateConsent() {
  const isChecked = fields.consent.checked;
  setFieldError(fields.consent, isChecked ? "" : "Без согласия записать не получится");
  return isChecked;
}

/* Проверяет всю форму и возвращает имена полей с ошибками */
function getInvalidFields() {
  const invalid = Object.keys(VALIDATORS).filter((name) => !validateField(name));
  if (!validateConsent()) invalid.push("consent");
  return invalid;
}

/* ---------- Сводка рядом с формой ---------- */

function updateSummary() {
  const guests = Number(fields.guests.value);
  const hasGuests = VALIDATORS.guests(fields.guests.value) === "";
  const hasDate = VALIDATORS.date(fields.date.value) === "";

  document.querySelector("#summary-program").textContent = PROGRAMS[fields.program.value];
  document.querySelector("#summary-date").textContent = hasDate ? formatDate(fields.date.value) : "не выбрана";
  document.querySelector("#summary-time").textContent = fields.time.value;
  document.querySelector("#summary-guests").textContent = hasGuests
    ? `${guests} ${plural(guests, ["гость", "гостя", "гостей"])}`
    : "не указаны";
}

function updateCommentCounter() {
  const { value, maxLength } = fields.comment;
  document.querySelector("#comment-counter").textContent = `${value.length} из ${maxLength}`;
}

/* ---------- Список записей ---------- */

function renderBookings() {
  const bookings = loadList(STORAGE_KEYS.bookings).sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

  bookingsEmpty.hidden = bookings.length > 0;
  bookingsList.replaceChildren(
    ...bookings.map((booking) => {
      const guestsWord = plural(booking.guests, ["гость", "гостя", "гостей"]);
      return createRecord(
        `${formatDate(booking.date)}, ${booking.time}`,
        `${PROGRAMS[booking.program]}, ${booking.guests} ${guestsWord}`,
        "Отменить",
        () => cancelBooking(booking.id)
      );
    })
  );
}

function cancelBooking(id) {
  const bookings = loadList(STORAGE_KEYS.bookings).filter((booking) => booking.id !== id);
  saveList(STORAGE_KEYS.bookings, bookings);
  renderBookings();
  showToast("Запись отменена");
}

/* ---------- События ---------- */

Object.keys(VALIDATORS).forEach((name) => {
  // change срабатывает, когда пользователь закончил ввод и ушёл из поля
  fields[name].addEventListener("change", () => validateField(name));
  // Если ошибка уже показана, проверяем при каждом нажатии клавиши
  fields[name].addEventListener("input", () => {
    if (fields[name].hasAttribute("aria-invalid")) validateField(name);
  });
});

fields.consent.addEventListener("change", validateConsent);
fields.comment.addEventListener("input", updateCommentCounter);
bookingForm.addEventListener("input", updateSummary);

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const invalidFields = getInvalidFields();
  if (invalidFields.length > 0) {
    fields[invalidFields[0]].focus();
    return;
  }

  const bookings = loadList(STORAGE_KEYS.bookings);
  const isTaken = bookings.some(
    (booking) => booking.date === fields.date.value && booking.time === fields.time.value
  );
  if (isTaken) {
    setFieldError(fields.date, "Вы уже записаны на этот день и время");
    fields.date.focus();
    return;
  }

  const booking = {
    id: Date.now(),
    name: fields.name.value.trim(),
    email: fields.email.value.trim(),
    phone: fields.phone.value.trim(),
    program: fields.program.value,
    date: fields.date.value,
    time: fields.time.value,
    guests: Number(fields.guests.value),
    comment: fields.comment.value.trim(),
  };

  if (!saveList(STORAGE_KEYS.bookings, [...bookings, booking])) {
    showToast("Браузер не дал сохранить запись. Проверьте, разрешены ли данные сайтов");
    return;
  }

  bookingForm.reset();
  updateSummary();
  updateCommentCounter();
  renderBookings();
  document.querySelector("#bookings-title").scrollIntoView({ block: "center" });
  showToast(`${booking.name}, вы записаны на ${formatDate(booking.date)}, ${booking.time}`);
});

/* ---------- Запуск ---------- */

Object.entries(PROGRAMS).forEach(([id, title]) => {
  fields.program.append(new Option(title, id));
});

// Ссылка вида booking.html?program=puer сразу выбирает программу
const programFromUrl = new URLSearchParams(location.search).get("program");
if (Object.hasOwn(PROGRAMS, programFromUrl)) {
  fields.program.value = programFromUrl;
}

updateSummary();
updateCommentCounter();
renderBookings();
