// Loose types for the vendored original Melt data; melt.ts gives the typed entry point.
export declare function meltNorm(p: unknown): Record<string, number>;
export declare const MELT_DIALS: { key: string; label: string; group: string; min: number; max: number; rest: number; unit: string; hint: string }[];
export declare const MELT_DEFAULTS: Record<string, number>;
export declare const MELT_PALETTES: { id: string; name: string; stops: string[]; ink: string }[];
export declare const MELT_SPEED_DEFAULT: number;
export declare const MELT_STILL_T: number;
export declare const MELT_MAX_COLOURS: number;
