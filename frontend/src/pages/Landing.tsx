import { useNavigate } from "react-router-dom";
import { useAppData } from "../context/AppContext";
import Hero from "../components/home/Hero";
import NearbyPreview from "../components/home/NearbyPreview";
import {
  Cravings,
  CuisineMarquee,
  FinalCta,
  HowItWorks,
  PartnerSection,
  PromoBanners,
  SignaturePlates,
} from "../components/home/LandingSections";
import Footer from "../components/layout/Footer";

/** Public entry point for signed-out visitors. */
const Landing = () => {
  const navigate = useNavigate();
  const { city } = useAppData();

  // Ordering needs an account; remember what the visitor wanted so login can resume it.
  const goToAuth = (from: string, mode: "login" | "signup" = "signup") =>
    navigate(mode === "signup" ? "/login?mode=signup" : "/login", { state: { from } });

  const onSearch = (query: string) =>
    goToAuth(query ? `/?search=${encodeURIComponent(query)}` : "/", "login");

  const onPickCuisine = (keyword: string) =>
    goToAuth(`/?cuisine=${encodeURIComponent(keyword)}`, "login");

  const onOrderNow = () => goToAuth("/");

  return (
    <div className="overflow-x-clip">
      <Hero city={city} onSearch={onSearch} onOrderNow={onOrderNow} />
      <CuisineMarquee />
      <Cravings onPick={onPickCuisine} />
      <NearbyPreview onSignIn={() => goToAuth("/", "login")} />
      <PromoBanners onOrderNow={onOrderNow} />
      <SignaturePlates />
      <HowItWorks />
      <PartnerSection />
      <FinalCta onOrderNow={onOrderNow} />
      <Footer />
    </div>
  );
};

export default Landing;
