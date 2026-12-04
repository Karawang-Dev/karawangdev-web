export interface ShowcaseMomentum {
  label: string;
  tier: 'leader' | 'cracked' | 'hot' | 'rising' | 'active' | 'fresh';
}

export function getShowcaseMomentum(rank: number, upvotes: number): ShowcaseMomentum {
  if (rank === 1 && upvotes > 0) {
    return { label: 'LEADER', tier: 'leader' };
  }
  if (upvotes >= 12) {
    return { label: 'CRACKED', tier: 'cracked' };
  }
  if (upvotes >= 6) {
    return { label: 'HOT SHIP', tier: 'hot' };
  }
  if (upvotes >= 3) {
    return { label: 'RISING', tier: 'rising' };
  }
  if (upvotes >= 1) {
    return { label: 'ACTIVE', tier: 'active' };
  }
  return { label: 'FRESH DEPLOY', tier: 'fresh' };
}
