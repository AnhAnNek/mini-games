import { OnlinePlayClient } from '@/components/game/OnlinePlayClient';

export default async function OnlinePlayPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string; invite?: string }>;
}) {
  const params = await searchParams;
  return <OnlinePlayClient key={params.room ?? ''} initialRoomCode={params.room ?? ''} initialInviteToken={params.invite ?? ''} />;
}
