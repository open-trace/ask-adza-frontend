
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/fonts.css";
  import "./styles/theme.css";
  import "./styles/tailwind.css";

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("Service worker registration failed:", error);
      });
    });
  }

  createRoot(document.getElementById("root")!).render(<App />);
  
