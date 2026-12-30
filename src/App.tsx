import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
const Index = lazy(() => import("./pages/Index.tsx"));
import StartPage from "./pages/StartPage";
import { StoryRoute } from "./pages/Story";
const AboutPage = lazy(() => import("./pages/About.tsx"));
const AboutUs = lazy(() => import("./pages/AboutUs.tsx"));
const ThankYou = lazy(() => import("./pages/ThankYou.tsx"));
const Imprint = lazy(() => import("./pages/Imprint.tsx"));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
import NotFound from "./pages/NotFound.tsx";
const PreviewVideo = lazy(() => import("./pages/PreviewVideo.tsx"));
const PreviewMarie = lazy(() => import("./pages/PreviewMarie.tsx"));
const Presentation = lazy(() => import("./pages/Presentation.tsx"));
const Asia = lazy(() => import("./pages/Asia.tsx"));
const Gallery = lazy(() => import("./pages/Gallery"));
const GalleryAdmin = lazy(() => import("./pages/GalleryAdmin"));
const FilmGuide = lazy(() => import("./pages/FilmGuide"));
import { loadAllTracking } from "./lib/consent";
loadAllTracking();
const ViewPresentation = lazy(() => import("./pages/ViewPresentation.tsx"));

const queryClient = new QueryClient();

const App = () => {
  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Suspense fallback={<div className="hn-pre" />}>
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
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
