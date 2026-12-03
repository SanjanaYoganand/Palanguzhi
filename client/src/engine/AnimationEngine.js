let queueRef = null;

export function initAnimationEngine(setQueue) {
  queueRef = setQueue;
}


// =====================================================
// CREATE ONE ANIMATION
// =====================================================

function spawn(type, from, to, duration = 900) {

  return new Promise((resolve) => {

    if (!queueRef) {
      resolve();
      return;
    }

    const id = crypto.randomUUID();

    queueRef((prev) => [
      ...prev,
      {
        id,
        type,
        from,
        to,
        startTime: Date.now(),
        duration
      }
    ]);

    setTimeout(() => {

      queueRef((prev) =>
        prev.filter(effect => effect.id !== id)
      );

      resolve();

    }, duration);

  });

}


// =====================================================
// DELAY
// =====================================================

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}


// =====================================================
// PICK UP A CLUSTER
// =====================================================

export async function playPick(position, count = 1) {

  const animations = [];

  for (let i = 0; i < count; i++) {

    const from = [
      position[0] + (Math.random() - 0.5) * 0.45,
      position[1] + 0.15,
      position[2] + (Math.random() - 0.5) * 0.45
    ];

    const to = [
      position[0] + (i - count / 2) * 0.12,
      position[1] + 6.4,
      position[2]
    ];

    animations.push(
      spawn("pick", from, to, 1100)
    );

  }

  // All shells rise together.
  await Promise.all(animations);

  // Pause so the collected cluster is visible.
  await delay(350);

}


// =====================================================
// DROP ONE SHELL
// =====================================================

export async function playDrop(position) {

  const from = [
    position[0],
    position[1] + 6.4,
    position[2]
  ];

  const to = [
    position[0],
    position[1] + 0.15,
    position[2]
  ];

  await spawn(
    "drop",
    from,
    to,
    900
  );

  // Pause between consecutive drops.
  await delay(260);

}


// =====================================================
// PAANDI
// =====================================================

export async function playPaandi(position, count = 1) {

  const animations = [];

  for (let i = 0; i < count; i++) {

    const from = [
      position[0] + (Math.random() - 0.5) * 0.45,
      position[1] + 0.2,
      position[2] + (Math.random() - 0.5) * 0.45
    ];

    const to = [
      position[0] + (i - count / 2) * 0.12,
      position[1] + 3.4,
      position[2]
    ];

    animations.push(
      spawn("paandi", from, to, 1000)
    );

  }

  await Promise.all(animations);

  await delay(350);

}


// =====================================================
// MOVE CAPTURED SHELLS TO STORAGE
// =====================================================

export async function playStorage(from, to, count = 1) {

  for (let i = 0; i < count; i++) {

    const start = [
      from[0] + (Math.random() - 0.5) * 0.3,
      from[1] + 3.2,
      from[2] + (Math.random() - 0.5) * 0.3
    ];

    const end = [
      to[0],
      to[1] + 0.5,
      to[2]
    ];

    await spawn(
      "storage",
      start,
      end,
      1000
    );

    await delay(180);

  }

}