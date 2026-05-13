import React, { useState, useRef, useEffect } from 'react';
import { SendHorizontal, Loader2, Mic, MicOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

// Declare SpeechRecognition types
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading }) => {
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (input.trim() && !isLoading) {
      onSend(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        alert("La reconnaissance vocale n'est pas supportée par votre navigateur.");
        return;
      }

      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'fr-FR';

      recognitionRef.current.onstart = () => setIsRecording(true);
      recognitionRef.current.onend = () => setIsRecording(false);
      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
      };

      recognitionRef.current.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(prev => {
          // Avoid duplicating if we are just getting interim results for the same sentence
          // In a simple toggle mode, we can just append or replace
          return transcript;
        });
      };

      recognitionRef.current.start();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  return (
    <form 
      onSubmit={handleSubmit}
      className="relative flex items-end gap-2 bg-[#1c1c1e]/80 border border-white/5 rounded-[26px] p-2 pl-5 shadow-2xl backdrop-blur-2xl transition-all focus-within:border-white/20"
    >
      <textarea
        ref={textareaRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={isRecording ? "Je vous écoute..." : "Message Lumina..."}
        className="w-full bg-transparent border-none focus:ring-0 resize-none py-3.5 text-[#f5f5f7] placeholder:text-white/30 max-h-[160px] text-base leading-snug"
        rows={1}
      />
      
      <div className="flex gap-1.5 pb-1.5 pr-1.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={toggleRecording}
          className={cn(
            "w-10 h-10 rounded-full transition-all flex items-center justify-center relative overflow-hidden",
            isRecording 
              ? "bg-red-500 text-white shadow-lg shadow-red-500/20" 
              : "text-white/40 hover:text-white hover:bg-white/10"
          )}
        >
          {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.92 }}
          disabled={!input.trim() || isLoading}
          type="submit"
          className={cn(
            "w-10 h-10 rounded-full transition-all flex items-center justify-center",
            input.trim() && !isLoading
              ? "bg-white text-black shadow-lg shadow-white/10"
              : "bg-white/5 text-white/20 cursor-not-allowed"
          )}
        >
          {isLoading ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <SendHorizontal size={18} />
          )}
        </motion.button>
      </div>
    </form>
  );
};
