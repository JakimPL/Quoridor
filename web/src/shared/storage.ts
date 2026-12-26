import { DecodingError, type Decoder } from "@/shared/decoding";

export function readStored<Value>(key: string, decode: Decoder<Value>): Value | null {
  const text = localStorage.getItem(key);
  if (text === null) return null;
  try {
    return decode(JSON.parse(text));
  } catch (error) {
    if (!(error instanceof DecodingError || error instanceof SyntaxError)) throw error;
    console.warn(`The saved "${key}" could not be read, so it starts fresh.`, error);
    return null;
  }
}

export function store(key: string, text: string): void {
  localStorage.setItem(key, text);
}
