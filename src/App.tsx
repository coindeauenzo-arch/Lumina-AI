import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Bot, Plus, Settings, Menu, X } from 'lucide-react';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { SettingsPanel } from './components/SettingsPanel';
import { HistorySidebar } from './components/HistorySidebar';
import { Message, ChatState, ChatConfig, Conversation } from './types';
import { aiService } from './services/ai';

const SUGGESTIONS = [
  "Expliquez-moi la physique quantique simplement",
  "Écrivez un poème sur une ville futuriste",
  "Comment faire un gâteau au chocolat parfait ?",
  "Donnez-moi 3 idées de projets créatifs"
];

const DEFAULT_CONFIG: ChatConfig = {
  systemInstruction: "You are Lumina, a helpful, elegant, and intelligent AI companion. Your tone is professional yet warm. Use formatting and markdown where appropriate.",
  temperature: 0.7,
};

const STORAGE_KEY = 'lumina_chat_state';

const loadSavedState = (): Partial<ChatState> => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Failed to load storage', e);
  }
  return {};
};

export default function App() {
  const savedState = loadSavedState();
  const [state, setState] = useState<ChatState>({
    conversations: savedState.conversations || [],
    activeConversationId: savedState.activeConversationId || null,
    isTyping: false,
    error: null,
    config: savedState.config || DEFAULT_CONFIG,
    quickReplies: [],
  });
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeConversation = state.conversations.find(c => c.id === state.activeConversationId);
  const messages = activeConversation?.messages || [];

  useEffect(() => {
    const { isTyping, error, quickReplies, ...toSave } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  }, [state]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, state.isTyping]);

  const createNewConversation = () => {
    const newConv: Conversation = {
      id: crypto.randomUUID(),
      title: "",
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      config: state.config,
    };
    setState(prev => ({
      ...prev,
      conversations: [newConv, ...prev.conversations],
      activeConversationId: newConv.id,
      quickReplies: [],
    }));
    return newConv.id;
  };

  const handleSend = async (content: string) => {
    let convId = state.activeConversationId;
    if (!convId) {
      convId = createNewConversation();
    }

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    setState(prev => ({
      ...prev,
      conversations: prev.conversations.map(c => 
        c.id === convId ? { 
          ...c, 
          messages: [...c.messages, userMessage],
          updatedAt: Date.now()
        } : c
      ),
      isTyping: true,
      error: null,
      quickReplies: [],
    }));

    try {
      const startTime = Date.now();
      const currentConv = state.conversations.find(c => c.id === convId);
      const currentMessages = [...(currentConv?.messages || []), userMessage];
      
      const history = currentMessages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));

      const assistantId = crypto.randomUUID();
      let fullContent = "";

      setState(prev => ({
        ...prev,
        conversations: prev.conversations.map(c => 
          c.id === convId ? { 
            ...c, 
            messages: [...c.messages, { id: assistantId, role: 'assistant', content: "", timestamp: Date.now() }]
          } : c
        )
      }));

      const stream = aiService.sendMessageStream(content, history, state.config);
      
      let groundingMetadata: any = null;
      for await (const chunk of stream) {
        fullContent += chunk.text;
        if (chunk.metadata) {
          groundingMetadata = chunk.metadata;
        }
        setState(prev => ({
          ...prev,
          conversations: prev.conversations.map(c => 
            c.id === convId ? { 
              ...c, 
              messages: c.messages.map(m => m.id === assistantId ? { ...m, content: fullContent, groundingMetadata } : m)
            } : c
          )
        }));
      }

      const responseTime = Date.now() - startTime;
      const finalAssistantMessage: Message = { 
        id: assistantId, 
        role: 'assistant', 
        content: fullContent, 
        timestamp: Date.now(), 
        responseTime,
        groundingMetadata
      };

      const finalMessages = [...currentMessages, finalAssistantMessage];

      // Update title if it's the first exchange
      let titleUpdate = {};
      if (currentMessages.length <= 2) {
        titleUpdate = { title: content.slice(0, 40) + (content.length > 40 ? '...' : '') };
      }

      setState(prev => ({
        ...prev,
        isTyping: false,
        conversations: prev.conversations.map(c => 
          c.id === convId ? { 
            ...c, 
            ...titleUpdate,
            messages: c.messages.map(m => m.id === assistantId ? finalAssistantMessage : m),
            updatedAt: Date.now()
          } : c
        )
      }));

      // Generate suggestions
      const updatedHistory = finalMessages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));
      
      aiService.getQuickReplies(updatedHistory).then(replies => {
        setState(prev => ({ ...prev, quickReplies: replies }));
      });

    } catch (error: any) {
      setState(prev => ({
        ...prev,
        isTyping: false,
        error: "Désolé, une erreur est survenue lors de la communication avec l'IA.",
      }));
    }
  };

  const deleteConversation = (id: string) => {
    setState(prev => ({
      ...prev,
      conversations: prev.conversations.filter(c => c.id !== id),
      activeConversationId: prev.activeConversationId === id ? null : prev.activeConversationId,
    }));
  };

  const selectConversation = (id: string) => {
    const conv = state.conversations.find(c => c.id === id);
    setState(prev => ({
      ...prev,
      activeConversationId: id,
      config: conv?.config || prev.config,
      quickReplies: [],
    }));
  };

  const clearChat = () => {
    if (confirm("Voulez-vous vraiment effacer cette discussion ?")) {
      if (state.activeConversationId) {
        setState(prev => ({
          ...prev,
          conversations: prev.conversations.map(c => 
            c.id === state.activeConversationId ? { ...c, messages: [], updatedAt: Date.now() } : c
          ),
          quickReplies: [],
        }));
      }
    }
  };

  const handleConfigChange = (newConfig: ChatConfig) => {
    setState(prev => ({ 
      ...prev, 
      config: newConfig,
      conversations: prev.conversations.map(c => 
        c.id === prev.activeConversationId ? { ...c, config: newConfig } : c
      )
    }));
  };

  return (
    <div className="flex h-screen max-h-screen overflow-hidden bg-black font-sans selection:bg-brand-primary selection:text-white">
      <HistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        conversations={state.conversations}
        activeId={state.activeConversationId}
        onSelect={selectConversation}
        onNew={createNewConversation}
        onDelete={deleteConversation}
      />
      
      <SettingsPanel 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        config={state.config}
        onConfigChange={handleConfigChange}
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Header */}
        <header className="h-[72px] shrink-0 flex items-center justify-between px-6 bg-black/80 backdrop-blur-3xl border-b border-white/5 z-20 sticky top-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsHistoryOpen(true)}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all mr-2"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-black shadow-lg shadow-white/5">
                <Bot size={22} />
              </div>
              <div className="flex flex-col">
                <h1 className="text-[17px] font-semibold tracking-tight text-white leading-tight">
                  {activeConversation?.title || "Lumina"}
                </h1>
                <div className="flex items-center gap-1.5 opacity-50">
                  <span className="w-1 h-1 rounded-full bg-emerald-500" />
                  <span className="text-[10px] uppercase tracking-wider font-bold">Intelligent Companion</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {messages.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={clearChat}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
                title="Effacer Discussion"
              >
                <Plus size={20} />
              </motion.button>
            )}
            <motion.button 
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsSettingsOpen(true)}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
              title="Paramètres"
            >
              <Settings size={20} />
            </motion.button>
          </div>
        </header>

        {/* Main Chat Area */}
        <main className="flex-1 overflow-y-auto relative scroll-smooth px-4">
          <div className="max-w-3xl mx-auto py-10 flex flex-col min-h-full">
            <AnimatePresence mode="popLayout">
              {messages.length === 0 ? (
                <motion.div
                  key="empty-state"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  className="flex-1 flex flex-col items-center justify-center text-center space-y-10 px-6"
                >
                  <div className="relative group">
                    <motion.div 
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                      className="w-28 h-28 rounded-[38px] bg-[#1c1c1e] flex items-center justify-center shadow-2xl relative z-10 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-tr from-brand-primary/20 to-brand-secondary/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <Bot size={56} className="text-white" />
                    </motion.div>
                    <motion.div 
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ repeat: Infinity, duration: 4 }}
                      className="absolute -top-6 -right-6 w-16 h-16 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary backdrop-blur-md border border-white/5"
                    >
                      <Sparkles size={32} />
                    </motion.div>
                  </div>

                  <div className="space-y-4">
                    <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tighter leading-tight">
                      Comment puis-je <br /> <span className="text-white/40">vous aider ?</span>
                    </h2>
                    <p className="text-[17px] text-white/40 max-w-sm mx-auto font-medium leading-normal">
                      Lumina est votre assistant intelligent, élégant et toujours prêt à explorer vos idées.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-xl pb-12">
                    {SUGGESTIONS.map((suggestion, idx) => (
                      <motion.button
                        key={idx}
                        whileHover={{ scale: 1.02, backgroundColor: "rgba(255, 255, 255, 0.05)" }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSend(suggestion)}
                        className="p-5 rounded-[22px] bg-[#1c1c1e] border border-white/5 text-left text-[15px] font-medium text-white/80 hover:text-white transition-all shadow-sm"
                      >
                        {suggestion}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                messages.map((m) => (
                  <ChatMessage key={m.id} message={m} />
                ))
              )}
            </AnimatePresence>
            
            {state.isTyping && messages[messages.length - 1]?.role !== 'assistant' && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="flex gap-4 items-center p-4"
              >
                <div className="relative">
                  <motion.div
                    animate={{ 
                      scale: [1, 1.2, 1],
                      opacity: [0.1, 0.3, 0.1]
                    }}
                    transition={{ 
                      duration: 2, 
                      repeat: Infinity, 
                      ease: "easeInOut" 
                    }}
                    className="absolute inset-0 bg-brand-primary rounded-full blur-md"
                  />
                  <div className="w-10 h-10 rounded-full bg-[#1c1c1e] flex items-center justify-center border border-white/5 relative z-10 overflow-hidden">
                    <motion.div
                      animate={{ 
                        rotate: 360
                      }}
                      transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 opacity-20 bg-gradient-to-tr from-brand-primary to-brand-secondary"
                    />
                    <div className="flex gap-1.5 z-10">
                      <motion.span 
                        animate={{ 
                          translateY: [0, -4, 0],
                          backgroundColor: ["#ffffff", "#64d2ff", "#ffffff"]
                        }} 
                        transition={{ repeat: Infinity, duration: 0.8, delay: 0 }} 
                        className="w-1.5 h-1.5 rounded-full" 
                      />
                      <motion.span 
                        animate={{ 
                          translateY: [0, -4, 0],
                          backgroundColor: ["#ffffff", "#64d2ff", "#ffffff"]
                        }} 
                        transition={{ repeat: Infinity, duration: 0.8, delay: 0.2 }} 
                        className="w-1.5 h-1.5 rounded-full" 
                      />
                      <motion.span 
                        animate={{ 
                          translateY: [0, -4, 0],
                          backgroundColor: ["#ffffff", "#64d2ff", "#ffffff"]
                        }} 
                        transition={{ repeat: Infinity, duration: 0.8, delay: 0.4 }} 
                        className="w-1.5 h-1.5 rounded-full" 
                      />
                    </div>
                  </div>
                </div>
                <motion.div className="flex flex-col">
                  <span className="text-[13px] font-bold text-white tracking-tight">Lumina réfléchit...</span>
                  <motion.span 
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="text-[10px] font-bold text-white/30 uppercase tracking-widest"
                  >
                    Analyse du contexte
                  </motion.span>
                </motion.div>
              </motion.div>
            )}

            {state.error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-red-500/10 border border-red-500/20 text-red-400 p-5 rounded-[22px] text-center text-[15px] font-medium my-6 backdrop-blur-sm"
              >
                {state.error}
              </motion.div>
            )}

            <div ref={messagesEndRef} className="h-6" />
          </div>
        </main>

        {/* Input Area */}
        <footer className="shrink-0 p-6 md:pb-10 bg-gradient-to-t from-black via-black to-transparent">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Quick Replies */}
            <AnimatePresence>
              {state.quickReplies.length > 0 && !state.isTyping && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="flex flex-wrap gap-2 justify-center"
                >
                  {state.quickReplies.map((reply, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.1 }}
                      className="group relative flex items-center"
                    >
                      <motion.button
                        whileHover={{ scale: 1.05, backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleSend(reply)}
                        className="px-4 py-2 pr-8 rounded-full bg-white/5 border border-white/10 text-[13px] font-medium text-white/70 hover:text-white transition-all backdrop-blur-md"
                      >
                        {reply}
                      </motion.button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setState(prev => ({
                            ...prev,
                            quickReplies: prev.quickReplies.filter((_, i) => i !== idx)
                          }));
                        }}
                        className="absolute right-2 p-1 rounded-full hover:bg-white/10 text-white/30 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <X size={12} />
                      </button>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <ChatInput onSend={handleSend} isLoading={state.isTyping} />
            <p className="text-[11px] text-center text-white/30 mt-4 font-medium tracking-tight">
              Produit avec soin par Lumina • Intelligence Artificielle
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
