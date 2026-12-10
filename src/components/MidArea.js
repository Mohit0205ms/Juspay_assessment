import React from "react";
import { useScratch } from "../context/ScratchContext";
import { createBlock } from "../constants/blocks";
import BlockItem from "./BlockItem";

function findBlockLocation(blocks, targetId, parentId = null) {
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].id === targetId) {
      return { parentId, index: i };
    }
    if (blocks[i].children) {
      const nested = findBlockLocation(blocks[i].children, targetId, blocks[i].id);
      if (nested) return nested;
    }
  }
  return null;
}

export default function MidArea() {
  const { activeSprite, dispatch } = useScratch();

  const handleDropAtContainer = (payload, targetParentId = null) => {
    if (payload.source === "palette") {
      dispatch({
        type: "ADD_BLOCK",
        payload: {
          spriteId: activeSprite.id,
          block: createBlock(payload.blockType, payload.params),
          targetParentId,
        },
      });
    } else if (payload.source === "workspace") {
      dispatch({
        type: "MOVE_BLOCK",
        payload: {
          spriteId: activeSprite.id,
          blockId: payload.blockId,
          targetParentId,
        },
      });
    }
  };

  const handleDropBeforeBlock = (payload, targetBlockId) => {
    const targetLoc = findBlockLocation(activeSprite.blocks, targetBlockId);
    if (!targetLoc) return;

    if (payload.source === "palette") {
      dispatch({
        type: "ADD_BLOCK",
        payload: {
          spriteId: activeSprite.id,
          block: createBlock(payload.blockType, payload.params),
          targetParentId: targetLoc.parentId,
          targetIndex: targetLoc.index,
        },
      });
    } else if (payload.source === "workspace" && payload.blockId !== targetBlockId) {
      const sourceLoc = findBlockLocation(activeSprite.blocks, payload.blockId);
      let adjustedIndex = targetLoc.index;
      if (
        sourceLoc &&
        sourceLoc.parentId === targetLoc.parentId &&
        sourceLoc.index < targetLoc.index
      ) {
        adjustedIndex = Math.max(0, targetLoc.index - 1);
      }

      dispatch({
        type: "MOVE_BLOCK",
        payload: {
          spriteId: activeSprite.id,
          blockId: payload.blockId,
          targetParentId: targetLoc.parentId,
          targetIndex: adjustedIndex,
        },
      });
    }
  };

  const handleRootDrop = (e) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/json");
    if (!raw) return;
    handleDropAtContainer(JSON.parse(raw), null);
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleRootDrop}
      className="flex-1 h-full overflow-y-auto p-4 bg-white flex flex-col"
    >
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-200">
        <div className="flex items-center">
          <span
            className="inline-block w-3 h-3 rounded-full mr-2"
            style={{ backgroundColor: activeSprite.color }}
          />
          <h2 className="font-bold text-gray-800 text-sm">
            Scripts for {activeSprite.name}
          </h2>
        </div>
        <span className="text-xs text-gray-400">
          Drag blocks here or inside Repeat
        </span>
      </div>

      {activeSprite.blocks.length === 0 ? (
        <div className="flex-1 border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-gray-400 text-sm">
          Drop Motion, Looks, or Control blocks here
        </div>
      ) : (
        <div className="flex-1">
          {activeSprite.blocks.map((block) => (
            <BlockItem
              key={block.id}
              block={block}
              isPalette={false}
              onParamChange={(blockId, key, value) =>
                dispatch({
                  type: "UPDATE_BLOCK_PARAM",
                  payload: { spriteId: activeSprite.id, blockId, key, value },
                })
              }
              onDelete={(blockId) =>
                dispatch({
                  type: "DELETE_BLOCK",
                  payload: { spriteId: activeSprite.id, blockId },
                })
              }
              onDropInsideRepeat={(payload, repeatBlockId) =>
                handleDropAtContainer(payload, repeatBlockId)
              }
              onDropBeforeBlock={handleDropBeforeBlock}
            />
          ))}
        </div>
      )}
    </div>
  );
}
