import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ParallaxBackground } from "@/components/ParallaxBackground";
import { WatchPartyProvider } from "@/contexts/WatchPartyContext";
import { MusicPlayerProvider } from "@/contexts/MusicPlayerContext";
import PasswordProtection from "@/components/PasswordProtection";
import Layout from "./components/Layout";
import DraggableVideoChat from "./components/DraggableVideoChat";
import MiniMusicPlayer from "./components/MiniMusicPlayer";
import { ScrollToTop } from "./components/ScrollToTop";
import { useWatchParty } from "@/contexts/WatchPartyContext";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Watch from "./pages/Watch";
import Create from "./pages/Create";
import Spatial from "./pages/Spatial";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Channel from "./pages/Channel";
import Group from "./pages/Group";
import Stream from "./pages/Stream";
import Settings from "./pages/Settings";
import Admin from "./pages/Admin";
import Messages from "./pages/Messages";

const queryClient = new QueryClient();

const AppContent = () => {
  const { isWatchPartyOpen, selectedPost, closeWatchParty } = useWatchParty();

  return (
    <>
      <BrowserRouter>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/:handle" element={<Profile />} />
            <Route path="/watch" element={<Watch />} />
            <Route path="/channel/:channelId" element={<Channel />} />
            <Route path="/group/:groupName" element={<Group />} />
            <Route path="/stream/:streamId" element={<Stream />} />
            <Route path="/create" element={<Create />} />
            <Route path="/spatial" element={<Spatial />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/messages" element={<Messages />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
      
      {/* Global Watch Party Window */}
      <DraggableVideoChat
        isOpen={isWatchPartyOpen}
        onClose={closeWatchParty}
        selectedPost={selectedPost}
      />
      
      {/* Global Mini Music Player */}
      <MiniMusicPlayer />
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="dark" storageKey="digitalself-ui-theme">
      <TooltipProvider>
        <PasswordProtection>
          <ParallaxBackground />
          <Toaster />
          <Sonner />
          <MusicPlayerProvider>
            <WatchPartyProvider>
              <AppContent />
            </WatchPartyProvider>
          </MusicPlayerProvider>
        </PasswordProtection>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
