import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { resetDb } from '../services/mock/mockDb';

// Every test starts from the same demo data and with nobody logged in.
beforeEach(() => {
  localStorage.clear();
  resetDb();
});

afterEach(() => {
  cleanup();
});
