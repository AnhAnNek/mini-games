import { OnlinePlayClient } from '@/components/game/OnlinePlayClient';
import { parseGameVariant } from '@/core/game/types';

export default async function OnlinePlayPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string; invite?: string; variant?: string }>;
}) {
  const params = await searchParams;
  const variant = parseGameVariant(params.variant);
  return <OnlinePlayClient
    key={params.room ?? variant}
    initialRoomCode={params.room ?? ''}
    initialInviteToken={params.invite ?? ''}
    initialVariant={variant}
  />;
}
