export type Decoder<Value> = (input: unknown) => Value;

export class DecodingError extends Error {
  override name = "DecodingError";
}

export const decodeText: Decoder<string> = (input) => {
  if (typeof input !== "string") throw new DecodingError(`expected text, got ${typeof input}`);
  return input;
};

export const decodeNumber: Decoder<number> = (input) => {
  if (typeof input !== "number") throw new DecodingError(`expected a number, got ${typeof input}`);
  return input;
};

export const decodeFlag: Decoder<boolean> = (input) => {
  if (typeof input !== "boolean") throw new DecodingError(`expected true or false, got ${typeof input}`);
  return input;
};

export function decodeList<Item>(decodeItem: Decoder<Item>): Decoder<readonly Item[]> {
  return (input) => {
    if (!Array.isArray(input)) throw new DecodingError(`expected a list, got ${typeof input}`);
    return input.map((item: unknown) => decodeItem(item));
  };
}

export function decodePair<First, Second>(
  decodeFirst: Decoder<First>,
  decodeSecond: Decoder<Second>,
): Decoder<readonly [First, Second]> {
  return (input) => {
    if (!Array.isArray(input) || input.length !== 2) throw new DecodingError("expected a pair");
    return [decodeFirst(input[0]), decodeSecond(input[1])];
  };
}

export function decodeNullable<Value>(decodeValue: Decoder<Value>): Decoder<Value | null> {
  return (input) => (input === null ? null : decodeValue(input));
}

export function decodeOneOf<Choice extends string | number>(...choices: readonly Choice[]): Decoder<Choice> {
  return (input) => {
    const match = choices.find((choice) => choice === input);
    if (match === undefined) throw new DecodingError(`expected one of ${choices.join(", ")}, got ${String(input)}`);
    return match;
  };
}

export function decodeField<Value>(input: unknown, name: string, decodeValue: Decoder<Value>): Value {
  if (typeof input !== "object" || input === null) throw new DecodingError(`expected an object with "${name}"`);
  const value: unknown = Reflect.get(input, name);
  try {
    return decodeValue(value);
  } catch (error) {
    if (error instanceof DecodingError) throw new DecodingError(`${name}: ${error.message}`);
    throw error;
  }
}

export function decodeOptionalField<Value>(input: unknown, name: string, decodeValue: Decoder<Value>): Value | null {
  return decodeField(input, name, (value) => (value === undefined ? null : decodeValue(value)));
}
