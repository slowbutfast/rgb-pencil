import './styles/tokens.css';
import './styles/main.css';

import { createWorkerEngineClient } from './engine/pipelineClient';
import { createGridStore } from './store/gridStore';
import { mountAboutDialog } from './ui/aboutDialog';
import { mountDropZone } from './ui/dropZone';
import { mountGridCanvas } from './ui/gridCanvas';
import { mountInspectorSidebar } from './ui/inspectorSidebar';
import { loadPlaceholderImage } from './ui/placeholderImage';
import { mountSettingsPopover } from './ui/settingsPopover';
import { mountTopBar } from './ui/topBar';

const client = createWorkerEngineClient();

async function boot(): Promise<void> {
  const store = createGridStore({ client, placeholderImage: () => loadPlaceholderImage() });

  // Resume the last project (image, settings, completed cells) before mounting
  // the grid, so the first paint already matches the paper drawing. This is a
  // local, fast read, so it is awaited.
  const resumed = await store.resumeLastProject();

  mountGridCanvas(document.body, store);
  mountInspectorSidebar(document.body, store);
  mountTopBar(document.body, store);
  mountSettingsPopover(document.body, store);
  mountAboutDialog(document.body);
  mountDropZone(document.body, store);

  // With no project, show the unsaved placeholder photograph. It is fetched
  // after the interface is mounted so a slow network never delays the shell, and
  // it never replaces an image the user loads in the meantime.
  if (!resumed) void store.showPlaceholder();

  window.addEventListener('pagehide', () => {
    void (async () => {
      await store.flushNow();
      store.dispose();
      client.dispose();
    })();
  });
}

void boot();
