(() => {
  const STORAGE_KEY = "floaty_notes_v1";
  const FLOAT_PREF_KEY = "floaty_notes_antigravity_v1";

  const board = document.getElementById("board");
  const emptyHint = document.getElementById("empty-hint");
  const noteCountEl = document.getElementById("note-count");
  const addNoteBtn = document.getElementById("add-note-btn");
  const clearAllBtn = document.getElementById("clear-all-btn");
  const toggleFloatBtn = document.getElementById("toggle-float-btn");
  const dockColorDots = document.querySelectorAll(".color-dot");

  const COLORS = [
    { name: "white", hex: "#ffffff" },
    { name: "sky", hex: "#e0f2fe" },
    { name: "mint", hex: "#dcfce7" },
    { name: "lemon", hex: "#fef9c3" },
    { name: "rose", hex: "#ffe4e6" },
    { name: "lavender", hex: "#f3e8ff" },
  ];

  let selectedColor = "white";
  let topZ = 10;
  let notes = [];
  let floatEnabled = localStorage.getItem(FLOAT_PREF_KEY) !== "false";

  // ==========================================
  // 1. Antigravity Interactive Dot-Grid Canvas
  // ==========================================
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  let dots = [];
  const mouse = { x: -9999, y: -9999 };
  const SPACING = 38;
  const INFLUENCE_RADIUS = 140;

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    dots = [];
    const cols = Math.ceil(window.innerWidth / SPACING) + 1;
    const rows = Math.ceil(window.innerHeight / SPACING) + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = c * SPACING;
        const by = r * SPACING;
        dots.push({
          bx,
          by,
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  function animateCanvas(time) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    const t = time * 0.001;
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      const ambientY = floatEnabled ? Math.sin(t * 0.9 + d.phase) * 1.6 : 0;
      const targetBaseX = d.bx;
      const targetBaseY = d.by + ambientY;

      const dx = d.x - mouse.x;
      const dy = d.y - mouse.y;
      const dist = Math.hypot(dx, dy);

      if (dist < INFLUENCE_RADIUS && dist > 0.01) {
        const force = (1 - dist / INFLUENCE_RADIUS) * 16;
        d.vx += (dx / dist) * force * 0.14;
        d.vy += (dy / dist) * force * 0.14;
      }

      // Spring back to base position
      d.vx += (targetBaseX - d.x) * 0.08;
      d.vy += (targetBaseY - d.y) * 0.08;
      d.vx *= 0.78;
      d.vy *= 0.78;

      d.x += d.vx;
      d.y += d.vy;

      const proximity = dist < INFLUENCE_RADIUS ? 1 - dist / INFLUENCE_RADIUS : 0;
      const radius = 1.15 + proximity * 1.1;
      const alpha = 0.22 + proximity * 0.28;

      ctx.fillStyle = `rgba(148, 163, 184, ${alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(animateCanvas);
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener("pointerleave", () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  resizeCanvas();
  requestAnimationFrame(animateCanvas);

  // ==========================================
  // 2. Sticky Notes State & Persistence
  // ==========================================
  function loadNotes() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        notes = JSON.parse(saved);
        return;
      }
    } catch {
      // Ignore storage errors
    }

    // Default starter notes on first visit
    const cx = Math.max(40, window.innerWidth / 2 - 390);
    const cy = Math.max(95, window.innerHeight / 2 - 130);
    notes = [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 1),
        text: "ยินดีต้อนรับสู่ Floaty Notes ✨\n\nพื้นที่แปะโน้ตมินิมอลที่ไร้แรงโน้มถ่วง พิมพ์ข้อความลงในนี้ได้เลย",
        x: cx,
        y: cy,
        color: "white",
        tilt: -1.2,
        z: 1,
      },
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 2),
        text: "ทริคเล็กๆ:\n• ดับเบิลคลิกที่ว่างเพื่อแปะโน้ต\n• ลากจัดวางได้อิสระ\n• ข้อมูลบันทึกอัตโนมัติ",
        x: cx + 275,
        y: cy + 28,
        color: "sky",
        tilt: 1.4,
        z: 2,
      },
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 3),
        text: "ไอเดียวันนี้ 💡\n\nลองเปลี่ยนสีโน้ตหรือปิดโหมด Antigravity ได้ที่มุมขวาบน",
        x: cx + 550,
        y: cy - 12,
        color: "mint",
        tilt: -0.8,
        z: 3,
      },
    ];
    saveNotes();
  }

  function saveNotes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage errors
    }
    updateUI();
  }

  function updateUI() {
    const count = notes.length;
    noteCountEl.textContent = `${count} โน้ต`;
    emptyHint.classList.toggle("visible", count === 0);
  }

  function applyFloatState() {
    board.classList.toggle("float-enabled", floatEnabled);
    toggleFloatBtn.setAttribute("aria-pressed", String(floatEnabled));
    localStorage.setItem(FLOAT_PREF_KEY, String(floatEnabled));
  }

  // ==========================================
  // 3. Note Creation & DOM Rendering
  // ==========================================
  function createNoteElement(note, isNew = false) {
    const el = document.createElement("article");
    el.className = "sticky-note" + (isNew ? " spawning" : "");
    el.dataset.id = note.id;
    el.dataset.color = note.color || "white";

    const floatDuration = (5.2 + Math.random() * 2.4).toFixed(2) + "s";
    const floatDelay = (-Math.random() * 5).toFixed(2) + "s";

    el.style.left = `${note.x}px`;
    el.style.top = `${note.y}px`;
    el.style.zIndex = String(note.z || ++topZ);
    el.style.setProperty("--tilt", `${note.tilt || 0}deg`);
    el.style.setProperty("--float-duration", floatDuration);
    el.style.setProperty("--float-delay", floatDelay);

    if (isNew) {
      el.addEventListener(
        "animationend",
        () => el.classList.remove("spawning"),
        { once: true }
      );
    }

    // Header (color switcher + delete)
    const header = document.createElement("div");
    header.className = "note-header";

    const colorGroup = document.createElement("div");
    colorGroup.className = "note-colors";

    COLORS.forEach((c) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "mini-color-dot";
      dot.style.setProperty("--dot-color", c.hex);
      dot.title = `เปลี่ยนเป็นสี ${c.name}`;
      dot.addEventListener("pointerdown", (e) => e.stopPropagation());
      dot.addEventListener("click", (e) => {
        e.stopPropagation();
        note.color = c.name;
        el.dataset.color = c.name;
        saveNotes();
      });
      colorGroup.appendChild(dot);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-btn";
    delBtn.title = "ลบโน้ตนี้";
    delBtn.setAttribute("aria-label", "ลบโน้ตนี้");
    delBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      </svg>
    `;
    delBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeNote(note.id, el);
    });

    header.appendChild(colorGroup);
    header.appendChild(delBtn);

    // Textarea
    const textarea = document.createElement("textarea");
    textarea.className = "note-content";
    textarea.placeholder = "เขียนอะไรสักหน่อย...";
    textarea.value = note.text || "";

    textarea.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      bringToFront(note, el);
    });

    textarea.addEventListener("focus", () => {
      el.classList.add("editing");
      bringToFront(note, el);
    });

    textarea.addEventListener("blur", () => {
      el.classList.remove("editing");
    });

    textarea.addEventListener("input", () => {
      note.text = textarea.value;
      saveNotes();
    });

    el.appendChild(header);
    el.appendChild(textarea);

    // Dragging with subtle velocity tilt
    attachDragBehavior(el, note);

    return el;
  }

  function bringToFront(note, el) {
    topZ += 1;
    note.z = topZ;
    el.style.zIndex = String(topZ);
  }

  function attachDragBehavior(el, note) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;
    let lastX = 0;

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      isDragging = true;
      el.classList.add("dragging");
      el.setPointerCapture(e.pointerId);
      bringToFront(note, el);

      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      origX = note.x;
      origY = note.y;

      el.style.transform = `scale(1.03) rotate(${note.tilt || 0}deg)`;
    });

    el.addEventListener("pointermove", (e) => {
      if (!isDragging) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const vx = e.clientX - lastX;
      lastX = e.clientX;

      const maxX = Math.max(0, window.innerWidth - el.offsetWidth);
      const maxY = Math.max(0, window.innerHeight - el.offsetHeight);

      note.x = Math.min(Math.max(0, origX + dx), maxX);
      note.y = Math.min(Math.max(64, origY + dy), maxY);

      el.style.left = `${note.x}px`;
      el.style.top = `${note.y}px`;

      // Subtle dynamic tilt from horizontal movement
      const dynamicTilt = Math.max(-6, Math.min(6, (note.tilt || 0) + vx * 0.25));
      el.style.transform = `scale(1.03) rotate(${dynamicTilt.toFixed(2)}deg)`;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      el.classList.remove("dragging");
      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
      el.style.transform = "";
      saveNotes();
    };

    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
  }

  function addNote(x, y, focusText = true) {
    const noteWidth = 240;
    const noteHeight = 200;
    const pad = 24;

    const posX =
      typeof x === "number"
        ? Math.min(Math.max(pad, x - noteWidth / 2), window.innerWidth - noteWidth - pad)
        : Math.max(pad, window.innerWidth / 2 - noteWidth / 2 + (Math.random() * 140 - 70));

    const posY =
      typeof y === "number"
        ? Math.min(Math.max(76, y - noteHeight / 2), window.innerHeight - noteHeight - 100)
        : Math.max(84, window.innerHeight / 2 - noteHeight / 2 + (Math.random() * 100 - 50));

    const newNote = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      text: "",
      x: Math.round(posX),
      y: Math.round(posY),
      color: selectedColor,
      tilt: Number((Math.random() * 3.2 - 1.6).toFixed(2)),
      z: ++topZ,
    };

    notes.push(newNote);
    const el = createNoteElement(newNote, true);
    board.appendChild(el);
    saveNotes();

    if (focusText) {
      const textarea = el.querySelector(".note-content");
      setTimeout(() => textarea.focus(), 60);
    }
  }

  function removeNote(id, el) {
    el.classList.add("removing");
    notes = notes.filter((n) => n.id !== id);
    saveNotes();
    el.addEventListener("animationend", () => el.remove(), { once: true });
  }

  function clearAllNotes() {
    if (notes.length === 0) return;
    const noteEls = board.querySelectorAll(".sticky-note");
    noteEls.forEach((el, idx) => {
      setTimeout(() => {
        el.classList.add("removing");
        el.addEventListener("animationend", () => el.remove(), { once: true });
      }, idx * 40);
    });
    notes = [];
    saveNotes();
  }

  // ==========================================
  // 4. Event Listeners & Init
  // ==========================================
  dockColorDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      dockColorDots.forEach((d) => {
        d.classList.remove("active");
        d.setAttribute("aria-checked", "false");
      });
      dot.classList.add("active");
      dot.setAttribute("aria-checked", "true");
      selectedColor = dot.dataset.color;
    });
  });

  addNoteBtn.addEventListener("click", () => addNote());
  clearAllBtn.addEventListener("click", clearAllNotes);

  toggleFloatBtn.addEventListener("click", () => {
    floatEnabled = !floatEnabled;
    applyFloatState();
  });

  board.addEventListener("dblclick", (e) => {
    if (e.target === board) {
      addNote(e.clientX, e.clientY, true);
    }
  });

  // Render initial notes
  loadNotes();
  applyFloatState();
  notes.forEach((n) => {
    if ((n.z || 0) > topZ) topZ = n.z;
    board.appendChild(createNoteElement(n, false));
  });
  updateUI();
})();
