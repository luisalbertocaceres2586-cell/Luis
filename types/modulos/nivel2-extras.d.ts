/** engine/nivel2/extras.js — retos nuevos e imágenes extra del Nivel 2 (gemas, reto relámpago, meteoros, bombas, poderes). */
export {};
declare global {
  var N2Extras: { crear(api: any): any; opcionesReto(t: number, n: number, rnd?: () => number): number[]; cuenta(t: number, k?: number): string; cofreProgreso(g: number): number; RUTAS: Record<string, string>; DECOR: any; FG: any; GEMAS_COFRE: number; T_METEORO: number };
  interface Window { N2Extras: typeof N2Extras }
}
