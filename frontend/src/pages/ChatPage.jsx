
import React, { useState } from 'react';
import NavRail from '../components/NavRail';
import Sidebar from '../components/Sidebar';
import ChatArea from '../components/ChatArea';
import SettingsPage from './SettingsPage';
import { useChat } from '../context/ChatContext';

export default function ChatPage() {
  const [activeSection, setActiveSection] = useState('chats');
  const { activeChat } = useChat();

  const isSettings = activeSection === 'settings';

  const mobileClass = isSettings
    ? ''
    : activeChat
      ? 'mobile-chat-open'
      : 'mobile-chat-list';

  return (
    <div
      className={`app-shell ${
        isSettings ? 'settings-mode' : ''
      } ${mobileClass}`}
    >
      {(!activeChat || isSettings) && (
  <NavRail
    activeSection={activeSection}
    onSectionChange={setActiveSection}
  />
)}

      {isSettings ? (
       <SettingsPage onBack={() => setActiveSection('chats')} />
      ) : (
        <>
          <Sidebar activeSection={activeSection} />
          <ChatArea />
        </>
      )}
    </div>
  );
}
