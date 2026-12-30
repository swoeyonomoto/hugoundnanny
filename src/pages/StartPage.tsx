import Index from "./Index";
import Story from "./Story";
import { useSiteContent } from "@/lib/site-content";

/** "/" shows the page chosen in the admin. Links with ?book=1 always open the enquiry form of the current homepage. */
export default function StartPage() {
  const content = useSiteContent();
  if (new URLSearchParams(window.location.search).has("book")) return <Index />;
  if (!content) return <div style={{ minHeight: "100vh", background: "#faf7f2" }} />;
  return content.startPage === "story" ? <Story content={content} /> : <Index />;
}
