import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/components/ui/Toast';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { EnrollPage } from '@/pages/EnrollPage';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { authService } from '@/services/authService';
import { publicService } from '@/services/publicService';

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <ToastProvider>
          <AuthProvider>{ui}</AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Core UI pages & integration flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('validates and submits LoginPage, redirecting ROLE_ORGANIZER to /organizer', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'login').mockResolvedValue({
      token: 'a.b.c',
      username: 'krish_org',
      role: 'ROLE_ORGANIZER',
      profile: {
        id: 2,
        username: 'krish_org',
        email: 'krish@example.com',
        role: 'ROLE_ORGANIZER',
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/organizer" element={<div>Organizer Dashboard Loaded</div>} />
      </Routes>,
      ['/login'],
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/username is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/username/i), 'krish_org');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Organizer Dashboard Loaded')).toBeInTheDocument();
  });

  it('shows server error on RegisterPage when username already exists', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'registerOrganizer').mockRejectedValue(
      new Error('Username Already Exists!'),
    );

    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      ['/register'],
    );

    await user.type(screen.getByLabelText(/^username/i), 'krish_org');
    await user.type(screen.getByLabelText(/email address/i), 'krish@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Username Already Exists!')).toBeInTheDocument();
  });

  it('enrolls attendee on /enroll/:eventId and renders generated ticket pass', async () => {
    const user = userEvent.setup();
    const enrollSpy = vi.spyOn(publicService, 'enrollAttendee').mockResolvedValue({
      message: 'Enrollment successful! Check your email for the QR ticket.',
      ticketPayload: 'TICKET-TEST-1234',
      redirectUrl: 'https://chat.whatsapp.com/example',
    });

    renderWithProviders(
      <Routes>
        <Route path="/enroll/:eventId" element={<EnrollPage />} />
      </Routes>,
      ['/enroll/7'],
    );

    await user.type(screen.getByLabelText(/full name/i), 'Krish Sorathiya');
    await user.type(screen.getByLabelText(/email address/i), 'krish@example.com');
    await user.click(screen.getByRole('button', { name: /enroll & get qr ticket/i }));

    await waitFor(() => {
      expect(enrollSpy).toHaveBeenCalledWith(7, {
        fullName: 'Krish Sorathiya',
        email: 'krish@example.com',
      });
    });

    expect(await screen.findByText('Registration Confirmed')).toBeInTheDocument();
    expect(screen.getByText('TICKET-TEST-1234')).toBeInTheDocument();
  });

  it('confirms enrollment gracefully when backend omits ticketPayload from HTTP response', async () => {
    const user = userEvent.setup();
    vi.spyOn(publicService, 'enrollAttendee').mockResolvedValue({
      message: 'Enrollment successful! Check your email for the QR ticket.',
      redirectUrl: 'https://chat.whatsapp.com/example',
    });

    renderWithProviders(
      <Routes>
        <Route path="/enroll/:eventId" element={<EnrollPage />} />
      </Routes>,
      ['/enroll/8'],
    );

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/email address/i), 'jane@example.com');
    await user.click(screen.getByRole('button', { name: /enroll & get qr ticket/i }));

    expect(await screen.findByText('Registration Confirmed')).toBeInTheDocument();
    expect(screen.getByText(/queued for delivery/i)).toBeInTheDocument();
    expect(screen.getByText(/chat\.whatsapp\.com/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users from ProtectedRoute to /login', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Screen</div>} />
        <Route
          path="/organizer"
          element={
            <ProtectedRoute allowedRoles={['ROLE_ORGANIZER']}>
              <div>Secret Organizer View</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/organizer'],
    );

    expect(await screen.findByText('Login Screen')).toBeInTheDocument();
  });
});
