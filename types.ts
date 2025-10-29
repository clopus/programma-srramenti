
export interface Commessa {
  id: number;
  name: string;
}

export type FrameType = 'apribile' | 'fisso';
export type FrameCategory = 'porta' | 'finestra';
export type Sashes = 1 | 2;

export interface Serramento {
  id: string; // Unique identifier
  luceWidth: number | string;
  luceHeight: number | string;
  frameType: FrameType;
  category: FrameCategory;
  additionalRails: number | string;
  sashes: Sashes;
  quantity: number | string;
  thickness: number | string;
  apertura: string;
  note: string;
}

// --- Tipi per la distinta dei pezzi ---

export interface CalculatedPiece {
  length: number;
  count: number;
  type: 'anta' | 'traverso';
}

export interface PartCollection {
  finestraTelaio: CalculatedPiece[];
  finestraCassa: CalculatedPiece[];
  portaTelaio: CalculatedPiece[];
  portaCassa: CalculatedPiece[];
}

export interface AggregatedParts {
  [thickness: string]: PartCollection;
}

// --- Tipi per le misure dei vetri ---
export interface CalculatedGlass {
  serramentoId: string;
  description: string;
  width: number;
  height: number;
  quantity: number;
  luceWidth: number | string;
  luceHeight: number | string;
  warning?: string;
}

// --- Tipi per la persistenza dei dati ---
export interface AppData {
  commesse: Commessa[];
  serramentiByCommessa: Record<number, Serramento[]>;
}