import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'motion/react';
import { Sparkles, User, Copy, Check, Clock, ExternalLink, Search } from 'lucide-react';
import { Message } from '../types';
import { cn } from '../lib/utils';

interface ChatMessageProps {
  message: Message;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const [copied, setCopied] = React.useState(false);
  const isAssistant = message.role === 'assistant';

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatResponseTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex w-full mb-8 group",
        isAssistant ? "justify-start" : "justify-end"
      )}
    >
      <div className={cn(
        "flex max-w-[90%] md:max-w-[75%] gap-4",
        !isAssistant && "flex-row-reverse"
      )}>
        {/* Avatar */}
        <div className={cn(
          "w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 shadow-md overflow-hidden",
          isAssistant 
            ? "bg-white text-black" 
            : "bg-[#2c2c2e] text-white"
        )}>
          {isAssistant ? <Sparkles size={18} fill="currentColor" /> : <User size={18} />}
        </div>

        {/* Message Content */}
        <div className={cn(
          "flex flex-col gap-2",
          !isAssistant && "items-end"
        )}>
          <div className={cn(
            "relative p-4 md:p-5 rounded-[22px] transition-all",
            isAssistant 
              ? "bg-[#1c1c1e] text-[#f5f5f7] border border-white/5" 
              : "bg-brand-primary text-white shadow-lg shadow-brand-primary/20"
          )}>
            <div className="markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>

            {message.groundingMetadata?.groundingChunks && message.groundingMetadata.groundingChunks.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mt-6 space-y-3 pt-6 border-t border-white/5"
              >
                <div className="flex items-center gap-2 text-white/30">
                  <Search size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Sources vérifiées</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {message.groundingMetadata.groundingChunks.map((chunk, idx) => chunk.web && (
                    <motion.a 
                      key={idx}
                      href={chunk.web.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + (idx * 0.1) }}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all group"
                    >
                      <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-colors">
                        <ExternalLink size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[12px] font-semibold text-white/90 truncate block">{chunk.web.title}</span>
                        <span className="text-[10px] text-white/30 truncate block">{new URL(chunk.web.uri).hostname}</span>
                      </div>
                    </motion.a>
                  ))}
                </div>
              </motion.div>
            )}
            
            {/* Action buttons (copy) */}
            <div className={cn(
              "absolute -bottom-10 opacity-0 group-hover:opacity-100 transition-all flex gap-3",
              isAssistant ? "left-0" : "right-0"
            )}>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/5 hover:bg-white/10 text-[11px] text-white/50 hover:text-white transition-colors"
              >
                {copied ? (
                  <>
                    <Check size={12} className="text-emerald-400" />
                    <span>Copié</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copier</span>
                  </>
                )}
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3 px-1 opacity-40">
            <span className="text-[11px] font-medium uppercase tracking-tight">
              {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            {isAssistant && message.responseTime && (
              <>
                <span className="text-[11px]">•</span>
                <div className="flex items-center gap-1 text-[11px] font-medium">
                  <Clock size={10} />
                  <span>{formatResponseTime(message.responseTime)}</span>
                </div>
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="flex items-center"
                >
                  <Check size={10} className="text-emerald-400" />
                </motion.div>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
