/**
 * Contador de toques seguidos sobre la semilla: a la décima (con menos de `gapMs` entre toque y toque) activa el modo debug sin
 * tener que tocar la dirección. Es un secreto a propósito: nada en pantalla avisa de los toques que llevas.
 */
export class SeedTap {
  private count = 0;
  private last = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly needed = 10,
    private readonly gapMs = 2000,
    private readonly clock: () => number = () => performance.now(),
  ) {}

  /** Registra un toque; devuelve true cuando se completa la tanda (y empieza otra). */
  tap(): boolean {
    const t = this.clock();
    this.count = t - this.last > this.gapMs ? 1 : this.count + 1;
    this.last = t;
    if (this.count >= this.needed) {
      this.count = 0;
      return true;
    }
    return false;
  }
}
