const STORAGE_KEY = 'notescribe-notes';
const ACTIVE_KEY = 'notescribe-active';

const notesList = document.getElementById('notesList');
const newNoteBtn = document.getElementById('newNoteBtn');
const noteTitle = document.getElementById('noteTitle');
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const saveStatus = document.getElementById('saveStatus');
const editorArea = document.querySelector('.editor-area');
const emptyState = document.getElementById('emptyState');

let notes = [];
let activeId = null;
let saveTimeout = null;

marked.setOptions({ breaks: true, gfm: true });

function loadNotes() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    notes = data ? JSON.parse(data) : [];
    activeId = localStorage.getItem(ACTIVE_KEY) || null;
  } catch {
    notes = [];
    activeId = null;
  }

  if (notes.length === 0) {
    createNote('Welcome Note', '# Welcome to NoteScribe\n\nWrite **markdown** here and see it rendered live.\n\n- Create notes\n- Edit with markdown\n- Auto-saved to localStorage\n\n> Happy writing!');
  }
}

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function createNote(title = 'Untitled Note', content = '') {
  const note = {
    id: generateId(),
    title,
    content,
    updatedAt: Date.now(),
  };
  notes.unshift(note);
  saveNotes();
  selectNote(note.id);
  renderNotesList();
  return note;
}

function deleteNote(id) {
  notes = notes.filter(n => n.id !== id);
  if (activeId === id) {
    activeId = notes.length ? notes[0].id : null;
  }
  saveNotes();
  renderNotesList();
  if (activeId) {
    selectNote(activeId);
  } else {
    showEmpty();
  }
}

function selectNote(id) {
  activeId = id;
  const note = notes.find(n => n.id === id);
  if (!note) return;

  noteTitle.value = note.title;
  editor.value = note.content;
  updatePreview();
  saveNotes();
  renderNotesList();
  showEditor();
}

function showEditor() {
  editorArea.classList.remove('hidden');
  emptyState.classList.add('hidden');
}

function showEmpty() {
  editorArea.classList.add('hidden');
  emptyState.classList.remove('hidden');
}

function updatePreview() {
  preview.innerHTML = marked.parse(editor.value || '');
}

function scheduleSave() {
  saveStatus.textContent = 'Saving...';
  saveStatus.classList.add('saving');
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    const note = notes.find(n => n.id === activeId);
    if (note) {
      note.title = noteTitle.value.trim() || 'Untitled Note';
      note.content = editor.value;
      note.updatedAt = Date.now();
      saveNotes();
      renderNotesList();
    }
    saveStatus.textContent = 'Saved';
    saveStatus.classList.remove('saving');
  }, 400);
}

function renderNotesList() {
  notesList.innerHTML = '';
  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);

  sorted.forEach(note => {
    const li = document.createElement('li');
    li.className = `note-item${note.id === activeId ? ' active' : ''}`;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'note-item-title';
    titleSpan.textContent = note.title;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'note-delete';
    deleteBtn.textContent = '✕';
    deleteBtn.title = 'Delete note';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (notes.length <= 1) {
        if (confirm('Delete the last note? A new one will be created.')) {
          deleteNote(note.id);
          createNote();
        }
      } else if (confirm(`Delete "${note.title}"?`)) {
        deleteNote(note.id);
      }
    });

    li.addEventListener('click', () => selectNote(note.id));
    li.append(titleSpan, deleteBtn);
    notesList.appendChild(li);
  });
}

newNoteBtn.addEventListener('click', () => createNote());

noteTitle.addEventListener('input', scheduleSave);
editor.addEventListener('input', () => {
  updatePreview();
  scheduleSave();
});

loadNotes();
renderNotesList();

if (activeId && notes.find(n => n.id === activeId)) {
  selectNote(activeId);
} else if (notes.length) {
  selectNote(notes[0].id);
} else {
  showEmpty();
}
