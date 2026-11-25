const FONT_FAMILIES = [
  "Cabin",
  "Jost",
  "Hind",
  "Arsenal",
] as const;

let fontsReady = false;
let fontsPromise: Promise<void> | null = null;

export function preloadFonts(): Promise<void> {
  if (fontsReady) return Promise.resolve();
  if (fontsPromise) return fontsPromise;

  fontsPromise = document.fonts.ready.then(() => {
    return Promise.all(
      FONT_FAMILIES.map((family) => {
        const loaded = Array.from(document.fonts).some(
          (f) => f.family === family && f.status === "loaded",
        );
        if (loaded) return Promise.resolve();
        return document.fonts.load(`400 16px "${family}"`).catch(() => {});
      }),
    ).then(() => {
      fontsReady = true;
    });
  });

  return fontsPromise;
}

export const POKEMON_FONTS = {
  name: '"Cabin", "Gill Sans", "Gill Sans Nova", sans-serif',
  hp: '"Jost", "Futura", sans-serif',
  attack: '"Cabin", "Gill Sans", "Gill Sans Nova", sans-serif',
  body: '"Cabin", "Gill Sans", sans-serif',
  info: '"Hind", "Frutiger", sans-serif',
  flavor: '"Arsenal", "Optima", serif',
  condensed: '"Cabin", "Gill Sans Condensed", sans-serif',
} as const;
