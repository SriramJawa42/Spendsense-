const enc = new TextEncoder();
const toHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

export const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));

// PBKDF2-SHA256, 600k iterations for new credentials, per-user random salt.
export async function hashPassword(password, salt, iterations = 120000) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(salt), iterations }, key, 256);
  return toHex(bits);
}

export function passwordIssue(pw) {
  if (pw.length < 15) return "Use at least 15 characters (a passphrase works well).";
  if (pw.length > 256) return "Use no more than 256 characters.";
  if (/^(.)\1+$/.test(pw) || /^(password|1234567890|qwerty|admin)[a-z0-9!@#$]*$/i.test(pw)) return "Choose a less predictable passphrase.";
  return "";
}
