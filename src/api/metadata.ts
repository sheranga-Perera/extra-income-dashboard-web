import { apiRequest } from './http';

export type MetadataKind = 'sectors' | 'contract-types';

export interface MetadataItem {
  id: number;
  name: string;
  displayOrder: number;
  hidden: boolean;
}

const base = (kind: MetadataKind) => `/admin/metadata/${kind}`;

export function listMetadata(kind: MetadataKind): Promise<MetadataItem[]> {
  return apiRequest(base(kind));
}

export function addMetadata(kind: MetadataKind, name: string): Promise<MetadataItem> {
  return apiRequest(base(kind), { method: 'POST', body: JSON.stringify({ name }) });
}

export function renameMetadata(kind: MetadataKind, id: number, name: string): Promise<MetadataItem> {
  return apiRequest(`${base(kind)}/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });
}

export function moveMetadata(kind: MetadataKind, id: number, direction: 'up' | 'down'): Promise<MetadataItem[]> {
  return apiRequest(`${base(kind)}/${id}/move?direction=${direction}`, { method: 'POST' });
}

export function hideMetadata(kind: MetadataKind, id: number): Promise<MetadataItem> {
  return apiRequest(`${base(kind)}/${id}`, { method: 'DELETE' });
}

export function restoreMetadata(kind: MetadataKind, id: number): Promise<MetadataItem> {
  return apiRequest(`${base(kind)}/${id}/restore`, { method: 'POST' });
}
