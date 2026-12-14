import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import LogoHeader from "@/components/LogoHeader";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="hn-bold nf-page">
      <LogoHeader variant="black" />
      <main className="wrap nf-main">
        <h1 className="nf-h">404</h1>
        <dl className="hb-rows">
          <div>
            <dt>Page not found</dt>
            <dd><a href="/">Return to home →</a></dd>
          </div>
        </dl>
      </main>
    </div>
  );
};

export default NotFound;
