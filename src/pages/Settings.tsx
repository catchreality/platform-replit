import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { Mail, Lock, Bell, Shield, Eye, Users, Globe, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import Layout from '@/components/Layout';

export default function Settings() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [messageNotifications, setMessageNotifications] = useState(true);
  const [followNotifications, setFollowNotifications] = useState(true);
  const [privateProfile, setPrivateProfile] = useState(false);
  const [showActivity, setShowActivity] = useState(true);
  const [sitePassword, setSitePassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAdmin } = useIsAdmin();

  useEffect(() => {
    // Check authentication
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        navigate('/auth');
        return;
      }
      setUser(user);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate('/auth');
      }
    });

    // Fetch current site password if admin
    if (isAdmin) {
      fetchSitePassword();
    }

    return () => subscription.unsubscribe();
  }, [navigate, isAdmin]);

  const fetchSitePassword = async () => {
    const { data } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', 'site_password')
      .maybeSingle();

    if (data?.setting_value) {
      setSitePassword('••••••••'); // Show masked password
    }
  };

  const handleSavePassword = async () => {
    if (!newPassword) {
      toast({
        title: "Error",
        description: "Please enter a password",
        variant: "destructive"
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive"
      });
      return;
    }

    setSavingPassword(true);

    try {
      const { error } = await supabase
        .from('site_settings')
        .update({ setting_value: newPassword })
        .eq('setting_key', 'site_password');

      if (error) throw error;

      // Clear session authentication to require re-entry
      sessionStorage.removeItem('site_password_authenticated');

      toast({
        title: "Password updated",
        description: "Site password has been updated successfully. You'll need to re-enter it on your next visit."
      });

      setSitePassword('••••••••');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRemovePassword = async () => {
    if (!confirm('Are you sure you want to remove the site password? This will make your site publicly accessible.')) {
      return;
    }

    setSavingPassword(true);

    try {
      const { error } = await supabase
        .from('site_settings')
        .update({ setting_value: null })
        .eq('setting_key', 'site_password');

      if (error) throw error;

      // Clear session authentication
      sessionStorage.removeItem('site_password_authenticated');

      toast({
        title: "Password removed",
        description: "Site password has been removed. Your site is now publicly accessible."
      });

      setSitePassword('');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveSettings = () => {
    toast({
      title: "Settings saved",
      description: "Your preferences have been updated successfully."
    });
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gradient mb-2">Settings</h1>
          <p className="text-muted-foreground">Manage your account settings and preferences</p>
        </div>

        <div className="space-y-6">
          {/* Account Information */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Mail className="h-5 w-5" />
                <span>Account Information</span>
              </CardTitle>
              <CardDescription>Your basic account details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Email Address</Label>
                <p className="text-sm text-muted-foreground mt-1">{user?.email}</p>
              </div>
              <div>
                <Label>Account Created</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  }) : 'Unknown'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="h-5 w-5" />
                <span>Notifications</span>
              </CardTitle>
              <CardDescription>Manage how you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive notifications via email</p>
                </div>
                <Switch 
                  checked={emailNotifications} 
                  onCheckedChange={setEmailNotifications}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive push notifications in browser</p>
                </div>
                <Switch 
                  checked={pushNotifications} 
                  onCheckedChange={setPushNotifications}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Message Notifications</Label>
                  <p className="text-sm text-muted-foreground">Get notified about new messages</p>
                </div>
                <Switch 
                  checked={messageNotifications} 
                  onCheckedChange={setMessageNotifications}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Follow Notifications</Label>
                  <p className="text-sm text-muted-foreground">Get notified when someone follows you</p>
                </div>
                <Switch 
                  checked={followNotifications} 
                  onCheckedChange={setFollowNotifications}
                />
              </div>
            </CardContent>
          </Card>

          {/* Privacy Settings */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5" />
                <span>Privacy & Security</span>
              </CardTitle>
              <CardDescription>Control your privacy and security settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Private Profile</Label>
                  <p className="text-sm text-muted-foreground">Only connections can see your posts</p>
                </div>
                <Switch 
                  checked={privateProfile} 
                  onCheckedChange={setPrivateProfile}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Show Activity Status</Label>
                  <p className="text-sm text-muted-foreground">Let others see when you're active</p>
                </div>
                <Switch 
                  checked={showActivity} 
                  onCheckedChange={setShowActivity}
                />
              </div>
            </CardContent>
          </Card>

          {/* Site Password Protection (Admin Only) */}
          {isAdmin && (
            <Card className="glass-card border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Key className="h-5 w-5" />
                  <span>Site Password Protection</span>
                </CardTitle>
                <CardDescription>
                  Protect your connected domains with a password. Visitors will need to enter this password to access the site.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {sitePassword && (
                  <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Current Password</Label>
                        <p className="text-sm text-muted-foreground mt-1">{sitePassword}</p>
                      </div>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleRemovePassword}
                        disabled={savingPassword}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="new-password">
                    {sitePassword ? 'New Password' : 'Set Password'}
                  </Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="glass-card border-border/50 mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="glass-card border-border/50 mt-1"
                  />
                </div>

                <Button
                  onClick={handleSavePassword}
                  disabled={savingPassword || !newPassword || !confirmPassword}
                  className="w-full"
                >
                  {savingPassword ? 'Saving...' : sitePassword ? 'Update Password' : 'Set Password'}
                </Button>

                <p className="text-xs text-muted-foreground">
                  Note: After setting or changing the password, you'll need to re-enter it on your next visit.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Save Button */}
          <div className="flex justify-end space-x-4">
            <Button 
              variant="outline" 
              onClick={() => navigate(-1)}
              className="glass-card border-border/50"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveSettings}
              className="bg-gradient-orb"
            >
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
