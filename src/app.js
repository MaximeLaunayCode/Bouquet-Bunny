// The way to the iPhone app around the game. In a browser nobody listens, and nothing is sent.
const ear = name => window.webkit?.messageHandlers?.[name];
export const hears = name => !!ear(name);
export const ask = (name, body) => Promise.resolve(ear(name)?.postMessage(body)).catch(() => false); // some answer
export const tell = (name, body) => { ear(name)?.postMessage(body); };
// The app tells how high the keyboard stands, because there it covers the page without moving it.
const listeners = []; globalThis.keyboard = high => { for (const f of listeners) f(high); };
export const onKeyboard = f => { listeners.push(f); };
