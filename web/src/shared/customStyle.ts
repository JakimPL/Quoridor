import type { CSSProperties } from "react";

export type CustomStyle = CSSProperties & Readonly<Record<`--${string}`, string | number>>;
