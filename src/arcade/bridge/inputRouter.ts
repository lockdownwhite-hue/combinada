export type ArcadePointerHandler = (x: number, y: number) => void;

class ArcadeInputRouter {
  private handler: ArcadePointerHandler | null = null;

  setHandler(handler: ArcadePointerHandler): void {
    this.handler = handler;
  }

  dispatch(x: number, y: number): void {
    this.handler?.(x, y);
  }
}

export const arcadeInput = new ArcadeInputRouter();
