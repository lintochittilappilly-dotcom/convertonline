import { useEffect } from "react";
import { Footer, Header } from "./components/Chrome";
import { usePath } from "./lib/router";
import { Formats } from "./pages/Formats";
import { Home } from "./pages/Home";
import { SectionPage } from "./pages/Section";
import { AboutPage, DonationPage, FaqPage, LegalPage, NotFoundPage } from "./pages/Site";
import { Tool } from "./pages/Tool";

function route(path: string) {
  if (path === "/") return <Home />;
  if (path === "/formats") return <Formats />;
  if (path === "/faq") return <FaqPage />;
  if (path === "/about") return <AboutPage />;
  if (path === "/donation") return <DonationPage />;
  if (path === "/privacy") return <LegalPage kind="privacy" />;
  if (path === "/disclaimer") return <LegalPage kind="disclaimer" />;
  if (path === "/imprint") return <LegalPage kind="imprint" />;
  if (path.startsWith("/sections/")) return <SectionPage id={path.split("/")[2] ?? ""} />;
  if (path.startsWith("/convert/")) return <Tool slug={path.split("/")[2] ?? ""} />;
  return <NotFoundPage />;
}

export default function App() {
  const path = usePath();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  return (
    <>
      <Header />
      <main>{route(path)}</main>
      <Footer />
    </>
  );
}
