import { AiPlayClient } from '@/components/game/AiPlayClient';
import { parseGameVariant } from '@/core/game/types';

export default async function AiPlayPage({ searchParams }: { searchParams: Promise<{ variant?: string }> }) {
  return <AiPlayClient variant={parseGameVariant((await searchParams).variant)} />;
}
