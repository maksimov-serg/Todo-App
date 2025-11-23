function updateDayAndDate() {
  const now = new Date();

  // День недели
  const day = now.toLocaleDateString("ru-RU", { weekday: "long" });

  // Число + месяц (например: 19 ноября)
  const date = now.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
  });

  document.getElementById("day").textContent = day;
  document.getElementById("date").textContent = date;
}

updateDayAndDate();

const buttons = document.querySelectorAll(".btnGroup button");

buttons.forEach((btn) => {
  btn.addEventListener("click", () => {
    buttons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const penBtn = document.querySelector(".penBtn");
  const formLayout = document.querySelector(".formLayout");
  const noteForm = document.querySelector(".note");
  const noteInfoInput = document.getElementById("noteInfo");
  const noteDateInput = document.getElementById("noteData");
  const messageEl = document.querySelector(".message");
  const container = document.querySelector(".container");
  const searchInput = document.getElementById("search");
  const filterButtons = document.querySelectorAll(".btnGroup button");
  const taskList = document.querySelector(".taskList");

  const todoTitle = document.querySelector(".todo-title");
  const btnGroup = document.querySelector(".btnGroup");

  // Парсим строку в формате "ДД.ММ.ГГГГ"
  function parseRuDate(dateString) {
    const parts = dateString.split(".");
    if (parts.length !== 3) return null;

    const [dayStr, monthStr, yearStr] = parts;
    const day = Number(dayStr);
    const month = Number(monthStr);
    const year = Number(yearStr);

    if (!day || !month || !year) return null;

    const date = new Date(year, month - 1, day);

    // Проверка что JS не "подправил" дату (типа 32.01 -> 01.02)
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  // Формат типа "10 января, 11:30"
  function formatDateTimeRu(date) {
    const months = [
      "января",
      "февраля",
      "марта",
      "апреля",
      "мая",
      "июня",
      "июля",
      "августа",
      "сентября",
      "октября",
      "ноября",
      "декабря",
    ];

    const day = date.getDate();
    const monthName = months[date.getMonth()];
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${day} ${monthName}, ${hours}:${minutes}`;
  }

  // Закрытие формы (общая функция)
  function closeForm() {
    noteInfoInput.value = "";
    noteDateInput.value = "";
    messageEl.textContent = "";
    formLayout.classList.remove("active");
    if (todoTitle) todoTitle.style.display = "none";
    if (btnGroup) btnGroup.style.display = "flex";
  }

  // Закрытие формы при клике по тёмному фону
  formLayout.addEventListener("click", (e) => {
    if (e.target === formLayout) {
      closeForm();
    }
  });

  let currentFilter = "all";
  let tasks = []; // ← массив задач

  // LOCALSTORAGE

  function saveTasks() {
    localStorage.setItem("todoTasks", JSON.stringify(tasks));
  }

  function loadTasks() {
    const stored = localStorage.getItem("todoTasks");
    if (stored) {
      tasks = JSON.parse(stored);
      tasks.forEach((task) => renderTask(task));
    }
  }

  // Создание DOM-элемента

  function renderTask(task) {
    const item = document.createElement("div");
    item.className = "listItem";
    if (task.completed) item.classList.add("completed");
    item.dataset.id = task.id;

    item.innerHTML = `
  <div class="checkboxWrapper">
    <label class="checkboxLabel">
      <input type="checkbox" ${task.completed ? "checked" : ""}/>
      <span class="checkboxVisual"></span>
    </label>
  </div>
  <div class="itemText">
    <p class="dataText">${task.date}</p>
    <p class="noteText">${task.text}</p>
  </div>
`;

    taskList.appendChild(item);

    const checkbox = item.querySelector('input[type="checkbox"]');
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      item.classList.toggle("completed", task.completed);
      saveTasks();
      applyFilters();
    });

    return item;
  }

  // Открытие формы
  penBtn.addEventListener("click", () => {
    formLayout.classList.add("active");
    noteInfoInput.focus();
    if (todoTitle) todoTitle.style.display = "block";
    if (btnGroup) btnGroup.style.display = "none"; // скрываем фильтры
  });

  // Отмена
  document.getElementById("reset").addEventListener("click", (e) => {
    e.preventDefault();
    closeForm();
  });

  // Сабмит
  noteForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const text = noteInfoInput.value.trim();
    let dateStr = noteDateInput.value.trim();

    if (!text) {
      showMessage("Введите описание заметки", true);
      return;
    }

    let dateForTask;

    if (dateStr) {
      const selected = parseRuDate(dateStr);

      if (!selected) {
        showMessage("Введите дату в формате ДД.ММ.ГГГГ", true);
        return;
      }

      const today = new Date();
      selected.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);

      if (selected < today) {
        showMessage("Дата не может быть в прошлом", true);
        return;
      }

      // Добавление текущего времени к выбранной дате
      const now = new Date();
      selected.setHours(now.getHours(), now.getMinutes(), 0, 0);

      // Красиво форматируем для списка задач: "10 января, 11:30"
      dateForTask = formatDateTimeRu(selected);
    } else {
      // Если поле даты пустое — текущая дата и время в нужном формате
      const now = new Date();
      dateForTask = formatDateTimeRu(now);
    }

    const newTask = {
      id: crypto.randomUUID(),
      text,
      date: dateForTask,
      completed: false,
    };

    tasks.push(newTask);
    saveTasks();

    renderTask(newTask);

    noteInfoInput.value = "";
    noteDateInput.value = "";
    showMessage("Заметка создана");

    setTimeout(() => {
      messageEl.textContent = "";
      closeForm();
    }, 1000);

    applyFilters();
  });

  // Сообщения
  function showMessage(text, error = false) {
    messageEl.textContent = text;
    messageEl.style.color = error ? "red" : "green";
  }

  // Поиск
  searchInput.addEventListener("input", applyFilters);

  // Фильтры
  filterButtons.forEach((btn, index) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      currentFilter =
        index === 0 ? "all" : index === 1 ? "active" : "completed";

      applyFilters();
    });
  });

  //  Применить фильтры и поиск
  function applyFilters() {
    const items = document.querySelectorAll(".listItem");
    const searchVal = searchInput.value.toLowerCase();

    items.forEach((item) => {
      const text = item.querySelector(".noteText").textContent.toLowerCase();
      const completed = item.classList.contains("completed");

      const matchesSearch = text.includes(searchVal);
      let matchesFilter =
        currentFilter === "all" ||
        (currentFilter === "active" && !completed) ||
        (currentFilter === "completed" && completed);

      item.style.display = matchesSearch && matchesFilter ? "" : "none";
    });
  }

  loadTasks();
  applyFilters();
});
