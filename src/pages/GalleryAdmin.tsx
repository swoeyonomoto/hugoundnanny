import { FormEvent, useEffect, useState } from "react";
import { ExternalLink, Film as FilmIcon, Images, LayoutTemplate, CalendarDays, Settings, LogOut, Save, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import FilmGuideAdmin from "@/components/film-guide/FilmGuideAdmin";
import GalleryWorkspace from "@/components/gallery/GalleryWorkspace";
import StoryAdmin from "@/components/story/StoryAdmin";
import "@/styles/admin-workspace.css";

export default function GalleryAdmin() {
  const [adminView,setAdminView] = useState("film");
  const [websiteOpened, setWebsiteOpened] = useState(false);
  const [galleryAllowed,setGalleryAllowed] = useState(false);
  const [filmAllowed,setFilmAllowed] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const hasSession = Boolean(data.session);
      setSignedIn(hasSession);
      if (hasSession) {
        const { data: role } = await supabase.from("user_roles").select("id").eq("role", "admin").maybeSingle();
        setAllowed(Boolean(role));
        setGalleryAllowed(Boolean(role));
        const {data:filmRole}=await supabase.rpc("film_guide_is_admin");
        setFilmAllowed(filmRole === true);
        setAllowed(Boolean(role) || filmRole === true);
        if (!role && filmRole === true) setAdminView("film");
        if (role && filmRole !== true) setAdminView("galleries");
      }
      setSessionReady(true);
    });
  }, []);

  useEffect(() => {
    if (!message || !signedIn) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message, signedIn]);

  const signIn = async (event: FormEvent) => {
    event.preventDefault(); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setMessage("Anmeldung fehlgeschlagen."); return; }
    window.location.reload();
  };

  if (!sessionReady) return <main className="gallery-admin"><p>Lädt …</p></main>;
  if (!signedIn) return <main className="gallery-admin"><form className="ga-login" onSubmit={signIn}><img src="/photos/logo-left.png" alt="Hugo + Nanny" /><h1>Client workspace</h1><label>E-Mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Passwort<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>{message && <p>{message}</p>}<Button type="submit">Anmelden</Button></form></main>;
  if (!allowed) return <main className="gallery-admin"><p>Dieses Konto hat keinen Admin-Zugriff.</p><Button onClick={() => supabase.auth.signOut().then(() => window.location.reload())}>Abmelden</Button></main>;

  return <main className="gallery-admin">
    <header className="ga-head"><div><img src="/photos/logo-left.png" alt="Hugo + Nanny" /><span>Client workspace</span></div><Button variant="ghost" size="icon" title="Abmelden" onClick={() => supabase.auth.signOut().then(() => window.location.reload())}><LogOut /></Button></header>
    <div className="ga-shell">
      <nav className="ga-nav" aria-label="Client workspace"><h2>Workspace</h2>{filmAllowed && <Button variant={adminView === "film" ? "secondary" : "ghost"} onClick={()=>setAdminView("film")}><FilmIcon size={17}/>Film guide</Button>}{galleryAllowed && <Button variant={adminView === "galleries" ? "secondary" : "ghost"} onClick={()=>setAdminView("galleries")}><Images size={17}/>Galerien & Shop</Button>}{filmAllowed && <Button variant={adminView === "website" ? "secondary" : "ghost"} onClick={() => { setWebsiteOpened(true); setAdminView("website"); }}><Globe size={17}/>Website</Button>}<details className="ga-tools"><summary>Weitere Tools</summary><a className="ga-link" href="https://hugonannystory.lovable.app" target="_blank" rel="noreferrer"><LayoutTemplate size={17}/>Couple Decks<ExternalLink size={12}/></a><a className="ga-link" href="https://hugonanny-planner.lovable.app" target="_blank" rel="noreferrer"><CalendarDays size={17}/>Planner & Day Management<ExternalLink size={12}/></a></details><h2>Account</h2><Button variant={adminView === "account" ? "secondary" : "ghost"} onClick={()=>setAdminView("account")}><Settings size={17}/>Login & Sicherheit</Button></nav>
      <div className="ga-content">
        {message && <Button className="ga-message" onClick={() => setMessage("")}>{message}</Button>}
        {adminView === "account" ? <div className="ga-account"><AccountSettings onMessage={setMessage} /></div> : adminView === "film" && filmAllowed ? <FilmGuideAdmin /> : null}
        {galleryAllowed && <div hidden={adminView !== "galleries"}><GalleryWorkspace onMessage={setMessage} /></div>}
        {filmAllowed && websiteOpened && <div hidden={adminView !== "website"}><StoryAdmin onMessage={setMessage} /></div>}
      </div>
    </div>
  </main>;
}

function AccountSettings({ onMessage }: { onMessage: (m: string) => void }) {
  const [current, setCurrent] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setCurrent(data.user?.email ?? "")); }, []);

  const saveEmail = async (e: FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ email: newEmail }, { emailRedirectTo: `${window.location.origin}/gallery-admin` });
    onMessage(error ? `E-Mail konnte nicht geändert werden: ${error.message}` : "Bestätigungslink an die neue E-Mail gesendet. Erst nach Klick ist sie aktiv.");
    if (!error) setNewEmail("");
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) return onMessage("Passwort muss mindestens 8 Zeichen haben.");
    if (newPw !== newPw2) return onMessage("Passwörter stimmen nicht überein.");
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: current, password: currentPw });
    if (loginError) return onMessage("Aktuelles Passwort ist falsch.");
    const { error } = await supabase.auth.updateUser({ password: newPw });
    onMessage(error ? `Passwort konnte nicht geändert werden: ${error.message}` : "Passwort geändert.");
    if (!error) { setCurrentPw(""); setNewPw(""); setNewPw2(""); }
  };

  return <section className="ga-section">
    <div className="ga-section-head"><div><p>Konto</p><h1>Login-Daten</h1></div></div>
    <p>Aktuelle E-Mail: <strong>{current}</strong></p>
    <form className="ga-form-grid" onSubmit={saveEmail}>
      <label className="ga-wide">Neue E-Mail<input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} /></label>
      <Button type="submit"><Save /> E-Mail ändern</Button>
    </form>
    <form className="ga-form-grid" onSubmit={savePassword}>
      <label>Aktuelles Passwort<input type="password" required value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} /></label>
      <label>Neues Passwort<input type="password" required value={newPw} onChange={(e) => setNewPw(e.target.value)} /></label>
      <label>Neues Passwort wiederholen<input type="password" required value={newPw2} onChange={(e) => setNewPw2(e.target.value)} /></label>
      <Button type="submit"><Save /> Passwort ändern</Button>
    </form>
  </section>;
}