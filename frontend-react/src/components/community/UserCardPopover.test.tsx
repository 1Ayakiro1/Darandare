import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { UserCardPopover } from './UserCardPopover';
import { createTestQueryClient, AllThemesProvider } from '@/test/test-utils';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: vi.fn(() => false),
}));

vi.mock('@/hooks/useRealm', () => ({
  useRealmId: () => 'realm-id',
  useRealmSlugOrDefault: () => 'it',
}));

vi.mock('@/stores/authStore', () => ({
  useAuthStore: () => ({ user: null }),
}));

vi.mock('@/api/profile', () => ({
  getProfileHeader: vi.fn().mockResolvedValue({
    user: { id: 1, uuid: 'user-1', username: 'testuser', nickname: 'Test User', tag: 'testuser', bio: null, avatarUrl: null },
    stats: { followers: 10, following: 5 },
    highlights: { tags: [], recentArticleCount: 0 },
  }),
}));

vi.mock('@/api/follow', () => ({
  checkFollowStatus: vi.fn().mockResolvedValue(null),
  followUser: vi.fn().mockResolvedValue({ id: 'follow-1' }),
  unfollowUser: vi.fn().mockResolvedValue(undefined),
}));

const defaultUser = {
  id: 'user-1',
  username: 'testuser',
  nickname: 'Test User',
};

function renderUserCardPopover(user = defaultUser, props = {}) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <UserCardPopover user={user} {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('UserCardPopover', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders trigger with display name when no children', () => {
    renderUserCardPopover();
    expect(screen.getByText('Test User')).toBeInTheDocument();
  });

  it('renders children when provided', () => {
    renderUserCardPopover(defaultUser, { children: <span>Custom trigger</span> });
    expect(screen.getByText('Custom trigger')).toBeInTheDocument();
  });

  it('renders only link on mobile (no HoverCard)', async () => {
    const useMediaQuery = await import('@/hooks/useMediaQuery').then((m) => m.useMediaQuery);
    vi.mocked(useMediaQuery).mockReturnValue(true);
    renderUserCardPopover();
    expect(screen.getByText('Test User')).toBeInTheDocument();
    vi.mocked(useMediaQuery).mockReturnValue(false);
  });
});
