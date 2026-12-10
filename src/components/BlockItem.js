import React, { useState } from "react";
import Icon from "./Icon";
import {
  BLOCK_TYPES,
  BLOCK_CATALOG,
  CATEGORY_STYLES,
} from "../constants/blocks";

function BlockInput({
  value,
  type = "number",
  widthClass = "w-12",
  onChange,
  onActiveChange,
}) {
  return (
    <input
      type={type}
      value={value}
      onMouseEnter={() => onActiveChange(true)}
      onMouseLeave={() => onActiveChange(false)}
      onFocus={() => onActiveChange(true)}
      onBlur={() => onActiveChange(false)}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.value)}
      className={`${widthClass} mx-1 px-1.5 py-0.5 text-gray-900 bg-white rounded text-xs font-semibold text-center select-text cursor-text focus:outline-none`}
    />
  );
}

export default function BlockItem({
  block,
  isPalette = false,
  onParamChange,
  onDelete,
  onDropInsideRepeat,
  onDragStartWorkspace,
  onDropBeforeBlock,
}) {
  const [isInputActive, setIsInputActive] = useState(false);
  const def = BLOCK_CATALOG[block.type];
  const colorClass = CATEGORY_STYLES[def.category];

  const handleDragStart = (e) => {
    if (isInputActive) {
      e.preventDefault();
      return;
    }
    e.stopPropagation();
    if (isPalette) {
      e.dataTransfer.setData(
        "application/json",
        JSON.stringify({
          source: "palette",
          blockType: block.type,
          params: block.params,
        })
      );
    } else {
      e.dataTransfer.setData(
        "application/json",
        JSON.stringify({ source: "workspace", blockId: block.id })
      );
      if (onDragStartWorkspace) onDragStartWorkspace(block.id);
    }
  };

  const handleDropOnSelf = (e) => {
    if (isPalette || !onDropBeforeBlock) return;
    e.preventDefault();
    e.stopPropagation();
    const raw = e.dataTransfer.getData("application/json");
    if (!raw) return;
    onDropBeforeBlock(JSON.parse(raw), block.id);
  };

  const handleDropInside = (e) => {
    if (isPalette || !onDropInsideRepeat) return;
    e.preventDefault();
    e.stopPropagation();
    const raw = e.dataTransfer.getData("application/json");
    if (!raw) return;
    onDropInsideRepeat(JSON.parse(raw), block.id);
  };

  const renderLabel = () => {
    const p = block.params;
    const change = (key) => (val) =>
      onParamChange && onParamChange(block.id, key, val);

    switch (block.type) {
      case BLOCK_TYPES.MOVE_STEPS:
        return (
          <>
            <span>Move</span>
            <BlockInput
              value={p.steps}
              onActiveChange={setIsInputActive}
              onChange={change("steps")}
            />
            <span>steps</span>
          </>
        );

      case BLOCK_TYPES.TURN_CLOCKWISE:
        return (
          <>
            <span>Turn</span>
            <Icon name="redo" size={14} className="text-white mx-1" />
            <BlockInput
              value={p.degrees}
              onActiveChange={setIsInputActive}
              onChange={change("degrees")}
            />
            <span>degrees</span>
          </>
        );

      case BLOCK_TYPES.TURN_COUNTERCLOCKWISE:
        return (
          <>
            <span>Turn</span>
            <Icon name="undo" size={14} className="text-white mx-1" />
            <BlockInput
              value={p.degrees}
              onActiveChange={setIsInputActive}
              onChange={change("degrees")}
            />
            <span>degrees</span>
          </>
        );

      case BLOCK_TYPES.GO_TO_XY:
        return (
          <>
            <span>Go to x:</span>
            <BlockInput
              value={p.x}
              onActiveChange={setIsInputActive}
              onChange={change("x")}
            />
            <span>y:</span>
            <BlockInput
              value={p.y}
              onActiveChange={setIsInputActive}
              onChange={change("y")}
            />
          </>
        );

      case BLOCK_TYPES.SAY_FOR_SECONDS:
        return (
          <>
            <span>Say</span>
            <BlockInput
              type="text"
              widthClass="w-20"
              value={p.message}
              onActiveChange={setIsInputActive}
              onChange={change("message")}
            />
            <span>for</span>
            <BlockInput
              value={p.seconds}
              onActiveChange={setIsInputActive}
              onChange={change("seconds")}
            />
            <span>secs</span>
          </>
        );

      case BLOCK_TYPES.THINK_FOR_SECONDS:
        return (
          <>
            <span>Think</span>
            <BlockInput
              type="text"
              widthClass="w-20"
              value={p.message}
              onActiveChange={setIsInputActive}
              onChange={change("message")}
            />
            <span>for</span>
            <BlockInput
              value={p.seconds}
              onActiveChange={setIsInputActive}
              onChange={change("seconds")}
            />
            <span>secs</span>
          </>
        );

      case BLOCK_TYPES.REPEAT:
        return (
          <>
            <span>Repeat</span>
            <BlockInput
              value={p.count}
              onActiveChange={setIsInputActive}
              onChange={change("count")}
            />
            <span>times</span>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div
      draggable={!isInputActive}
      onDragStart={handleDragStart}
      onDragOver={(e) => {
        if (!isPalette) e.preventDefault();
      }}
      onDrop={handleDropOnSelf}
      className={`${colorClass} border text-white rounded px-2.5 py-1.5 my-1.5 text-sm shadow-sm cursor-move`}
    >
      <div className="flex flex-row flex-wrap items-center justify-between">
        <div className="flex flex-row flex-wrap items-center">{renderLabel()}</div>
        {!isPalette && (
          <button
            type="button"
            title="Delete block"
            onClick={(e) => {
              e.stopPropagation();
              onDelete && onDelete(block.id);
            }}
            className="ml-2 text-white opacity-75 hover:opacity-100 focus:outline-none"
          >
            <Icon name="times" size={12} className="text-white" />
          </button>
        )}
      </div>

      {def.isContainer && !isPalette && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDrop={handleDropInside}
          className="mt-2 ml-3 pl-2 py-2 pr-1 bg-yellow-600 bg-opacity-50 border border-dashed border-yellow-200 rounded min-h-12"
        >
          {block.children && block.children.length > 0 ? (
            block.children.map((child) => (
              <BlockItem
                key={child.id}
                block={child}
                isPalette={false}
                onParamChange={onParamChange}
                onDelete={onDelete}
                onDropInsideRepeat={onDropInsideRepeat}
                onDragStartWorkspace={onDragStartWorkspace}
                onDropBeforeBlock={onDropBeforeBlock}
              />
            ))
          ) : (
            <div className="text-xs text-yellow-100 italic px-1 py-1">
              Drop blocks inside Repeat
            </div>
          )}
        </div>
      )}
    </div>
  );
}