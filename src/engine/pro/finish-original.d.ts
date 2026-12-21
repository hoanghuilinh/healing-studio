// Loose types for the original Finish step; paint.ts gives the typed entry point.
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export declare function soften(ctx: Ctx, width: number, height: number, amount: number, paint: (ctx: Ctx) => void): void;
export declare function noise(ctx: Ctx, width: number, height: number, amount: number): void;
