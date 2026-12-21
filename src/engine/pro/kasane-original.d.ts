// Loose types for the vendored original Kasane drawing code; paint.ts gives the typed entry point.
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export declare function paintKasane(ctx: Ctx, width: number, height: number, stops: string[], divs: number[] | undefined, params: unknown, still?: boolean): void;
