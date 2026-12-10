import React, { useRef } from "react";
import CatSprite from "./CatSprite";
import Icon from "./Icon";
import { useScratch } from "../context/ScratchContext";
import { startAllSprites, stopAllSprites } from "../engine/runner";

export default function PreviewArea() {
  const { state, activeSprite, spritesRef, stateRef, dispatch } = useScratch();
  const stageRef = useRef(null);
  const dragStateRef = useRef(null);

  const handleSpriteMouseDown = (e, sprite) => {
    e.stopPropagation();
    dispatch({ type: "SELECT_SPRITE", payload: sprite.id });

    dragStateRef.current = {
      id: sprite.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: sprite.x,
      originY: sprite.y,
    };

    const handleMouseMove = (moveEvent) => {
      if (!dragStateRef.current) return;
      const dx = moveEvent.clientX - dragStateRef.current.startClientX;
      const dy = moveEvent.clientY - dragStateRef.current.startClientY;
      dispatch({
        type: "DRAG_SPRITE_TRANSFORM",
        payload: {
          id: dragStateRef.current.id,
          x: Math.round(dragStateRef.current.originX + dx),
          y: Math.round(dragStateRef.current.originY - dy),
        },
      });
    };

    const handleMouseUp = () => {
      dragStateRef.current = null;
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const getStageBounds = () => {
    if (!stageRef.current) return { halfW: 190, halfH: 150 };
    const rect = stageRef.current.getBoundingClientRect();
    return {
      halfW: Math.max(80, Math.floor(rect.width / 2 - 48)),
      halfH: Math.max(80, Math.floor(rect.height / 2 - 50)),
    };
  };

  return (
    <div className="w-full h-full flex flex-col p-3 overflow-hidden">
      {/* Top Playback Controls */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() =>
              startAllSprites(spritesRef, dispatch, getStageBounds(), stateRef)
            }
            disabled={state.isPlaying}
            className={`flex items-center px-3 py-1.5 rounded text-xs font-bold text-white focus:outline-none ${
              state.isPlaying
                ? "bg-green-300 cursor-not-allowed"
                : "bg-green-500 hover:bg-green-600"
            }`}
          >
            <Icon name="play" size={12} className="text-white mr-1.5" />
            Play All
          </button>

          <button
            type="button"
            onClick={() => stopAllSprites(dispatch)}
            className="flex items-center px-3 py-1.5 rounded text-xs font-bold text-white bg-red-500 hover:bg-red-600 focus:outline-none"
          >
            <Icon name="stop" size={12} className="text-white mr-1.5" />
            Stop
          </button>

          <button
            type="button"
            onClick={() => {
              stopAllSprites(dispatch);
              dispatch({ type: "RESET_SPRITES" });
            }}
            className="flex items-center px-2.5 py-1.5 rounded text-xs font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 focus:outline-none"
          >
            <Icon name="sync" size={12} className="text-gray-700 mr-1" />
            Reset
          </button>
        </div>

        <span className="text-xs text-gray-500">
          {state.isPlaying ? "Running..." : "Ready"}
        </span>
      </div>

      {/* Collision Swap Notification */}
      {state.lastCollision && (
        <div className="mb-2 px-2.5 py-1.5 bg-yellow-100 border border-yellow-300 text-yellow-800 rounded text-xs font-medium">
          {state.lastCollision}
        </div>
      )}

      {/* Stage Area (Centered 0,0 coordinate space) */}
      <div
        ref={stageRef}
        className="relative flex-1 bg-gray-50 border border-gray-200 rounded-lg overflow-hidden select-none"
      >
        <div className="absolute top-2 left-2 text-xs text-gray-400 pointer-events-none">
          Center: (0, 0) • Drag sprites to position
        </div>

        {state.sprites.map((sprite) => {
          const isSelected = sprite.id === activeSprite.id;
          const getStageBounds = () => {
    if (!stageRef.current) return { halfW: 190, halfH: 150 };
    const rect = stageRef.current.getBoundingClientRect();
    return {
      halfW: Math.max(80, Math.floor(rect.width / 2 - 48)),
      halfH: Math.max(80, Math.floor(rect.height / 2 - 50)),
    };
  };

  return (
            <div
              key={sprite.id}
              onMouseDown={(e) => handleSpriteMouseDown(e, sprite)}
              style={{
                left: `calc(50% + ${sprite.x}px)`,
                top: `calc(50% - ${sprite.y}px)`,
                transform: "translate(-50%, -50%)",
                transition: "left 80ms linear, top 80ms linear",
              }}
              className={`absolute cursor-grab ${
                isSelected ? "z-20" : "z-10"
              }`}
            >
              {/* Speech / Think Bubble (stays upright) */}
              {sprite.speech && (
                <div
                  className={`absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1 bg-white text-gray-800 text-xs font-medium rounded-xl shadow whitespace-nowrap ${
                    sprite.speech.type === "think"
                      ? "border-2 border-dashed border-purple-400"
                      : "border-2 border-purple-500"
                  }`}
                >
                  {sprite.speech.text}
                </div>
              )}

              {/* Rotatable Sprite Graphic */}
              <div
                style={{ transform: `rotate(${sprite.rotation}deg)` }}
                className={`p-1 rounded-lg ${
                  isSelected ? "border-2 border-blue-400" : ""
                }`}
              >
                <CatSprite color={sprite.color} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Multiple Sprites Manager */}
      <div className="mt-3 pt-2 border-t border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Sprites ({state.sprites.length})
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: "ADD_SPRITE" })}
            className="flex items-center px-2.5 py-1 rounded text-xs font-bold text-white bg-blue-500 hover:bg-blue-600 focus:outline-none"
          >
            <Icon name="plus" size={11} className="text-white mr-1" />
            Add Sprite
          </button>
        </div>

        <div className="flex flex-row overflow-x-auto space-x-2 pb-1">
          {state.sprites.map((sprite) => {
            const isSelected = sprite.id === activeSprite.id;
            const getStageBounds = () => {
    if (!stageRef.current) return { halfW: 190, halfH: 150 };
    const rect = stageRef.current.getBoundingClientRect();
    return {
      halfW: Math.max(80, Math.floor(rect.width / 2 - 48)),
      halfH: Math.max(80, Math.floor(rect.height / 2 - 50)),
    };
  };

  return (
              <div
                key={sprite.id}
                onClick={() =>
                  dispatch({ type: "SELECT_SPRITE", payload: sprite.id })
                }
                className={`flex-none w-32 p-2 rounded border cursor-pointer ${
                  isSelected
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full mr-1.5"
                      style={{ backgroundColor: sprite.color }}
                    />
                    <span className="text-xs font-bold text-gray-800 truncate">
                      {sprite.name}
                    </span>
                  </div>
                  {state.sprites.length > 1 && (
                    <button
                      type="button"
                      title="Delete sprite"
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch({ type: "DELETE_SPRITE", payload: sprite.id });
                      }}
                      className="text-gray-400 hover:text-red-500 focus:outline-none"
                    >
                      <Icon name="trash" size={11} />
                    </button>
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  x:{Math.round(sprite.x)} y:{Math.round(sprite.y)}
                </div>
                <div className="text-xs text-gray-400">
                  blocks: {sprite.blocks.length}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
