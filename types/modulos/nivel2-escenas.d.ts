/** engine/nivel2/escenas.js — escenas de cine del Nivel 2 (transición de zona y entrada del jefe). */
export {};
declare global {
  var N2Escenas: { zona(S: any, amb: string): void; jefe(S: any): void; dibujar(cx: any, S: any, W: number, H: number): void; DUR: any; ACC: any; _apagar(): void; _encender(): void };
  interface Window { N2Escenas: typeof N2Escenas }
}
declare global {
  var N2Resultados: { mostrar(cont: any, datos: any): any; html(datos: any): string; contado(total: number, k: number): number; nuevoRecord(d: any): boolean; T: any };
  interface Window { N2Resultados: typeof N2Resultados }
}
