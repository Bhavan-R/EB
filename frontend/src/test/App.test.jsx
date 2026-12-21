import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

vi.mock('../services/dashboardService', () => ({
  dashboardService: {
    getAnalyticsOverview: vi.fn().mockResolvedValue({
      total_complaints: 8,
      open_complaints: 5,
      resolved_complaints: 3,
      emergency_complaints: 1,
      active_divisions: 6,
    }),
  },
}));

describe('BidyutVaani UI Smoke Tests', () => {
  it('renders the Landing Page hero heading and action buttons', async () => {
    render(
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    );

    expect(
      screen.getByText(/Smarter Grievance Management\. Faster Power Restoration\./i)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Report an Issue/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore Platform/i })).toBeInTheDocument();
  });

  it('renders Login Page form fields cleanly', () => {
    render(
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    );

    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
  });
});
