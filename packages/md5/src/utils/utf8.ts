export const utf8Encoder = new TextEncoder();

export function hasNonAscii(str: string): boolean {
  for (let i = 0; i < str.length; i++) {
    if ((str.codePointAt(i) ?? 0) > 127) {
      return true;
    }
  }
  return false;
}
