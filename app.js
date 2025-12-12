(function () {
  const storageKey = "welltrack_v1";

  const root = document.getElementById("root");
  const habitsListEl = document.getElementById("habitsList");

  const habitName = document.getElementById("habitName");
  const habitNote = document.getElementById("habitNote");
  const habitTime = document.getElementById("habitTime");
  const habitFreq = document.getElementById("habitFreq");

  const addBtn = document.getElementById("addBtn");
  const summaryText = document.getElementById("summaryText");
  const emptyState = document.getElementById("emptyState");

  const progressCanvas = document.getElementById("progressChart");
  const recentList = document.getElementById("recentList");

  const darkToggle = document.getElementById("darkToggle");

  const markAllBtn = document.getElementById("markAllBtn");
  const undoAllBtn = document.getElementById("undoAllBtn");

  const exportBtn = document.getElementById("exportBtn");
  const importBtn = document.getElementById("importBtn");
  const clearBtn = document.getElementById("clearBtn");
  const downloadReport = document.getElementById("downloadReport");

  const modal = document.getElementById("modal");
  const editName = document.getElementById("editName");
  const editNote = document.getElementById("editNote");
  const editTime = document.getElementById("editTime");
  const editSave = document.getElementById("editSave");
  const editCancel = document.getElementById("editCancel");

  let editingId = null;

  let state = {
    habits: [],
    settings: { theme: "light" }
  };

  const todayKey = () => new Date().toISOString().slice(0, 10);

  function uid() {
    return Date.now().toString(36);
  }

  function load() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) state = JSON.parse(raw);
    } catch {}

    applyTheme();
  }

  function save() {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function addHabit() {
    const name = habitName.value.trim();
    if (!name) return;

    state.habits.unshift({
      id: uid(),
      name,
      note: habitNote.value.trim(),
      time: habitTime.value,
      freq: habitFreq.value,
      completions: []
    });

    habitName.value = "";
    habitNote.value = "";
    habitTime.value = "";

    save();
    render();
  }

  function render() {
    habitsListEl.innerHTML = "";

    if (state.habits.length === 0) {
      emptyState.style.display = "block";
      summaryText.textContent = "0 habits";
      return;
    }

    emptyState.style.display = "none";
    summaryText.textContent = state.habits.length + " habits";

    state.habits.forEach((h) => {
      const done = h.completions.includes(todayKey());

      const el = document.createElement("div");
      el.className = "habit";
      el.innerHTML = `
        <div class="info">
          <h3 class="${done ? "completed" : ""}">${h.name}</h3>
          <div class="meta">${h.note || ""} ${h.time ? "• " + h.time : ""}</div>
        </div>

        <div class="actions">
          <button data-id="${h.id}" data-action="toggle">${done ? "Undo" : "Done"}</button>
          <button data-id="${h.id}" data-action="edit">Edit</button>
          <button data-id="${h.id}" data-action="delete">Delete</button>
        </div>
      `;
      habitsListEl.appendChild(el);
    });

    attachEvents();
    updateChart();
    renderRecent();
  }

  function attachEvents() {
    document.querySelectorAll(".habit button").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        const action = btn.dataset.action;

        if (action === "toggle") toggleComplete(id);
        if (action === "edit") openEdit(id);
        if (action === "delete") deleteHabit(id);
      };
    });
  }

  function toggleComplete(id) {
    const h = state.habits.find((x) => x.id === id);
    if (!h) return;

    const key = todayKey();

    if (h.completions.includes(key))
      h.completions = h.completions.filter((x) => x !== key);
    else h.completions.push(key);

    save();
    render();
  }

  function deleteHabit(id) {
    if (!confirm("Delete this habit?")) return;
    state.habits = state.habits.filter((x) => x.id !== id);
    save();
    render();
  }

  function openEdit(id) {
    const h = state.habits.find((x) => x.id === id);
    if (!h) return;

    editingId = id;
    editName.value = h.name;
    editNote.value = h.note;
    editTime.value = h.time;

    modal.classList.add("show");
  }

  function closeEdit() {
    modal.classList.remove("show");
  }

  editCancel.onclick = closeEdit;

  editSave.onclick = () => {
    const h = state.habits.find((x) => x.id === editingId);
    if (!h) return;

    h.name = editName.value;
    h.note = editNote.value;
    h.time = editTime.value;

    save();
    render();
    closeEdit();
  };

  function updateChart() {
    const ctx = progressCanvas.getContext("2d");
    const w = (progressCanvas.width = progressCanvas.offsetWidth);
    const h = (progressCanvas.height = 200);

    ctx.clearRect(0, 0, w, h);

    const days = [];
    const counts = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);

      const key = d.toISOString().slice(0, 10);
      days.push(key);

      const count = state.habits.filter((h) =>
        h.completions.includes(key)
      ).length;
      counts.push(count);
    }

    const max = Math.max(1, ...counts);
    const barWidth = w / 10;

    counts.forEach((v, i) => {
      const x = 20 + i * (barWidth + 10);
      const barHeight = (v / max) * 150;

      ctx.fillStyle = getComputedStyle(root).getPropertyValue("--accent");
      ctx.fillRect(x, h - barHeight - 20, barWidth, barHeight);

      ctx.fillStyle = "#888";
      ctx.fillText(days[i].slice(5), x, h - 5);
    });
  }

  function renderRecent() {
    recentList.innerHTML = "";

    const items = [];

    state.habits.forEach((h) => {
      h.completions.forEach((d) => {
        items.push({ date: d, name: h.name });
      });
    });

    items.sort((a, b) => b.date.localeCompare(a.date));

    if (items.length === 0) {
      recentList.textContent = "No recent activity.";
      return;
    }

    items.slice(0, 10).forEach((it) => {
      const div = document.createElement("div");
      div.textContent = `${it.date} — ${it.name}`;
      recentList.appendChild(div);
    });
  }

  markAllBtn.onclick = () => {
    const k = todayKey();
    state.habits.forEach((h) => {
      if (!h.completions.includes(k)) h.completions.push(k);
    });
    save();
    render();
  };

  undoAllBtn.onclick = () => {
    const k = todayKey();
    state.habits.forEach((h) => {
      h.completions = h.completions.filter((x) => x !== k);
    });
    save();
    render();
  };

  exportBtn.onclick = () => {
    navigator.clipboard.writeText(JSON.stringify(state, null, 2));
    alert("Copied JSON to clipboard.");
  };

  importBtn.onclick = () => {
    const raw = prompt("Paste exported JSON:");
    if (!raw) return;

    try {
      state = JSON.parse(raw);
      save();
      render();
      alert("Imported.");
    } catch {
      alert("Invalid JSON");
    }
  };

  clearBtn.onclick = () => {
    if (!confirm("Clear all data?")) return;

    state = {
      habits: [],
      settings: state.settings
    };

    save();
    render();
  };

  downloadReport.onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "welltrack-report.json";
    a.click();
  };

  darkToggle.onchange = () => {
    state.settings.theme = darkToggle.checked ? "dark" : "light";
    applyTheme();
    save();
  };

  function applyTheme() {
    root.dataset.theme = state.settings.theme;
    darkToggle.checked = state.settings.theme === "dark";
  }

  window.addEventListener("resize", updateChart);

  load();
  render();
}
)
();









