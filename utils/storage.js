const DEFAULT_SETTINGS = {
  badgeColor: '#1f1f1f',
  maxItems: 50,
  autoMarkRead: true
};

export async function getClips() {
  const { clips = [] } = await chrome.storage.local.get({
    clips: []
  });

  return clips;
}

export async function addClip(data) {
  const clips = await getClips();
  const settings = await getSettings();

  const newClip = {
    id: crypto.randomUUID(),
    type: data.type,
    text: data.text || '',
    title: data.title || '',
    url: data.url || '',
    createdAt: new Date().toISOString(),
    read: false
  };

  const duplicate = clips.some(
    clip => clip.url === newClip.url &&
            clip.text === newClip.text
  );

  if (duplicate) {
    return {
      added: false,
      reason: 'duplicate'
    };
  }

  clips.unshift(newClip);

  const limitedClips = clips.slice(0, settings.maxItems);

  await chrome.storage.local.set({
    clips: limitedClips
  });

  return {
    added: true,
    clip: newClip
  };
}

export async function removeClip(id) {
  const clips = await getClips();

  const updatedClips = clips.filter(
    clip => clip.id !== id
  );

  await chrome.storage.local.set({
    clips: updatedClips
  });
}

export async function toggleClipRead(id) {
  const clips = await getClips();

  const updatedClips = clips.map(clip =>
    clip.id === id
      ? { ...clip, read: !clip.read }
      : clip
  );

  await chrome.storage.local.set({
    clips: updatedClips
  });
}

export async function clearReadClips() {
  const clips = await getClips();

  const unreadClips = clips.filter(
    clip => !clip.read
  );

  await chrome.storage.local.set({
    clips: unreadClips
  });
}

export async function getSettings() {
  const settings = await chrome.storage.sync.get(
    DEFAULT_SETTINGS
  );

  return settings;
}

export async function saveSettings(settings) {
  const currentSettings = await getSettings();

  await chrome.storage.sync.set({
    ...currentSettings,
    ...settings
  });
}
