import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Shield, Users, Mail, Edit, Search, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface Profile {
  user_id: string;
  handle: string;
  display_name: string | null;
  email: string | null; // Fetched from user_emails table
}

export default function Admin() {
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [duplicateEmails, setDuplicateEmails] = useState<string[]>([]);

  useEffect(() => {
    if (!adminLoading && !isAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have admin privileges",
        variant: "destructive"
      });
      navigate('/');
    }
  }, [isAdmin, adminLoading, navigate, toast]);

  useEffect(() => {
    if (isAdmin) {
      loadProfiles();
      findDuplicateEmails();
    }
  }, [isAdmin]);

  const loadProfiles = async () => {
    try {
      // Get profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, handle, display_name')
        .order('handle');

      if (profilesError) throw profilesError;

      // Get emails from user_emails table
      const { data: emailsData, error: emailsError } = await supabase
        .from('user_emails')
        .select('user_id, email');

      if (emailsError) throw emailsError;

      // Merge profiles with emails
      const emailMap = new Map(emailsData?.map(e => [e.user_id, e.email]) || []);
      const mergedData = profilesData?.map(p => ({
        ...p,
        email: emailMap.get(p.user_id) || null
      })) || [];

      setProfiles(mergedData);
    } catch (error: any) {
      toast({
        title: "Error loading profiles",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const findDuplicateEmails = async () => {
    try {
      const { data, error } = await supabase
        .from('user_emails')
        .select('email');

      if (error) throw error;

      const emailCounts: { [key: string]: number } = {};
      data?.forEach((item) => {
        if (item.email) {
          emailCounts[item.email] = (emailCounts[item.email] || 0) + 1;
        }
      });

      const duplicates = Object.keys(emailCounts).filter(email => emailCounts[email] > 1);
      setDuplicateEmails(duplicates);
    } catch (error: any) {
      console.error('Error finding duplicates:', error);
    }
  };

  const handleUpdateEmail = async () => {
    if (!editingUser || !newEmail) return;

    try {
      const { error } = await supabase.rpc('admin_update_user_email', {
        target_user_id: editingUser.user_id,
        new_email: newEmail
      });

      if (error) throw error;

      toast({
        title: "Email updated",
        description: `Email updated successfully for ${editingUser.handle}`
      });

      setEditingUser(null);
      setNewEmail('');
      loadProfiles();
      findDuplicateEmails();
    } catch (error: any) {
      toast({
        title: "Error updating email",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleDeleteUser = async (userId: string, handle: string) => {
    if (!confirm(`Are you sure you want to delete user "${handle}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const { error } = await supabase.rpc('admin_delete_user', {
        target_user_id: userId
      });

      if (error) throw error;

      toast({
        title: "User deleted",
        description: `User ${handle} has been deleted successfully`
      });

      loadProfiles();
      findDuplicateEmails();
    } catch (error: any) {
      toast({
        title: "Error deleting user",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const filteredProfiles = profiles.filter(profile => {
    const search = searchTerm.toLowerCase();
    return (
      profile.handle.toLowerCase().includes(search) ||
      profile.display_name?.toLowerCase().includes(search) ||
      profile.email?.toLowerCase().includes(search)
    );
  });

  const duplicateProfiles = profiles.filter(p => p.email && duplicateEmails.includes(p.email));

  if (adminLoading || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </Layout>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gradient mb-2 flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground">Manage users and resolve account issues</p>
        </div>

        {/* Duplicate Emails Warning */}
        {duplicateEmails.length > 0 && (
          <Card className="glass-card border-destructive/50 mb-6">
            <CardHeader>
              <CardTitle className="text-destructive flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Duplicate Email Alert
              </CardTitle>
              <CardDescription>
                {duplicateEmails.length} email{duplicateEmails.length > 1 ? 's are' : ' is'} being used by multiple accounts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {duplicateEmails.map((email) => (
                  <div key={email} className="text-sm">
                    <span className="font-semibold">{email}</span> - 
                    <span className="text-muted-foreground ml-2">
                      {profiles.filter(p => p.email === email).length} accounts
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search and Filter */}
        <Card className="glass-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Management
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by handle, name, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-md"
              />
            </div>
          </CardContent>
        </Card>

        {/* Duplicate Email Users Table */}
        {duplicateProfiles.length > 0 && (
          <Card className="glass-card mb-6">
            <CardHeader>
              <CardTitle className="text-destructive">Users with Duplicate Emails</CardTitle>
              <CardDescription>These accounts need attention</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Handle</TableHead>
                    <TableHead>Display Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {duplicateProfiles.map((profile) => (
                    <TableRow key={profile.user_id}>
                      <TableCell className="font-medium">{profile.handle}</TableCell>
                      <TableCell>{profile.display_name || '-'}</TableCell>
                      <TableCell>{profile.email || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEditingUser(profile);
                                  setNewEmail(profile.email || '');
                                }}
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Change Email
                              </Button>
                            </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Update Email Address</DialogTitle>
                              <DialogDescription>
                                Change email for user: {profile.handle}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label>Current Email</Label>
                                <p className="text-sm text-muted-foreground">{profile.email}</p>
                              </div>
                              <div>
                                <Label htmlFor="new-email">New Email</Label>
                                <Input
                                  id="new-email"
                                  type="email"
                                  value={newEmail}
                                  onChange={(e) => setNewEmail(e.target.value)}
                                  placeholder="Enter new email address"
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setEditingUser(null)}>
                                Cancel
                              </Button>
                              <Button onClick={handleUpdateEmail}>
                                Update Email
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteUser(profile.user_id, profile.handle)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* All Users Table */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>All Users ({filteredProfiles.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Handle</TableHead>
                  <TableHead>Display Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProfiles.map((profile) => (
                  <TableRow key={profile.user_id}>
                    <TableCell className="font-medium">{profile.handle}</TableCell>
                    <TableCell>{profile.display_name || '-'}</TableCell>
                    <TableCell>
                      {profile.email || '-'}
                      {profile.email && duplicateEmails.includes(profile.email) && (
                        <span className="ml-2 text-xs text-destructive">⚠ Duplicate</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2 flex-wrap">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/profile/${profile.handle}`)}
                        >
                          View Profile
                        </Button>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingUser(profile);
                                setNewEmail(profile.email || '');
                              }}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Email
                            </Button>
                          </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Update Email Address</DialogTitle>
                            <DialogDescription>
                              Change email for user: {profile.handle}
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label>Current Email</Label>
                              <p className="text-sm text-muted-foreground">{profile.email || 'No email set'}</p>
                            </div>
                            <div>
                              <Label htmlFor="new-email">New Email</Label>
                              <Input
                                id="new-email"
                                type="email"
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                                placeholder="Enter new email address"
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setEditingUser(null)}>
                              Cancel
                            </Button>
                            <Button onClick={handleUpdateEmail}>
                              Update Email
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteUser(profile.user_id, profile.handle)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
