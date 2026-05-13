import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, MessageSquare, Trash2, X, Clock, Search } from 'lucide-react';
import { Conversation } from '../types';
import { cn } from '../lib/utils';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  isOpen,
  onClose,
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredConversations = conversations
    .filter((conv) => 
      conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.messages.some(m => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            className="fixed left-0 top-0 bottom-0 w-80 bg-[#1c1c1e] border-r border-white/5 z-50 shadow-2xl flex flex-col pt-6"
          >
            <div className="px-6 mb-8 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white tracking-tight">Historique</h2>
              <button
                onClick={onClose}
                className="lg:hidden p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="px-6 space-y-4 mb-6">
              <button
                onClick={() => {
                  onNew();
                  onClose();
                }}
                className="flex items-center justify-center gap-2 w-full py-4 rounded-[22px] bg-white text-black font-bold text-[15px] hover:bg-white/90 transition-all shadow-lg shadow-white/5"
              >
                <Plus size={18} />
                Nouvelle discussion
              </button>

              <div className="relative group">
                <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white/60 transition-colors" />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 rounded-2xl py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-1 focus:ring-white/10 transition-all"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 px-4 mb-6">
              {filteredConversations.length === 0 ? (
                <div className="text-center py-12 text-white/20">
                  <Clock size={32} className="mx-auto mb-3 opacity-20" />
                  <p className="text-sm">{searchQuery ? "Aucun résultat" : "Aucune discussion"}</p>
                </div>
              ) : (
                filteredConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className="group relative flex items-center"
                  >
                    <button
                      onClick={() => {
                        onSelect(conv.id);
                        onClose();
                      }}
                      className={cn(
                        "flex-1 text-left p-4 rounded-[22px] transition-all border",
                        conv.id === activeId
                          ? "bg-white/10 border-white/5 text-white"
                          : "bg-transparent border-transparent text-white/40 hover:bg-white/5"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center",
                          conv.id === activeId ? "bg-white/10" : "bg-white/5"
                        )}>
                          <MessageSquare size={14} className={cn(conv.id === activeId ? "text-white" : "text-white/20")} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[14px] font-semibold truncate block">
                            {conv.title || "Nouvelle discussion"}
                          </span>
                          <span className="text-[10px] opacity-30 uppercase tracking-widest font-bold">
                            {new Date(conv.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </button>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(conv.id);
                      }}
                      className="absolute right-3 p-2 rounded-full bg-[#1c1c1e] border border-white/5 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:border-red-500/20 text-white/40 hover:text-red-400 transition-all shadow-xl"
                      title="Supprimer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
