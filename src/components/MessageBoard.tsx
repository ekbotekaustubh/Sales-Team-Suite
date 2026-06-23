import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, AlertCircle, RefreshCw } from 'lucide-react';
import { Message, User } from '../types';

interface MessageBoardProps {
  currentUser: User | null;
  messages: Message[];
  onSendMessage: (content: string) => void;
  isOffline: boolean;
}

export default function MessageBoard({
  currentUser,
  messages,
  onSendMessage,
  isOffline
}: MessageBoardProps) {
  const [typedMessage, setTypedMessage] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll messaging chat screen bottom when message list expands
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim() || !currentUser) return;
    onSendMessage(typedMessage.trim());
    setTypedMessage('');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
      
      {/* Messages Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 dark:bg-zinc-900/60 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <MessageSquare size={16} className="text-indigo-600 dark:text-indigo-400" />
          <span className="font-bold text-xs tracking-wider text-zinc-700 dark:text-zinc-300">
            TEAM TELEMETRY CHAT
          </span>
        </div>
        {isOffline && (
          <span className="flex items-center gap-1 text-[10px] bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold">
            <RefreshCw size={10} className="animate-spin" /> Outbox Queue active
          </span>
        )}
      </div>

      {/* Bubble Chat Display */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[250px] max-h-[400px]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-zinc-50 dark:bg-zinc-900/40 rounded-xl border border-dashed border-zinc-100 dark:border-zinc-800">
            <AlertCircle size={24} className="text-zinc-300 mb-2" />
            <p className="text-zinc-500 text-xs font-semibold">No telemetry updates published yet.</p>
            <p className="text-zinc-400 text-[10px] mt-0.5">Send a message below to broadcast to all personnel.</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = currentUser?.id === msg.senderId;
            const isManagerMessage = msg.senderRole === 'manager';

            return (
              <div
                key={msg.id || index}
                className={`flex flex-col max-w-[85%] ${
                  isMe ? 'ml-auto items-end' : 'mr-auto items-start'
                }`}
              >
                {/* Sender Tag */}
                <span className="text-[10px] text-zinc-400 dark:text-zinc-500 mb-0.5 font-bold flex items-center gap-1">
                  {isMe ? 'You' : msg.senderName}
                  {isManagerMessage && (
                    <span className="bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[8px] px-1.5 py-0.2 rounded font-black">
                      MGR
                    </span>
                  )}
                  {msg.offlineSimulated && (
                    <span className="text-amber-500 dark:text-amber-400 text-[9px] font-black italic">
                      [Synced Offline]
                    </span>
                  )}
                </span>

                {/* Chat Bubble Body */}
                <div
                  className={`px-3 py-2.5 rounded-2xl text-xs shadow-xs leading-relaxed ${
                    isMe
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : isManagerMessage
                      ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200/50 dark:border-zinc-700 rounded-tl-none font-bold'
                      : 'bg-zinc-50 dark:bg-zinc-800/40 text-zinc-700 dark:text-zinc-300 rounded-tl-none border border-zinc-100 dark:border-zinc-800'
                  }`}
                >
                  <p>{msg.content}</p>
                </div>

                {/* Message Timestamp */}
                <span className="text-[9px] text-zinc-400 mt-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            );
          })
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Input Message Form */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
        <div className="flex gap-2">
          <input
            type="text"
            id="chat-send-input"
            value={typedMessage}
            onChange={(e) => setTypedMessage(e.target.value)}
            placeholder={
              isOffline
                ? "Offline Mode: chat will queue in outbox..."
                : "Type message to publish team update..."
            }
            className="flex-1 px-3.5 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-indigo-600 focus:outline-none placeholder-zinc-400"
            aria-label="Type message content"
          />
          <button
            type="submit"
            id="chat-submit-btn"
            disabled={!typedMessage.trim()}
            className="p-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-100 dark:disabled:bg-zinc-800 disabled:text-zinc-400 text-white font-bold rounded-xl transition cursor-pointer"
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        </div>
      </form>
    </div>
  );
}
