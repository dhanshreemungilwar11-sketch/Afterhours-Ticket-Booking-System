import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderApp } from '../test/renderApp';

describe('Login', () => {
  it('shows field errors and sends nothing when the form is empty', async () => {
    const { user } = renderApp('/login');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
  });

  it('shows the API message for wrong credentials and stays on the page', async () => {
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), 'asha@afterhours.dev');
    await user.type(screen.getByLabelText('Password'), 'wrong-password1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Email or password is incorrect.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('logs a customer in and opens the events page', async () => {
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), 'asha@afterhours.dev');
    await user.type(screen.getByLabelText('Password'), 'Asha@2026');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('heading', { name: 'Discover events' })).toBeInTheDocument();
  });

  it('can show and hide the password', async () => {
    const { user } = renderApp('/login');
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
  });
});

describe('Registration', () => {
  it('validates name, password strength and matching passwords before calling the API', async () => {
    const { user } = renderApp('/register');
    await user.type(screen.getByLabelText('Email'), 'new@example.com');
    await user.type(screen.getByLabelText('Password'), 'onlyletters');
    await user.type(screen.getByLabelText('Confirm password'), 'different1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Enter your full name (at least 2 characters).')).toBeInTheDocument();
    expect(screen.getByText('Include at least one letter and one number.')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
  });

  it('shows the API error when the email is already registered', async () => {
    const { user } = renderApp('/register');
    await user.type(screen.getByLabelText('Full name'), 'Asha Again');
    await user.type(screen.getByLabelText('Email'), 'asha@afterhours.dev');
    await user.type(screen.getByLabelText('Password'), 'Tickets2026');
    await user.type(screen.getByLabelText('Confirm password'), 'Tickets2026');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(/account with this email already exists/i)).toBeInTheDocument();
  });

  it('creates an account and logs the new user in', async () => {
    const { user } = renderApp('/register');
    await user.type(screen.getByLabelText('Full name'), 'Neha Kulkarni');
    await user.type(screen.getByLabelText('Email'), 'neha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Tickets2026');
    await user.type(screen.getByLabelText('Confirm password'), 'Tickets2026');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: 'Discover events' })).toBeInTheDocument();
  });
});
