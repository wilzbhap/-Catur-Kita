import React from 'react';
import { AppSettings, PlayMode, RatingsMap, VariantType, ViewId } from '../types/chess';
import { BotAvatarArt, DuckChessArt, HeroChessArt } from '../components/Artwork';
import {
  IconAnalyze,
  IconBook,
  IconClock,
  IconKnight,
  IconMusic,
  IconMusicOff,
  IconPuzzle,
  IconUsers,
} from '../components/Icons';
import { SpotlightCard } from '../components/SpotlightCard';

interface HomeViewProps {
  ratings: RatingsMap;
  settings: AppSettings;
  savedCount: number;
  menuMusicPlaying: boolean;
  onToggleMenuMusic: () => void;
  onNavigate: (view: ViewId) => void;
  onQuickPlay: (mode: PlayMode, variant?: VariantType) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  ratings,
  settings,
  savedCount,
  menuMusicPlaying,
  onToggleMenuMusic,
  onNavigate,
  onQuickPlay,
}) => {
  return (
    <div>
      <section className="home-hero" aria-label="Selamat datang di CaturKita">
        <div>
          <h1 className="home-hero-title">Main catur di satu layar, cepat dan ringan.</h1>
          <p className="home-hero-sub">
            Tanding rated atau unrated lintas kontrol waktu, lawan bot berkarakter, pecahkan
            teka-teki taktik, sampai pakai jam catur digital untuk papan fisik.
          </p>
          <div className="home-actions-row">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onQuickPlay('multiplayer', 'standard')}
            >
              <IconKnight size={20} />
              Mulai Main Rapid
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onNavigate('puzzles')}
            >
              <IconPuzzle size={18} />
              Latihan Puzzle
            </button>
          </div>
        </div>
        <div className="home-hero-art">
          <HeroChessArt size={186} />
        </div>
      </section>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 4,
          flexWrap: 'wrap',
        }}
      >
        <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Pilih Jenis Permainan</h2>
        <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          Geser atau sentuh kartu untuk efek sorot
        </span>
      </div>

      <section className="mode-grid" aria-label="Daftar mode permainan">
        <SpotlightCard
          featured
          ariaLabel="Main Multiplayer dan Rating"
          onClick={() => onQuickPlay('multiplayer', 'standard')}
        >
          <div className="mode-card-head">
            <span className="mode-card-title">Multiplayer &amp; Rating</span>
            <IconUsers size={22} />
          </div>
          <p className="mode-card-desc">
            Rated atau unrated dengan pilihan waktu Bullet, Blitz, Rapid, hingga Daily.
            Rating tersimpan otomatis.
          </p>
          <span className="mode-card-meta tabular">
            Rapid {ratings.rapid} | Blitz {ratings.blitz}
          </span>
        </SpotlightCard>

        <SpotlightCard
          ariaLabel="Lawan Bot AI"
          onClick={() => onQuickPlay('bot', 'standard')}
        >
          <div className="mode-card-head">
            <div>
              <div className="mode-card-title">Lawan Bot / AI</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                Aria, Bima, Elena, Cakra
              </div>
            </div>
            <BotAvatarArt artKey="cakra" size={44} wobble />
          </div>
          <p className="mode-card-desc">
            Pilih karakter bot dengan gaya main dan komentar langsung di ruang chat selama partai.
          </p>
          <span className="mode-card-meta">Rating 550 sampai 1750</span>
        </SpotlightCard>

        <SpotlightCard
          ariaLabel="Lokal dan Offline Pass and Play"
          onClick={() => onQuickPlay('local', 'standard')}
        >
          <div className="mode-card-head">
            <span className="mode-card-title">Lokal Pass &amp; Play</span>
            <IconKnight size={22} />
          </div>
          <p className="mode-card-desc">
            Dua pemain di satu layar tanpa internet, dilengkapi undo langkah, putar papan, dan simpan partai.
          </p>
          <span className="mode-card-meta">{savedCount} partai tersimpan</span>
        </SpotlightCard>

        <SpotlightCard
          ariaLabel="Varian Catur dan Penyeimbang Odds"
          onClick={() => onQuickPlay('variant', 'duck')}
        >
          <div className="mode-card-head">
            <span className="mode-card-title">Varian &amp; Odds</span>
            <DuckChessArt size={46} />
          </div>
          <p className="mode-card-desc">
            Coba Duck Chess, Crazyhouse, Fog of War, pratinjau 4-Player Chess, dan handicap odds.
          </p>
          <span className="mode-card-meta">5 mode modifikasi</span>
        </SpotlightCard>

        <SpotlightCard
          ariaLabel="Teka-teki dan Latihan Taktik"
          onClick={() => onNavigate('puzzles')}
        >
          <div className="mode-card-head">
            <span className="mode-card-title">Puzzle Taktik</span>
            <IconPuzzle size={22} />
          </div>
          <p className="mode-card-desc">
            Latihan skakmat 1-2 langkah, garpu (fork), pin, dan pertahanan bidak sesuai rating.
          </p>
          <span className="mode-card-meta tabular">Rating Puzzle {ratings.puzzle}</span>
        </SpotlightCard>

        <SpotlightCard
          ariaLabel="Pembukaan dan Pelajaran Interaktif"
          onClick={() => onNavigate('learn')}
        >
          <div className="mode-card-head">
            <span className="mode-card-title">Belajar &amp; Pembukaan</span>
            <IconBook size={22} />
          </div>
          <p className="mode-card-desc">
            Modul aturan dasar, rokade, en passant, serta eksplorer pembukaan interaktif.
          </p>
          <span className="mode-card-meta">3 modul &amp; 4 pembukaan</span>
        </SpotlightCard>

        <SpotlightCard
          ariaLabel="Jam Catur Digital"
          onClick={() => onNavigate('clock')}
        >
          <div className="mode-card-head">
            <span className="mode-card-title">Jam Catur Digital</span>
            <IconClock size={22} />
          </div>
          <p className="mode-card-desc">
            Preset waktu dengan increment dan delay untuk dipakai langsung di samping papan catur fisik.
          </p>
          <span className="mode-card-meta">Siap layar penuh HP</span>
        </SpotlightCard>

        <SpotlightCard
          ariaLabel="Analisis Engine dan PGN FEN"
          onClick={() => onNavigate('analysis')}
        >
          <div className="mode-card-head">
            <span className="mode-card-title">Engine &amp; PGN/FEN</span>
            <IconAnalyze size={22} />
          </div>
          <p className="mode-card-desc">
            Bar evaluasi langsung, saran langkah terbaik, impor dan ekspor PGN atau FEN, serta rekap video.
          </p>
          <span className="mode-card-meta">Analisis lokal instan</span>
        </SpotlightCard>
      </section>

      <section className="stats-strip" aria-label="Catatan rating lokal">
        <div className="stat-tile">
          <div className="stat-tile-label">Bullet</div>
          <div className="stat-tile-val tabular">{ratings.bullet}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Blitz</div>
          <div className="stat-tile-val tabular">{ratings.blitz}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Rapid</div>
          <div className="stat-tile-val tabular">{ratings.rapid}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Rekor (M / S / K)</div>
          <div className="stat-tile-val tabular">
            {ratings.wins} / {ratings.draws} / {ratings.losses}
          </div>
        </div>
      </section>

      <div className="audio-strip">
        <div>
          <strong>Backsound Menu:</strong>{' '}
          {!settings.menuMusicEnabled
            ? 'Dimatikan dari pengaturan.'
            : menuMusicPlaying
              ? 'Sedang diputar (berhenti otomatis saat masuk papan permainan).'
              : 'Siap diputar saat tombol diaktifkan atau sentuhan pertama.'}
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={onToggleMenuMusic}
          aria-pressed={menuMusicPlaying}
        >
          {menuMusicPlaying ? <IconMusic size={18} /> : <IconMusicOff size={18} />}
          {menuMusicPlaying ? 'Matikan Musik Menu' : 'Putar Musik Menu'}
        </button>
      </div>
    </div>
  );
};
