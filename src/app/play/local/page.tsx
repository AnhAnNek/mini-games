import { LocalPlayClient } from '@/components/game/LocalPlayClient';
import { parseGameVariant } from '@/core/game/types';

export default async function LocalPlayPage({ searchParams }: { searchParams: Promise<{ variant?: string }> }) {
  const variant = parseGameVariant((await searchParams).variant);
  return <LocalPlayClient key={variant} initialVariant={variant} />;
}
