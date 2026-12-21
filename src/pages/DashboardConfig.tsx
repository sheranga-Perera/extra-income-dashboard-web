import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  deleteSetting,
  listSettings,
  saveSetting,
  type DashboardSettingResponse
} from '../api/config';
import { useAuth } from '../context/AuthContext';
import Notice from '../components/Notice';
import { GateCard, PageContainer, PageHeader } from '../components/Page';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function DashboardConfig() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<DashboardSettingResponse[]>([]);
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const loadSettings = () => {
    if (!isAdmin) {
      setSettings([]);
      return;
    }
    setLoading(true);
    setError(null);
    listSettings()
      .then(setSettings)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load settings.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSettings();
  }, [isAdmin]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!key.trim()) {
      setError('Setting key is required.');
      return;
    }
    try {
      await saveSetting(key.trim(), {
        value: value.trim() || undefined,
        description: description.trim() || undefined
      });
      setKey('');
      setValue('');
      setDescription('');
      setSuccess('Setting saved.');
      loadSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save setting.');
    }
  };

  const handleEdit = (setting: DashboardSettingResponse) => {
    setKey(setting.key);
    setValue(setting.value ?? '');
    setDescription(setting.description ?? '');
  };

  const handleDelete = async (settingKey: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteSetting(settingKey);
      setSuccess('Setting deleted.');
      loadSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete setting.');
    }
  };

  if (!user) {
    return (
      <GateCard title="Dashboard Configuration" message="Login is required to manage dashboard settings.">
        <Link className={buttonVariants()} to="/login">Login</Link>
      </GateCard>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Dashboard Configuration"
        description="Manage operational settings used by the dashboard."
        aside={loading ? 'Loading...' : `${settings.length} settings`}
      />

      {error && <Notice error>{error}</Notice>}
      {success && <Notice>{success}</Notice>}

      <Card>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={handleSave}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="settingKey">Key</FieldLabel>
                <Input id="settingKey" placeholder="support.whatsapp" value={key} onChange={(event) => setKey(event.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="settingValue">Value</FieldLabel>
                <Input id="settingValue" value={value} onChange={(event) => setValue(event.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="settingDescription">Description</FieldLabel>
                <Input id="settingDescription" value={description} onChange={(event) => setDescription(event.target.value)} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Save Setting</Button>
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setKey('');
                  setValue('');
                  setDescription('');
                }}
              >
                Clear
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Key</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="pr-4 text-right"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {settings.map((setting) => (
                <TableRow key={setting.key}>
                  <TableCell className="pl-4 font-mono text-xs font-medium">{setting.key}</TableCell>
                  <TableCell className="max-w-xs whitespace-normal break-words">{setting.value || <span className="text-muted-foreground">No value set</span>}</TableCell>
                  <TableCell className="max-w-xs whitespace-normal text-muted-foreground">{setting.description || 'No description'}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(setting.updatedAt).toLocaleString('en-LK')}</TableCell>
                  <TableCell className="pr-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" type="button" onClick={() => handleEdit(setting)}>Edit</Button>
                      <Button variant="outline" size="sm" type="button" onClick={() => handleDelete(setting.key)}>Delete</Button>
                    </div>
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
