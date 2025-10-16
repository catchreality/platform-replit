import React, { createContext, useContext, useState, ReactNode } from 'react';

interface WatchPartyContextType {
  isWatchPartyOpen: boolean;
  selectedPost: any;
  openWatchParty: (post?: any) => void;
  closeWatchParty: () => void;
  isMinimized: boolean;
  setIsMinimized: (value: boolean) => void;
}

const WatchPartyContext = createContext<WatchPartyContextType | undefined>(undefined);

export const useWatchParty = () => {
  const context = useContext(WatchPartyContext);
  if (!context) {
    throw new Error('useWatchParty must be used within WatchPartyProvider');
  }
  return context;
};

interface WatchPartyProviderProps {
  children: ReactNode;
}

export const WatchPartyProvider: React.FC<WatchPartyProviderProps> = ({ children }) => {
  const [isWatchPartyOpen, setIsWatchPartyOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [isMinimized, setIsMinimized] = useState(false);

  const openWatchParty = (post?: any) => {
    setSelectedPost(post);
    setIsWatchPartyOpen(true);
    setIsMinimized(false);
  };

  const closeWatchParty = () => {
    setIsWatchPartyOpen(false);
    setSelectedPost(null);
    setIsMinimized(false);
  };

  return (
    <WatchPartyContext.Provider
      value={{
        isWatchPartyOpen,
        selectedPost,
        openWatchParty,
        closeWatchParty,
        isMinimized,
        setIsMinimized,
      }}
    >
      {children}
    </WatchPartyContext.Provider>
  );
};
