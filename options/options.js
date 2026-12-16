import {
  getSettings,
  saveSettings
} from '../utils/storage.js';

const settingsForm = document.getElementById('settingsForm');
const badgeColor = document.getElementById('badgeColor');
const maxItems = document.getElementById('maxItems');
const autoMarkRead = document.getElementById('autoMarkRead');
const message = document.getElementById('message');

async function loadSettings() {
  const settings = await getSettings();

  badgeColor.value = settings.badgeColor;
  maxItems.value = settings.maxItems;
  autoMarkRead.checked = settings.autoMarkRead;
}

settingsForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const limit = Number(maxItems.value);

  if (!Number.isInteger(limit) || limit < 10 || limit > 200) {
    message.textContent = 'Введите число от 10 до 200';
    message.style.color = '#dc2626';
    return;
  }

  await saveSettings({
    badgeColor: badgeColor.value,
    maxItems: limit,
    autoMarkRead: autoMarkRead.checked
  });

  message.textContent = 'Настройки успешно сохранены!';
  message.style.color = '#16a34a';
});

loadSettings();
