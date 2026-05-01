import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { getMessages, streamChat } from '../services/api';
import { Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import './ChatInterface.css';

function ChatInterface() {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [model, setModel] = useState('us.anthropic.claude-sonnet-4-5-20250929-v1:0');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const currentConversation = useStore((state) => state.currentConversation);
  const messages = useStore((state) => state.messages);
  const setMessages = useStore((state) => state.setMessages);
  const addMessage = useStore((state) => state.addMessage);
  const appendToLastMessage = useStore((state) => state.appendToLastMessage);

  useEffect(() => {
    if (currentConversation) {
      loadMessages();
    }
  }, [currentConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    if (!currentConversation) return;

    try {
      const response = await getMessages(currentConversation.id);
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isStreaming || !currentConversation) return;

    const userMessage = input.trim();
    setInput('');
    setIsStreaming(true);

    addMessage({
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      created_at: new Date().toISOString(),
    });

    addMessage({
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    });

    await streamChat(
      currentConversation.id,
      userMessage,
      model,
      (chunk) => {
        appendToLastMessage(chunk);
      },
      () => {
        setIsStreaming(false);
      },
      (error) => {
        console.error('Chat error:', error);
        appendToLastMessage(`\n\n[Error: ${error}]`);
        setIsStreaming(false);
      }
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  }, [input]);

  if (!currentConversation) {
    return (
      <div className="chat-interface">
        <div className="no-conversation">
          <p>Create a new conversation to start chatting</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div>
          <h2>{currentConversation.title}</h2>
        </div>
        <select value={model} onChange={(e) => setModel(e.target.value)} className="model-select">
          <option value="us.anthropic.claude-sonnet-4-5-20250929-v1:0">Claude Sonnet 4.5</option>
          <option value="us.anthropic.claude-opus-4-7-20250514-v1:0">Claude Opus 4.7</option>
          <option value="us.anthropic.claude-haiku-4-5-20251001-v1:0">Claude Haiku 4.5</option>
        </select>
      </div>

      <div className="messages-container">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <div className="message-role">{message.role === 'user' ? 'You' : 'Claude'}</div>
            <div className="message-content">
              <ReactMarkdown
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <SyntaxHighlighter
                        style={vscDarkPlus}
                        language={match[1]}
                        PreTag="div"
                        {...props}
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="input-container">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message... (Shift+Enter for new line)"
          disabled={isStreaming}
          rows={1}
        />
        <button type="submit" disabled={!input.trim() || isStreaming}>
          <Send size={20} />
        </button>
      </form>
    </div>
  );
}

export default ChatInterface;
