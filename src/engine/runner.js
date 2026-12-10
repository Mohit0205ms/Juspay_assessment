import { BLOCK_TYPES } from "../constants/blocks";

const STEP_DELAY_MS = 80;
const COLLISION_WIDTH = 72;
const COLLISION_HEIGHT = 76;

let activeSession = null;

function delay(ms, spriteToken, sessionToken) {
  return new Promise((resolve) => {
    if (ms <= 0 || spriteToken.cancelled || sessionToken.cancelled) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, ms);
    const checkCancel = setInterval(() => {
      if (spriteToken.cancelled || sessionToken.cancelled) {
        clearTimeout(timer);
        clearInterval(checkCancel);
        resolve();
      }
    }, 30);
    setTimeout(() => clearInterval(checkCancel), ms + 10);
  });
}

function getPairKey(idA, idB) {
  return idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
}

function isOverlapping(a, b) {
  return (
    Math.abs(a.x - b.x) < COLLISION_WIDTH &&
    Math.abs(a.y - b.y) < COLLISION_HEIGHT
  );
}

export function stopAllSprites(dispatch) {
  if (activeSession) {
    activeSession.cancelled = true;
    activeSession.spriteTokens.forEach((token) => {
      token.cancelled = true;
    });
    activeSession.spriteTokens.clear();
    activeSession = null;
  }
  dispatch({ type: "CLEAR_ALL_SPEECH" });
  dispatch({ type: "SET_PLAYING", payload: false });
}

export function startAllSprites(
  spritesRef,
  dispatch,
  stageBounds = { halfW: 190, halfH: 150 },
  stateRef = null
) {
  stopAllSprites(dispatch);

  if (stateRef && stateRef.current.hasCollided && stateRef.current.preRunSprites) {
    spritesRef.current = stateRef.current.preRunSprites.map((s) => ({
      ...s,
      speech: null,
    }));
    dispatch({ type: "RESTORE_PRE_RUN_SNAPSHOT" });
  } else {
    dispatch({ type: "CAPTURE_PRE_RUN_SNAPSHOT" });
  }

  const sessionToken = {
    cancelled: false,
    spriteTokens: new Map(),
    activeCollisions: new Set(),
  };
  activeSession = sessionToken;

  const initialSprites = spritesRef.current;
  const hasAnyBlocks = initialSprites.some((s) => s.blocks.length > 0);
  if (!hasAnyBlocks) return;

  dispatch({ type: "SET_PLAYING", payload: true });

  function updateRefTransform(spriteId, x, y, rotation) {
    spritesRef.current = spritesRef.current.map((s) => {
      if (s.id !== spriteId) return s;
      return {
        ...s,
        x: x !== undefined ? x : s.x,
        y: y !== undefined ? y : s.y,
        rotation: rotation !== undefined ? rotation : s.rotation,
      };
    });
  }

  function clampToStage(x, y) {
    const { halfW, halfH } = stageBounds;
    return {
      x: Math.max(-halfW, Math.min(halfW, x)),
      y: Math.max(-halfH, Math.min(halfH, y)),
    };
  }

  function checkCollisions() {
    if (sessionToken.cancelled) return;
    const list = spritesRef.current;
    const swappedInPass = new Set();

    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const pairKey = getPairKey(a.id, b.id);
        const overlapping = isOverlapping(a, b);

        if (
          overlapping &&
          !sessionToken.activeCollisions.has(pairKey) &&
          !swappedInPass.has(a.id) &&
          !swappedInPass.has(b.id)
        ) {
          sessionToken.activeCollisions.add(pairKey);
          swappedInPass.add(a.id);
          swappedInPass.add(b.id);

          const blocksA = a.blocks;
          const blocksB = b.blocks;

          spritesRef.current = spritesRef.current.map((s) => {
            if (s.id === a.id) return { ...s, blocks: blocksB, speech: null };
            if (s.id === b.id) return { ...s, blocks: blocksA, speech: null };
            return s;
          });

          dispatch({
            type: "SWAP_SPRITE_SCRIPTS",
            payload: { idA: a.id, idB: b.id },
          });

          launchSpriteRunner(a.id, blocksB);
          launchSpriteRunner(b.id, blocksA);
        } else if (!overlapping && sessionToken.activeCollisions.has(pairKey)) {
          sessionToken.activeCollisions.delete(pairKey);
        }
      }
    }
  }

  function executeBlock(spriteId, block, spriteToken) {
    if (spriteToken.cancelled || sessionToken.cancelled) {
      return Promise.resolve();
    }

    const sprite = spritesRef.current.find((s) => s.id === spriteId);
    if (!sprite) return Promise.resolve();

    switch (block.type) {
      case BLOCK_TYPES.MOVE_STEPS: {
        const steps = Number(block.params.steps) || 0;
        const rad = (sprite.rotation * Math.PI) / 180;
        const rawX = Math.round((sprite.x + steps * Math.cos(rad)) * 100) / 100;
        const rawY = Math.round((sprite.y - steps * Math.sin(rad)) * 100) / 100;

        const bounded = clampToStage(rawX, rawY);

        updateRefTransform(spriteId, bounded.x, bounded.y, undefined);
        dispatch({
          type: "UPDATE_SPRITE_TRANSFORM",
          payload: {
            id: spriteId,
            x: bounded.x,
            y: bounded.y,
          },
        });
        checkCollisions();
        return delay(STEP_DELAY_MS, spriteToken, sessionToken);
      }

      case BLOCK_TYPES.TURN_CLOCKWISE:
      case BLOCK_TYPES.TURN_COUNTERCLOCKWISE: {
        const deg = Number(block.params.degrees) || 0;
        const delta = block.type === BLOCK_TYPES.TURN_CLOCKWISE ? deg : -deg;
        const newRot = (sprite.rotation + delta + 360) % 360;

        updateRefTransform(spriteId, undefined, undefined, newRot);
        dispatch({
          type: "UPDATE_SPRITE_TRANSFORM",
          payload: { id: spriteId, rotation: newRot },
        });
        return delay(STEP_DELAY_MS, spriteToken, sessionToken);
      }

      case BLOCK_TYPES.GO_TO_XY: {
        const rawX = Number(block.params.x) || 0;
        const rawY = Number(block.params.y) || 0;
        const bounded = clampToStage(rawX, rawY);

        updateRefTransform(spriteId, bounded.x, bounded.y, undefined);
        dispatch({
          type: "UPDATE_SPRITE_TRANSFORM",
          payload: {
            id: spriteId,
            x: bounded.x,
            y: bounded.y,
          },
        });
        checkCollisions();
        return delay(STEP_DELAY_MS, spriteToken, sessionToken);
      }

      case BLOCK_TYPES.SAY_FOR_SECONDS:
      case BLOCK_TYPES.THINK_FOR_SECONDS: {
        const seconds = Math.max(0, Number(block.params.seconds) || 0);
        const speechType =
          block.type === BLOCK_TYPES.SAY_FOR_SECONDS ? "say" : "think";

        dispatch({
          type: "SET_SPRITE_SPEECH",
          payload: {
            id: spriteId,
            speech: { type: speechType, text: String(block.params.message || "") },
          },
        });

        return delay(seconds * 1000, spriteToken, sessionToken).then(() => {
          if (!spriteToken.cancelled && !sessionToken.cancelled) {
            dispatch({
              type: "SET_SPRITE_SPEECH",
              payload: { id: spriteId, speech: null },
            });
          }
        });
      }

      case BLOCK_TYPES.REPEAT: {
        const count = Math.max(0, Math.floor(Number(block.params.count) || 0));
        const children = block.children || [];
        let iter = 0;

        function nextIteration() {
          if (
            iter >= count ||
            spriteToken.cancelled ||
            sessionToken.cancelled
          ) {
            return Promise.resolve();
          }
          iter++;
          return runBlockList(spriteId, children, spriteToken).then(nextIteration);
        }

        return nextIteration();
      }

      default:
        return Promise.resolve();
    }
  }

  function runBlockList(spriteId, blocks, spriteToken) {
    let index = 0;

    function next() {
      if (
        index >= blocks.length ||
        spriteToken.cancelled ||
        sessionToken.cancelled
      ) {
        return Promise.resolve();
      }
      const block = blocks[index++];
      return executeBlock(spriteId, block, spriteToken).then(next);
    }

    return next();
  }

  function launchSpriteRunner(spriteId, blocks) {
    const prevToken = sessionToken.spriteTokens.get(spriteId);
    if (prevToken) prevToken.cancelled = true;

    const spriteToken = { cancelled: false };
    sessionToken.spriteTokens.set(spriteId, spriteToken);

    runBlockList(spriteId, blocks, spriteToken).then(() => {
      if (sessionToken.spriteTokens.get(spriteId) === spriteToken) {
        sessionToken.spriteTokens.delete(spriteId);
        if (sessionToken.spriteTokens.size === 0 && !sessionToken.cancelled) {
          dispatch({ type: "SET_PLAYING", payload: false });
        }
      }
    });
  }

  initialSprites.forEach((sprite) => {
    if (sprite.blocks.length > 0) {
      launchSpriteRunner(sprite.id, sprite.blocks);
    }
  });
}
