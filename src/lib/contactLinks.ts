/**
 * Links to the customer from what the admin saved as Messenger / Zalo. A saved link opens as is.
 */

export function messengerUrl(value: string | null | undefined): string | null {
  const v = value?.trim();
  if (!v) return null;
  // Opened exactly as saved: a full link as is, a link missing https:// gets it, a bare username
  // or id goes to that Facebook profile
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(www\.|m\.|web\.)?(facebook|fb|messenger)\.com\//i.test(v) || /^m\.me\//i.test(v)) return `https://${v}`;
  return /^[\w.]+$/.test(v) ? `https://www.facebook.com/${v}` : null;
}

export function zaloUrl(value: string | null | undefined): string | null {
  const v = value?.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  const digits = v.replace(/[\s.\-()]/g, "").replace(/^\+84/, "0");
  return /^\d{8,12}$/.test(digits) ? `https://zalo.me/${digits}` : null;
}
