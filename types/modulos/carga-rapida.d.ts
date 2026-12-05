/** Carga rápida y pantalla de carga de niveles (engine/core/prioridad-carga.js, engine/ui/selector-mundos.js, portada3d.js). */
export {};
declare global {
  var PrioridadCarga: { liberar(todo?: boolean): void; pendientes(): number };
  var CargaNivel: { mostrar(nombre?: string, acento?: string): void; ocultar(): void; activa(): boolean };
  var Portada3D: { montar(padre: Element, opciones?: { antes?: Node | null; petalos?: boolean; z?: number; activo?: () => boolean }): { raiz: HTMLElement; quitar(): void } };
}
