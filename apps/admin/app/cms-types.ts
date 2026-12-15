export type Status = 'draft' | 'published' | 'archived';
export type Project = { id: string; slug: string; title: string; description: string; publishedDate?: string; metricsLabel?: string; status: Status; sortOrder: number; categoryId: string | null; mediaId: string | null; thumbnailId: string | null };
export type Category = { id: string; slug: string; name: string; status: Status; sortOrder: number };
export type Media = { id: string; kind: 'image' | 'video'; filename: string; size: number; state: string; alt: string; purpose: string };
export type ContactMessage = { id: string; name: string; email: string; phone?: string; brand: string; service: string; budget: string; message: string; source?: 'portfolio' | 'tarifario'; status: 'unread' | 'read' | 'replied' | 'archived'; createdAt: string };
export type Overview = { role: string; projects: Project[]; categories: Category[]; media: Media[]; storage: { slug?: string; quota: number; used: number; displayName: string; headline: string; bio: string; status: Status }; customDomain?: { hostname: string; verifiedAt: string | null } | null; unreadMessages?: number; partBytes: number };
export type Notice = { tone: 'success' | 'error' | 'info'; text: string } | null;
export const statusLabels: Record<Status, string> = { draft: 'Borrador', published: 'Publicado', archived: 'Archivado' };
export function fileSize(bytes: number) {
  const unit = bytes >= 1000000000 ? 1000000000 : 1000000;
  return `${(bytes / unit).toLocaleString('es', { maximumFractionDigits: 1 })} ${unit === 1000000000 ? 'GB' : 'MB'}`;
}
export function newSlug(title: string) {
  const base = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');
  return `${base || 'proyecto'}-${crypto.randomUUID().slice(0, 6)}`;
}
