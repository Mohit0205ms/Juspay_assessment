import React from "react";
import Sidebar from "./components/Sidebar";
import MidArea from "./components/MidArea";
import PreviewArea from "./components/PreviewArea";
import { ScratchProvider } from "./context/ScratchContext";

export default function App() {
  return (
    <ScratchProvider>
      <div className="bg-blue-100 pt-4 font-sans h-screen overflow-hidden">
        <div className="h-full overflow-hidden flex flex-row">
          <div className="flex-1 h-full overflow-hidden flex flex-row bg-white border-t border-r border-gray-200 rounded-tr-xl mr-2">
            <Sidebar />
            <MidArea />
          </div>
          <div className="w-2/5 h-full overflow-hidden flex flex-row bg-white border-t border-l border-gray-200 rounded-tl-xl ml-2">
            <PreviewArea />
          </div>
        </div>
      </div>
    </ScratchProvider>
  );
}
