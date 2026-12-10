export const BLOCK_TYPES = {
  MOVE_STEPS: "MOVE_STEPS",
  TURN_CLOCKWISE: "TURN_CLOCKWISE",
  TURN_COUNTERCLOCKWISE: "TURN_COUNTERCLOCKWISE",
  GO_TO_XY: "GO_TO_XY",
  SAY_FOR_SECONDS: "SAY_FOR_SECONDS",
  THINK_FOR_SECONDS: "THINK_FOR_SECONDS",
  REPEAT: "REPEAT",
};

export const CATEGORY_STYLES = {
  motion: "bg-blue-500 border-blue-600",
  looks: "bg-purple-500 border-purple-600",
  control: "bg-yellow-500 border-yellow-600",
};

export const BLOCK_CATALOG = {
  [BLOCK_TYPES.MOVE_STEPS]: {
    type: BLOCK_TYPES.MOVE_STEPS,
    category: "motion",
    defaultParams: { steps: 10 },
  },
  [BLOCK_TYPES.TURN_CLOCKWISE]: {
    type: BLOCK_TYPES.TURN_CLOCKWISE,
    category: "motion",
    defaultParams: { degrees: 15 },
  },
  [BLOCK_TYPES.TURN_COUNTERCLOCKWISE]: {
    type: BLOCK_TYPES.TURN_COUNTERCLOCKWISE,
    category: "motion",
    defaultParams: { degrees: 15 },
  },
  [BLOCK_TYPES.GO_TO_XY]: {
    type: BLOCK_TYPES.GO_TO_XY,
    category: "motion",
    defaultParams: { x: 0, y: 0 },
  },
  [BLOCK_TYPES.SAY_FOR_SECONDS]: {
    type: BLOCK_TYPES.SAY_FOR_SECONDS,
    category: "looks",
    defaultParams: { message: "Hello!", seconds: 2 },
  },
  [BLOCK_TYPES.THINK_FOR_SECONDS]: {
    type: BLOCK_TYPES.THINK_FOR_SECONDS,
    category: "looks",
    defaultParams: { message: "Hmm...", seconds: 2 },
  },
  [BLOCK_TYPES.REPEAT]: {
    type: BLOCK_TYPES.REPEAT,
    category: "control",
    isContainer: true,
    defaultParams: { count: 10 },
  },
};

export const PALETTE_SECTIONS = [
  {
    title: "Motion",
    types: [
      BLOCK_TYPES.MOVE_STEPS,
      BLOCK_TYPES.TURN_CLOCKWISE,
      BLOCK_TYPES.TURN_COUNTERCLOCKWISE,
      BLOCK_TYPES.GO_TO_XY,
    ],
  },
  {
    title: "Looks",
    types: [BLOCK_TYPES.SAY_FOR_SECONDS, BLOCK_TYPES.THINK_FOR_SECONDS],
  },
  {
    title: "Control",
    types: [BLOCK_TYPES.REPEAT],
  },
];

let uidCounter = 1;
export function createBlock(type, customParams = null) {
  const def = BLOCK_CATALOG[type];
  return {
    id: `block-${Date.now()}-${uidCounter++}`,
    type,
    params: { ...def.defaultParams, ...(customParams || {}) },
    ...(def.isContainer ? { children: [] } : {}),
  };
}

export function isDescendant(blocks, containerId, targetId) {
  if (!containerId || !targetId) return false;
  if (containerId === targetId) return true;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.id === containerId && b.children) {
      return containsBlock(b.children, targetId);
    }
    if (b.children && isDescendant(b.children, containerId, targetId)) {
      return true;
    }
  }
  return false;
}

function containsBlock(blocks, targetId) {
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].id === targetId) return true;
    if (blocks[i].children && containsBlock(blocks[i].children, targetId)) {
      return true;
    }
  }
  return false;
}

export function insertBlock(blocks, newBlock, targetParentId = null, targetIndex = null) {
  if (targetParentId === null) {
    const next = [...blocks];
    const idx =
      targetIndex === null || targetIndex < 0 || targetIndex > next.length
        ? next.length
        : targetIndex;
    next.splice(idx, 0, newBlock);
    return next;
  }

  return blocks.map((block) => {
    if (block.id === targetParentId) {
      const children = [...(block.children || [])];
      const idx =
        targetIndex === null || targetIndex < 0 || targetIndex > children.length
          ? children.length
          : targetIndex;
      children.splice(idx, 0, newBlock);
      return { ...block, children };
    }
    if (block.children) {
      return {
        ...block,
        children: insertBlock(block.children, newBlock, targetParentId, targetIndex),
      };
    }
    return block;
  });
}

export function removeBlock(blocks, blockId) {
  let removedBlock = null;

  function walk(list) {
    const next = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.id === blockId) {
        removedBlock = item;
        continue;
      }
      if (item.children) {
        next.push({ ...item, children: walk(item.children) });
      } else {
        next.push(item);
      }
    }
    return next;
  }

  const nextBlocks = walk(blocks);
  return { nextBlocks, removedBlock };
}

export function updateBlockParams(blocks, blockId, paramKey, value) {
  return blocks.map((block) => {
    if (block.id === blockId) {
      return {
        ...block,
        params: { ...block.params, [paramKey]: value },
      };
    }
    if (block.children) {
      return {
        ...block,
        children: updateBlockParams(block.children, blockId, paramKey, value),
      };
    }
    return block;
  });
}
