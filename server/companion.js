import { randomInt } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';

export const semanticActions = Object.freeze(['lens','launcher','back','inventory','navigation','camera','scanner','settings','interact','lock','chat','view','up','down','confirm']);

export const commonsActions = Object.freeze(['launcher','back','settings','interact','lock','chat','view','up','down','confirm']);

export function companion({ origin, authenticated, send, ttl = 60_000, now = Date.now, opticalEnabled = false }) {
  const allowedActions = opticalEnabled ? semanticActions : commonsActions;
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

  function issue(account, game, context, chat, controls, actions) {
    revoke(account, game);
    const code = String(randomInt(1000000)).padStart(6, '0');
    sessions.set(account, { game, code, expires: now() + ttl, context, chat, controls, actions, pendingActions: new Map() });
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
      let actionWindow = 0;
      let actionCount = 0;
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
        if (session?.phone === phone && sessions.get(account) === session) revoke(account, session.game);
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
          return send(phone, { type: 'paired', chat: context, ...(session.actions && { semanticActions: allowedActions }) });
        }
        if (sessions.get(account) !== session || !session.context()) {
          return phone.close(1008, 'Pair again in Commons');
        }
        if (message?.type === 'action' && session.actions) {
          if (Object.keys(message).length !== 3 || !Number.isSafeInteger(message.sequence) || message.sequence !== sequence + 1 || !allowedActions.includes(message.action)) {
            return phone.close(1008, 'Invalid semantic action');
          }
          const time = now();
          if (time >= actionWindow) { actionWindow = time + 1000; actionCount = 0; }
          if (++actionCount > 12) return phone.close(1008, 'Semantic action rate exceeded');
          sequence++;
          for (const [key,time] of session.pendingActions) if (now() - time > 2000) session.pendingActions.delete(key);
          session.pendingActions.set(sequence, now());
          session.actions({ action: message.action, sequence });
          return send(phone, { type: 'actionAck', sequence, status: 'relayed' });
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

  function acknowledge(account, game, sequence, status) {
    const session = sessions.get(account);
    if (session?.game === game && session.phone && session.pendingActions.has(sequence) && now() - session.pendingActions.get(sequence) <= 2000 && Number.isSafeInteger(sequence) &&
        ['applied','local-priority','unavailable'].includes(status)) {
      session.pendingActions.delete(sequence);
      send(session.phone, {type:'actionAck',sequence,status});
    }
  }

  return { issue, revoke, update, upgrade, acknowledge, close: () => {
    for (const socket of sockets.clients) socket.terminate();
  } };
}
