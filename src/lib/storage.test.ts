import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Analysis } from '../types';
const mock = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), order: vi.fn(), upsert: vi.fn(), single: vi.fn(), delete: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: { auth: { getUser: mock.getUser }, from: mock.from } }));
import { listAnalyses, saveAnalysis, deleteAnalysis } from './storage';
const project = { id: 'project', name: 'Test' } as Analysis;
beforeEach(() => {
 vi.resetAllMocks();
 mock.getUser.mockResolvedValue({ data: { user: { id: 'owner-a' } }, error: null });
 mock.from.mockReturnValue(mock); mock.select.mockReturnValue(mock); mock.eq.mockReturnValue(mock); mock.upsert.mockReturnValue(mock); mock.delete.mockReturnValue(mock);
 mock.order.mockResolvedValue({ data: [], error: null }); mock.single.mockResolvedValue({ data: { ...project, user_id: 'owner-a' }, error: null });
});
describe('account-scoped storage', () => {
 it('refuses unauthenticated access before querying data', async () => { mock.getUser.mockResolvedValue({ data: { user: null }, error: null }); await expect(listAnalyses()).rejects.toThrow('sign in'); expect(mock.from).not.toHaveBeenCalled(); });
 it('filters reads by the authenticated owner', async () => { await listAnalyses(); expect(mock.eq).toHaveBeenCalledWith('user_id', 'owner-a'); });
 it('assigns new analyses to the authenticated owner', async () => { await saveAnalysis(project); expect(mock.upsert).toHaveBeenCalledWith({ ...project, user_id: 'owner-a' }); });
 it('rejects projects owned by a different account', async () => { await expect(saveAnalysis({ ...project, user_id: 'owner-b' })).rejects.toThrow('another account'); expect(mock.upsert).not.toHaveBeenCalled(); });
 it('does not hide failed database writes', async () => { mock.single.mockResolvedValue({ data: null, error: new Error('Write failed') }); await expect(saveAnalysis(project)).rejects.toThrow('Write failed'); });
 it('reports a denied or missing deletion', async () => { mock.eq.mockImplementation((key: string) => key === 'user_id' ? { select: () => Promise.resolve({ data: [], error: null }) } : mock); await expect(deleteAnalysis('project')).rejects.toThrow('no longer available'); expect(mock.eq).toHaveBeenCalledWith('user_id', 'owner-a'); });
});
