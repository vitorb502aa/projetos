import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/nunito-sans";
import "./index.css";
import App from "./App";
import { AuthProvider } from "@/hooks/auth";
import { FeedbackProvider } from "@/components/feedback";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true, networkMode: "online" },
    mutations: { networkMode: "always" },
  },
});

async function start() {
  if (import.meta.env.VITE_DEMO === "true") (await import("./demo/mock")).installDemo();
  ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <FeedbackProvider>
          <App />
        </FeedbackProvider>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
}
start();
