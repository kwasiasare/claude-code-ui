import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Refactor: dropped `token` (no JWT — IPC trust boundary) in favor of plain `userId`.
// Components that previously read `token` to gate routes now read `userId` for the same purpose.
export const useStore = create(
  persist(
    (set, get) => ({
      // Auth: `userId` is the source of truth; `token` is a mirror kept for
      // backwards-compat with components that read state.token to gate routes.
      userId: null,
      user: null,
      token: null,
      setAuth: (userId, user) => set({ userId, user, token: userId }),
      logout: () => set({ userId: null, user: null, token: null, currentProject: null }),

      // Projects
      projects: [],
      currentProject: null,
      setProjects: (projects) => set({ projects }),
      setCurrentProject: (project) => set({ currentProject: project }),
      addProject: (project) => set((state) => ({ projects: [project, ...state.projects] })),
      updateProject: (id, updates) =>
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),
      deleteProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          currentProject: state.currentProject?.id === id ? null : state.currentProject,
        })),

      // Conversations
      conversations: [],
      currentConversation: null,
      setConversations: (conversations) => set({ conversations }),
      setCurrentConversation: (conversation) => set({ currentConversation: conversation }),
      addConversation: (conversation) =>
        set((state) => ({ conversations: [conversation, ...state.conversations] })),

      // Messages
      messages: [],
      setMessages: (messages) => set({ messages }),
      addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
      appendToLastMessage: (text) =>
        set((state) => {
          const messages = [...state.messages];
          if (messages.length > 0 && messages[messages.length - 1].role === 'assistant') {
            messages[messages.length - 1] = {
              ...messages[messages.length - 1],
              content: messages[messages.length - 1].content + text,
            };
          }
          return { messages };
        }),

      // AWS Credentials
      hasAwsCredentials: false,
      setHasAwsCredentials: (has) => set({ hasAwsCredentials: has }),

      // UI State
      isLoading: false,
      setIsLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: 'claude-ui-storage',
      partialize: (state) => ({
        userId: state.userId,
        user: state.user,
        token: state.token,
        currentProject: state.currentProject,
        currentConversation: state.currentConversation,
      }),
    }
  )
);
