import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders memo app primary actions', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: '새 메모' })).toBeInTheDocument();
  expect(screen.getByLabelText('메모 검색')).toBeInTheDocument();
});
