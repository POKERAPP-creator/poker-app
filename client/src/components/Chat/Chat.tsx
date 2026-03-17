import { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../../types';

interface ChatProps {
  messages: ChatMessage[];
  playerName: string;
  onSend: (message: string) => void;
}

export function Chat({ messages, playerName, onSend }: ChatProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const msg = input.trim();
    if (!msg) return;
    onSend(msg);
    setInput('');
  };

  return (
    <div
      className="flex flex-col h-full rounded-xl overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, rgba(10,10,20,0.95), rgba(5,5,15,0.98))',
        border: '1px solid #374151',
      }}
    >
      <div
        className="px-3 py-2 font-bold text-sm text-gray-300"
        style={{ borderBottom: '1px solid #374151' }}
      >
        Chat
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
        {messages.length === 0 && (
          <p className="text-gray-600 text-xs text-center mt-4">No hay mensajes aún</p>
        )}
        {messages.map((msg, i) => (
          <div key={i} className="text-xs">
            <span
              className="font-semibold"
              style={{ color: msg.playerName === playerName ? '#93c5fd' : '#86efac' }}
            >
              {msg.playerName}:{' '}
            </span>
            <span className="text-gray-300">{msg.message}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="p-2 flex gap-2" style={{ borderTop: '1px solid #374151' }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Mensaje..."
          maxLength={120}
          className="flex-1 bg-gray-800 text-gray-200 text-xs rounded-lg px-2 py-1.5 outline-none border border-gray-700 focus:border-blue-500 transition-colors"
        />
        <button
          onClick={handleSend}
          className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
        >
          ↵
        </button>
      </div>
    </div>
  );
}
