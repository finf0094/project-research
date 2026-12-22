/* storage.js: работа с LocalStorage.
   LocalStorage хранит только строки, поэтому массивы и объекты
   превращаем в JSON при записи и обратно при чтении. */

const STORAGE_KEYS = {
  favorites: "proliv-favorites",
  journal: "proliv-journal",
  bookings: "proliv-bookings",
};

function loadList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? list : [];
  } catch (error) {
    // Данные повреждены или хранилище запрещено в браузере
    return [];
  }
}

/* Возвращает true, если сохранить получилось */
function saveList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    return true;
  } catch (error) {
    return false;
  }
}

function isFavorite(teaId) {
  return loadList(STORAGE_KEYS.favorites).includes(teaId);
}

/* Добавляет чай в избранное или убирает его. Возвращает новое состояние. */
function toggleFavorite(teaId) {
  const favorites = loadList(STORAGE_KEYS.favorites);
  const wasFavorite = favorites.includes(teaId);
  const updated = wasFavorite
    ? favorites.filter((id) => id !== teaId)
    : [...favorites, teaId];

  saveList(STORAGE_KEYS.favorites, updated);
  return !wasFavorite;
}
