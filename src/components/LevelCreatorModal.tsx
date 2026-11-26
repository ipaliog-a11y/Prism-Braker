import React, { useCallback, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Dices,
  Eraser,
  FlipHorizontal2,
  FolderPlus,
  Layers,
  LayoutGrid,
  Pencil,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  createEmptyGrid,
  EDITOR_COLS,
  EDITOR_ROWS,
  generateRandomSeed,
  generateSeededLevelRows,
  type SeedDensity,
  type SeedPatternStyle,
} from '../game/seedGenerator';
import type { CustomLevel, CustomLevelGroup } from '../game/types';

type CreatorTab = 'editor' | 'levels' | 'groups';

interface LevelCreatorModalProps {
  isDark: boolean;
  levels: CustomLevel[];
  groups: CustomLevelGroup[];
  onSaveLevel: (level: CustomLevel) => void;
  onDeleteLevel: (id: string) => void;
  onSaveGroup: (group: CustomLevelGroup) => void;
  onDeleteGroup: (id: string) => void;
  onPlayLevels: (levels: CustomLevel[], groupName?: string | null) => void;
  onClose: () => void;
}

interface BrushDef {
  code: string;
  label: string;
  colorDark: string;
  colorLight: string;
  kind: 'standard' | 'armored' | 'heavy' | 'explosive' | 'indestructible' | 'erase';
}

const BRUSHES: BrushDef[] = [
  { code: '1', label: 'Cyan', colorDark: '#22D3EE', colorLight: '#0284C7', kind: 'standard' },
  { code: '2', label: 'Sky', colorDark: '#38BDF8', colorLight: '#2563EB', kind: 'standard' },
  { code: '3', label: 'Violet', colorDark: '#818CF8', colorLight: '#7C3AED', kind: 'standard' },
  { code: '4', label: 'Rose', colorDark: '#F43F5E', colorLight: '#E11D48', kind: 'standard' },
  { code: '5', label: 'Amber', colorDark: '#FBBF24', colorLight: '#D97706', kind: 'standard' },
  { code: '6', label: 'Emerald', colorDark: '#34D399', colorLight: '#059669', kind: 'standard' },
  { code: 'A', label: 'Armor 2HP', colorDark: '#475569', colorLight: '#64748B', kind: 'armored' },
  { code: 'H', label: 'Heavy 3HP', colorDark: '#334155', colorLight: '#475569', kind: 'heavy' },
  { code: 'E', label: 'Explosive', colorDark: '#F97316', colorLight: '#EA580C', kind: 'explosive' },
  { code: 'X', label: 'Bumper', colorDark: '#1E293B', colorLight: '#94A3B8', kind: 'indestructible' },
  { code: '.', label: 'Erase', colorDark: 'transparent', colorLight: 'transparent', kind: 'erase' },
];

const BRUSH_MAP = new Map<string, BrushDef>(BRUSHES.map((b) => [b.code, b]));

function countDestructible(rows: string[]): number {
  let total = 0;
  for (const row of rows) {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch !== '.' && ch !== ' ' && ch !== 'X') total++;
    }
  }
  return total;
}

const LevelThumbnail: React.FC<{ rows: string[]; isDark: boolean; className?: string }> = ({
  rows,
  isDark,
  className = 'w-full aspect-[12/6]',
}) => {
  return (
    <div
      className={`${className} rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070B14] p-1.5 grid gap-[2px]`}
      style={{
        gridTemplateColumns: `repeat(${EDITOR_COLS}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${EDITOR_ROWS}, minmax(0, 1fr))`,
      }}
      aria-hidden="true"
    >
      {rows.slice(0, EDITOR_ROWS).map((row, r) =>
        Array.from({ length: EDITOR_COLS }).map((_, c) => {
          const ch = row[c] ?? '.';
          const brush = BRUSH_MAP.get(ch);
          if (!brush || ch === '.') {
            return <span key={`${r}-${c}`} className="rounded-[1px] bg-slate-200/40 dark:bg-slate-800/30" />;
          }
          const bg = isDark ? brush.colorDark : brush.colorLight;
          return (
            <span
              key={`${r}-${c}`}
              className="rounded-[1.5px]"
              style={{
                backgroundColor: bg,
                boxShadow: ch === 'E' ? `0 0 4px ${bg}` : undefined,
              }}
            />
          );
        })
      )}
    </div>
  );
};

export const LevelCreatorModal: React.FC<LevelCreatorModalProps> = ({
  isDark,
  levels,
  groups,
  onSaveLevel,
  onDeleteLevel,
  onSaveGroup,
  onDeleteGroup,
  onPlayLevels,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CreatorTab>('editor');

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [levelName, setLevelName] = useState('Custom Arena');
  const [rows, setRows] = useState<string[]>(() =>
    generateSeededLevelRows('PRISM-1024', 'mirror', 'balanced')
  );
  const [history, setHistory] = useState<string[][]>([]);
  const [selectedBrush, setSelectedBrush] = useState<string>('1');
  const [mirrorX, setMirrorX] = useState(true);
  const [seedInput, setSeedInput] = useState('PRISM-1024');
  const [seedStyle, setSeedStyle] = useState<SeedPatternStyle>('auto');
  const [seedDensity, setSeedDensity] = useState<SeedDensity>('balanced');
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Groups tab state
  const [newGroupName, setNewGroupName] = useState('');
  const [addingToGroupId, setAddingToGroupId] = useState<string | null>(null);

  const isPaintingRef = useRef(false);
  const paintCharRef = useRef<string>('1');
  const strokeSavedRef = useRef(false);

  const destructibleCount = useMemo(() => countDestructible(rows), [rows]);
  const levelMap = useMemo(() => new Map(levels.map((l) => [l.id, l])), [levels]);

  const pushHistory = useCallback((snapshot: string[]) => {
    setHistory((prev) => [...prev.slice(-19), snapshot]);
  }, []);

  const applyCell = useCallback(
    (r: number, c: number, ch: string) => {
      setRows((prev) => {
        const next = [...prev];
        const chars = next[r].split('');
        let changed = false;
        if (chars[c] !== ch) {
          chars[c] = ch;
          changed = true;
        }
        if (mirrorX) {
          const mc = EDITOR_COLS - 1 - c;
          if (chars[mc] !== ch) {
            chars[mc] = ch;
            changed = true;
          }
        }
        if (!changed) return prev;
        next[r] = chars.join('');
        return next;
      });
    },
    [mirrorX]
  );

  const handleCellPointerDown = (r: number, c: number, rightClick: boolean) => {
    const paintChar = rightClick ? '.' : selectedBrush;
    isPaintingRef.current = true;
    paintCharRef.current = paintChar;
    if (!strokeSavedRef.current) {
      pushHistory(rows);
      strokeSavedRef.current = true;
    }
    applyCell(r, c, paintChar);
  };

  const handleCellPointerEnter = (r: number, c: number) => {
    if (!isPaintingRef.current) return;
    applyCell(r, c, paintCharRef.current);
  };

  const endPaintStroke = () => {
    isPaintingRef.current = false;
    strokeSavedRef.current = false;
  };

  const handleUndo = () => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRows(last);
      return prev.slice(0, -1);
    });
  };

  const handleClearGrid = () => {
    pushHistory(rows);
    setRows(createEmptyGrid());
  };

  const handleGenerateFromSeed = (seedValue: string, style = seedStyle, density = seedDensity) => {
    pushHistory(rows);
    const cleaned = seedValue.trim().toUpperCase() || generateRandomSeed();
    setSeedInput(cleaned);
    setRows(generateSeededLevelRows(cleaned, style, density));
  };

  const handleRollRandomSeed = () => {
    const freshSeed = generateRandomSeed();
    handleGenerateFromSeed(freshSeed, seedStyle, seedDensity);
  };

  const handleSaveCurrent = () => {
    if (destructibleCount === 0) return;
    const now = new Date().toISOString();
    const existing = editingId ? levelMap.get(editingId) : undefined;
    const id = existing ? existing.id : `lvl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const level: CustomLevel = {
      id,
      name: levelName.trim().slice(0, 24) || 'Custom Arena',
      rows: [...rows],
      seed: seedInput.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    onSaveLevel(level);
    setEditingId(id);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1400);
  };

  const handleTestPlay = () => {
    if (destructibleCount === 0) return;
    const now = new Date().toISOString();
    const tempLevel: CustomLevel = {
      id: editingId ?? `preview-${Date.now()}`,
      name: levelName.trim().slice(0, 24) || 'Custom Arena',
      rows: [...rows],
      seed: seedInput.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    onPlayLevels([tempLevel], null);
  };

  const handleEditSavedLevel = (lvl: CustomLevel) => {
    setEditingId(lvl.id);
    setLevelName(lvl.name);
    setRows([...lvl.rows]);
    setSeedInput(lvl.seed ?? '');
    setHistory([]);
    setActiveTab('editor');
  };

  const handleNewBlankDraft = () => {
    setEditingId(null);
    setLevelName(`Arena ${levels.length + 1}`);
    setRows(createEmptyGrid());
    setHistory([]);
    setActiveTab('editor');
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newGroupName.trim().slice(0, 24) || `Pack ${groups.length + 1}`;
    const now = new Date().toISOString();
    onSaveGroup({
      id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      levelIds: [],
      createdAt: now,
      updatedAt: now,
    });
    setNewGroupName('');
  };

  const handleAddLevelToGroup = (group: CustomLevelGroup, levelId: string) => {
    onSaveGroup({
      ...group,
      levelIds: [...group.levelIds, levelId],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRemoveLevelAt = (group: CustomLevelGroup, index: number) => {
    const nextIds = [...group.levelIds];
    nextIds.splice(index, 1);
    onSaveGroup({
      ...group,
      levelIds: nextIds,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMoveLevelInGroup = (group: CustomLevelGroup, index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= group.levelIds.length) return;
    const nextIds = [...group.levelIds];
    const [moved] = nextIds.splice(index, 1);
    nextIds.splice(target, 0, moved);
    onSaveGroup({
      ...group,
      levelIds: nextIds,
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePlayGroup = (group: CustomLevelGroup) => {
    const resolved = group.levelIds
      .map((id) => levelMap.get(id))
      .filter((l): l is CustomLevel => Boolean(l));
    if (resolved.length === 0) return;
    onPlayLevels(resolved, group.name);
  };

  const seedStyles: Array<{ id: SeedPatternStyle; label: string }> = [
    { id: 'auto', label: 'Auto' },
    { id: 'mirror', label: 'Mirror' },
    { id: 'funnel', label: 'Funnel' },
    { id: 'vault', label: 'Vault' },
    { id: 'corridors', label: 'Lanes' },
  ];

  const densities: Array<{ id: SeedDensity; label: string }> = [
    { id: 'light', label: 'S' },
    { id: 'balanced', label: 'M' },
    { id: 'dense', label: 'L' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70"
      onClick={onClose}
      onPointerUp={endPaintStroke}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0D1322] p-4 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="creator-title"
      >
        {/* Header + 3-Tab Visual Navigation */}
        <div className="flex flex-col gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                <LayoutGrid className="w-4 h-4" />
              </span>
              <h2 id="creator-title" className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Level Creator
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close level creator"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'editor'}
              onClick={() => setActiveTab('editor')}
              className={`h-8 px-3 inline-flex items-center justify-center gap-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'editor'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Build</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'levels'}
              onClick={() => setActiveTab('levels')}
              className={`h-8 px-3 inline-flex items-center justify-center gap-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'levels'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Levels</span>
              <span className="font-mono tabular-nums text-[11px] opacity-75">{levels.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'groups'}
              onClick={() => setActiveTab('groups')}
              className={`h-8 px-3 inline-flex items-center justify-center gap-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'groups'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Groups</span>
              <span className="font-mono tabular-nums text-[11px] opacity-75">{groups.length}</span>
            </button>
          </div>
        </div>

        {/* TAB 1: INTERACTIVE LEVEL BUILDER */}
        {activeTab === 'editor' && (
          <div className="pt-3 pb-1 flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5">
            {/* Level Name & Quick Actions Row */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                maxLength={24}
                value={levelName}
                onChange={(e) => setLevelName(e.target.value)}
                placeholder="Level Name"
                aria-label="Level name"
                className="flex-1 min-w-[150px] h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />

              <button
                type="button"
                onClick={() => setMirrorX((v) => !v)}
                className={`h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  mirrorX
                    ? 'border-cyan-500/60 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                }`}
                title="Mirror horizontal painting"
                aria-pressed={mirrorX}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mirror</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                title="Undo"
                aria-label="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleClearGrid}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-rose-500/60 hover:text-rose-500 transition-colors"
                title="Clear grid"
                aria-label="Clear grid"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleSaveCurrent}
                disabled={destructibleCount === 0}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                {savedFeedback ? <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" /> : <Save className="w-3.5 h-3.5" />}
                <span>{savedFeedback ? 'Saved' : editingId ? 'Update' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleTestPlay}
                disabled={destructibleCount === 0}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-bold disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play</span>
              </button>
            </div>

            {/* Deterministic Seed Randomiser Bar (Front & Center Above Grid) */}
            <div className="rounded-xl border border-cyan-500/35 dark:border-cyan-500/30 bg-cyan-50/60 dark:bg-cyan-950/25 p-2.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-800 dark:text-cyan-300 shrink-0 mr-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Seed Randomiser</span>
                </div>

                <input
                  type="text"
                  maxLength={18}
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleGenerateFromSeed(seedInput);
                    }
                  }}
                  placeholder="PRISM-4092"
                  aria-label="Level generation seed"
                  className="w-28 sm:w-32 h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs font-bold tracking-wider text-slate-900 dark:text-white uppercase focus:outline-none focus:border-cyan-500"
                />

                <button
                  type="button"
                  onClick={() => handleGenerateFromSeed(seedInput)}
                  className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-cyan-500/60 transition-colors whitespace-nowrap"
                >
                  Apply
                </button>

                <button
                  type="button"
                  onClick={handleRollRandomSeed}
                  className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
                  title="Roll a random seed and generate a new layout"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Randomise</span>
                </button>

                {/* Density S/M/L */}
                <div className="ml-auto flex items-center gap-0.5 p-0.5 rounded-lg bg-white/80 dark:bg-slate-950 border border-slate-300/80 dark:border-slate-800">
                  {densities.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSeedDensity(d.id);
                        handleGenerateFromSeed(seedInput, seedStyle, d.id);
                      }}
                      className={`h-6.5 w-6.5 rounded-md font-mono text-[11px] font-bold transition-colors ${
                        seedDensity === d.id
                          ? 'bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title={`Density: ${d.id}`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Archetype Style Selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                {seedStyles.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSeedStyle(st.id);
                      handleGenerateFromSeed(seedInput, st.id, seedDensity);
                    }}
                    className={`h-6.5 px-2.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      seedStyle === st.id
                        ? 'bg-slate-900 dark:bg-cyan-400 text-white dark:text-slate-950'
                        : 'bg-white/90 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Block Swatch Palette */}
            <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Block palette">
              {BRUSHES.map((brush) => {
                const active = selectedBrush === brush.code;
                const fill = isDark ? brush.colorDark : brush.colorLight;
                return (
                  <button
                    key={brush.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedBrush(brush.code)}
                    title={brush.label}
                    className={`h-8 px-2 inline-flex items-center gap-1.5 rounded-lg border text-xs font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'border-cyan-500 bg-cyan-50/80 dark:bg-cyan-950/50 text-slate-900 dark:text-white ring-1 ring-cyan-500/60'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    {brush.kind === 'erase' ? (
                      <Eraser className="w-3.5 h-3.5" />
                    ) : (
                      <span
                        className="w-5 h-3.5 rounded-[3px] relative inline-flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: fill,
                          border:
                            brush.kind === 'armored' || brush.kind === 'heavy'
                              ? '1.5px solid rgba(255,255,255,0.65)'
                              : brush.kind === 'indestructible'
                                ? '1.5px solid rgba(148,163,184,0.85)'
                                : undefined,
                        }}
                      >
                        {brush.kind === 'explosive' && (
                          <span className="w-1.5 h-1.5 rotate-45 bg-amber-100 block" />
                        )}
                        {brush.kind === 'armored' && (
                          <span className="text-[8px] font-mono font-bold text-white leading-none">2</span>
                        )}
                        {brush.kind === 'heavy' && (
                          <span className="text-[8px] font-mono font-bold text-white leading-none">3</span>
                        )}
                        {brush.kind === 'indestructible' && (
                          <span className="w-3 h-[1.5px] -rotate-45 bg-slate-300 dark:bg-slate-400 block" />
                        )}
                      </span>
                    )}
                    {brush.kind !== 'standard' && (
                      <span className="text-[11px]">
                        {brush.kind === 'armored'
                          ? '2HP'
                          : brush.kind === 'heavy'
                            ? '3HP'
                            : brush.kind === 'explosive'
                              ? 'TNT'
                              : brush.kind === 'indestructible'
                                ? 'Wall'
                                : 'Erase'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Interactive 12x8 Paint Grid */}
            <div
              className="rounded-xl border border-slate-300 dark:border-slate-700/80 bg-slate-100 dark:bg-[#070B14] p-2 select-none touch-none"
              onContextMenu={(e) => e.preventDefault()}
              onPointerLeave={endPaintStroke}
            >
              <div
                className="grid gap-1"
                style={{
                  gridTemplateColumns: `repeat(${EDITOR_COLS}, minmax(0, 1fr))`,
                }}
              >
                {rows.map((row, r) =>
                  Array.from({ length: EDITOR_COLS }).map((_, c) => {
                    const ch = row[c] ?? '.';
                    const brush = BRUSH_MAP.get(ch);
                    const fill = brush ? (isDark ? brush.colorDark : brush.colorLight) : 'transparent';
                    const isMidAxis = mirrorX && c === EDITOR_COLS / 2 - 1;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          handleCellPointerDown(r, c, e.button === 2);
                        }}
                        onPointerEnter={() => handleCellPointerEnter(r, c)}
                        className={`h-6 sm:h-7 rounded-[4px] border relative flex items-center justify-center transition-transform active:scale-95 ${
                          ch === '.'
                            ? 'border-slate-300/60 dark:border-slate-800/80 bg-white/50 dark:bg-slate-900/40 hover:border-cyan-500/50'
                            : 'border-white/25 dark:border-white/20 shadow-xs'
                        } ${isMidAxis ? 'mr-0.5' : ''}`}
                        style={
                          ch !== '.'
                            ? {
                                backgroundColor: fill,
                                boxShadow: ch === 'E' ? `0 0 8px ${fill}88` : undefined,
                              }
                            : undefined
                        }
                        aria-label={`Row ${r + 1} Column ${c + 1}`}
                      >
                        {ch === 'E' && (
                          <span className="w-2 h-2 rotate-45 bg-amber-100/95 block pointer-events-none" />
                        )}
                        {ch === 'A' && (
                          <span className="font-mono text-[10px] font-bold text-white/90 pointer-events-none">2</span>
                        )}
                        {ch === 'H' && (
                          <span className="font-mono text-[10px] font-bold text-white/95 pointer-events-none">3</span>
                        )}
                        {ch === 'X' && (
                          <span className="w-4 h-[2px] -rotate-45 bg-slate-300/80 dark:bg-slate-400/75 block pointer-events-none" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 px-0.5">
                <span>12×8</span>
                <span>{destructibleCount} blocks</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SAVED CUSTOM LEVELS */}
        {activeTab === 'levels' && (
          <div className="py-4 flex-1 min-h-0 overflow-y-auto flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                {levels.length} saved
              </span>
              <button
                type="button"
                onClick={handleNewBlankDraft}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Level</span>
              </button>
            </div>

            {levels.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center gap-3">
                <LayoutGrid className="w-8 h-8 text-slate-400 dark:text-slate-600" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No custom levels yet
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('editor')}
                  className="h-9 px-4 rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 text-xs font-semibold"
                >
                  Open Builder
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {levels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-3 flex flex-col gap-2.5"
                  >
                    <LevelThumbnail rows={lvl.rows} isDark={isDark} />

                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {lvl.name}
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {countDestructible(lvl.rows)} blocks{lvl.seed ? ` · ${lvl.seed}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onPlayLevels([lvl], null)}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 transition-colors"
                          title="Play level"
                          aria-label={`Play ${lvl.name}`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current translate-x-0.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditSavedLevel(lvl)}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-cyan-500/60 transition-colors"
                          title="Edit level"
                          aria-label={`Edit ${lvl.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingId === lvl.id) setEditingId(null);
                            onDeleteLevel(lvl.id);
                          }}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:border-rose-500/60 hover:text-rose-500 transition-colors"
                          title="Delete level"
                          aria-label={`Delete ${lvl.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CUSTOM LEVEL GROUPS / PLAYLISTS */}
        {activeTab === 'groups' && (
          <div className="py-4 flex-1 min-h-0 overflow-y-auto flex flex-col gap-3.5">
            {/* Create Group Form */}
            <form onSubmit={handleCreateGroup} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={24}
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="New Group Name"
                aria-label="New group name"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Create Group</span>
              </button>
            </form>

            {groups.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center gap-2.5">
                <Layers className="w-8 h-8 text-slate-400 dark:text-slate-600" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No custom groups yet
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {groups.map((grp) => {
                  const resolvedLevels = grp.levelIds
                    .map((id, idx) => ({ id, idx, level: levelMap.get(id) }))
                    .filter((item): item is { id: string; idx: number; level: CustomLevel } => Boolean(item.level));
                  const isPicking = addingToGroupId === grp.id;

                  return (
                    <div
                      key={grp.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-3.5 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {grp.name}
                          </div>
                          <div className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                            {resolvedLevels.length} {resolvedLevels.length === 1 ? 'stage' : 'stages'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setAddingToGroupId(isPicking ? null : grp.id)}
                            disabled={levels.length === 0}
                            className={`h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                              isPicking
                                ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePlayGroup(grp)}
                            disabled={resolvedLevels.length === 0}
                            className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-bold disabled:opacity-40 transition-colors whitespace-nowrap"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Play</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteGroup(grp.id)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:border-rose-500/60 hover:text-rose-500 transition-colors"
                            title="Delete group"
                            aria-label={`Delete ${grp.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Quick Level Picker for Group */}
                      {isPicking && (
                        <div className="p-2.5 rounded-lg border border-cyan-500/30 bg-white dark:bg-slate-950/80 grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {levels.map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => handleAddLevelToGroup(grp, lvl.id)}
                              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-cyan-500/70 bg-slate-50 dark:bg-slate-900 flex flex-col gap-1.5 text-left transition-colors"
                            >
                              <LevelThumbnail rows={lvl.rows} isDark={isDark} className="w-full aspect-[12/5]" />
                              <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                                <span className="truncate">{lvl.name}</span>
                                <Plus className="w-3 h-3 text-cyan-500 shrink-0" />
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Ordered Stage Queue inside Group */}
                      {resolvedLevels.length > 0 && (
                        <div className="space-y-1.5">
                          {resolvedLevels.map((item, orderIdx) => (
                            <div
                              key={`${item.id}-${item.idx}`}
                              className="flex items-center gap-2.5 p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60"
                            >
                              <span className="font-mono tabular-nums text-[11px] font-bold text-slate-400 w-5 text-center shrink-0">
                                {orderIdx + 1}
                              </span>
                              <LevelThumbnail
                                rows={item.level.rows}
                                isDark={isDark}
                                className="w-16 aspect-[12/6] shrink-0"
                              />
                              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate flex-1">
                                {item.level.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={orderIdx === 0}
                                  onClick={() => handleMoveLevelInGroup(grp, item.idx, -1)}
                                  className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                                  aria-label="Move up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={orderIdx === resolvedLevels.length - 1}
                                  onClick={() => handleMoveLevelInGroup(grp, item.idx, 1)}
                                  className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                                  aria-label="Move down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveLevelAt(grp, item.idx)}
                                  className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                  aria-label="Remove from group"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
