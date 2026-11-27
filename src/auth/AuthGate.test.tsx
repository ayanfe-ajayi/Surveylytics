// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const mock = vi.hoisted(() => ({ getSession: vi.fn(), onAuthStateChange: vi.fn(), signInWithPassword: vi.fn(), signUp: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { auth: mock } }));
import AuthGate from './AuthGate';
let listener: (event: string, session: unknown) => void;
const session = { user: { id: 'account-a', email: 'a@example.com' } };
beforeEach(() => {
 vi.resetAllMocks(); history.replaceState(null, '', '/sign-in');
 mock.getSession.mockResolvedValue({ data: { session: null }, error: null });
 mock.onAuthStateChange.mockImplementation(fn => { listener = fn; return { data: { subscription: { unsubscribe: vi.fn() } } }; });
 mock.signInWithPassword.mockResolvedValue({ error: null });
 mock.signUp.mockResolvedValue({ data: { session: null }, error: null });
 mock.resetPasswordForEmail.mockResolvedValue({ error: null }); mock.updateUser.mockResolvedValue({ error: null });
});
afterEach(cleanup);
async function mount() { render(<AuthGate><div>Private workspace</div></AuthGate>); await waitFor(() => expect(screen.queryByText('Loading your account…')).toBeNull()); }
function fill(label: string, value: string) { fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } }); }
describe('account screens', () => {
 it('hides the workspace until signed in and clears it on sign-out', async () => { await mount(); expect(screen.queryByText('Private workspace')).toBeNull(); act(() => listener('SIGNED_IN', session)); expect(screen.getByText('Private workspace')).toBeTruthy(); act(() => listener('SIGNED_OUT', null)); expect(screen.queryByText('Private workspace')).toBeNull(); });
 it('submits sign-in credentials and shows errors', async () => { mock.signInWithPassword.mockResolvedValue({ error: new Error('Invalid login credentials') }); await mount(); fill('Email address', 'a@example.com'); fill('Password', 'password123'); fireEvent.click(screen.getByRole('button', { name: 'Sign in' })); await screen.findByRole('alert'); expect(mock.signInWithPassword).toHaveBeenCalledWith({ email: 'a@example.com', password: 'password123' }); });
 it('creates an account and asks for email confirmation', async () => { history.replaceState(null, '', '/create-account'); await mount(); fill('Full name', 'Daniel'); fill('Email address', 'a@example.com'); fill('Password', 'password123'); fill('Confirm password', 'password123'); fireEvent.click(screen.getByRole('button', { name: 'Create account' })); await screen.findByText('Check your email to confirm your account, then sign in.'); expect(mock.signUp.mock.calls[0][0].options.data.full_name).toBe('Daniel'); expect(screen.queryByText('Private workspace')).toBeNull(); });
 it('rejects mismatched passwords without creating an account', async () => { history.replaceState(null, '', '/create-account'); await mount(); fill('Full name', 'Daniel'); fill('Email address', 'a@example.com'); fill('Password', 'password123'); fill('Confirm password', 'different123'); fireEvent.click(screen.getByRole('button', { name: 'Create account' })); await screen.findByText('Passwords do not match.'); expect(mock.signUp).not.toHaveBeenCalled(); });
 it('requests a reset link pointing at the reset page', async () => { history.replaceState(null, '', '/forgot-password'); await mount(); fill('Email address', 'a@example.com'); fireEvent.click(screen.getByRole('button', { name: 'Send reset link' })); await screen.findByRole('status'); expect(mock.resetPasswordForEmail).toHaveBeenCalledWith('a@example.com', { redirectTo: `${location.origin}/reset-password` }); });
 it('shows the new-password page for a recovery event and saves it', async () => { await mount(); act(() => listener('PASSWORD_RECOVERY', session)); expect(screen.queryByText('Private workspace')).toBeNull(); expect(location.pathname).toBe('/reset-password'); fill('Password', 'newpassword123'); fill('Confirm password', 'newpassword123'); fireEvent.click(screen.getByRole('button', { name: 'Save new password' })); await screen.findByText('Private workspace'); expect(mock.updateUser).toHaveBeenCalledWith({ password: 'newpassword123' }); });
 it('retains the reset page after refresh with a recovery session', async () => { history.replaceState(null, '', '/reset-password'); mock.getSession.mockResolvedValue({ data: { session }, error: null }); await mount(); expect(screen.getByRole('heading', { name: 'Set a new password' })).toBeTruthy(); expect(screen.queryByText('Private workspace')).toBeNull(); });
 it('handles expired reset links without exposing the workspace', async () => { history.replaceState(null, '', '/reset-password'); await mount(); expect(screen.getByText('This reset link has expired or is invalid.')).toBeTruthy(); expect(screen.queryByText('Private workspace')).toBeNull(); });
});
