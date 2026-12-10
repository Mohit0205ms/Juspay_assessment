import React, { createContext, useContext, useReducer, useRef, useEffect } from "react";
import {
  insertBlock,
  removeBlock,
  updateBlockParams,
  isDescendant,
} from "../constants/blocks";

const SPRITE_COLORS = [
  "#FFAB19",
  "#3B82F6",
  "#10B981",
  "#EC4899",
  "#8B5CF6",
  "#EF4444",
];

const INITIAL_POSITIONS = [
  { x: -100, y: 0 },
  { x: 100, y: 0 },
  { x: -100, y: 95 },
  { x: 100, y: 95 },
  { x: -100, y: -95 },
  { x: 100, y: -95 },
];

function getInitialPosition(index) {
  if (index < INITIAL_POSITIONS.length) {
    return INITIAL_POSITIONS[index];
  }
  const x = index % 2 === 0 ? -100 : 100;
  const row = Math.floor(index / 2) % 3;
  const y = row === 0 ? 0 : row === 1 ? 95 : -95;
  return { x, y };
}

function createDefaultSprite(index) {
  const num = index + 1;
  const pos = getInitialPosition(index);
  return {
    id: `sprite-${Date.now()}-${num}`,
    name: `Cat ${num}`,
    color: SPRITE_COLORS[index % SPRITE_COLORS.length],
    x: pos.x,
    y: pos.y,
    rotation: 0,
    speech: null,
    blocks: [],
  };
}

const initialFirstSprite = createDefaultSprite(0);

const initialState = {
  sprites: [initialFirstSprite],
  activeSpriteId: initialFirstSprite.id,
  isPlaying: false,
  lastCollision: null,
  preRunSprites: null,
  hasCollided: false,
};

function updateSpriteById(sprites, spriteId, updater) {
  return sprites.map((s) => (s.id === spriteId ? updater(s) : s));
}

function scratchReducer(state, action) {
  switch (action.type) {
    case "ADD_SPRITE": {
      const nextSprite = createDefaultSprite(state.sprites.length);
      return {
        ...state,
        preRunSprites: null,
        hasCollided: false,
        sprites: [...state.sprites, nextSprite],
        activeSpriteId: nextSprite.id,
      };
    }

    case "SELECT_SPRITE":
      return { ...state, activeSpriteId: action.payload };

    case "DELETE_SPRITE": {
      if (state.sprites.length <= 1) return state;
      const filtered = state.sprites.filter((s) => s.id !== action.payload);
      const nextActive =
        state.activeSpriteId === action.payload
          ? filtered[0].id
          : state.activeSpriteId;
      return {
        ...state,
        preRunSprites: null,
        hasCollided: false,
        sprites: filtered,
        activeSpriteId: nextActive,
      };
    }

    case "DRAG_SPRITE_TRANSFORM": {
      const { id, x, y } = action.payload;
      return {
        ...state,
        preRunSprites: null,
        hasCollided: false,
        sprites: updateSpriteById(state.sprites, id, (s) => ({
          ...s,
          x: x !== undefined ? x : s.x,
          y: y !== undefined ? y : s.y,
        })),
      };
    }

    case "UPDATE_SPRITE_TRANSFORM": {
      const { id, x, y, rotation } = action.payload;
      return {
        ...state,
        sprites: updateSpriteById(state.sprites, id, (s) => ({
          ...s,
          x: x !== undefined ? x : s.x,
          y: y !== undefined ? y : s.y,
          rotation: rotation !== undefined ? rotation : s.rotation,
        })),
      };
    }

    case "SET_SPRITE_SPEECH": {
      const { id, speech } = action.payload;
      return {
        ...state,
        sprites: updateSpriteById(state.sprites, id, (s) => ({
          ...s,
          speech,
        })),
      };
    }

    case "CLEAR_ALL_SPEECH":
      return {
        ...state,
        sprites: state.sprites.map((s) => ({ ...s, speech: null })),
      };

    case "RESET_SPRITES": {
      const preById = {};
      if (state.preRunSprites) {
        state.preRunSprites.forEach((s) => {
          preById[s.id] = s.blocks;
        });
      }
      return {
        ...state,
        isPlaying: false,
        lastCollision: null,
        preRunSprites: null,
        hasCollided: false,
        sprites: state.sprites.map((s, idx) => {
          const pos = getInitialPosition(idx);
          return {
            ...s,
            x: pos.x,
            y: pos.y,
            rotation: 0,
            speech: null,
            blocks: preById[s.id] ? preById[s.id] : s.blocks,
          };
        }),
      };
    }

    case "CAPTURE_PRE_RUN_SNAPSHOT":
      return {
        ...state,
        preRunSprites: state.sprites.map((s) => ({ ...s, speech: null })),
        hasCollided: false,
      };

    case "RESTORE_PRE_RUN_SNAPSHOT":
      return {
        ...state,
        lastCollision: null,
        hasCollided: false,
        sprites: state.preRunSprites
          ? state.preRunSprites.map((s) => ({ ...s, speech: null }))
          : state.sprites,
      };

    case "ADD_BLOCK": {
      const { spriteId, block, targetParentId = null, targetIndex = null } = action.payload;
      return {
        ...state,
        preRunSprites: null,
        hasCollided: false,
        sprites: updateSpriteById(state.sprites, spriteId, (s) => ({
          ...s,
          blocks: insertBlock(s.blocks, block, targetParentId, targetIndex),
        })),
      };
    }

    case "MOVE_BLOCK": {
      const { spriteId, blockId, targetParentId = null, targetIndex = null } = action.payload;
      return {
        ...state,
        preRunSprites: null,
        hasCollided: false,
        sprites: updateSpriteById(state.sprites, spriteId, (s) => {
          
          if (targetParentId && isDescendant(s.blocks, blockId, targetParentId)) {
            return s;
          }
          const { nextBlocks, removedBlock } = removeBlock(s.blocks, blockId);
          if (!removedBlock) return s;
          return {
            ...s,
            blocks: insertBlock(nextBlocks, removedBlock, targetParentId, targetIndex),
          };
        }),
      };
    }

    case "UPDATE_BLOCK_PARAM": {
      const { spriteId, blockId, key, value } = action.payload;
      return {
        ...state,
        preRunSprites: null,
        hasCollided: false,
        sprites: updateSpriteById(state.sprites, spriteId, (s) => ({
          ...s,
          blocks: updateBlockParams(s.blocks, blockId, key, value),
        })),
      };
    }

    case "DELETE_BLOCK": {
      const { spriteId, blockId } = action.payload;
      return {
        ...state,
        preRunSprites: null,
        hasCollided: false,
        sprites: updateSpriteById(state.sprites, spriteId, (s) => ({
          ...s,
          blocks: removeBlock(s.blocks, blockId).nextBlocks,
        })),
      };
    }

    case "SWAP_SPRITE_SCRIPTS": {
      const { idA, idB } = action.payload;
      const spriteA = state.sprites.find((s) => s.id === idA);
      const spriteB = state.sprites.find((s) => s.id === idB);
      if (!spriteA || !spriteB) return state;

      return {
        ...state,
        hasCollided: true,
        lastCollision: `${spriteA.name} collided with ${spriteB.name} — animations swapped!`,
        sprites: state.sprites.map((s) => {
          if (s.id === idA) return { ...s, blocks: spriteB.blocks, speech: null };
          if (s.id === idB) return { ...s, blocks: spriteA.blocks, speech: null };
          return s;
        }),
      };
    }

    case "SET_PLAYING":
      return {
        ...state,
        isPlaying: action.payload,
        ...(action.payload ? { lastCollision: null } : {}),
      };

    default:
      return state;
  }
}

const ScratchContext = createContext(null);

export function ScratchProvider({ children }) {
  const [state, dispatch] = useReducer(scratchReducer, initialState);
  const spritesRef = useRef(state.sprites);
  const stateRef = useRef(state);

  useEffect(() => {
    spritesRef.current = state.sprites;
    stateRef.current = state;
  }, [state]);

  const activeSprite =
    state.sprites.find((s) => s.id === state.activeSpriteId) || state.sprites[0];

  return (
    <ScratchContext.Provider
      value={{ state, activeSprite, spritesRef, stateRef, dispatch }}
    >
      {children}
    </ScratchContext.Provider>
  );
}

export function useScratch() {
  const ctx = useContext(ScratchContext);
  if (!ctx) {
    throw new Error("useScratch must be used inside ScratchProvider");
  }
  return ctx;
}
