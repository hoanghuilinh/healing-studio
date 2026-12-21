// Loose types for the original 16-bit export; png16.ts gives the typed entry point.
export declare function png16(
  width: number,
  height: number,
  picture: { type: 'RANG' | 'BOKASHI' | 'MELT'; stops: string[]; divs?: number[]; rang?: object; bokashi?: object; flow?: object },
  flowT?: number,
): Promise<Blob | null>;
export declare function canPng16(): boolean;
