const selectedBlocks = new Map();
let sendTray;
let sendButton;
let clearButton;
let countLabel;
let statusLabel;
let isSending = false;

function getCodeText(pre) {
  const codeElement = pre.querySelector('code');
  if (codeElement) return codeElement.innerText;

  const clone = pre.cloneNode(true);
  clone.querySelectorAll('.blox-gpt-keep-btn, .send-to-roblox-btn').forEach(element => element.remove());
  return clone.innerText;
}

function updateTray(message, isError) {
  if (!sendTray) return;

  const count = selectedBlocks.size;
  countLabel.innerText = `${count} bloc${count === 1 ? '' : 's'} sélectionné${count === 1 ? '' : 's'}`;
  sendButton.disabled = isSending || count === 0;
  clearButton.disabled = isSending || count === 0;
  statusLabel.innerText = message || '';
  statusLabel.style.color = isError ? '#fca5a5' : '#9ca3af';
  statusLabel.hidden = !message;
  sendTray.hidden = count === 0 && !message;
}

function createSendTray() {
  if (sendTray) return;

  const host = document.createElement('div');
  host.id = 'blox-gpt-send-tray';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .panel { position: fixed; z-index: 2147483647; right: 20px; bottom: 20px; width: min(390px, calc(100vw - 32px)); padding: 14px; border: 1px solid #34313e; border-radius: 12px; color: #f4f4f5; background: #17161d; box-shadow: 0 16px 48px #0009; font: 13px/1.45 system-ui, sans-serif; }
      .heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
      .brand { color: #c4b5fd; font-weight: 700; }
      .count { color: #a1a1aa; font-size: 12px; }
      .actions { display: flex; gap: 8px; margin-top: 12px; }
      button { min-height: 34px; padding: 0 11px; border: 1px solid #383641; border-radius: 7px; color: #dedde5; background: #222128; font: 600 12px system-ui, sans-serif; cursor: pointer; }
      button:hover:not(:disabled) { border-color: #8b75db; }
      button:disabled { opacity: .48; cursor: default; }
      #send { flex: 1; border-color: transparent; color: #171320; background: linear-gradient(105deg, #c1a8ff, #91a5ff); }
      #send:hover:not(:disabled) { filter: brightness(1.08); }
      #status { margin: 10px 0 0; font-size: 12px; }
      @media (max-width: 480px) { .panel { right: 12px; bottom: 12px; width: calc(100vw - 24px); } }
    </style>
    <section class="panel" aria-label="Sélection Blox-GPT">
      <div class="heading"><span class="brand">Blox-GPT</span><span class="count" id="count"></span></div>
      <div class="actions">
        <button id="clear" type="button">Vider</button>
        <button id="send" type="button">Envoyer la sélection</button>
      </div>
      <p id="status" role="status" hidden></p>
    </section>
  `;

  sendTray = shadow.querySelector('.panel');
  sendButton = shadow.querySelector('#send');
  clearButton = shadow.querySelector('#clear');
  countLabel = shadow.querySelector('#count');
  statusLabel = shadow.querySelector('#status');

  sendButton.addEventListener('click', async () => {
    if (isSending || selectedBlocks.size === 0) return;

    const items = Array.from(selectedBlocks.keys(), pre => ({ code: getCodeText(pre) }));
    isSending = true;
    updateTray(`Envoi de ${items.length} bloc${items.length === 1 ? '' : 's'}...`);

    document.querySelectorAll('.blox-gpt-keep-btn').forEach(button => {
      button.disabled = true;
    });

    try {
      const response = await fetch('http://127.0.0.1:3000/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || `Erreur HTTP ${response.status}`);
      }

      selectedBlocks.forEach(({ button }) => {
        button.innerText = 'Keep';
        button.setAttribute('aria-pressed', 'false');
        button.style.backgroundColor = '#25232e';
        button.style.color = '#d6d3e2';
      });
      selectedBlocks.clear();
      updateTray(`${result.count} bloc${result.count === 1 ? '' : 's'} envoyé${result.count === 1 ? '' : 's'} dans la file Studio.`);
    } catch (error) {
      console.error('Erreur lors de l’envoi à Roblox Studio :', error);
      updateTray(error.message || 'Impossible de joindre le pont local.', true);
    } finally {
      isSending = false;
      document.querySelectorAll('.blox-gpt-keep-btn').forEach(button => {
        button.disabled = false;
      });
      updateTray(statusLabel.innerText, statusLabel.style.color === 'rgb(252, 165, 165)');
      if (selectedBlocks.size === 0 && statusLabel.innerText) {
        setTimeout(() => updateTray(), 4000);
      }
    }
  });

  clearButton.addEventListener('click', () => {
    selectedBlocks.forEach(({ button }) => {
      button.innerText = 'Keep';
      button.setAttribute('aria-pressed', 'false');
      button.style.backgroundColor = '#25232e';
      button.style.color = '#d6d3e2';
    });
    selectedBlocks.clear();
    updateTray();
  });

  document.body.appendChild(host);
  updateTray();
}

function injectButtons() {
  createSendTray();

  document.querySelectorAll('pre').forEach(pre => {
    if (pre.querySelector('.blox-gpt-keep-btn')) return;

    const button = document.createElement('button');
    button.className = 'blox-gpt-keep-btn';
    button.type = 'button';
    button.innerText = 'Keep';
    button.setAttribute('aria-pressed', 'false');
    button.style.cssText = 'margin:8px 0 2px;padding:5px 10px;border:1px solid #454151;border-radius:6px;color:#d6d3e2;background:#25232e;font:600 12px system-ui,sans-serif;cursor:pointer;';

    button.addEventListener('click', () => {
      if (isSending) return;

      if (selectedBlocks.has(pre)) {
        selectedBlocks.delete(pre);
        button.innerText = 'Keep';
        button.setAttribute('aria-pressed', 'false');
        button.style.backgroundColor = '#25232e';
        button.style.color = '#d6d3e2';
      } else {
        selectedBlocks.set(pre, { button });
        button.innerText = 'Kept ✓';
        button.setAttribute('aria-pressed', 'true');
        button.style.backgroundColor = '#14532d';
        button.style.color = '#bbf7d0';
      }

      updateTray();
    });

    pre.appendChild(button);
  });
}

const observer = new MutationObserver(injectButtons);
observer.observe(document.body, { childList: true, subtree: true });
injectButtons();
