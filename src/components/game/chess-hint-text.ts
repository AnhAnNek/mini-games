import type { ChessHintReason } from '@/core/chess/hint';

const pieces = {
  vi: { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' },
  en: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' },
} as const;

export function describeChessHint(reasons: readonly ChessHintReason[], locale: 'vi' | 'en'): string {
  const name = pieces[locale];
  const vi = locale === 'vi';
  return reasons.map((reason) => {
    switch (reason.kind) {
      case 'mate':
        return vi ? 'Chiếu hết ngay vì đối thủ không còn nước hợp lệ để đỡ chiếu.' : 'Checkmate immediately. The opponent has no legal reply.';
      case 'check':
        return vi ? 'Chiếu vua, buộc đối thủ phải đỡ chiếu.' : 'Gives check and forces the opponent to respond.';
      case 'evade-check':
        return vi ? 'Hóa giải nước chiếu hiện tại.' : 'Gets your king out of check.';
      case 'castle':
        return vi
          ? `Nhập thành cánh ${reason.flank === 'king' ? 'Vua' : 'Hậu'} để đưa Vua về cánh và Xe vào gần trung tâm.`
          : `Castles ${reason.flank === 'king' ? 'kingside' : 'queenside'}, moving the king toward the flank and the rook toward the center.`;
      case 'capture':
        return vi ? `Bắt quân ${name[reason.piece]} của đối thủ.` : `Captures the opponent’s ${name[reason.piece]}.`;
      case 'promote':
        return vi ? `Đưa Tốt đến hàng cuối và phong cấp thành ${name[reason.piece]}.` : `Advances the pawn to the last rank and promotes it to a ${name[reason.piece]}.`;
      case 'develop':
        return vi ? `Phát triển ${name[reason.piece]} khỏi hàng xuất phát.` : `Develops the ${name[reason.piece]} from its starting rank.`;
      case 'attack':
        return vi ? `Tạo thêm áp lực lên quân ${name[reason.piece]} ở ô ${reason.square}.` : `Adds pressure on the ${name[reason.piece]} at ${reason.square}.`;
      case 'center-square':
        return vi ? 'Đặt quân ở một ô trung tâm bàn cờ.' : 'Places the piece on a central square.';
      case 'center-control':
        return vi ? 'Quân này khống chế thêm một ô trung tâm.' : 'Lets this piece control an additional central square.';
      case 'retreat':
        return vi ? 'Đưa quân đang bị tấn công sang ô đối thủ chưa khống chế.' : 'Moves an attacked piece to a square the opponent does not control.';
      case 'stalemate':
        return vi ? 'Ván hòa vì đối thủ hết nước hợp lệ và Vua của họ không bị chiếu.' : 'Draw by stalemate: the opponent has no legal move, and their king is not in check.';
      case 'quiet':
        if (reason.reply) {
          return vi
            ? `Bộ gợi ý đã cân nhắc vị trí và giá trị quân sau nước đáp ${reason.reply} của đối thủ.`
            : `The suggestion accounts for piece placement and material after the opponent’s reply ${reason.reply}.`;
        }
        return vi ? 'Nước này được đánh giá dựa trên vị trí và giá trị quân sau một nước đáp trả của đối thủ.' : 'This move is evaluated by piece placement and material after one opponent reply.';
    }
  }).join(' ');
}
