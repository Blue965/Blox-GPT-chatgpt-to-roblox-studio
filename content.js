function injectButtons() {
  const codeBlocks = document.querySelectorAll('pre');

  codeBlocks.forEach((pre) => {
    if (pre.querySelector('.send-to-roblox-btn')) return;

    const button = document.createElement('button');
    button.className = 'send-to-roblox-btn';
    button.type = 'button';
    button.innerText = 'Envoyer à Roblox';
    button.style.backgroundColor = '#38bdf8';
    button.style.color = '#ffffff';
    button.style.border = 'none';
    button.style.borderRadius = '4px';
    button.style.padding = '4px 8px';
    button.style.fontSize = '12px';
    button.style.fontWeight = 'bold';
    button.style.cursor = 'pointer';
    button.style.marginLeft = '8px';
    button.style.transition = 'background-color 0.2s';

    button.addEventListener('mouseenter', () => {
      if (!button.disabled) button.style.backgroundColor = '#0284c7';
    });
    button.addEventListener('mouseleave', () => {
      if (!button.disabled) button.style.backgroundColor = '#38bdf8';
    });

    button.addEventListener('click', async () => {
      const codeElement = pre.querySelector('code');
      let codeText;
      if (codeElement) {
        codeText = codeElement.innerText;
      } else {
        const clone = pre.cloneNode(true);
        clone.querySelectorAll('.send-to-roblox-btn').forEach(element => element.remove());
        codeText = clone.innerText;
      }

      button.disabled = true;
      button.innerText = 'Envoi...';

      try {
        const response = await fetch('http://127.0.0.1:3000/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            code: codeText,
            timestamp: Date.now()
          })
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || `Erreur HTTP ${response.status}`);
        }

        button.innerText = 'En attente dans Studio';
        button.style.backgroundColor = '#22c55e';
      } catch (err) {
        console.error('Erreur lors de l’envoi à Roblox Studio :', err);
        button.innerText = err.message || 'Erreur serveur';
        button.style.backgroundColor = '#ef4444';
      } finally {
        setTimeout(() => {
          if (!button.isConnected) return;
          button.innerText = 'Envoyer à Roblox';
          button.style.backgroundColor = '#38bdf8';
          button.disabled = false;
        }, 2500);
      }
    });

    const actionContainer = pre.querySelector('div') || pre;
    actionContainer.appendChild(button);
  });
}

const observer = new MutationObserver(() => {
  injectButtons();
});

observer.observe(document.body, { childList: true, subtree: true });
injectButtons();
