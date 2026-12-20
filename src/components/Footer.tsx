import { useEffect, useState } from "react";
import ScrambleText from "@/components/ScrambleText";

// Public ListenBrainz username; its listens come from the Spotify connection in ListenBrainz settings.
const LISTENBRAINZ_USER = "jaredjoss";
const LISTENBRAINZ_API = `https://api.listenbrainz.org/1/user/${encodeURIComponent(LISTENBRAINZ_USER)}`;
const LISTENBRAINZ_PROFILE = `https://listenbrainz.org/user/${encodeURIComponent(LISTENBRAINZ_USER)}/`;

interface Listen {
  listened_at?: number;
  track_metadata: {
    track_name: string;
    artist_name: string;
    additional_info?: { origin_url?: string; spotify_id?: string };
  };
}

interface RecentTrack {
  name: string;
  artist: string;
  url: string;
  nowPlaying: boolean;
  timestamp: number | null;
}

const fetchLatestListen = async (path: string): Promise<Listen | undefined> => {
  const response = await fetch(`${LISTENBRAINZ_API}/${path}`);
  if (!response.ok) throw new Error(`ListenBrainz returned ${response.status}`);
  const data: { payload?: { listens?: Listen[] } } = await response.json();
  return data.payload?.listens?.[0];
};

const toRecentTrack = (listen: Listen, nowPlaying: boolean): RecentTrack => {
  const { track_name, artist_name, additional_info } = listen.track_metadata;
  const link = additional_info?.origin_url ?? additional_info?.spotify_id;
  return {
    name: track_name,
    artist: artist_name,
    url: link && /^https?:\/\//.test(link) ? link : LISTENBRAINZ_PROFILE,
    nowPlaying,
    timestamp: listen.listened_at ?? null,
  };
};

const getTimeAgo = (timestamp: number): string => {
  const now = Date.now();
  const diff = now - timestamp * 1000;
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
};

const Footer = () => {
  const [track, setTrack] = useState<RecentTrack | null>(null);
  const [visitCount, setVisitCount] = useState<number | null>(null);

  useEffect(() => {
    const fetchVisitCount = async () => {
      try {
        const response = await fetch(
          "https://jossy.goatcounter.com/counter/%2F.json"
        );
        const data: { count?: unknown } = await response.json();

        if (
          (!response.ok && response.status !== 404) ||
          typeof data.count !== "string"
        ) {
          throw new Error(`GoatCounter returned ${response.status}`);
        }

        const count = Number(data.count.replace(/,/g, ""));

        if (!Number.isSafeInteger(count) || count < 0) {
          throw new Error("GoatCounter returned an invalid count");
        }

        setVisitCount(count);
      } catch (error) {
        setVisitCount(null);
        console.error("Failed to fetch visit count:", error);
      }
    };

    fetchVisitCount();
  }, []);

  useEffect(() => {
    const fetchRecentTrack = async () => {
      try {
        const playing = await fetchLatestListen("playing-now");
        const listen = playing ?? (await fetchLatestListen("listens?count=1"));
        if (listen) setTrack(toRecentTrack(listen, Boolean(playing)));
      } catch (error) {
        console.error("Failed to fetch ListenBrainz track:", error);
      }
    };

    fetchRecentTrack();
    // Refresh every 30 seconds
    const interval = setInterval(fetchRecentTrack, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <footer className="absolute bottom-16 sm:bottom-0 left-0 sm:left-[10%] right-0 sm:right-[10%] px-4 sm:px-8 py-3 sm:py-6 flex flex-row justify-between items-end gap-2 sm:gap-0 text-xs sm:text-sm">
      <div className="space-y-0.5 sm:space-y-1 max-w-full overflow-hidden flex-1">
        {track && (
          <div className="space-y-0.5 sm:space-y-1 group/song">
            <div className="text-muted-foreground text-xs opacity-0 group-hover/song:opacity-100 transition-opacity duration-200 hidden sm:block">
              {track.nowPlaying ? "playing now" : track.timestamp ? `last song - ${getTimeAgo(track.timestamp)}` : ""}
            </div>
            <div className="flex items-center gap-1 sm:gap-2 text-muted-foreground flex-wrap">
              <span className="text-foreground shrink-0">{track.nowPlaying ? "♪" : "♫"}</span>
              <span className="truncate max-w-[90px] sm:max-w-none">
                <ScrambleText text={track.name.toLowerCase()} />
              </span>
              <span className="shrink-0 text-[10px] sm:text-xs">by</span>
              <a 
                href={track.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground link-hover truncate max-w-[70px] sm:max-w-none"
              >
                <ScrambleText text={track.artist.toLowerCase()} />
              </a>
              <span className="text-primary shrink-0">↗</span>
            </div>
          </div>
        )}
        <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0"></span>
          <ScrambleText text="london" className="text-foreground" />
          <span>,</span>
          <ScrambleText text="uk" />
        </div>
      </div>
      
      {visitCount !== null && (
        <div className="text-right space-y-0.5 sm:space-y-1 group/visits shrink-0">
          <div className="text-muted-foreground text-xs opacity-0 group-hover/visits:opacity-100 transition-opacity duration-200 hidden sm:block">
            visits
          </div>
          <div className="text-muted-foreground">
            <ScrambleText
              text={String(visitCount).padStart(6, "0")}
              className="text-primary font-medium tracking-wider"
            />
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
