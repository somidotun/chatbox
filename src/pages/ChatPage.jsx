import React, { useState } from 'react'
import { useAuth } from '../store/authStore.jsx'
import { useTheme } from '../store/themeStore.jsx'
import ConversationSidebar from '../components/Chat/ConversationSidebar.jsx'
import ChatWindow from '../components/Chat/ChatWindow.jsx'
import EmptyState from '../components/Chat/EmptyState.jsx'

export default function ChatPage() {
  const [selectedUser, setSelectedUser] = useState(null)
  const { isDark } = useTheme()

  return (
    <div className={`h-screen flex overflow-hidden transition-colors duration-300 ${isDark ? 'bg-void' : 'bg-slate-100'}`}>
      <ConversationSidebar
        selectedUserId={selectedUser?.id}
        onSelectUser={setSelectedUser}
      />
      <div className="flex-1 flex flex-col min-w-0">
        {selectedUser ? (
          <ChatWindow recipient={selectedUser} />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  )
}
