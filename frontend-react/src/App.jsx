import { Routes, Route, useLocation } from "react-router-dom";
import useScrollReveal from "./useScrollReveal";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Details from "./pages/Details";
import Favorites from "./pages/Favorites";
import Auth from "./pages/Auth";
import AI from "./pages/AI";
import How from "./pages/How";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Owner from "./pages/Owner";
import Admin from "./pages/Admin";
import MyRequests from "./pages/MyRequests";
import RequireRole from "./components/RequireRole";
import NotFound from "./pages/NotFound";

export default function App() {
  const location = useLocation();
  useScrollReveal();

  return (
    <>
      <Navbar />
      <div key={location.pathname} className="page-enter">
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
      </div>
      <Footer />
    </>
  );
}
