import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import BookingForm from "@/components/BookingForm";
import { LanguageProvider, useLang } from "@/contexts/LanguageContext";
import LogoHeader from "@/components/LogoHeader";
import AutoColorNav from "@/components/AutoColorNav";
import Footer from "@/components/sections/Footer";
import { useIsMobile } from "@/hooks/use-mobile";
import SEO from "@/components/SEO";
import { GENERAL_WHATSAPP_MESSAGE, getWhatsAppUrl } from "@/lib/whatsapp";
import { blurOf } from "@/lib/story-photos";

const ORG_LD = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Hugo + Nanny",
  description: "Authentic wedding photography and film by Hugo, Nanny & Tilmann.",
  url: "https://hugoundnanny.lovable.app",
  image: "https://hugoundnanny.lovable.app/og-image.jpg",
  telephone: "+4916097813272",
  priceRange: "€€€",
  areaServed: "Europe",
  sameAs: ["https://www.instagram.com/hugoundnanny"],
};

const VIDEO_URL = "https://pub-389b609f3429428897e0717a18b3a2f0.r2.dev/Hugo%20%26%20Nanny%20Reel%204%2016-9_1.mp4";

declare global {
  interface Window { fbq?: (...args: unknown[]) => void; }
}

const VideoEl = ({ videoRef, style }: { videoRef: React.RefObject<HTMLVideoElement>; style?: React.CSSProperties }) => (
  <video
    ref={videoRef}
    src={VIDEO_URL}
    autoPlay
    muted
    loop
    playsInline
    preload="auto"
    poster={window.matchMedia("(max-width:960px)").matches ? "/story/w/reel-640.webp" : "/story/w/reel-1280.webp"}
    style={{
      position: "absolute", top: 0, left: 0,
      width: "100%", height: "100%", objectFit: "cover",
      background: blurOf("/story/reel.jpg"),
      ...style,
    }}
  />
);

const MuteButton = ({ isMuted, onClick, position }: { isMuted: boolean; onClick: () => void; position: "desktop-left" | "mobile-right" }) => {
  const style: React.CSSProperties = position === "mobile-right"
    ? { position: "absolute", bottom: 56, right: 16, left: "auto", zIndex: 20 }
    : { position: "absolute", bottom: 56, left: 16, zIndex: 20 };
  return (
    <button
      className="hero-mute-btn"
      style={style}
      onClick={onClick}
      aria-label={isMuted ? "Unmute" : "Mute"}
    >
      {isMuted ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
      )}
    </button>
  );
};


const Headline = () => (
  <h1 className="hb-headline">
    <span>Open Dates</span>
    <span>2027</span>
  </h1>
);

const HomepageContent = () => {
  const { t, lang, setLang } = useLang();
  const isMobile = useIsMobile();
  const [isMuted, setIsMuted] = useState(true);
  // Links such as /?book=1 (from About) land with the inquiry form already open
  const [formOpen, setFormOpen] = useState(() => new URLSearchParams(window.location.search).has("book"));
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("book")) {
      // After paint, so it wins over the scroll position carried over from the previous page
      const id = requestAnimationFrame(() => document.querySelector(".hb-cta")?.scrollIntoView({ block: "start" }));
      return () => cancelAnimationFrame(id);
    }
  }, []);
  const mobilePlayerRef = useRef<HTMLVideoElement>(null);
  const desktopPlayerRef = useRef<HTMLVideoElement>(null);
  const mobileContainerRef = useRef<HTMLDivElement>(null);
  const desktopContainerRef = useRef<HTMLDivElement>(null);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    const player = isMobile ? mobilePlayerRef.current : desktopPlayerRef.current;
    if (player) player.muted = next;
  };

  // Play/pause based on visibility (saves Cloudflare bandwidth)
  useEffect(() => {
    const player = isMobile ? mobilePlayerRef.current : desktopPlayerRef.current;
    const container = isMobile ? mobileContainerRef.current : desktopContainerRef.current;
    if (!player || !container) return;

    player.muted = true;
    player.play()?.catch(() => {});

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.6) {
        player.play()?.catch(() => {});
      } else {
        player.pause();
      }
    }, { threshold: [0, 0.6, 1] });

    observer.observe(container);
    return () => observer.disconnect();
  }, [isMobile]);

  return (
    <>
      <SEO
        title="Hugo + Nanny - Wedding Photography & Film | Open Dates 2027"
        description="Authentic wedding photography and film by Hugo, Nanny & Tilmann. Real moments, real stories. Check 2027 availability - packages from €3,900."
        path="/"
        jsonLd={ORG_LD}
      />
      <div className="home-mobile-nav">
        <LogoHeader variant="auto" />
        <AutoColorNav className="lang-bar home-lang" style={{ position: "fixed", zIndex: 500 }}>
          <button className={`lang-btn ${lang === "de" ? "active" : ""}`} onClick={() => setLang("de")}>DE</button>
          <button className={`lang-btn ${lang === "en" ? "active" : ""}`} onClick={() => setLang("en")}>EN</button>
        </AutoColorNav>
        <AutoColorNav className="home-about-link" style={{ position: "fixed", zIndex: 500 }}>
          <Link to="/about">{t("ÜBER UNS", "ABOUT US")}</Link>
        </AutoColorNav>
      </div>

      <div className="home-layout home-bold">
        {isMobile && (
          <div className="home-video-mobile" ref={mobileContainerRef}>
            <div className="home-video-inner" style={{ position: "relative" }}>
              <VideoEl videoRef={mobilePlayerRef} />
              <div className="home-video-overlay" />
              <Headline />
              <MuteButton isMuted={isMuted} onClick={toggleMute} position="mobile-right" />
            </div>
          </div>
        )}

        <div className="home-form-col">
          <nav className="home-desktop-nav">
            <div className="home-desktop-nav-left">
              <a href="/">
                <img src="/photos/logo-left.png" alt="hugo + nanny" className="logo-header-img" />
              </a>
              <Link to="/about" className="home-desktop-about">{t("ÜBER UNS", "ABOUT US")}</Link>
            </div>
          </nav>

          <AutoColorNav className="home-desktop-lang" style={{ position: "fixed", zIndex: 500 }}>
            <button className={`lang-btn ${lang === "de" ? "active" : ""}`} onClick={() => setLang("de")}>DE</button>
            <button className={`lang-btn ${lang === "en" ? "active" : ""}`} onClick={() => setLang("en")}>EN</button>
          </AutoColorNav>

          <div className="home-form-inner">
            <div className="hb-cta">
              <a href="/film-guide" className="cf-submit hb-guide">
                <span>{t("Euren Preis sehen - in 5 Minuten", "Get your price - in 5 minutes")}</span>
                <span aria-hidden="true">→</span>
              </a>
              {!formOpen ? (
                <button type="button" onClick={() => setFormOpen(true)} className="cf-submit hb-date">
                  <span>{t("Verfügbarkeit prüfen", "Check your date")}</span>
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <BookingForm />
              )}
            </div>

            <p className="home-form-sub hb-lead">
              {t(
                "Früh anzufragen heißt: Ihr wisst sofort, ob euer Datum frei ist - und bekommt unseren Couple's Guide mit allen Infos zu unserer Arbeit, zur Vorbereitung und zu den Kosten, damit ihr in Ruhe entscheiden könnt.",
                "Reaching out early means you'll know if your date is free and we'll send you our couple's guide - everything about the work, how to prepare and what it costs, so you have all you need to decide."
              )}
            </p>

            <dl className="hb-rows">
              <div>
                <dt>{t("Pakete", "Packages")}</dt>
                <dd>{t("Ab € 3.900 - alle Preise im Couple's Guide.", "From €3,900 - full pricing in the couple's guide.")}</dd>
              </div>
              <div>
                <dt>WhatsApp</dt>
                <dd>
                  <a href={getWhatsAppUrl(GENERAL_WHATSAPP_MESSAGE)} target="_blank" rel="noopener noreferrer">
                    {t("Schreibt uns direkt →", "Message us directly →")}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {!isMobile && (
          <div className="home-video-col" ref={desktopContainerRef}>
            <div className="home-video-sticky" style={{ position: "relative" }}>
              <VideoEl videoRef={desktopPlayerRef} />
              <div className="home-video-overlay" />
              <Headline />
              <MuteButton isMuted={isMuted} onClick={toggleMute} position="desktop-left" />
            </div>
          </div>
        )}
      </div>

      <Footer />
    </>
  );
};

const Index = () => (
  <LanguageProvider>
    <HomepageContent />
  </LanguageProvider>
);

export default Index;
