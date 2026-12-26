import "@/shared/typeface.css";

export async function loadTypefaces(): Promise<void> {
  await Promise.allSettled(Array.from(document.fonts, (face) => face.load()));
}
