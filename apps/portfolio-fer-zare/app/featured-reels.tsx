'use client';

import { useRef, useState } from 'react';
import { useSite } from './site-provider';
import type { SiteConfig } from '@ugc/shared';

type FeaturedReelItem = SiteConfig['featuredReels']['items'][number];

function FeaturedReelCard({
  reel,
  index,
}: {
  reel: FeaturedReelItem;
  index: number;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  return (
    <article className={`featured-reel-card${index === 1 ? ' is-center' : ''}`}>
      <div className="featured-reel-shell">
        <video
          ref={videoRef}
          src={
            reel.posterUrl || !reel.videoUrl || reel.videoUrl.includes('#')
              ? reel.videoUrl
              : `${reel.videoUrl}#t=0.1`
          }
          poster={reel.posterUrl}
          playsInline
          loop
          controls={playing}
          preload="metadata"
          aria-label={`${reel.brand} — ${reel.title}`}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />

        <div className="featured-reel-top" aria-hidden="true">
          <span className="featured-reel-brand">{reel.brand}</span>
          <span className="featured-reel-duration">{reel.duration}</span>
        </div>

        {!playing && (
          <button
            type="button"
            className="featured-reel-play"
            onClick={togglePlay}
            aria-label={`Reproducir reel destacado de ${reel.brand}`}
          >
            <span className="featured-reel-play-icon" aria-hidden="true">
              ▶
            </span>
          </button>
        )}

        <div className={`featured-reel-overlay${playing ? ' is-playing' : ''}`}>
          <span className="featured-reel-cat">{reel.category}</span>
          <h3>{reel.title}</h3>
          <p>{reel.highlight}</p>
        </div>
      </div>
    </article>
  );
}

export default function FeaturedReels() {
  const { config } = useSite();
  const { featuredReels } = config;
  if (!featuredReels.enabled || featuredReels.items.length === 0) return null;

  return (
    <section className="section featured-reels" id="destacados">
      <div className="featured-reels-header" data-reveal>
        <div>
          <p className="eyebrow">{featuredReels.eyebrow}</p>
          <h2>
            {featuredReels.titleLine1}
            <br />
            <em>{featuredReels.titleEmphasis}</em>
          </h2>
        </div>
        <div className="featured-reels-intro">
          <p>{featuredReels.description}</p>
          <a className="text-link" href="#portafolio">
            {featuredReels.ctaLabel || 'Explorar todos los videos'} ↗
          </a>
        </div>
      </div>

      <div className="featured-reels-grid" data-reveal>
        {featuredReels.items.map((reel, index) => (
          <FeaturedReelCard key={reel.id} reel={reel} index={index} />
        ))}
      </div>
    </section>
  );
}
