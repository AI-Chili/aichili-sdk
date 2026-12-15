function toBase64Url(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export function randomState(byteLength = 24): string {
  return toBase64Url(randomBytes(byteLength));
}

export async function generatePkcePair(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
}> {
  const codeVerifier = toBase64Url(randomBytes(36));
  const encoded = new TextEncoder().encode(codeVerifier);
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", encoded));
  return {
    codeVerifier,
    codeChallenge: toBase64Url(digest),
    codeChallengeMethod: "S256",
  };
}
