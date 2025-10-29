import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Commessa, Serramento, FrameType, FrameCategory, Sashes, AggregatedParts, CalculatedPiece, PartCollection, CalculatedGlass, AppData } from './types';
import WelcomePage from './components/WelcomePage';

const STORAGE_KEY = 'gestionePreventiviData';

const initialFormState: Omit<Serramento, 'id'> = {
  luceWidth: '',
  luceHeight: '',
  frameType: 'apribile',
  category: 'finestra',
  additionalRails: 0,
  sashes: 1,
  quantity: 1,
  thickness: 83,
  apertura: '',
  note: '',
};

// Helper function to add and aggregate pieces
const addPiece = (pieces: CalculatedPiece[], newPiece: CalculatedPiece) => {
    const existingPiece = pieces.find(p => p.length === newPiece.length && p.type === newPiece.type);
    if (existingPiece) {
        existingPiece.count += newPiece.count;
    } else {
        pieces.push(newPiece);
    }
};


const App: React.FC = () => {
  // --- STATE MANAGEMENT ---
  const [currentPage, setCurrentPage] = useState<'welcome' | 'app'>('welcome');
  const [commesse, setCommesse] = useState<Commessa[]>([]);
  const [serramentiByCommessa, setSerramentiByCommessa] = useState<Record<number, Serramento[]>>({});
  const [selectedCommessaId, setSelectedCommessaId] = useState<number | null>(null);
  const [newCommessaName, setNewCommessaName] = useState('');

  const [formState, setFormState] = useState<Omit<Serramento, 'id'>>(initialFormState);
  const [error, setError] = useState<string>('');
  const [isDataLoaded, setIsDataLoaded] = useState(false); // Flag to prevent saving before initial load

  // --- DATA PERSISTENCE ---
  // Load data ONLY once on component mount
  useEffect(() => {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY);
      if (savedData) {
        const data = JSON.parse(savedData) as any; // Use 'any' to check for old/new properties
        // Data validation to prevent crashes from malformed stored data
        if (data && typeof data === 'object') {
            // Check for new structure first, then fall back to old for compatibility
            if (Array.isArray(data.commesse)) {
                setCommesse(data.commesse);
            } else if (Array.isArray(data.customers)) {
                setCommesse(data.customers); // Load old data into new state
            }
            if (data.serramentiByCommessa && typeof data.serramentiByCommessa === 'object' && !Array.isArray(data.serramentiByCommessa)) {
                setSerramentiByCommessa(data.serramentiByCommessa);
            } else if (data.serramentiByCustomer && typeof data.serramentiByCustomer === 'object' && !Array.isArray(data.serramentiByCustomer)) {
                setSerramentiByCommessa(data.serramentiByCustomer); // Load old data into new state
            }
        }
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
      // Clear corrupted data to allow a fresh start
      localStorage.removeItem(STORAGE_KEY);
    } finally {
        setIsDataLoaded(true); // Mark data as loaded (or attempted)
    }
  }, []);
  
  // Save data whenever it changes, but only after initial load is complete
  useEffect(() => {
    if (!isDataLoaded) {
      return; // Don't save until data has been loaded from localStorage
    }
    try {
      const data: AppData = { commesse, serramentiByCommessa };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Failed to save data to localStorage", error);
    }
  }, [commesse, serramentiByCommessa, isDataLoaded]);

  const currentSerramenti = useMemo(() => {
    if (!selectedCommessaId) return [];
    return serramentiByCommessa[selectedCommessaId] || [];
  }, [selectedCommessaId, serramentiByCommessa]);

  // --- HANDLERS ---
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    // Unified handler for custom radio toggles and standard inputs
    if (name === 'sashes' || name === 'frameType' || name === 'category') {
        const val = name === 'sashes' ? parseInt(value, 10) as Sashes : value as FrameType | FrameCategory;

        setFormState(prev => {
            const newState = { ...prev, [name]: val };
            if (name === 'frameType' && value === 'fisso') {
                newState.category = 'finestra';
            }
            if (name === 'category' && value === 'finestra') {
                newState.additionalRails = 0;
            }
            return newState;
        });
        return;
    }
    
    setFormState(prev => ({ ...prev, [name]: value }));
  }, []);
  
  const handleSaveCommessa = () => {
    if (newCommessaName.trim()) {
        const newCommessa: Commessa = {
            id: Date.now(),
            name: newCommessaName.trim(),
        };
        setCommesse(prev => [...prev, newCommessa]);
        setSerramentiByCommessa(prev => ({...prev, [newCommessa.id]: []}));
        setSelectedCommessaId(newCommessa.id);
        setNewCommessaName('');
    }
  };
  
  const handleDeleteCommessa = () => {
    if (!selectedCommessaId) return;

    const commessaToDelete = commesse.find(c => c.id === selectedCommessaId);
    if (!commessaToDelete) return;

    if (window.confirm(`Sei sicuro di voler eliminare la commessa "${commessaToDelete.name}" e tutti i suoi dati? L'azione è irreversibile.`)) {
        const idToDelete = selectedCommessaId;

        // Remove commessa and its data
        setCommesse(prev => prev.filter(c => c.id !== idToDelete));
        setSerramentiByCommessa(prev => {
            const newState = { ...prev };
            delete newState[idToDelete];
            return newState;
        });

        // Reset selection
        setSelectedCommessaId(null);
    }
  };

  const handleAddSerramento = () => {
    setError('');
     if (!selectedCommessaId) {
        setError('Seleziona o crea una commessa prima di aggiungere un serramento.');
        return;
    }

    const { luceWidth, luceHeight, quantity, thickness } = formState;

    if (!luceWidth || !luceHeight || !quantity || !thickness || Number(luceWidth) <= 0 || Number(luceHeight) <= 0 || Number(quantity) <= 0 || Number(thickness) <= 0) {
        setError('Tutti i campi numerici sono obbligatori e devono essere maggiori di zero.');
        return;
    }
    
    const newSerramento: Serramento = {
        id: `ser-${Date.now()}`,
        ...formState
    };
    
    setSerramentiByCommessa(prev => {
        const currentList = prev[selectedCommessaId] || [];
        return {
            ...prev,
            [selectedCommessaId]: [...currentList, newSerramento]
        };
    });

    setFormState(prev => ({
        ...prev,
        luceWidth: '',
        luceHeight: '',
        apertura: '',
        note: '',
        quantity: 1,
    }));
  };

  const handleDeleteSerramento = (id: string) => {
    if (!selectedCommessaId) return;
    setSerramentiByCommessa(prev => {
        const currentList = prev[selectedCommessaId] || [];
        return {
            ...prev,
            [selectedCommessaId]: currentList.filter(s => s.id !== id)
        };
    });
  };

  // --- CALCULATION LOGIC (UNCHANGED) ---
  const calculationResults = useMemo(() => {
    const telaioPartsByThickness: AggregatedParts = {};
    const cassaAnte: CalculatedPiece[] = [];
    const cassaTraversiMap: { [length: number]: { finestraCount: number; portaCount: number } } = {};

    currentSerramenti.forEach(s => {
        const h = parseFloat(String(s.luceHeight)) || 0;
        const w = parseFloat(String(s.luceWidth)) || 0;
        const qty = parseInt(String(s.quantity), 10) || 0;
        const addRails = parseInt(String(s.additionalRails), 10) || 0;
        const thick = s.thickness.toString();

        if (h <= 0 || w <= 0 || qty <= 0 || !thick) {
            return; // Skip invalid entries
        }
        if (!telaioPartsByThickness[thick]) {
            telaioPartsByThickness[thick] = {
                finestraTelaio: [],
                finestraCassa: [],
                portaTelaio: [],
                portaCassa: []
            };
        }
        const targetTelaio = telaioPartsByThickness[thick];

        if (s.frameType === 'fisso') {
            const targetCollection = s.category === 'finestra' ? targetTelaio.finestraTelaio : targetTelaio.portaTelaio;
            addPiece(targetCollection, { length: h + 7, count: 2 * qty, type: 'anta' });
            addPiece(targetCollection, { length: w + 14, count: 2 * qty, type: 'traverso' });
        } else { // 'apribile'
            if (s.category === 'finestra') {
                if (s.sashes === 1) {
                    addPiece(targetTelaio.finestraTelaio, { length: h - 0.4, count: 2 * qty, type: 'anta' });
                    addPiece(targetTelaio.finestraTelaio, { length: w + 7.8, count: 2 * qty, type: 'traverso' });
                } else { // sashes === 2
                    addPiece(targetTelaio.finestraTelaio, { length: h - 0.4, count: 4 * qty, type: 'anta' });
                    addPiece(targetTelaio.finestraTelaio, { length: (w + 10.6) / 2, count: 4 * qty, type: 'traverso' });
                }
            } else { // category === 'porta'
                if (s.sashes === 1) {
                    addPiece(targetTelaio.portaTelaio, { length: h + 3.4, count: 2 * qty, type: 'anta' });
                    addPiece(targetTelaio.portaTelaio, { length: w + 7.8, count: (2 + addRails) * qty, type: 'traverso' });
                } else { // sashes === 2
                    addPiece(targetTelaio.portaTelaio, { length: h + 3.4, count: 2 * qty, type: 'anta' });
                    addPiece(targetTelaio.portaTelaio, { length: (w + 10.6) / 2, count: (4 + (addRails * 2)) * qty, type: 'traverso' });
                }
            }
        }
        
        if (s.frameType === 'apribile') {
            addPiece(cassaAnte, { length: h + 7, count: 2 * qty, type: 'anta' });

            const traversoLength = w + 14;
            if (!cassaTraversiMap[traversoLength]) {
                cassaTraversiMap[traversoLength] = { finestraCount: 0, portaCount: 0 };
            }
            if (s.category === 'finestra') {
                cassaTraversiMap[traversoLength].finestraCount += 2 * qty;
            } else { // 'porta'
                cassaTraversiMap[traversoLength].portaCount += 1 * qty;
            }
        }
    });

    for (const thick in telaioPartsByThickness) {
        Object.values(telaioPartsByThickness[thick]).forEach(arr => {
            arr.sort((a, b) => {
                if (a.type < b.type) return -1;
                if (a.type > b.type) return 1;
                return a.length - b.length;
            });
        });
    }

    cassaAnte.sort((a, b) => a.length - b.length);

    interface SpecialTraverso { length: number; finestraCount: number; portaCount: number; }
    const cassaTraversi: SpecialTraverso[] = Object.entries(cassaTraversiMap)
        .map(([length, counts]) => ({
            length: parseFloat(length),
            ...counts,
        }))
        .sort((a, b) => a.length - b.length);

    const unifiedCassaParts = {
        ante: cassaAnte,
        traversi: cassaTraversi,
    };

    return { telaioPartsByThickness, unifiedCassaParts };
  }, [currentSerramenti]);

  const calculatedGlassSizes = useMemo<CalculatedGlass[]>(() => {
    return currentSerramenti
      .map((s): CalculatedGlass | null => {
        const h = parseFloat(String(s.luceHeight)) || 0;
        const w = parseFloat(String(s.luceWidth)) || 0;
        const qty = parseInt(String(s.quantity), 10) || 0;
        const addRails = parseInt(String(s.additionalRails), 10) || 0;
        const thickness = parseFloat(String(s.thickness)) || 0;

        if (h <= 0 || w <= 0 || qty <= 0 || thickness <= 0) return null;
        
        const description = `${s.category} ${s.frameType === 'apribile' ? (s.sashes > 1 ? `${s.sashes} ante` : `1 anta`) : s.frameType} (${s.luceWidth}x${s.luceHeight} cm)`;
        let glassQtyPerSerramento = s.sashes || 1;
        if (s.frameType === 'fisso') glassQtyPerSerramento = 1;

        if (s.category === 'porta' && addRails > 0) {
          return {
            serramentoId: s.id, description, width: 0, height: 0, quantity: qty * glassQtyPerSerramento,
            luceWidth: s.luceWidth, luceHeight: s.luceHeight,
            warning: 'Calcolo del vetro non disponibile a causa dei traversi aggiuntivi. Verificare manually.',
          };
        }
        const deduction = (((thickness / 10) - 2.1) * 2);
        let antaTelaioLength = 0, traversoTelaioLength = 0;

        if (s.frameType === 'fisso') {
            antaTelaioLength = h + 7; traversoTelaioLength = w + 14;
        } else {
            if (s.category === 'finestra') {
                antaTelaioLength = h - 0.4;
                traversoTelaioLength = s.sashes === 1 ? w + 7.8 : (w + 10.6) / 2;
            } else {
                antaTelaioLength = h + 3.4;
                traversoTelaioLength = s.sashes === 1 ? w + 7.8 : (w + 10.6) / 2;
            }
        }
        
        const vetroWidth = traversoTelaioLength - deduction, vetroHeight = antaTelaioLength - deduction;
        
        if (vetroWidth <= 0 || vetroHeight <= 0) {
          return {
            serramentoId: s.id, description, width: 0, height: 0, quantity: qty * glassQtyPerSerramento,
            luceWidth: s.luceWidth, luceHeight: s.luceHeight,
            warning: `Calcolo non possibile: le misure del serramento (${w}x${h} cm) o lo spessore (${thickness}mm) risultano in dimensioni del vetro negative o nulle.`,
          };
        }

        return {
          serramentoId: s.id, description, width: vetroWidth, height: vetroHeight, quantity: qty * glassQtyPerSerramento,
          luceWidth: s.luceWidth, luceHeight: s.luceHeight, warning: undefined,
        };
      })
      .filter((s): s is CalculatedGlass => s !== null);
  }, [currentSerramenti]);


  // --- RENDER ---
  if (currentPage === 'welcome') {
    return <WelcomePage onStart={() => setCurrentPage('app')} />;
  }

  const { telaioPartsByThickness, unifiedCassaParts } = calculationResults;
  const hasTelaioParts = Object.values(telaioPartsByThickness).some(
    (collection: PartCollection) => collection.finestraTelaio.length > 0 || collection.portaTelaio.length > 0
  );
  const hasCassaParts = unifiedCassaParts.ante.length > 0 || unifiedCassaParts.traversi.length > 0;
  
  const selectedCommessaName = commesse.find(c => c.id === selectedCommessaId)?.name;

  return (
    <div className="min-h-screen container mx-auto p-4 sm:p-6 lg:p-8">
      {/* --- PRINT HEADER --- */}
      <div className="hidden print-only text-center mb-8">
        <h1 className="text-3xl font-bold">Distinta di Taglio Serramenti</h1>
        {selectedCommessaName && <h2 className="text-xl mt-2">Commessa: {selectedCommessaName}</h2>}
        <p className="mt-1">Data: {new Date().toLocaleDateString('it-IT')}</p>
      </div>

      <main className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* --- LEFT COLUMN: INPUTS --- */}
        <div className="lg:col-span-2 space-y-8 no-print">
            <header className="text-center lg:text-left">
                <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-teal-400 tracking-tight">
                Calcolo Serramenti
                </h1>
                <p className="text-slate-500 dark:text-gray-400 mt-1">Gestisci le commesse e inserisci i dati di taglio.</p>
            </header>

            {/* 1. Commessa Sector */}
            <SectionCard title="1. Commessa">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <InputLabel htmlFor="new-commessa">Nuova Commessa</InputLabel>
                        <div className="flex gap-2">
                            <input
                                type="text" id="new-commessa" value={newCommessaName}
                                onChange={(e) => setNewCommessaName(e.target.value)}
                                placeholder="Nome / Riferimento"
                                className="flex-grow block w-full text-sm form-input"
                            />
                            <button onClick={handleSaveCommessa} className="btn-primary text-sm py-2 px-3">Salva</button>
                        </div>
                    </div>
                    <div>
                        <InputLabel htmlFor="existing-commessa">Carica Commessa</InputLabel>
                        <div className="flex items-center gap-2">
                            <select 
                                id="existing-commessa" value={selectedCommessaId ?? ''}
                                onChange={(e) => setSelectedCommessaId(Number(e.target.value))}
                                className="flex-grow block w-full text-sm form-input"
                            >
                                <option value="" disabled>Seleziona...</option>
                                {commesse.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <button
                                onClick={handleDeleteCommessa} disabled={!selectedCommessaId}
                                aria-label="Elimina commessa" title="Elimina commessa"
                                className="flex-shrink-0 p-2 text-slate-400 rounded-full hover:bg-slate-100 dark:hover:bg-gray-800 hover:text-red-500 dark:hover:text-red-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                            </button>
                        </div>
                    </div>
                </div>
            </SectionCard>

            {/* 2. Frame Input Sector */}
            <SectionCard title="2. Inserimento Serramento" isContentDisabled={!selectedCommessaId}>
                 <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <InputLabel htmlFor="luceWidth">Luce Base (cm)</InputLabel>
                            <input type="number" name="luceWidth" id="luceWidth" value={formState.luceWidth} onChange={handleInputChange} className="form-input" />
                        </div>
                        <div>
                            <InputLabel htmlFor="luceHeight">Luce Altezza (cm)</InputLabel>
                            <input type="number" name="luceHeight" id="luceHeight" value={formState.luceHeight} onChange={handleInputChange} className="form-input" />
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                       <div>
                          <InputLabel>Tipologia</InputLabel>
                          <RadioToggle>
                            <RadioOption name="frameType" id="apribile" value="apribile" checked={formState.frameType === 'apribile'} onChange={handleInputChange} label="Apribile" />
                            <RadioOption name="frameType" id="fisso" value="fisso" checked={formState.frameType === 'fisso'} onChange={handleInputChange} label="Fisso" />
                          </RadioToggle>
                       </div>
                       {formState.frameType === 'apribile' && (
                         <div>
                           <InputLabel>Categoria</InputLabel>
                           <RadioToggle>
                             <RadioOption name="category" id="finestra" value="finestra" checked={formState.category === 'finestra'} onChange={handleInputChange} label="Finestra" />
                             <RadioOption name="category" id="porta" value="porta" checked={formState.category === 'porta'} onChange={handleInputChange} label="Porta" />
                           </RadioToggle>
                         </div>
                       )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                        { formState.frameType === 'apribile' && (
                            <div>
                                <InputLabel>Numero Ante</InputLabel>
                                <RadioToggle>
                                    <RadioOption name="sashes" id="sash1" value="1" checked={formState.sashes === 1} onChange={handleInputChange} label="1 Anta" />
                                    <RadioOption name="sashes" id="sash2" value="2" checked={formState.sashes === 2} onChange={handleInputChange} label="2 Ante" />
                                </RadioToggle>
                            </div>
                        )}
                        {formState.category === 'porta' && formState.frameType === 'apribile' && (
                            <div>
                                <InputLabel htmlFor="additionalRails">Traversi Aggiuntivi</InputLabel>
                                <input type="number" name="additionalRails" id="additionalRails" min="0" value={formState.additionalRails} onChange={handleInputChange} className="form-input" />
                            </div>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <InputLabel htmlFor="quantity">Quantità Fori Uguali</InputLabel>
                            <input type="number" name="quantity" id="quantity" min="1" value={formState.quantity} onChange={handleInputChange} className="form-input" />
                        </div>
                        <div>
                            <InputLabel htmlFor="thickness">Spessore (mm)</InputLabel>
                            <input type="number" name="thickness" id="thickness" value={formState.thickness} onChange={handleInputChange} className="form-input" />
                        </div>
                    </div>
                    <div>
                        <InputLabel htmlFor="apertura">Apertura</InputLabel>
                        <input type="text" name="apertura" id="apertura" value={formState.apertura} onChange={handleInputChange} placeholder="Es. Vasistas, Scorrevoli..." className="form-input" />
                    </div>
                    <div>
                        <InputLabel htmlFor="note">Note</InputLabel>
                        <textarea name="note" id="note" rows={2} value={formState.note} onChange={handleInputChange} placeholder="Aggiungi dettagli..." className="form-input" />
                    </div>
                    {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}
                    <div className="pt-4 border-t border-slate-200 dark:border-gray-700/60">
                        <button onClick={handleAddSerramento} className="w-full btn-primary font-semibold text-base py-3 inline-flex justify-center items-center gap-2">
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
                           Aggiungi Serramento
                        </button>
                    </div>
                </div>
            </SectionCard>
        </div>

        {/* --- RIGHT COLUMN: OUTPUTS & ACTIONS --- */}
        <div className="lg:col-span-3 space-y-8">
            {/* 3. Summary Sector */}
            <section className="bg-white dark:bg-gray-900/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-gray-800 print-section">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4">Riepilogo Serramenti</h2>
                <div className="flow-root">
                    {currentSerramenti.length === 0 ? (
                        <p className="text-center text-slate-500 dark:text-gray-400 py-8">Nessun serramento aggiunto per {selectedCommessaName ? `"${selectedCommessaName}"` : "la commessa selezionata"}.</p>
                    ) : (
                        <>
                            {/* Screen View */}
                            <ul role="list" className="space-y-4 print:hidden">
                                {currentSerramenti.map(s => (
                                    <li key={s.id} className="bg-slate-50 dark:bg-gray-800/50 p-4 rounded-lg border border-slate-200 dark:border-gray-700/80">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-grow">
                                                <p className="font-semibold text-base text-indigo-600 dark:text-indigo-400 capitalize">
                                                    {s.category} {s.frameType === 'apribile' ? `- ${s.sashes} ${s.sashes > 1 ? 'ante' : 'anta'}` : s.frameType}
                                                </p>
                                                <div className="mt-2 grid grid-cols-3 gap-x-4 gap-y-2 text-sm">
                                                    <div><span className="text-slate-500 dark:text-gray-400 block">Misure Luce</span><p className="font-medium text-slate-700 dark:text-slate-300">{s.luceWidth} x {s.luceHeight} cm</p></div>
                                                    <div><span className="text-slate-500 dark:text-gray-400 block">Spessore</span><p className="font-medium text-slate-700 dark:text-slate-300">{s.thickness} mm</p></div>
                                                    <div><span className="text-slate-500 dark:text-gray-400 block">Quantità</span><p className="font-bold text-slate-800 dark:text-slate-200">{s.quantity}</p></div>
                                                    {s.apertura && (<div className="col-span-3"><span className="text-slate-500 dark:text-gray-400 block">Apertura</span><p className="font-medium text-slate-700 dark:text-slate-300">{s.apertura}</p></div>)}
                                                </div>
                                            </div>
                                            <div className="flex-shrink-0"><button onClick={() => handleDeleteSerramento(s.id)} aria-label="Elimina" className="p-1.5 text-slate-400 rounded-full hover:bg-slate-200 dark:hover:bg-gray-700 hover:text-red-500 dark:hover:text-red-400 no-print"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg></button></div>
                                        </div>
                                        {s.note && (<div className="mt-3 pt-3 border-t border-slate-200 dark:border-gray-700/60"><p className="text-sm text-slate-600 dark:text-gray-400"><span className="font-semibold text-slate-700 dark:text-slate-300">Note:</span> {s.note}</p></div>)}
                                    </li>
                                ))}
                            </ul>
                            {/* Print View */}
                             <div className="hidden print:block text-sm">
                                <div className="grid grid-cols-12 gap-x-4 font-bold border-b-2 border-black pb-2 mb-2"><span className="col-span-5">Descrizione</span><span className="col-span-2">Misure Luce</span><span className="col-span-2">Spessore</span><span className="col-span-1">Q.tà</span><span className="col-span-2">Apertura</span></div>
                                <ul role="list" className="divide-y divide-slate-200">{currentSerramenti.map(s => (<li key={s.id} className="py-2"><div className="grid grid-cols-12 gap-x-4 items-start"><span className="col-span-5 font-medium capitalize">{`${s.category} ${s.frameType === 'apribile' ? `- ${s.sashes} ${s.sashes > 1 ? 'ante' : 'anta'}` : s.frameType}`}</span><span className="col-span-2">{s.luceWidth} x {s.luceHeight} cm</span><span className="col-span-2">{s.thickness} mm</span><span className="col-span-1 font-bold">{s.quantity}</span><span className="col-span-2">{s.apertura || '-'}</span></div>{s.note && (<div className="pl-1 mt-1 text-xs text-slate-600"><strong>Note:</strong> {s.note}</div>)}</li>))}</ul>
                            </div>
                        </>
                    )}
                </div>
            </section>
            
            <div className="space-y-8 print-section">
                 {/* 4. Calculated Parts Sector */}
                <section>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4">Elenco Pezzi Necessari</h2>
                    <div className="space-y-6">
                        {!hasTelaioParts && !hasCassaParts ? (<p className="text-center text-slate-500 dark:text-gray-400 py-8">Nessun pezzo da calcolare.</p>) : (<>
                            {hasTelaioParts && Object.entries(telaioPartsByThickness).map(([thickness, collections]) => {
                                const { finestraTelaio, portaTelaio } = collections as PartCollection;
                                const telaioAnte = [...finestraTelaio, ...portaTelaio].filter(p => p.type === 'anta');
                                const telaioTraversi = [...finestraTelaio, ...portaTelaio].filter(p => p.type === 'traverso');
                                if (telaioAnte.length === 0 && telaioTraversi.length === 0) return null;
                                return (<div key={thickness} className="p-4 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700/80 rounded-lg"><h3 className="text-lg font-semibold text-indigo-700 dark:text-indigo-400 mb-3">Telaio - Spessore: {thickness} mm</h3><div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8"><SimplePartList title="Ante" parts={telaioAnte} /><SimplePartList title="Traversi" parts={telaioTraversi} /></div></div>);
                            })}
                            {hasCassaParts && (<div className="p-4 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700/80 rounded-lg"><h3 className="text-lg font-semibold text-indigo-700 dark:text-indigo-400 mb-3">Cassa</h3><div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8"><SimplePartList title="Ante" parts={unifiedCassaParts.ante} /><div><h5 className="font-bold text-slate-800 dark:text-slate-200">Traversi</h5>{unifiedCassaParts.traversi.length === 0 ? (<p className="mt-1 text-sm text-slate-500 dark:text-gray-400 italic">Nessun pezzo</p>) : (<ul className="mt-1 text-sm text-slate-600 dark:text-gray-400 space-y-1">{unifiedCassaParts.traversi.map(p => {const countDisplay = `${(p.finestraCount / 2) + p.portaCount > 0 ? `${(p.finestraCount / 2) + p.portaCount}`: ''} ${p.finestraCount/2 > 0 ? `+ ${p.finestraCount/2}`: ''}`; return (<li key={p.length} className="flex justify-between items-baseline"><span className="font-semibold text-slate-800 dark:text-slate-200">{p.length.toFixed(2)} cm</span><span className="font-bold text-slate-800 dark:text-slate-200">{countDisplay.trim()}</span></li>);})}</ul>)}</div></div></div>)}
                        </>)}
                    </div>
                </section>
                {/* 5. Glass Sizes Sector */}
                <section>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4">Misure Vetri</h2>
                    <div>
                        {calculatedGlassSizes.length === 0 ? (<p className="text-center text-slate-500 dark:text-gray-400 py-8">Nessun vetro da calcolare.</p>) : (<>
                            {/* Screen View */}
                            <ul role="list" className="space-y-3 print:hidden">{calculatedGlassSizes.map(vetro => (<li key={vetro.serramentoId} className="p-4 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700/80 rounded-lg"><p className="font-medium text-slate-900 dark:text-white capitalize text-sm">{vetro.description}</p><div className="text-sm text-slate-600 dark:text-gray-400 mt-2 sm:flex sm:items-center sm:gap-4">{vetro.width > 0 && vetro.height > 0 && (<p>Misure: <span className="font-semibold text-slate-800 dark:text-slate-200">{vetro.width.toFixed(2)} x {vetro.height.toFixed(2)} cm</span></p>)}<p>Quantità: <span className="font-bold">{vetro.quantity}</span></p></div>{vetro.warning && (<p className="mt-2 text-sm text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-900/30 p-2 rounded-md">{vetro.warning}</p>)}</li>))}</ul>
                            {/* Print View */}
                            <div className="hidden print:block text-sm"><div className="grid grid-cols-3 gap-x-4 font-bold border-b-2 border-black pb-2 mb-2"><span>Misure Luce Serramento</span><span>Misure Vetro</span><span>Quantità</span></div><ul role="list" className="divide-y divide-slate-200">{calculatedGlassSizes.map(vetro => (<li key={vetro.serramentoId} className="py-2"><div className="grid grid-cols-3 gap-x-4"><span>{vetro.luceWidth} x {vetro.luceHeight} cm</span><span>{vetro.width > 0 ? `${vetro.width.toFixed(2)} x ${vetro.height.toFixed(2)} cm` : '-'}</span><span>{vetro.quantity} pz</span></div>{vetro.warning && (<p className="mt-1 text-xs text-amber-900 bg-amber-100 p-1 rounded-sm col-span-3">{vetro.warning}</p>)}</li>))}</ul></div>
                        </>)}
                    </div>
                </section>
            </div>


            {/* Actions Sector */}
            <section className="bg-white dark:bg-gray-900/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-gray-800 no-print">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4">Azioni</h2>
                <button onClick={() => window.print()} disabled={currentSerramenti.length === 0} className="w-full btn-primary font-semibold text-base py-3 inline-flex justify-center items-center gap-2 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z" clipRule="evenodd" /></svg>
                    Stampa / Salva PDF
                </button>
            </section>
        </div>
      </main>
    </div>
  );
};

// --- STYLED COMPONENTS ---

const SectionCard: React.FC<{ title: string; children: React.ReactNode; isContentDisabled?: boolean }> = ({ title, children, isContentDisabled = false }) => (
    <section className="relative bg-white dark:bg-gray-900/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-gray-800 no-print">
        {isContentDisabled && (
            <div className="absolute inset-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm flex items-center justify-center z-10 rounded-2xl">
                <p className="text-center font-semibold text-slate-700 dark:text-gray-300 p-4 bg-slate-200/80 dark:bg-gray-950/80 rounded-lg shadow">
                    Seleziona o crea una commessa.
                </p>
            </div>
        )}
        <div className={isContentDisabled ? 'opacity-40 pointer-events-none' : ''}>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4">{title}</h2>
            {children}
        </div>
    </section>
);

const InputLabel: React.FC<{ htmlFor?: string; children: React.ReactNode }> = ({ htmlFor, children }) => (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1.5">{children}</label>
);

const RadioToggle: React.FC<{children: React.ReactNode}> = ({ children }) => (
  <div className="flex w-full rounded-lg bg-slate-100 dark:bg-gray-800 p-1 space-x-1">
    {children}
  </div>
);

const RadioOption: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, ...props }) => (
  <div className="w-full">
    <input {...props} type="radio" className="peer hidden" />
    <label htmlFor={props.id} className="block w-full text-center cursor-pointer rounded-md p-2 text-sm font-medium transition-colors text-slate-600 dark:text-gray-400 peer-checked:bg-white dark:peer-checked:bg-indigo-600 peer-checked:text-indigo-700 dark:peer-checked:text-white peer-checked:shadow-sm hover:bg-slate-200/70 dark:hover:bg-gray-700/50">
      {label}
    </label>
  </div>
);


const SimplePartList: React.FC<{ title: string; parts: CalculatedPiece[] }> = ({ title, parts }) => {
    return (
        <div>
            <h5 className="font-bold text-slate-800 dark:text-slate-200">{title}</h5>
            {parts.length === 0 ? (
                 <p className="mt-1 text-sm text-slate-500 dark:text-gray-400 italic">Nessun pezzo</p>
            ) : (
                <ul className="mt-1 text-sm text-slate-600 dark:text-gray-400 space-y-1">
                    {parts.map(p => (
                        <li key={`${p.type}-${p.length}`} className="flex justify-between items-baseline">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{p.length.toFixed(2)} cm</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{p.count}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default App;