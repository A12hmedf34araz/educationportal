import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          supabase: ["@supabase/supabase-js"],
          pdf: ["jspdf", "jspdf-autotable"],
          icons: ["lucide-react"],
          html2canvas: ["html2canvas"],
          purify: ["dompurify"],
        },
      },
    },
  },
  esbuild: {
    legalComments: "none",
  },
});
