import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import StartPage from "./pages/StartPage";
import { StoryRoute } from "./pages/Story";
import AboutPage from "./pages/About.tsx";
import AboutUs from "./pages/AboutUs.tsx";
import ThankYou from "./pages/ThankYou.tsx";
import Imprint from "./pages/Imprint.tsx";
import Privacy from "./pages/Privacy.tsx";
import NotFound from "./pages/NotFound.tsx";
import PreviewVideo from "./pages/PreviewVideo.tsx";
import PreviewMarie from "./pages/PreviewMarie.tsx";
import Presentation from "./pages/Presentation.tsx";
import Asia from "./pages/Asia.tsx";
import Gallery from "./pages/Gallery";
import GalleryAdmin from "./pages/GalleryAdmin";
import FilmGuide from "./pages/FilmGuide";
import { loadAllTracking } from "./lib/consent";
loadAllTracking();
import ViewPresentation from "./pages/ViewPresentation.tsx";

const queryClient = new QueryClient();

const App = () => {
  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<StartPage />} />
          <Route path="/open-dates" element={<Index />} />
          <Route path="/home" element={<StoryRoute />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/gang" element={<AboutUs />} />
          <Route path="/thank-you" element={<ThankYou />} />
          <Route path="/imprint" element={<Imprint />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/preview-eddiemel" element={<PreviewVideo />} />
          <Route path="/preview-mariestephan" element={<PreviewMarie />} />
          <Route path="/presentation/:slug" element={<Presentation />} />
          <Route path="/view/:slug" element={<ViewPresentation />} />
          <Route path="/asia" element={<Asia />} />
          <Route path="/gallery/:slug" element={<Gallery />} />
          <Route path="/gallery/:slug/:section" element={<Gallery />} />
          <Route path="/gallery-admin" element={<GalleryAdmin />} />
          <Route path="/admin" element={<GalleryAdmin />} />
          <Route path="/film-guide" element={<FilmGuide />} />
          <Route path="/film-guide/:token" element={<FilmGuide />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
