(() => {
  let sendMessage;
  let wrapper;
  let toggle;
  let panel;
  let log;
  let input;
  let allowed = false;

  function adjustViewport() {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    wrapper.style.setProperty('--keyboard-inset', `${inset}px`);
    wrapper.style.setProperty('--visible-height', `${viewport.height}px`);
  }

  function open() {
    if (!allowed) return;
    wrapper.hidden = false;
    panel.hidden = false;
    toggle.hidden = true;
    log.scrollTop = log.scrollHeight;
    // Keep focus in the browser's own tap handler for the iOS keyboard.
    input.focus({ preventScroll: true });
  }

  function close() {
    input.blur();
    input.value = '';
    panel.hidden = true;
    toggle.hidden = false;
    wrapper.hidden = true;
  }

  function createChat() {
    wrapper = document.createElement('div');
    wrapper.id = 'commons-chat';
    wrapper.hidden = true;
    wrapper.innerHTML = `
      <button type="button" class="chat-toggle">Chat</button>
      <section class="chat-panel" aria-label="Room chat" hidden>
        <div class="chat-header"><strong>Room chat</strong><button type="button" class="chat-close">Close</button></div>
        <div class="chat-log" role="log" aria-label="Messages"></div>
        <form class="chat-form">
          <input type="text" aria-label="Message" placeholder="Message" autocomplete="off"
            inputmode="text" enterkeyhint="send" maxlength="1000" required>
          <button type="submit">Send</button>
        </form>
      </section>`;
    document.body.append(wrapper);
    toggle = wrapper.querySelector('.chat-toggle');
    panel = wrapper.querySelector('.chat-panel');
    log = wrapper.querySelector('.chat-log');
    input = wrapper.querySelector('input');
    toggle.addEventListener('click', open);
    wrapper.querySelector('.chat-close').addEventListener('click', () => {
      close();
      document.getElementById('canvas')?.focus({ preventScroll: true });
    });
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
        document.getElementById('canvas')?.focus({ preventScroll: true });
      }
    });
    wrapper.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const message = input.value.trim();
      if (message && sendMessage) {
        sendMessage(message);
        input.value = '';
        input.focus({ preventScroll: true });
      }
    });
    window.visualViewport?.addEventListener('resize', adjustViewport);
    window.visualViewport?.addEventListener('scroll', adjustViewport);
    adjustViewport();
  }

  window.commonsChat = {
    bind(callback) {
      sendMessage = callback;
      if (!wrapper) createChat();
    },
    show(visible) {
      if (!wrapper) return;
      close();
      log.replaceChildren();
      allowed = visible;
    },
    setVisible(visible) {
      if (!wrapper) return;
      allowed = visible;
      if (!visible) close();
    },
    toggle() {
      if (!wrapper || !allowed) return;
      if (panel.hidden) open();
      else close();
    },
    optical(name, accent = '#78c8cf') {
      if (/^#[0-9a-f]{6}$/i.test(accent)) wrapper.style.setProperty('--player-accent', accent);
      wrapper.classList.toggle('optical', Boolean(name));
      const title = name ? name + ' chat' : 'Room chat';
      panel.setAttribute('aria-label', title);
      panel.querySelector('.chat-header strong').textContent = title;
      toggle.style.display = 'none';
    },
    append(name, message) {
      if (!log) return;
      const line = document.createElement('div');
      const author = document.createElement('strong');
      author.textContent = name + ': ';
      line.append(author, message);
      log.append(line);
      if (log.childElementCount > 100) log.firstElementChild.remove();
      log.scrollTop = log.scrollHeight;
    },
    isOpen() {
      return Boolean(panel && !wrapper.hidden && !panel.hidden);
    },
  };
})();
