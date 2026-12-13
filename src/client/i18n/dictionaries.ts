export type Locale = 'vi' | 'en';

export interface Dictionary {
  brand: {
    name: string;
    tagline: string;
  };
  nav: {
    home: string;
    playOnline: string;
    playAi: string;
    local: string;
    leaderboard: string;
    login: string;
    register: string;
    toggleTheme: string;
    switchLanguage: string;
  };
  home: {
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    selectVariant: string;
    chessTitle: string;
    chessSubtitle: string;
    chessMeta: string;
    xiangqiTitle: string;
    xiangqiSubtitle: string;
    xiangqiMeta: string;
    modesHeading: string;
    modes: {
      online: { title: string; desc: string; cta: string };
      ai: { title: string; desc: string; cta: string };
      friends: { title: string; desc: string; cta: string };
      local: { title: string; desc: string; cta: string };
    };
    statsHeading: string;
    statsActiveGames: string;
    statsOpenRooms: string;
    statsPlayers: string;
    statsCompleted: string;
    statsDbOffline: string;
    leaderboardHeading: string;
    leaderboardEmpty: string;
    recentGamesHeading: string;
    recentGamesEmpty: string;
    viewAll: string;
    phaseBadge: string;
  };
  placeholder: {
    localTitle: string;
    aiTitle: string;
    onlineTitle: string;
    leaderboardTitle: string;
    inRoadmap: string;
    backHome: string;
  };
  errors: {
    notFoundTitle: string;
    notFoundDesc: string;
    serverErrorTitle: string;
    serverErrorDesc: string;
    retry: string;
    backHome: string;
  };
  footer: {
    selfHosted: string;
    variants: string;
    health: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  vi: {
    brand: {
      name: 'Chess Arena',
      tagline: 'Nền tảng Cờ Vua & Cờ Tướng trực tuyến tự vận hành',
    },
    nav: {
      home: 'Trang chủ',
      playOnline: 'Đấu trực tuyến',
      playAi: 'Đấu với AI',
      local: 'Chơi 2 người',
      leaderboard: 'Bảng xếp hạng',
      login: 'Đăng nhập',
      register: 'Đăng ký',
      toggleTheme: 'Chuyển giao diện sáng/tối',
      switchLanguage: 'Switch to English',
    },
    home: {
      heroBadge: 'Cờ Vua • Cờ Tướng • Thời gian thực',
      heroTitle: 'Đấu trường cờ chiến thuật hiện đại',
      heroSubtitle:
        'Chơi cờ vua và cờ tướng trên cùng thiết bị hoặc mời bạn đấu trực tuyến.',
      selectVariant: 'Chọn bộ môn',
      chessTitle: 'Cờ Vua (International Chess)',
      chessSubtitle: 'Bàn cờ 8×8 ô vuông, chuẩn luật FIDE, AI Stockfish UCI',
      chessMeta: '8×8 Ô vuông • FEN & PGN',
      xiangqiTitle: 'Cờ Tướng (Xiangqi)',
      xiangqiSubtitle: 'Bàn có 90 giao điểm, sông và cửu cung',
      xiangqiMeta: '9×10 giao điểm',
      modesHeading: 'Chế độ chơi',
      modes: {
        online: {
          title: 'Đấu trực tuyến',
          desc: 'Đấu trực tiếp trong phòng mời, có tùy chọn đồng hồ.',
          cta: 'Vào phòng đấu',
        },
        ai: {
          title: 'Đấu với AI',
          desc: 'Đang phát triển chế độ Stockfish cho cờ vua và Pikafish cho cờ tướng.',
          cta: 'Xem chế độ AI',
        },
        friends: {
          title: 'Chơi với bạn bè',
          desc: 'Tạo phòng riêng với mã phòng hoặc đường dẫn mời trực tiếp, không cần đăng ký.',
          cta: 'Tạo phòng riêng',
        },
        local: {
          title: 'Chơi 2 người trên máy',
          desc: 'Luân phiên trên cùng thiết bị, xem lại hoặc hoàn tác nước đi.',
          cta: 'Bắt đầu ngay',
        },
      },
      statsHeading: 'Trạng thái hệ thống trực tiếp',
      statsActiveGames: 'Ván đang diễn ra',
      statsOpenRooms: 'Phòng đang mở',
      statsPlayers: 'Kỳ thủ đã đăng ký',
      statsCompleted: 'Ván đã hoàn thành',
      statsDbOffline: 'MySQL chưa kết nối — số liệu trực tiếp sẽ hiển thị khi cơ sở dữ liệu sẵn sàng.',
      leaderboardHeading: 'Bảng xếp hạng Elo',
      leaderboardEmpty: 'Chưa có kỳ thủ nào hoàn thành ván xếp hạng.',
      recentGamesHeading: 'Ván đấu gần đây',
      recentGamesEmpty: 'Chưa có lịch sử ván đấu nào được ghi nhận.',
      viewAll: 'Xem tất cả',
      phaseBadge: 'Giai đoạn 1 — Nền tảng đã sẵn sàng',
    },
    placeholder: {
      localTitle: 'Chơi 2 người trên cùng thiết bị',
      aiTitle: 'Thi đấu với AI (Stockfish & Pikafish)',
      onlineTitle: 'Sảnh đấu trực tuyến & Phòng bạn bè',
      leaderboardTitle: 'Bảng xếp hạng Elo',
      inRoadmap:
        'Giao diện nền tảng đã được định tuyến sẵn trong Giai đoạn 1. Luật cờ đầy đủ, bàn cờ SVG tương tác và đồng bộ WebSocket sẽ được kích hoạt ở các giai đoạn tiếp theo theo lộ trình.',
      backHome: 'Quay lại trang chủ',
    },
    errors: {
      notFoundTitle: 'Không tìm thấy trang',
      notFoundDesc: 'Đường dẫn bạn truy cập không tồn tại hoặc phòng đấu đã đóng.',
      serverErrorTitle: 'Đã xảy ra lỗi hệ thống',
      serverErrorDesc: 'Hệ thống gặp sự cố tạm thời khi xử lý yêu cầu của bạn.',
      retry: 'Thử lại',
      backHome: 'Về trang chủ',
    },
    footer: {
      selfHosted: 'Tối ưu tự vận hành Docker / Nginx / Cloudflare Tunnel',
      variants: 'Hỗ trợ cờ vua và cờ tướng',
      health: 'Trạng thái API',
    },
  },
  en: {
    brand: {
      name: 'Chess Arena',
      tagline: 'Self-hosted International Chess & Xiangqi Platform',
    },
    nav: {
      home: 'Home',
      playOnline: 'Play Online',
      playAi: 'Play with AI',
      local: 'Local',
      leaderboard: 'Leaderboard',
      login: 'Sign in',
      register: 'Register',
      toggleTheme: 'Toggle light/dark theme',
      switchLanguage: 'Chuyển sang Tiếng Việt',
    },
    home: {
      heroBadge: 'International Chess • Xiangqi • Real-time',
      heroTitle: 'Modern tactical arena for Chess & Xiangqi',
      heroSubtitle:
        'Play International Chess and Xiangqi on the same device or invite a friend to play online.',
      selectVariant: 'Choose variant',
      chessTitle: 'International Chess',
      chessSubtitle: '8×8 square grid, FIDE ruleset, Stockfish UCI engine',
      chessMeta: '8×8 Squares • FEN & PGN',
      xiangqiTitle: 'Chinese Chess (Xiangqi)',
      xiangqiSubtitle: 'A board with 90 intersections, a river and two palaces',
      xiangqiMeta: '9×10 intersections',
      modesHeading: 'Game Modes',
      modes: {
        online: {
          title: 'Play Online',
          desc: 'Play live in a private room with an optional clock.',
          cta: 'Open game room',
        },
        ai: {
          title: 'Play with AI',
          desc: 'Stockfish for International Chess and Pikafish for Xiangqi are in development.',
          cta: 'View AI setup',
        },
        friends: {
          title: 'Play with Friends',
          desc: 'Create private rooms with shareable invite links and guest play without signup.',
          cta: 'Create private room',
        },
        local: {
          title: 'Local Multiplayer',
          desc: 'Pass-and-play on the same device with clocks, undo/redo, and optional board flip.',
          cta: 'Start local game',
        },
      },
      statsHeading: 'Live Platform Status',
      statsActiveGames: 'Active Online Games',
      statsOpenRooms: 'Open Public Rooms',
      statsPlayers: 'Registered Players',
      statsCompleted: 'Completed Games',
      statsDbOffline:
        'MySQL is not connected yet — live metrics appear automatically once the database is reachable.',
      leaderboardHeading: 'Elo Leaderboard',
      leaderboardEmpty: 'No ranked matches have been completed yet.',
      recentGamesHeading: 'Recent Games',
      recentGamesEmpty: 'No completed games recorded yet.',
      viewAll: 'View all',
      phaseBadge: 'Phase 1 — Foundation Ready',
    },
    placeholder: {
      localTitle: 'Local Multiplayer',
      aiTitle: 'Player vs AI (Stockfish & Pikafish)',
      onlineTitle: 'Online Multiplayer & Private Rooms',
      leaderboardTitle: 'Elo Leaderboard',
      inRoadmap:
        'This route is scaffolded in Phase 1. Complete game rules, interactive SVG boards, UCI AI pools, and authoritative Socket.IO gameplay roll out in the upcoming roadmap phases.',
      backHome: 'Back to Home',
    },
    errors: {
      notFoundTitle: 'Page not found',
      notFoundDesc: 'The requested page does not exist or the game room has closed.',
      serverErrorTitle: 'Something went wrong',
      serverErrorDesc: 'An unexpected error occurred while processing your request.',
      retry: 'Try again',
      backHome: 'Back to Home',
    },
    footer: {
      selfHosted: 'Self-hosted ready for Docker / Nginx / Cloudflare Tunnel',
      variants: 'International Chess & Xiangqi',
      health: 'API Health',
    },
  },
};

export function normalizeLocale(value: string | undefined | null): Locale {
  if (value?.toLowerCase() === 'en') return 'en';
  return 'vi';
}
