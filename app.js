const GEMINI_API_KEY = "AIzaSyC9AipfyuigBIK852RVwjoQbi8t1kEa7x8";

const fileInput = document.getElementById("fileInput");
const summarizeBtn = document.getElementById("summarizeBtn");
const notesContainer = document.getElementById("notesContainer");
const createFolderBtn = document.getElementById("createFolderBtn");
const folderName = document.getElementById("folderName");
const folderColor = document.getElementById("folderColor");
const foldersDiv = document.getElementById("folders");
const themeToggle = document.getElementById("themeToggle");

let notes = JSON.parse(localStorage.getItem("notes")) || [];
let folders = JSON.parse(localStorage.getItem("folders")) || [];

function saveData() {
  localStorage.setItem("notes", JSON.stringify(notes));
  localStorage.setItem("folders", JSON.stringify(folders));
}

function renderFolders() {
  foldersDiv.innerHTML = "";

  folders.forEach(folder => {
    const div = document.createElement("div");

    div.className = "folder";
    div.style.background = folder.color;
    div.innerHTML = `📁 ${folder.name}`;

    foldersDiv.appendChild(div);
  });
}

function renderNotes() {
  notesContainer.innerHTML = "";

  notes.forEach((note, index) => {
    const div = document.createElement("div");

    div.className = "note-card";

    div.innerHTML = `
      <h3>${note.title}</h3>

      <p><strong>Folder:</strong> ${note.folder}</p>

      <textarea>${note.summary}</textarea>

      <div class="note-buttons">
        <button onclick="downloadPDF(${index})">Download PDF</button>
        <button onclick="deleteNote(${index})">Delete</button>
      </div>
    `;

    notesContainer.appendChild(div);
  });
}

createFolderBtn.addEventListener("click", () => {
  const name = folderName.value.trim();

  if (!name) return;

  folders.push({
    name,
    color: folderColor.value
  });

  saveData();
  renderFolders();

  folderName.value = "";
});

async function extractPDFText(file) {
  const arrayBuffer = await file.arrayBuffer();

  const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;

  let text = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);

    const content = await page.getTextContent();

    const strings = content.items.map(item => item.str);

    text += strings.join(" ") + "\n";
  }

  return text;
}

async function imageToText(file) {
  return "Image uploaded. OCR can be added later.";
}

async function summarizeText(text) {

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Create detailed summarized study notes from this content:\n\n${text}`
              }
            ]
          }
        ]
      })
    }
  );

  const data = await response.json();

  return data.candidates[0].content.parts[0].text;
}

summarizeBtn.addEventListener("click", async () => {

  const files = fileInput.files;

  if (!files.length) {
    alert("Upload files first.");
    return;
  }

  summarizeBtn.innerText = "Summarizing...";

  for (const file of files) {

    let extractedText = "";

    if (file.type === "application/pdf") {
      extractedText = await extractPDFText(file);
    }
    else if (file.type.startsWith("image/")) {
      extractedText = await imageToText(file);
    }

    const summary = await summarizeText(extractedText);

    const folder = folders.length ? folders[0].name : "General";

    notes.unshift({
      title: file.name,
      summary,
      folder
    });
  }

  saveData();
  renderNotes();

  summarizeBtn.innerText = "Summarize Files";
});

window.downloadPDF = function(index) {

  const note = notes[index];

  const { jsPDF } = window.jspdf;

  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text(note.title, 10, 20);

  doc.setFontSize(12);

  const lines = doc.splitTextToSize(note.summary, 180);

  doc.text(lines, 10, 40);

  doc.save(`${note.title}.pdf`);
}

window.deleteNote = function(index) {
  notes.splice(index, 1);

  saveData();
  renderNotes();
}

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  localStorage.setItem(
    "theme",
    document.body.classList.contains("dark")
      ? "dark"
      : "light"
  );
});

renderFolders();
renderNotes();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js');
}