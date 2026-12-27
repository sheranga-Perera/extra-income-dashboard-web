import { FormEvent, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  addMetadata,
  hideMetadata,
  listMetadata,
  moveMetadata,
  renameMetadata,
  restoreMetadata,
  type MetadataItem,
  type MetadataKind
} from '../api/metadata';
import { useAuth } from '../context/AuthContext';
import Notice from '../components/Notice';
import { GateCard, PageContainer, PageHeader } from '../components/Page';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

function MetadataList({ kind, title, singular, description }: { kind: MetadataKind; title: string; singular: string; description: string }) {
  const [items, setItems] = useState<MetadataItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => listMetadata(kind).then(setItems);

  useEffect(() => {
    load()
      .catch((err) => setError(message(err, `Failed to load ${title.toLowerCase()}.`)))
      .finally(() => setLoading(false));
  }, [kind]);

  // Every change reloads the list, so order and hidden state always match the database.
  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      setError(message(err, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) {
      setError('Enter a name.');
      return;
    }
    if (await run(() => addMetadata(kind, newName), `Failed to add ${singular}.`)) {
      setNewName('');
    }
  };

  const saveRename = async (event: FormEvent, item: MetadataItem) => {
    event.preventDefault();
    if (await run(() => renameMetadata(kind, item.id, editName), `Failed to rename ${singular}.`)) {
      setEditingId(null);
    }
  };

  const hide = (item: MetadataItem) => {
    if (window.confirm(`Hide "${item.name}"? It disappears from the choices on the site. Existing jobs and profiles keep it.`)) {
      run(() => hideMetadata(kind, item.id), `Failed to hide ${singular}.`);
    }
  };

  const visible = items.filter((item) => !item.hidden);
  const hidden = items.filter((item) => item.hidden);

  return (
    <Card className="bg-white" aria-labelledby={`${kind}-title`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle id={`${kind}-title`}>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <span className="text-sm text-muted-foreground">{loading ? 'Loading...' : `${visible.length} shown${hidden.length ? `, ${hidden.length} hidden` : ''}`}</span>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex items-end gap-2" onSubmit={add}>
          <Field className="flex-1">
            <FieldLabel htmlFor={`${kind}-new`}>Add {singular}</FieldLabel>
            <Input id={`${kind}-new`} maxLength={255} value={newName} onChange={(event) => setNewName(event.target.value)} />
          </Field>
          <Button type="submit" disabled={busy}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            Add
          </Button>
        </form>
        {error && <Notice error>{error}</Notice>}
        <ul className="flex flex-col divide-y rounded-lg border">
          {[...visible, ...hidden].map((item) => {
            const position = visible.indexOf(item);
            return (
              <li key={item.id} className={`flex flex-wrap items-center gap-2 px-3 py-2 ${item.hidden ? 'bg-muted/50' : ''}`}>
                {editingId === item.id ? (
                  <form className="flex flex-1 flex-wrap items-center gap-2" onSubmit={(event) => saveRename(event, item)}>
                    <Input
                      aria-label={`New name for ${item.name}`}
                      className="min-w-40 flex-1"
                      maxLength={255}
                      autoFocus
                      value={editName}
                      onChange={(event) => setEditName(event.target.value)}
                    />
                    <Button size="sm" type="submit" disabled={busy}>Save</Button>
                    <Button size="sm" variant="ghost" type="button" onClick={() => setEditingId(null)}>Cancel</Button>
                  </form>
                ) : (
                  <>
                    <span className={`min-w-0 flex-1 break-words ${item.hidden ? 'text-muted-foreground line-through' : ''}`}>{item.name}</span>
                    {item.hidden ? (
                      <>
                        <Badge variant="secondary">Hidden</Badge>
                        <Button size="sm" variant="outline" type="button" disabled={busy}
                          onClick={() => run(() => restoreMetadata(kind, item.id), `Failed to restore ${singular}.`)}>
                          Restore
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="icon-sm" variant="ghost" type="button" disabled={busy || position === 0}
                          aria-label={`Move ${item.name} up`} title="Move up"
                          onClick={() => run(() => moveMetadata(kind, item.id, 'up'), 'Failed to move.')}>
                          <ArrowUp aria-hidden="true" />
                        </Button>
                        <Button size="icon-sm" variant="ghost" type="button" disabled={busy || position === visible.length - 1}
                          aria-label={`Move ${item.name} down`} title="Move down"
                          onClick={() => run(() => moveMetadata(kind, item.id, 'down'), 'Failed to move.')}>
                          <ArrowDown aria-hidden="true" />
                        </Button>
                        <Button size="sm" variant="outline" type="button" disabled={busy}
                          onClick={() => { setEditingId(item.id); setEditName(item.name); setError(null); }}>
                          Rename
                        </Button>
                        <Button size="sm" variant="outline" type="button" disabled={busy} onClick={() => hide(item)}>
                          Hide
                        </Button>
                      </>
                    )}
                  </>
                )}
              </li>
            );
          })}
          {!loading && items.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing here yet.</li>}
        </ul>
      </CardContent>
    </Card>
  );
}

export default function Metadata() {
  const { user } = useAuth();
  if (!user || user.role !== 'ADMIN') {
    return (
      <GateCard title="Metadata" message={user ? 'Admin access is required.' : 'Login is required to manage metadata.'}>
        {!user && <Link className={buttonVariants()} to="/login">Login</Link>}
      </GateCard>
    );
  }
  return (
    <PageContainer>
      <PageHeader
        title="Metadata"
        description="The choices job providers pick from on the public site. Renaming or hiding changes only the choices: existing jobs and profiles keep their text. Every change is written to the audit log."
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <MetadataList kind="sectors" title="Sectors" singular="sector" description="Company profile and job sector." />
        <MetadataList kind="contract-types" title="Contract types" singular="contract type" description="Job contract type." />
      </div>
    </PageContainer>
  );
}
