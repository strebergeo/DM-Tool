import React, { useState } from 'react';
import {
  X,
  Upload,
  Plus,
  Trash2,
  Save,
  Image as ImageIcon,
} from 'lucide-react';
import { Monster, MonsterAction, MonsterTrait } from '../types/dnd';

interface MonsterEditorModalProps {
  monster: Monster;
  onSave: (updated: Monster) => void;
  onClose: () => void;
  onNotice: (msg: string) => void;
}

export const MonsterEditorModal: React.FC<MonsterEditorModalProps> = ({
  monster,
  onSave,
  onClose,
  onNotice,
}) => {
  const [formData, setFormData] = useState<Monster>({ ...monster });

  // Handle local image file upload (convert to Base64)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setFormData((prev) => ({ ...prev, imageUrl: result }));
        onNotice('Bild erfolgreich geladen!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onNotice(`Monster „${formData.name}“ gespeichert.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#141A23] border border-[#262C38] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#262C38] bg-[#0D1015]">
          <h2 className="font-display text-lg font-bold text-[#F8E7C0]">
            Monsterkarte bearbeiten & Bild hochladen
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-[#141A23] hover:bg-[#262C38] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Section 1: Image Upload & Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Image Preview & Upload */}
            <div className="flex flex-col items-center gap-3 bg-[#0D1015] p-4 rounded-xl border border-[#262C38]">
              <div className="w-full h-48 rounded-lg overflow-hidden border border-[#262C38] bg-[#161B22] relative group flex items-center justify-center">
                {formData.imageUrl ? (
                  <img
                    src={formData.imageUrl}
                    alt={formData.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center text-slate-500 gap-1 text-xs">
                    <ImageIcon className="w-8 h-8" />
                    <span>Kein Bild</span>
                  </div>
                )}
              </div>
              <label className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#D4A14B] hover:bg-[#c2913e] text-[#0D1015] font-semibold text-xs rounded-lg transition-all cursor-pointer shadow">
                <Upload className="w-4 h-4" />
                Eigenes Bild hochladen
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                placeholder="Oder Bild-URL einfügen..."
                value={formData.imageUrl || ''}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full h-8 rounded-lg border border-slate-700 bg-[#161B22] px-2.5 text-xs text-white"
              />
            </div>

            {/* Basic Info Inputs */}
            <div className="md:col-span-2 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-9 bg-[#0D1015] border border-slate-700 rounded-lg px-3 text-sm text-white focus:border-[#D4A14B]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Untertitel / Titel</label>
                  <input
                    type="text"
                    value={formData.subtitle || ''}
                    onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    className="w-full h-9 bg-[#0D1015] border border-slate-700 rounded-lg px-3 text-sm text-white focus:border-[#D4A14B]"
                    placeholder="z.B. Herr der Schaben"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Zitat (oben rechts auf Karte)</label>
                <input
                  type="text"
                  value={formData.quote || ''}
                  onChange={(e) => setFormData({ ...formData, quote: e.target.value })}
                  className="w-full h-9 bg-[#0D1015] border border-slate-700 rounded-lg px-3 text-sm text-white focus:border-[#D4A14B]"
                  placeholder="z.B. Alles verrottet - doch die Schabe überlebt jedes Ende."
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Typ</label>
                  <input
                    type="text"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full h-9 bg-[#0D1015] border border-slate-700 rounded-lg px-3 text-sm text-white focus:border-[#D4A14B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Größe</label>
                  <select
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value as any })}
                    className="w-full h-9 bg-[#0D1015] border border-slate-700 rounded-lg px-3 text-sm text-white focus:border-[#D4A14B]"
                  >
                    {['Winzig', 'Klein', 'Mittel', 'Groß', 'Riesig', 'Gigantisch'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Gesinnung</label>
                  <input
                    type="text"
                    value={formData.alignment}
                    onChange={(e) => setFormData({ ...formData, alignment: e.target.value })}
                    className="w-full h-9 bg-[#0D1015] border border-slate-700 rounded-lg px-3 text-sm text-white focus:border-[#D4A14B]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Core Combat Stats (AC, HP, CR, Speed) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0D1015] p-4 rounded-xl border border-[#262C38]">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Rüstungsklasse (RK)</label>
              <input
                type="number"
                value={formData.ac}
                onChange={(e) => setFormData({ ...formData, ac: Number(e.target.value) || 10 })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 font-mono-num text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Trefferpunkte (TP)</label>
              <input
                type="number"
                value={formData.hp}
                onChange={(e) => setFormData({ ...formData, hp: Number(e.target.value) || 10 })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 font-mono-num text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">TP-Formel</label>
              <input
                type="text"
                value={formData.hpFormula}
                onChange={(e) => setFormData({ ...formData, hpFormula: e.target.value })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-sm text-white font-mono-num"
                placeholder="26W12 + 195"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Bewegungsrate</label>
              <input
                type="text"
                value={formData.speed}
                onChange={(e) => setFormData({ ...formData, speed: e.target.value })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-sm text-white"
              />
            </div>
          </div>

          {/* Section 3: Ability Scores (ST, GE, KO, IN, WE, CH) */}
          <div>
            <h3 className="text-xs font-bold text-[#D4A14B] uppercase tracking-wider mb-2">Attributswerte</h3>
            <div className="grid grid-cols-6 gap-2 bg-[#0D1015] p-3 rounded-xl border border-[#262C38]">
              {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as (keyof Monster['abilities'])[]).map((key) => (
                <div key={key}>
                  <label className="block text-center text-[10px] uppercase font-semibold text-slate-400 mb-1">{key}</label>
                  <input
                    type="number"
                    value={formData.abilities[key]}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        abilities: { ...formData.abilities, [key]: Number(e.target.value) || 10 },
                      })
                    }
                    className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg text-center font-mono-num text-sm text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Saves, Skills, Senses, Languages, CR */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#0D1015] p-4 rounded-xl border border-[#262C38]">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Rettungswürfe</label>
              <input
                type="text"
                value={formData.savingThrows || ''}
                onChange={(e) => setFormData({ ...formData, savingThrows: e.target.value })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-xs text-white"
                placeholder="Kon +13, Wei +12..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Fertigkeiten</label>
              <input
                type="text"
                value={formData.skills || ''}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-xs text-white"
                placeholder="Wahrnehmung +12..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Herausforderung (CR & EP)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.cr}
                  onChange={(e) => setFormData({ ...formData, cr: e.target.value })}
                  className="w-20 h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-xs text-white font-mono-num"
                  placeholder="20"
                />
                <input
                  type="number"
                  value={formData.xp}
                  onChange={(e) => setFormData({ ...formData, xp: Number(e.target.value) || 0 })}
                  className="flex-1 h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-xs text-white font-mono-num"
                  placeholder="25000"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-400 mb-1">Sinne</label>
              <input
                type="text"
                value={formData.senses}
                onChange={(e) => setFormData({ ...formData, senses: e.target.value })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Sprachen</label>
              <input
                type="text"
                value={formData.languages}
                onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
                className="w-full h-9 bg-[#161B22] border border-slate-700 rounded-lg px-3 text-xs text-white"
              />
            </div>
          </div>

          {/* Section 5: Actions Editor */}
          <div className="space-y-3 bg-[#0D1015] p-4 rounded-xl border border-[#262C38]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#D4A14B] uppercase tracking-wider">Angriffe & Aktionen</h3>
              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    actions: [
                      ...formData.actions,
                      { name: 'Neuer Angriff', description: 'Beschreibung...', attackBonus: 5, damageDice: '2W6+3', damageType: 'Hieb' },
                    ],
                  })
                }
                className="px-3 py-1 bg-[#D4A14B] text-[#0D1015] rounded text-xs font-semibold hover:bg-[#c2913e] cursor-pointer"
              >
                + Aktion hinzufügen
              </button>
            </div>
            <div className="space-y-3">
              {formData.actions.map((act, idx) => (
                <div key={idx} className="bg-[#161B22] p-3 rounded-lg border border-[#262C38] space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={act.name}
                      onChange={(e) => {
                        const next = [...formData.actions];
                        next[idx].name = e.target.value;
                        setFormData({ ...formData, actions: next });
                      }}
                      className="flex-1 h-8 bg-[#0D1015] border border-slate-700 rounded px-2.5 text-xs text-white font-bold"
                      placeholder="Aktionsname"
                    />
                    <input
                      type="number"
                      value={act.attackBonus ?? 5}
                      onChange={(e) => {
                        const next = [...formData.actions];
                        next[idx].attackBonus = Number(e.target.value);
                        setFormData({ ...formData, actions: next });
                      }}
                      className="w-20 h-8 bg-[#0D1015] border border-slate-700 rounded px-2 text-xs text-white font-mono-num"
                      placeholder="Treffer +X"
                    />
                    <input
                      type="text"
                      value={act.damageDice ?? ''}
                      onChange={(e) => {
                        const next = [...formData.actions];
                        next[idx].damageDice = e.target.value;
                        setFormData({ ...formData, actions: next });
                      }}
                      className="w-28 h-8 bg-[#0D1015] border border-slate-700 rounded px-2 text-xs text-white font-mono-num"
                      placeholder="2W6+3"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          actions: formData.actions.filter((_, i) => i !== idx),
                        });
                      }}
                      className="p-1.5 text-red-400 hover:text-red-300 rounded bg-[#0D1015] border border-slate-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={act.description}
                    onChange={(e) => {
                      const next = [...formData.actions];
                      next[idx].description = e.target.value;
                      setFormData({ ...formData, actions: next });
                    }}
                    className="w-full bg-[#0D1015] border border-slate-700 rounded p-2 text-xs text-white"
                    placeholder="Beschreibung der Aktion..."
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Section 6: Behavior Notes & Loot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#0D1015] p-4 rounded-xl border border-[#262C38]">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Verhalten & Taktik (Zeilen)</label>
              <textarea
                rows={4}
                value={(formData.behaviorNotes || [formData.tactics || '']).join('\n')}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    behaviorNotes: e.target.value.split('\n').filter(Boolean),
                    tactics: e.target.value,
                  })
                }
                className="w-full bg-[#161B22] border border-slate-700 rounded-lg p-2.5 text-xs text-white"
                placeholder="Jede Zeile wird als Stichpunkt im Verhaltens-Panel angezeigt..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Beute / Loot (Zeilen)</label>
              <textarea
                rows={4}
                value={(formData.loot || []).join('\n')}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    loot: e.target.value.split('\n').filter(Boolean),
                  })
                }
                className="w-full bg-[#161B22] border border-slate-700 rounded-lg p-2.5 text-xs text-white"
                placeholder="Jede Zeile wird als Beute-Gegenstand angezeigt..."
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#262C38]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#161B22] hover:bg-[#262C38] text-slate-300 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#D4A14B] hover:bg-[#c2913e] text-[#0D1015] font-semibold rounded-lg text-xs transition-all shadow cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Änderungen speichern
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
