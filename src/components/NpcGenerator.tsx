import React, { useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  Download,
  Lock,
  Plus,
  Search,
  Sparkles,
  Swords,
  Trash2,
  Unlock,
  User,
} from 'lucide-react';
import { NPC } from '../types/dnd';
import {
  ART_STYLES,
  buildImagePrompt,
  generateRandomNpc,
  RACES,
  ROLES,
} from '../data/npcTables';

interface NpcGeneratorProps {
  npcs: NPC[];
  onSaveNpc: (npc: NPC) => void;
  onDeleteNpc: (id: string) => void;
  onSendNpcToInitiative: (npc: NPC) => void;
}

export const NpcGenerator: React.FC<NpcGeneratorProps> = ({
  npcs,
  onSaveNpc,
  onDeleteNpc,
  onSendNpcToInitiative,
}) => {
  const [selectedId, setSelectedId] = useState<string>(npcs[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [lockedFields, setLockedFields] = useState<Record<string, boolean>>({});
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);

  const selectedNpc = npcs.find((n) => n.id === selectedId) ?? npcs[0];

  const filteredNpcs = npcs.filter((n) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      n.name.toLowerCase().includes(q) ||
      n.race.toLowerCase().includes(q) ||
      n.titleRole.toLowerCase().includes(q) ||
      n.locationMet.toLowerCase().includes(q)
    );
  });

  const toggleLock = (field: string) => {
    setLockedFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const updateCurrentNpc = (patch: Partial<NPC>, rebuildPrompt = true) => {
    if (!selectedNpc) return;
    const merged: NPC = { ...selectedNpc, ...patch };
    if (rebuildPrompt && patch.imagePrompt === undefined) {
      merged.imagePrompt = buildImagePrompt(merged);
    }
    onSaveNpc(merged);
  };

  const handleRerollCurrent = () => {
    const locks: Partial<NPC> = {};
    if (selectedNpc) {
      if (lockedFields.race) locks.race = selectedNpc.race;
      if (lockedFields.titleRole) locks.titleRole = selectedNpc.titleRole;
      if (lockedFields.gender) locks.gender = selectedNpc.gender;
      if (lockedFields.age) locks.age = selectedNpc.age;
      if (lockedFields.artStyle) locks.artStyle = selectedNpc.artStyle;
    }
    const generated = generateRandomNpc(locks);
    if (selectedNpc) {
      const updated: NPC = {
        ...generated,
        id: selectedNpc.id,
        createdAt: selectedNpc.createdAt,
        imageUrl: undefined,
      };
      onSaveNpc(updated);
    } else {
      onSaveNpc(generated);
      setSelectedId(generated.id);
    }
    setEnhanceError(null);
  };

  const handleCreateNewNpc = () => {
    const fresh = generateRandomNpc();
    onSaveNpc(fresh);
    setSelectedId(fresh.id);
    setEnhanceError(null);
  };

  const copyPrompt = async () => {
    if (!selectedNpc) return;
    try {
      await navigator.clipboard.writeText(selectedNpc.imagePrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const exportNpcMarkdown = () => {
    if (!selectedNpc) return;
    const md = [
      `# ${selectedNpc.name} (${selectedNpc.race} · ${selectedNpc.titleRole})`,
      `- **Geschlecht / Alter / Gesinnung:** ${selectedNpc.gender}, ${selectedNpc.age}, ${selectedNpc.alignment}`,
      `- **Statur:** ${selectedNpc.stature}`,
      `- **Haut / Schuppen / Fell:** ${selectedNpc.skinTone}`,
      `- **Haar / Bart:** ${selectedNpc.hair}`,
      `- **Augen:** ${selectedNpc.eyes}`,
      `- **Kleidung:** ${selectedNpc.clothing}`,
      `- **Besonderes Merkmal:** ${selectedNpc.distinctiveFeature}`,
      `- **Pose / Licht:** ${selectedNpc.moodPose}`,
      '',
      `## Hintergrund & Persönlichkeit`,
      `- **Hintergrund:** ${selectedNpc.background}`,
      `- **Merkmal:** ${selectedNpc.personalityTrait}`,
      `- **Ideal:** ${selectedNpc.ideal}`,
      `- **Bindung:** ${selectedNpc.bond}`,
      `- **Makel:** ${selectedNpc.flaw}`,
      `- **Geheimnis:** ${selectedNpc.secret}`,
      `- **Sprachstil:** ${selectedNpc.speechStyle}`,
      '',
      `## Bild-Prompt (${selectedNpc.artStyle})`,
      '```',
      selectedNpc.imagePrompt,
      '```',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedNpc.name.toLowerCase().replace(/\s+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEnhanceWithAi = async () => {
    if (!selectedNpc) return;
    setIsEnhancing(true);
    setEnhanceError(null);
    try {
      const response = await fetch('/api/npc-enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: selectedNpc.name,
          race: selectedNpc.race,
          role: selectedNpc.titleRole,
          gender: selectedNpc.gender,
          age: selectedNpc.age,
          appearance: `${selectedNpc.stature}, ${selectedNpc.skinTone}, ${selectedNpc.hair}, ${selectedNpc.eyes}, ${selectedNpc.moodPose}`,
          clothing: selectedNpc.clothing,
          distinctiveFeature: selectedNpc.distinctiveFeature,
          background: selectedNpc.background,
          personality: selectedNpc.personalityTrait,
          artStyle: selectedNpc.artStyle,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setEnhanceError(data.error || 'KI-Verfeinerung nicht verfügbar.');
        return;
      }
      updateCurrentNpc(
        {
          imagePrompt: data.imagePrompt || selectedNpc.imagePrompt,
          dialogueHook: data.dialogueHook || selectedNpc.dialogueHook,
          secret: data.secretHook || selectedNpc.secret,
          roleplayTip: data.roleplayTip || selectedNpc.roleplayTip,
        },
        false
      );
    } catch {
      setEnhanceError('Verbindung zum Server fehlgeschlagen.');
    } finally {
      setIsEnhancing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[290px_1fr]">
      {/* Left: Saved NPC Archive */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-white">NSC-Archiv</h2>
          <button
            type="button"
            onClick={handleCreateNewNpc}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#D4A14B] px-2.5 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Neu
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Name, Rasse oder Ort..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] pl-8 pr-3 text-xs text-slate-100 focus:border-[#D4A14B] focus:outline-none"
          />
        </div>

        <div className="flex max-h-[640px] flex-col gap-1.5 overflow-y-auto pr-1">
          {filteredNpcs.map((npc) => {
            const active = selectedNpc?.id === npc.id;
            return (
              <button
                key={npc.id}
                type="button"
                onClick={() => {
                  setSelectedId(npc.id);
                  setEnhanceError(null);
                }}
                className={`flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#D4A14B] bg-[#1C222B]'
                    : 'border-slate-800/80 bg-[#0D1015]/60 hover:border-slate-700'
                }`}
              >
                {npc.imageUrl ? (
                  <img
                    src={npc.imageUrl}
                    alt={npc.name}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#161B22] text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-white">{npc.name}</div>
                  <div className="truncate text-xs text-slate-400">
                    {npc.race} · {npc.titleRole}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: NPC Sheet & Image Prompt Builder */}
      {selectedNpc ? (
        <div className="flex flex-col gap-5">
          {/* Header Card */}
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-800 bg-[#161B22] p-5">
            <div className="flex items-start gap-4">
              {selectedNpc.imageUrl ? (
                <img
                  src={selectedNpc.imageUrl}
                  alt={selectedNpc.name}
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 shrink-0 rounded-xl border border-slate-700 object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-700 bg-[#0D1015] text-center">
                  <span className="font-display text-2xl font-semibold text-[#D4A14B]">
                    {selectedNpc.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                  <span className="mt-1 text-[10px] text-slate-500">Kein Bild</span>
                </div>
              )}

              <div>
                <input
                  type="text"
                  value={selectedNpc.name}
                  onChange={(e) => updateCurrentNpc({ name: e.target.value }, false)}
                  className="font-display w-full bg-transparent text-2xl font-semibold text-white focus:outline-none"
                />
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span>{selectedNpc.race}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedNpc.titleRole}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedNpc.alignment}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRerollCurrent}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E] whitespace-nowrap"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    Neu auswürfeln
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendNpcToInitiative(selectedNpc)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-xs font-medium text-slate-200 hover:border-[#D4A14B] whitespace-nowrap"
                  >
                    <Swords className="h-3.5 w-3.5 text-[#D4A14B]" />
                    In Initiative
                  </button>
                  <button
                    type="button"
                    onClick={exportNpcMarkdown}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] px-3 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Markdown
                  </button>
                  {npcs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = npcs.filter((n) => n.id !== selectedNpc.id);
                        onDeleteNpc(selectedNpc.id);
                        if (remaining[0]) setSelectedId(remaining[0].id);
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-800 px-2.5 text-xs text-slate-400 hover:border-red-800 hover:text-red-400"
                      title="NSC löschen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Two-Column Structured Form: Appearance (for Image Gen) + Background */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Appearance & Visual Metadata */}
            <div className="flex flex-col gap-3.5 rounded-xl border border-slate-800 bg-[#161B22] p-5">
              <h3 className="font-display text-base font-semibold text-white">
                Rasse & Aussehen (Bild-Basis)
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-400">Rasse / Volk</label>
                    <button
                      type="button"
                      onClick={() => toggleLock('race')}
                      title="Beim Würfeln sperren"
                      className="text-slate-400 hover:text-[#D4A14B]"
                    >
                      {lockedFields.race ? (
                        <Lock className="h-3 w-3 text-[#D4A14B]" />
                      ) : (
                        <Unlock className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                  <select
                    value={selectedNpc.race}
                    onChange={(e) => updateCurrentNpc({ race: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
                  >
                    {RACES.map((r) => (
                      <option key={r.label} value={r.label}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-400">Rolle / Beruf</label>
                    <button
                      type="button"
                      onClick={() => toggleLock('titleRole')}
                      className="text-slate-400 hover:text-[#D4A14B]"
                    >
                      {lockedFields.titleRole ? (
                        <Lock className="h-3 w-3 text-[#D4A14B]" />
                      ) : (
                        <Unlock className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                  <input
                    list="npc-roles-list"
                    value={selectedNpc.titleRole}
                    onChange={(e) => updateCurrentNpc({ titleRole: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
                  />
                  <datalist id="npc-roles-list">
                    {ROLES.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">Geschlecht</label>
                  <input
                    type="text"
                    value={selectedNpc.gender}
                    onChange={(e) => updateCurrentNpc({ gender: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">Alter</label>
                  <input
                    type="text"
                    value={selectedNpc.age}
                    onChange={(e) => updateCurrentNpc({ age: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
                  />
                </div>
              </div>

              {[
                { key: 'stature', label: 'Statur & Körperbau' },
                { key: 'skinTone', label: 'Haut, Schuppen oder Fell' },
                { key: 'hair', label: 'Haar, Bart oder Hörner' },
                { key: 'eyes', label: 'Augen & Blick' },
                { key: 'clothing', label: 'Kleidung, Rüstung & Farben' },
                { key: 'distinctiveFeature', label: 'Besonderes Merkmal / Gegenstand' },
                { key: 'moodPose', label: 'Pose & Lichtstimmung' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={(selectedNpc as unknown as Record<string, string>)[field.key] ?? ''}
                    onChange={(e) => updateCurrentNpc({ [field.key]: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100 focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Background, Story & Roleplay */}
            <div className="flex flex-col gap-3.5 rounded-xl border border-slate-800 bg-[#161B22] p-5">
              <h3 className="font-display text-base font-semibold text-white">
                Hintergrund & Spielleiter-Notizen
              </h3>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Hintergrundgeschichte
                </label>
                <textarea
                  rows={3}
                  value={selectedNpc.background}
                  onChange={(e) => updateCurrentNpc({ background: e.target.value }, false)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0D1015] p-2.5 text-xs leading-relaxed text-slate-100 focus:border-[#D4A14B] focus:outline-none"
                />
              </div>

              {[
                { key: 'personalityTrait', label: 'Persönlichkeitsmerkmal' },
                { key: 'ideal', label: 'Ideal' },
                { key: 'bond', label: 'Bindung' },
                { key: 'flaw', label: 'Makel' },
                { key: 'secret', label: 'Verborgenes Geheimnis / Quest-Aufhänger' },
                { key: 'speechStyle', label: 'Sprachstil & Eigenart' },
                { key: 'locationMet', label: 'Begegnungsort / Fraktion' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={(selectedNpc as unknown as Record<string, string>)[field.key] ?? ''}
                    onChange={(e) => updateCurrentNpc({ [field.key]: e.target.value }, false)}
                    className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100 focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
              ))}

              {selectedNpc.dialogueHook && (
                <div className="rounded-lg border border-slate-800 bg-[#0D1015] p-3">
                  <div className="text-xs font-semibold text-[#D4A14B]">Begrüßung am Tisch</div>
                  <p className="mt-1 text-xs italic text-slate-200">{selectedNpc.dialogueHook}</p>
                  {selectedNpc.roleplayTip && (
                    <p className="mt-1.5 text-xs text-slate-400">{selectedNpc.roleplayTip}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Image Prompt Builder Footer Card */}
          <div className="rounded-xl border border-slate-800 bg-[#161B22] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Fertiger Bild-Prompt (für spätere Bilderstellung)
                </h3>
                <p className="text-xs text-slate-400">
                  Wird automatisch aus Rasse, Aussehen, Kleidung, Pose und Stil zusammengesetzt.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Bildstil"
                  value={selectedNpc.artStyle}
                  onChange={(e) => updateCurrentNpc({ artStyle: e.target.value })}
                  className="h-9 rounded-lg border border-slate-700 bg-[#0D1015] px-2.5 text-xs text-slate-100"
                >
                  {ART_STYLES.map((st) => (
                    <option key={st.label} value={st.label}>
                      {st.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleEnhanceWithAi}
                  disabled={isEnhancing}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4A14B]/60 bg-[#D4A14B]/15 px-3 text-xs font-semibold text-[#F5D08A] hover:bg-[#D4A14B]/25 disabled:opacity-50 whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {isEnhancing ? 'Verfeinere...' : 'Mit KI verfeinern'}
                </button>

                <button
                  type="button"
                  onClick={copyPrompt}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E] whitespace-nowrap"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Kopiert
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Prompt kopieren
                    </>
                  )}
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={selectedNpc.imagePrompt}
              onChange={(e) => updateCurrentNpc({ imagePrompt: e.target.value }, false)}
              className="w-full rounded-lg border border-slate-700 bg-[#0D1015] p-3 font-mono-num text-xs leading-relaxed text-slate-200 focus:border-[#D4A14B] focus:outline-none"
            />
            {enhanceError && (
              <p className="mt-2 text-xs text-amber-400">{enhanceError}</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
