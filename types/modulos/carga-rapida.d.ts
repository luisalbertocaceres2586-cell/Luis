/** Carga rápida y pantalla de carga de niveles (engine/core/prioridad-carga.js, engine/ui/selector-mundos.js, portada3d.js). */
export {};
declare global {
  var PrioridadCarga: { liberar(todo?: boolean): void; pendientes(): number; urgente<T extends HTMLImageElement>(im: T): T };
  var CargaNivel: { mostrar(nombre?: string, acento?: string): void; ocultar(): void; activa(): boolean };
  var Portada3D: { montar(padre: Element, opciones?: { antes?: Node | null; petalos?: boolean; z?: number; activo?: () => boolean }): { raiz: HTMLElement; quitar(): void; listo?: Promise<void>; } };
}
declare global {
  var PortalNivel: { mostrar(o?: { nombre?: string; acento?: string; entrada?: boolean; tope?: number }): void; revelar(): void; preparar(nombre?: string, acento?: string): void; quitar(): void; activo(): boolean };
}
declare global {
  var PosesHeroes: { pose(id: 'sakura' | 'kage', nombre: string, ms?: number, conBoom?: boolean): void; quitar(id: 'sakura' | 'kage'): void; entrada(): void; fx(id: 'sakura' | 'kage', ruta: string): void };
}
declare global {
  var HeroeResultado: { ganar(contenedor: Element): void; perder(contenedor: Element): void; festejar(contenedor: Element): void; quitar(contenedor: Element): void };
}
