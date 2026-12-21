import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createAdmin, deleteAdmin, listAdmins, type AdminUserResponse } from '../api/admins';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import Notice from '../components/Notice';
import { GateCard, PageContainer, PageHeader } from '../components/Page';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function AdminUsers() {
  const { user } = useAuth();
  const [admins, setAdmins] = useState<AdminUserResponse[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const loadAdmins = () => {
    if (!isAdmin) {
      setAdmins([]);
      return;
    }
    setLoading(true);
    setError(null);
    listAdmins()
      .then(setAdmins)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load admin users.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAdmins();
  }, [isAdmin]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await createAdmin({ username: username.trim(), password });
      setUsername('');
      setPassword('');
      setSuccess('Admin user created.');
      loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create admin user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteAdmin(id);
      setSuccess('Admin user deleted.');
      loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete admin user.');
    }
  };

  if (!user) {
    return (
      <GateCard title="Admin Users" message="Login is required to manage dashboard admin users.">
        <Link className={buttonVariants()} to="/login">Login</Link>
      </GateCard>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Admin Users"
        description="Create and remove dashboard administrators."
        aside={loading ? 'Loading...' : `${admins.length} admins`}
      />

      {error && <Notice error>{error}</Notice>}
      {success && <Notice>{success}</Notice>}

      <Card>
        <CardContent>
          <form className="flex flex-col gap-4 md:flex-row md:items-end" onSubmit={handleCreate}>
            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="adminUsername">Username</FieldLabel>
                <Input id="adminUsername" value={username} onChange={(event) => setUsername(event.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="adminPassword">Password</FieldLabel>
                <PasswordInput id="adminPassword" value={password} onChange={(event) => setPassword(event.target.value)} />
              </Field>
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Admin'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Username</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="pr-4 text-right"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => (
                <TableRow key={admin.id}>
                  <TableCell className="pl-4 font-medium">{admin.username}</TableCell>
                  <TableCell><Badge variant="secondary">{admin.role}</Badge></TableCell>
                  <TableCell className="pr-4 text-right">
                    <Button variant="outline" size="sm" type="button" onClick={() => handleDelete(admin.id)}>
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
