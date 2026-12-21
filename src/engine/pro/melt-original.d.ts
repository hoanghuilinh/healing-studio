// Loose types for the vendored original Melt drawing code; paint.ts gives the typed entry point.
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export declare function paintMelt(ctx: Ctx, width: number, height: number, stops: string[], flow: unknown, time?: number): void;
