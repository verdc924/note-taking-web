// ===== DATA =====
// Everything is stored in one list of classes. Each class has tabs
// (Syllabus, Links, Notes, ...) and each tab has its own list of entries:
//
// [
//   { name: "Biology", tabs: [
//       { name: "Notes", entries: [ { title, body, date }, ... ] },
//       ...
//   ]},
// ]
//
// It's saved in the browser's localStorage so it's still there
// after you close the page.

let classes = JSON.parse(localStorage.getItem("notesApp")) || [];

// What is open right now
let currentClass = null; // a class object
let currentTab = null;   // a tab object inside that class
let currentEntry = null; // the entry being edited (null = new note)

function save() {
  localStorage.setItem("notesApp", JSON.stringify(classes));
}

// ===== GRAB ELEMENTS FROM THE PAGE =====
const classTabs = document.getElementById("class-tabs");
const welcome = document.getElementById("welcome");
const page = document.getElementById("page");
const pageTitle = document.getElementById("page-title");
const entriesList = document.getElementById("entries");
const titleBox = document.getElementById("entry-title");
const notesBox = document.getElementById("entry-body");
const doneButton = document.getElementById("done");
const deleteButton = document.getElementById("delete-entry");

// ===== ADD A CLASS (the "+" buttons on the sides) =====
function addClass(atStart) {
  const name = prompt("Name of the class:");
  if (!name || name.trim() === "") return;

  const newClass = {
    name: name.trim(),
    // Every new class starts with these three tabs
    tabs: [
      { name: "Syllabus", entries: [] },
      { name: "Links", entries: [] },
      { name: "Notes", entries: [] },
    ],
  };

  if (atStart) classes.unshift(newClass);
  else classes.push(newClass);

  save();
  showClassTabs();
}

document.getElementById("add-class-left").addEventListener("click", () => addClass(true));
document.getElementById("add-class-right").addEventListener("click", () => addClass(false));

// ===== SHOW THE CLASS TABS IN THE TOP BAR =====
function showClassTabs() {
  classTabs.innerHTML = "";

  classes.forEach((cls) => {
    const tab = document.createElement("div");
    tab.className = "class-tab";
    if (cls === currentClass) tab.classList.add("selected");

    // The tab button itself, e.g. "Biology ▾"
    const button = document.createElement("button");
    button.textContent = cls.name + " ▾";
    // Clicking opens/closes the dropdown (useful on phones, where there's no hover)
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const wasOpen = tab.classList.contains("open");
      closeDropdowns();
      if (!wasOpen) tab.classList.add("open");
    });

    // The dropdown with Syllabus / Links / Notes / +
    const dropdown = document.createElement("div");
    dropdown.className = "dropdown";
    const box = document.createElement("div");
    box.className = "dropdown-box";

    cls.tabs.forEach((t) => {
      const link = document.createElement("a");
      link.textContent = t.name;
      link.addEventListener("click", () => openTab(cls, t));
      box.appendChild(link);
    });

    // "+" inside the dropdown adds a new tab to this class
    const addTab = document.createElement("button");
    addTab.className = "add-section";
    addTab.textContent = "+";
    addTab.title = "Add a new tab";
    addTab.addEventListener("click", (event) => {
      event.stopPropagation();
      const name = prompt("Name of the new tab (e.g. Homework):");
      if (!name || name.trim() === "") return;
      const newTab = { name: name.trim(), entries: [] };
      cls.tabs.push(newTab);
      save();
      openTab(cls, newTab);
    });
    box.appendChild(addTab);

    // Small link to delete the whole class
    const remove = document.createElement("button");
    remove.className = "remove-class";
    remove.textContent = "Delete class";
    remove.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!confirm(`Delete "${cls.name}" and everything in it?`)) return;
      classes = classes.filter((c) => c !== cls);
      if (currentClass === cls) {
        currentClass = null;
        currentTab = null;
      }
      save();
      showClassTabs();
      showPage();
    });
    box.appendChild(remove);

    dropdown.appendChild(box);
    tab.append(button, dropdown);
    classTabs.appendChild(tab);
  });
}

function closeDropdowns() {
  document.querySelectorAll(".class-tab.open").forEach((t) => t.classList.remove("open"));
}

// Clicking anywhere else on the page closes an open dropdown
document.addEventListener("click", closeDropdowns);

// ===== OPEN A TAB, e.g. Biology → Notes =====
function openTab(cls, tab) {
  currentClass = cls;
  currentTab = tab;
  closeDropdowns();
  showClassTabs();
  startNewEntry();
  showPage();
}

// ===== SHOW THE PAGE FOR THE OPEN TAB =====
function showPage() {
  if (currentTab === null) {
    welcome.hidden = false;
    page.hidden = true;
    return;
  }

  welcome.hidden = true;
  page.hidden = false;
  pageTitle.textContent = currentClass.name + " " + currentTab.name;

  // Fill the list on the left: "Title | Jan 28"
  entriesList.innerHTML = "";
  currentTab.entries.forEach((entry) => {
    const li = document.createElement("li");
    if (entry === currentEntry) li.classList.add("selected");

    const name = document.createElement("span");
    name.className = "entry-name";
    name.textContent = entry.title || "(Untitled)";

    const date = document.createElement("span");
    date.className = "entry-date";
    date.textContent = entry.date;

    // Clicking a note opens it in the boxes so you can read or edit it
    li.addEventListener("click", () => {
      currentEntry = entry;
      titleBox.value = entry.title;
      notesBox.value = entry.body;
      deleteButton.hidden = false;
      showPage();
    });

    li.append(name, date);
    entriesList.appendChild(li);
  });
}

// ===== START A NEW, EMPTY NOTE (the "+" under the list) =====
function startNewEntry() {
  currentEntry = null;
  titleBox.value = "";
  notesBox.value = "";
  deleteButton.hidden = true;
  titleBox.focus();
}

document.getElementById("new-entry").addEventListener("click", () => {
  startNewEntry();
  showPage();
});

// ===== "DONE": save the note and add it to the list on the left =====
doneButton.addEventListener("click", () => {
  const title = titleBox.value.trim();
  const body = notesBox.value.trim();
  if (title === "" && body === "") {
    alert("Write a title or some notes first.");
    return;
  }

  // Short date like "Jan 28"
  const date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });

  if (currentEntry === null) {
    // A brand new note: add it to the list
    currentTab.entries.push({ title, body, date });
  } else {
    // An existing note: update it
    currentEntry.title = title;
    currentEntry.body = body;
  }

  save();
  startNewEntry(); // clear the boxes for the next note
  showPage();
});

// ===== DELETE THE NOTE THAT'S OPEN =====
deleteButton.addEventListener("click", () => {
  if (!confirm("Delete this note?")) return;
  currentTab.entries = currentTab.entries.filter((e) => e !== currentEntry);
  save();
  startNewEntry();
  showPage();
});

// ===== START =====
showClassTabs();
showPage();