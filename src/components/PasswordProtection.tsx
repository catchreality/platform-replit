import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Lock } from 'lucide-react';

interface PasswordProtectionProps {
  children: React.ReactNode;
}

export default function PasswordProtection({ children }: PasswordProtectionProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [sitePassword, setSitePassword] = useState<string | null>(null);
  const [inputPassword, setInputPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Check if already authenticated in this session
    const sessionAuth = sessionStorage.getItem('site_password_authenticated');
    if (sessionAuth === 'true') {
      setIsAuthenticated(true);
      return;
    }

    // Fetch site password from database
    const fetchSitePassword = async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('setting_value')
        .eq('setting_key', 'site_password')
        .maybeSingle();

      if (error) {
        console.error('Error fetching site password:', error);
        setIsAuthenticated(true); // Allow access if there's an error
        return;
      }

      if (!data || !data.setting_value) {
        // No password set, allow access
        setIsAuthenticated(true);
      } else {
        setSitePassword(data.setting_value);
        setIsAuthenticated(false);
      }
    };

    fetchSitePassword();
  }, []);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (inputPassword === sitePassword) {
      sessionStorage.setItem('site_password_authenticated', 'true');
      setIsAuthenticated(true);
      toast({
        title: "Access granted",
        description: "Welcome to the site!"
      });
    } else {
      toast({
        title: "Incorrect password",
        description: "Please try again.",
        variant: "destructive"
      });
    }

    setLoading(false);
    setInputPassword('');
  };

  // Still loading
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // Not authenticated - show password dialog
  if (!isAuthenticated) {
    return (
      <Dialog open={true} onOpenChange={() => {}}>
        <DialogContent className="glass-card max-w-md" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="p-4 rounded-full bg-primary/10">
                <Lock className="h-8 w-8 text-primary" />
              </div>
            </div>
            <DialogTitle className="text-center text-2xl">Password Protected</DialogTitle>
            <DialogDescription className="text-center">
              This site is password protected. Please enter the password to continue.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handlePasswordSubmit} className="space-y-4 mt-4">
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={inputPassword}
                onChange={(e) => setInputPassword(e.target.value)}
                placeholder="Enter password"
                className="glass-card border-border/50"
                autoFocus
                required
              />
            </div>
            
            <Button 
              type="submit" 
              className="w-full"
              disabled={loading || !inputPassword}
            >
              {loading ? 'Checking...' : 'Enter Site'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  // Authenticated - show children
  return <>{children}</>;
}
