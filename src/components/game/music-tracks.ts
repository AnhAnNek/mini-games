export const MUSIC_TRACKS = [
  { id: 'quiet-board', vi: 'Êm dịu', en: 'Quiet Board' },
  { id: 'open-sea', vi: 'Biển cả (One Piece)', en: 'Open Sea (One Piece)' },
  { id: 'moonlit-village', vi: 'Trăng làng ninja (Naruto)', en: 'Moonlit Village (Naruto)' },
  { id: 'toy-box', vi: 'Hộp đồ chơi (Doraemon)', en: 'Toy Box (Doraemon)' },
] as const;

export type MusicTrackId = (typeof MUSIC_TRACKS)[number]['id'];

export function parseMusicTrack(value?: string): MusicTrackId {
  return MUSIC_TRACKS.find(({ id }) => id === value)?.id ?? MUSIC_TRACKS[0].id;
}
