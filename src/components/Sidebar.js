import React, { useState } from "react";
import { PALETTE_SECTIONS, BLOCK_CATALOG } from "../constants/blocks";
import BlockItem from "./BlockItem";

function getInitialPaletteParams() {
  const map = {};
  Object.keys(BLOCK_CATALOG).forEach((type) => {
    map[type] = { ...BLOCK_CATALOG[type].defaultParams };
  });
  return map;
}

export default function Sidebar() {
  const [paletteParams, setPaletteParams] = useState(getInitialPaletteParams);

  const handlePaletteParamChange = (blockId, key, value) => {
    const type = blockId.replace("palette-", "");
    setPaletteParams((prev) => ({
      ...prev,
      [type]: { ...prev[type], [key]: value },
    }));
  };

  return (
    <div className="w-64 flex-none h-full overflow-y-auto flex flex-col p-3 border-r border-gray-200 bg-gray-50">
      <h2 className="text-xs uppercase tracking-wider font-bold text-gray-500 mb-2">
        Blocks Palette
      </h2>

      {PALETTE_SECTIONS.map((section) => (
        <div key={section.title} className="mb-4">
          <div className="font-bold text-gray-700 text-sm mb-1">{section.title}</div>
          {section.types.map((type) => (
            <BlockItem
              key={type}
              isPalette
              block={{
                id: `palette-${type}`,
                type,
                params: paletteParams[type],
              }}
              onParamChange={handlePaletteParamChange}
            />
          ))}
        </div>
      ))}
    </div>
  );
}