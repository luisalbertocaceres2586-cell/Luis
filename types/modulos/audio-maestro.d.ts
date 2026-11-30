/** engine/core/audio-maestro.js — silencio y volumen globales (envuelve AudioContext). */
export {};
declare global {
  var NJAudio: { silenciado(): boolean; silenciar(b: boolean): void; alternar(): boolean; volumen(v?: number): number; alCambiar(f: (mute: boolean, vol: number) => void): void; boton(opts?: { estilo?: string }): any };
  interface Window { NJAudio: typeof NJAudio }
}
