import {
  getClips,
  addClip,
  getSettings
} from './utils/storage.js';

async function updateBadge() {
  const clips = await getClips();
  const settings = await getSettings();

  const unreadCount = clips.filter(
    clip => !clip.read
  ).length;

  await chrome.action.setBadgeText({
    text: unreadCount === 0
      ? ''
      : unreadCount > 99
        ? '99+'
        : String(unreadCount)
  });

  await chrome.action.setBadgeBackgroundColor({
    color: settings.badgeColor
  });
}

async function showFeedback(text) {
  await chrome.action.setBadgeText({ text });

  await chrome.action.setBadgeBackgroundColor({
    color: '#16a34a'
  });

  setTimeout(updateBadge, 800);
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();

  chrome.contextMenus.create({
    id: 'save-selection',
    title: 'Сохранить цитату в Web Clipper',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'save-page',
    title: 'Сохранить страницу в Web Clipper',
    contexts: ['page']
  });

  await updateBadge();
});

chrome.runtime.onStartup.addListener(updateBadge);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  let result;

  if (info.menuItemId === 'save-selection' && info.selectionText) {
    result = await addClip({
      type: 'quote',
      text: info.selectionText,
      title: tab?.title || '',
      url: tab?.url || ''
    });
  }

  if (info.menuItemId === 'save-page' && tab?.url) {
    result = await addClip({
      type: 'page',
      text: '',
      title: tab.title || '',
      url: tab.url
    });
  }

  if (result?.added) {
    await showFeedback('OK');
  } else {
    await updateBadge();
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (
    (areaName === 'local' && changes.clips) ||
    (areaName === 'sync' && changes.badgeColor)
  ) {
    updateBadge();
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'save-current-tab') return;

  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (!tab?.url || /^(chrome|edge|about):\/\//.test(tab.url)) {
    return;
  }

  const result = await addClip({
    type: 'page',
    text: '',
    title: tab.title || '',
    url: tab.url
  });

  await showFeedback(result.added ? 'OK' : 'DUP');
});

updateBadge();
