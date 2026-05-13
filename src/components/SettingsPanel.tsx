import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Settings2, Sliders, MessageSquare, LayoutGrid } from 'lucide-react';
import { ChatConfig } from '../types';
import { THEMES } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChatConfig;
  onConfigChange: (config: ChatConfig) => void;
}

export const SettingsPanel: React.FC<SettingsModalProps> = ({ isOpen, onClose, config, onConfigChange }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-[#1c1c1e] border-l border-white/5 p-8 z-50 shadow-[0_0_100px_rgba(0,0,0,0.8)] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
                  <Settings2 size={18} className="text-white" />
                </div>
                <h2 className="text-xl font-bold text-white tracking-tight">Paramètres</h2>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-white/5 hover:bg-white/10 text-white/50 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-10">
              {/* Themes */}
              <div className="space-y-5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-white/80">
                    <LayoutGrid size={15} />
                    <label className="text-[15px] font-semibold">Modes Lumina</label>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {THEMES.map((theme) => {
                    const Icon = theme.icon;
                    const isActive = 
                      config.systemInstruction === theme.config.systemInstruction && 
                      config.temperature === theme.config.temperature;
                    
                    return (
                      <button
                        key={theme.id}
                        onClick={() => onConfigChange(theme.config)}
                        className={`flex flex-col items-start p-4 rounded-[32px] border transition-all text-left relative overflow-hidden group ${
                          isActive 
                            ? "bg-white text-black border-white" 
                            : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10"
                        }`}
                      >
                        <div className={`p-2 rounded-2xl mb-3 relative z-10 ${isActive ? "bg-black/5" : "bg-white/5"}`}>
                          <Icon size={18} className={isActive ? "text-black" : "text-white/40"} />
                        </div>
                        <div className="relative z-10">
                          <span className={`text-[13px] font-bold block ${isActive ? "text-black" : "text-white/80"}`}>
                            {theme.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Temperature */}
              <div className="space-y-5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-white/80">
                    <Sliders size={15} />
                    <label className="text-[15px] font-semibold">Température</label>
                  </div>
                  <span className="text-[13px] font-bold bg-brand-primary text-white px-2 py-0.5 rounded-full">
                    {config.temperature.toFixed(1)}
                  </span>
                </div>
                <div className="px-1">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={config.temperature}
                    onChange={(e) => onConfigChange({ ...config, temperature: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                  <div className="flex justify-between text-[11px] text-white/30 font-bold uppercase tracking-widest mt-3">
                    <span>Précis</span>
                    <span>Créatif</span>
                  </div>
                </div>
              </div>

              {/* System Instruction */}
              <div className="space-y-5">
                <div className="flex items-center gap-2 text-white/80 px-1">
                  <MessageSquare size={15} />
                  <label className="text-[15px] font-semibold">Instruction Système</label>
                </div>
                <textarea
                  value={config.systemInstruction}
                  onChange={(e) => onConfigChange({ ...config, systemInstruction: e.target.value })}
                  placeholder="Définissez le rôle de l'IA..."
                  className="w-full h-56 bg-white/5 border border-white/5 rounded-[22px] p-4 text-[15px] text-white/80 placeholder:text-white/20 focus:ring-1 focus:ring-white/10 focus:border-white/10 resize-none transition-all"
                />
              </div>

              {/* Danger Zone */}
              <div className="space-y-4 pt-10 border-t border-white/5">
                <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em] px-1">Zone de danger</p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => onConfigChange({
                      systemInstruction: "You are Lumina, a helpful, elegant, and intelligent AI companion. Your tone is professional yet warm. Use formatting and markdown where appropriate.",
                      temperature: 0.7
                    })}
                    className="w-full py-4 rounded-[22px] bg-white/5 text-white/60 hover:bg-white/10 transition-all text-[14px] font-semibold"
                  >
                    Paramètres par défaut
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Supprimer tout l'historique ? Cette action est irréversible.")) {
                        localStorage.clear();
                        window.location.reload();
                      }
                    }}
                    className="w-full py-4 rounded-[22px] bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all text-[14px] font-semibold"
                  >
                    Effacer toutes les données
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
