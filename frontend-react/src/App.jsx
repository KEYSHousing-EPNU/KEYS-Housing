import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import useScrollReveal from "./useScrollReveal";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import RequireRole from "./components/RequireRole";
import ErrorBoundary from "./components/ErrorBoundary";
import ScrollToTop from "./components/ScrollToTop";

// Each page is loaded when it is first opened, so the first visit downloads less.
const Home = lazy(() => import("./pages/Home"));
const Explore = lazy(() => import("./pages/Explore"));
const Details = lazy(() => import("./pages/Details"));
const Favorites = lazy(() => import("./pages/Favorites"));
const Auth = lazy(() => import("./pages/Auth"));
const AI = lazy(() => import("./pages/AI"));
const How = lazy(() => import("./pages/How"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Owner = lazy(() => import("./pages/Owner"));
const Admin = lazy(() => import("./pages/Admin"));
const MyRequests = lazy(() => import("./pages/MyRequests"));
const NotFound = lazy(() => import("./pages/NotFound"));

export default function App() {
  const location = useLocation();
  useScrollReveal();

  return (
    <>
      <ScrollToTop />
      <Navbar />
      <div key={location.pathname} className="page-enter">
      <ErrorBoundary key={location.pathname}>
      <Suspense fallback={<div className="w"><p className="mu" role="status">Loading...</p></div>}>
      <Routes location={location}>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/apartment/:id" element={<Details />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/forgot" element={<Auth mode="forgot" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/ai" element={<AI />} />
        <Route path="/how" element={<How />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route
          path="/owner"
          element={
            <RequireRole roles={["Owner"]}>
              <Owner />
            </RequireRole>
          }
        />
        <Route
          path="/my-requests"
          element={
            <RequireRole roles={["Student"]}>
              <MyRequests />
            </RequireRole>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireRole roles={["Admin"]}>
              <Admin />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
      </div>
      <Footer />
    </>
  );
}
