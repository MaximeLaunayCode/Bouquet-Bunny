// The way to the iPhone app around the game. In a browser nobody listens, and nothing is sent.
const ear = name => window.webkit?.messageHandlers?.[name];
export const hears = name => !!ear(name);
export const tell = (name, body) => { ear(name)?.postMessage(body); };
