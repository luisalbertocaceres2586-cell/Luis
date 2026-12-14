/** engine/nivel1/sonidos.js — efectos de sonido sintetizados del Nivel 1. */
export {};
declare global {
  var N1sfx: { salto(): void; aterriza(f?: number): void; rebote(): void; danio(): void; acierto(): void; error(): void; kunai(): void; nota(i?: number): void; paso(): void; victoria(): void };
  interface Window { N1sfx: typeof N1sfx }
}
