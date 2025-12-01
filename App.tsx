import React from "react";
import { Game } from "./components/Game";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 py-2 px-2 md:py-8 m...pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <Game />
    </div>
  );
}
