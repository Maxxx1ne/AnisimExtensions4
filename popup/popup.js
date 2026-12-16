import {
  getClips,
  addClip,
  removeClip,
  toggleClipRead,
  clearReadClips,
  getSettings
} from '../utils/storage.js';

const saveCurrentTabBtn = document.getElementById('saveCurrentTab');
const searchInput = document.getElementById('searchInput');
const filterSelect = document.getElementById('filterSelect');
const clipsList = document.getElementById('clipsList');
const message = document.getElementById('message');
const clearReadBtn = document.getElementById('clearReadBtn');
const exportBtn = document.getElementById('exportBtn');
const settingsBtn = document.getElementById('settingsBtn');

let clips = [];

async function loadClips() {
  clips = await getClips();
  renderClips();
}

function showMessage(text) {
  message.textContent = text;
}

function renderClips() {
  clipsList.replaceChildren();

  const search = searchInput.value.toLowerCase();
  const filter = filterSelect.value;

  const filteredClips = clips.filter(clip => {
    const matchesSearch =
      clip.text.toLowerCase().includes(search) ||
      clip.title.toLowerCase().includes(search) ||
      clip.url.toLowerCase().includes(search);

    const matchesFilter =
      filter === 'all' ||
      (filter === 'unread' && !clip.read) ||
      (filter === 'quotes' && clip.type === 'quote');

    return matchesSearch && matchesFilter;
  });

  if (filteredClips.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-message';
    empty.textContent = 'Записей не найдено';
    clipsList.append(empty);
    return;
  }

  filteredClips.forEach(clip => {
    const card = document.createElement('article');
    card.className = 'clip-item';
    card.dataset.id = clip.id;

    const type = document.createElement('p');
    type.textContent = clip.type === 'quote' ? 'Цитата' : 'Страница';

    const title = document.createElement('h3');
    title.textContent = clip.type === 'quote'
      ? clip.text
      : clip.title || 'Без названия';

    const link = document.createElement('a');
    link.href = clip.url;
    link.textContent = clip.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.dataset.action = 'open';

    const domain = document.createElement('p');

    try {
      domain.textContent = new URL(clip.url).hostname;
    } catch {
      domain.textContent = 'Неизвестный адрес';
    }

    const date = document.createElement('p');
    date.textContent = new Date(clip.createdAt).toLocaleString('ru-RU');

    const status = document.createElement('p');
    status.textContent = clip.read ? 'Прочитано' : 'Не прочитано';

    const actions = document.createElement('div');
    actions.className = 'clip-actions';

    const readBtn = document.createElement('button');
    readBtn.dataset.action = 'toggle';
    readBtn.textContent = clip.read ? 'Не прочитано' : 'Прочитано';

    const copyBtn = document.createElement('button');
    copyBtn.dataset.action = 'copy';
    copyBtn.textContent = 'Копировать';

    const deleteBtn = document.createElement('button');
    deleteBtn.dataset.action = 'delete';
    deleteBtn.textContent = 'Удалить';

    actions.append(readBtn, copyBtn, deleteBtn);
    card.append(type, title, link, domain, date, status, actions);
    clipsList.append(card);
  });
}

saveCurrentTabBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (!tab?.url || /^(chrome|edge|about):\/\//.test(tab.url)) {
    showMessage('Нельзя сохранить системную страницу браузера');
    return;
  }

  const result = await addClip({
    type: 'page',
    text: '',
    title: tab.title || '',
    url: tab.url
  });

  if (!result.added) {
    showMessage('Эта страница уже сохранена');
  } else {
    showMessage('Страница успешно сохранена');
  }

  await loadClips();
});

searchInput.addEventListener('input', renderClips);

filterSelect.addEventListener('change', renderClips);

clipsList.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  const link = event.target.closest('a');
  const card = event.target.closest('.clip-item');

  if (!card) return;

  const id = card.dataset.id;
  const clip = clips.find(item => item.id === id);

  if (!clip) return;

  if (link?.dataset.action === 'open') {
    const settings = await getSettings();

    if (settings.autoMarkRead && !clip.read) {
      await toggleClipRead(id);
      await loadClips();
    }

    return;
  }

  if (!button) return;

  const action = button.dataset.action;

  if (action === 'toggle') {
    await toggleClipRead(id);
  }

  if (action === 'copy') {
    await navigator.clipboard.writeText(
      clip.type === 'quote' ? clip.text : clip.url
    );

    showMessage('Скопировано в буфер обмена');
  }

  if (action === 'delete') {
    await removeClip(id);
  }

  await loadClips();
});

clearReadBtn.addEventListener('click', async () => {
  await clearReadClips();
  showMessage('Прочитанные записи удалены');
  await loadClips();
});

exportBtn.addEventListener('click', async () => {
  const data = await getClips();

  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: 'application/json' }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = 'web-clipper-export.json';
  a.click();

  URL.revokeObjectURL(url);
});

settingsBtn.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

loadClips();
