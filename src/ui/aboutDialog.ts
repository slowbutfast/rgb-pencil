/**
 * About dialog: a static, modal explanation of the tool and which photos suit
 * it. Binds to the `data-ui` markup in `index.html`; holds no state beyond
 * open/closed.
 */
function element<T extends HTMLElement = HTMLElement>(root: HTMLElement, name: string): T {
  const found = root.querySelector<T>(`[data-ui="${name}"]`);
  if (!found) throw new Error(`Missing [data-ui="${name}"] element`);
  return found;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function mountAboutDialog(root: HTMLElement): () => void {
  const trigger = element<HTMLButtonElement>(root, 'about-trigger');
  const overlay = element(root, 'about-overlay');
  const dialog = element(root, 'about-dialog');
  const closeButton = element<HTMLButtonElement>(root, 'about-close');

  let opener: HTMLElement | null = null;

  function isOpen(): boolean {
    return !overlay.hidden;
  }

  function open(): void {
    if (isOpen()) return;
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : trigger;
    overlay.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    closeButton.focus();
  }

  function close(): void {
    if (!isOpen()) return;
    overlay.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    (opener ?? trigger).focus();
    opener = null;
  }

  function onTrigger(): void {
    if (isOpen()) close();
    else open();
  }

  function onOverlayClick(event: MouseEvent): void {
    // Only a click on the backdrop itself closes; clicks inside the dialog bubble
    // up with a different target.
    if (event.target === overlay) close();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!isOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  trigger.addEventListener('click', onTrigger);
  closeButton.addEventListener('click', close);
  overlay.addEventListener('click', onOverlayClick);
  document.addEventListener('keydown', onKeydown);

  return () => {
    trigger.removeEventListener('click', onTrigger);
    closeButton.removeEventListener('click', close);
    overlay.removeEventListener('click', onOverlayClick);
    document.removeEventListener('keydown', onKeydown);
    overlay.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  };
}
