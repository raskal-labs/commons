import { randomInt } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';

export function companion({ origin, authenticated, send, ttl = 60_000, now = Date.now }) {
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const sessions = new Map();
  const failed = new Map();

  function revoke(account, game) {
    const session = sessions.get(account);
    if (!session || session.game !== game) return;
    sessions.delete(account);
    if (session.phone) session.controls?.(null);
    session.phone?.close(1008, 'Pair again in Commons');
  }

  function issue(account, game, context, chat, controls) {
    revoke(account, game);
    const code = String(randomInt(1000000)).padStart(6, '0');
    sessions.set(account, { game, code, expires: now() + ttl, context, chat, controls });
    return code;
  }

  function update(account, entry) {
    const session = sessions.get(account);
    if (session?.phone && session.context()) send(session.phone, { type: 'chat', entry });
  }

  function upgrade(request, socket, head) {
    if (!authenticated(request) || request.headers.origin !== (typeof origin === 'function' ? origin(request) : origin)) {
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    }
    sockets.handleUpgrade(request, socket, head, phone => {
      const account = request.headers['remote-user'];
      let session;
      let sequence = 0;
      let nextChat = 0;
      let controlWindow = 0;
      let controlCount = 0;
      const deadline = setTimeout(() => phone.close(1008, 'Pairing timed out'), 10_000);
      let alive = true;
      const heartbeat = setInterval(() => {
        if (!alive) return phone.terminate();
        alive = false;
        phone.ping();
      }, 15_000);
      phone.on('pong', () => { alive = true; });
      phone.on('error', () => phone.terminate());
      phone.on('close', () => {
        clearTimeout(deadline);
        clearInterval(heartbeat);
        if (session?.phone === phone) revoke(account, session.game);
      });
      phone.on('message', (bytes, binary) => {
        if (phone.readyState !== WebSocket.OPEN) return;
        let message;
        try {
          if (!binary) message = JSON.parse(bytes.toString());
        } catch {
          // Invalid payloads are handled below.
        }
        if (!session) {
          const pending = sessions.get(account);
          const context = pending?.context();
          const time = now();
          const recent = (failed.get(account) || []).filter(t => time - t < 60_000);
          if (recent.length >= 5) return phone.close(1008, 'Try again in a minute');
          if (!pending?.code || pending.expires <= now() || !context ||
              message?.type !== 'pair' || message.code !== pending.code) {
            if (pending?.code) failed.set(account, [...recent, time]);
            return phone.close(1008, 'Pairing unavailable');
          }
          failed.delete(account);
          clearTimeout(deadline);
          session = pending;
          delete session.code;
          session.phone = phone;
          return send(phone, { type: 'paired', chat: context });
        }
        if (sessions.get(account) !== session || !session.context()) {
          return phone.close(1008, 'Pair again in Commons');
        }
        if (message?.type === 'controls' && session.controls) {
          const { axes, buttons } = message;
          const reset = axes === null && buttons === 0;
          if (Object.keys(message).length !== 4 || message.sequence !== sequence + 1 ||
              (!reset && (!Array.isArray(axes) || axes.length !== 6 ||
                !axes.every((value, index) => Number.isFinite(value) && value >= (index < 4 ? -1 : 0) && value <= 1))) ||
              !Number.isInteger(buttons) || buttons < 0 || buttons > 63) {
            return phone.close(1008, 'Invalid controller input');
          }
          const time = now();
          if (time >= controlWindow) {
            controlWindow = time + 1000;
            controlCount = 0;
          }
          if (++controlCount > 40) return phone.close(1008, 'Controller input rate exceeded');
          sequence++;
          return session.controls(reset ? null : { axes, buttons });
        }
        if (message?.type !== 'chat' || message.sequence !== sequence + 1 ||
            typeof message.text !== 'string' || message.text.length > 1000 ||
            Object.keys(message).length !== 3 || now() < nextChat) {
          return phone.close(1008, 'Invalid controller input');
        }
        sequence++;
        nextChat = now() + 500;
        session.chat(message.text);
      });
    });
  }

  return { issue, revoke, update, upgrade, close: () => {
    for (const socket of sockets.clients) socket.terminate();
  } };
}
