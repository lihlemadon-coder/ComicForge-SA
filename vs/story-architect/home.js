(function () {
  "use strict";

  const scene = document.getElementById("cinematicScene");
  const bootText = document.getElementById("bootText");
  const finalTitle = document.getElementById("finalTitle");
  const canvas = document.getElementById("particleCanvas");
  const context = canvas.getContext("2d", { alpha: true });
  const timeline = document.querySelector(".timeline");
  const restartButton = document.getElementById("restartButton");
  const images = Array.from(document.querySelectorAll("img[data-asset-file]"));
  const bootMessage = "Initializing story engine...";
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let progress = 0;
  let targetProgress = 0;
  let animationFrame = 0;
  let lastFrameTime = 0;
  let lastAnnouncedPercent = -1;
  let lastTypedText = "";
  let lastSceneState = "";
  let canvasWidth = 0;
  let canvasHeight = 0;
  let pixelRatio = 1;
  let particles = [];
  let pointerX = window.innerWidth * .52;
  let pointerY = window.innerHeight * .54;
  let pointerActive = false;
  let inputMode = "scroll";

  const reducedMotion = reducedMotionQuery.matches;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function smoothstep(value) {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function projectTitle() {
    try {
      const saved = window.localStorage.getItem("storyarchitect.v1");
      if (saved) {
        const state = JSON.parse(saved);
        const projects = Array.isArray(state.projects) ? state.projects : [];
        const active = projects.find(project => project && project.id === state.activeProjectId) || projects[0];
        if (active && typeof active.title === "string" && active.title.trim()) {
          return active.title.trim().replace(/\s+/g, " ").slice(0, 72);
        }
      }
    } catch (error) {
      console.warn("The saved project title could not be read for the cinematic ending.", error);
    }
    return "Story Architect";
  }

  function setFinalTitle() {
    const title = projectTitle();
    finalTitle.textContent = title;
    finalTitle.classList.toggle("long-title", title.length > 26);
  }

  function bindImage(image) {
    image.addEventListener("error", function () {
      image.closest(".warrior-frame").classList.add("asset-missing");
      console.error("Cinematic artwork could not be loaded:", image.dataset.assetFile);
    });
  }

  function desiredFromScroll() {
    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function requestRender() {
    if (!animationFrame && document.visibilityState !== "hidden") {
      animationFrame = window.requestAnimationFrame(renderFrame);
    }
  }

  function setProgressStyles() {
    const world = smoothstep(progress / .34);
    const character = smoothstep((progress - .29) / .29);
    const aura = smoothstep((progress - .42) / .22);
    const frontToSide = smoothstep((progress - .61) / .13);
    const sideToBack = smoothstep((progress - .75) / .14);
    const orbit = smoothstep((progress - .60) / .30);
    const night = smoothstep((progress - .54) / .39);
    const moon = smoothstep((progress - .65) / .31);
    const sunsetIn = smoothstep((progress - .26) / .24);
    const sunsetOut = 1 - smoothstep((progress - .54) / .25);
    const sunset = sunsetIn * sunsetOut;
    const title = smoothstep((progress - .975) / .025);
    const terminal = 1 - smoothstep((progress - .23) / .09);
    const flareOne = Math.sin(frontToSide * Math.PI);
    const flareTwo = Math.sin(sideToBack * Math.PI);
    const flareProgress = frontToSide < 1 ? 1 - frontToSide : sideToBack;
    const flareOpacity = Math.max(flareOne, flareTwo) * .94;
    const yaw = orbit * 180;
    const yawRadians = yaw * Math.PI / 180;
    const lateral = Math.sin(yawRadians);
    const cameraDepth = (1 - Math.cos(yawRadians)) * .5;
    const titleY = 20 * (1 - title);
    const titleBlur = 14 * (1 - title);

    scene.style.setProperty("--progress", progress.toFixed(4));
    scene.style.setProperty("--world-opacity", (.98 * world).toFixed(3));
    scene.style.setProperty("--sunset-opacity", (.82 * sunset).toFixed(3));
    scene.style.setProperty("--night-opacity", (.08 + .9 * night).toFixed(3));
    scene.style.setProperty("--moon-opacity", moon.toFixed(3));
    scene.style.setProperty("--character-reveal", character.toFixed(3));
    scene.style.setProperty("--aura-opacity", aura.toFixed(3));
    scene.style.setProperty("--front-mask-edge", (100 * (1 - frontToSide)).toFixed(2) + "%");
    scene.style.setProperty("--side-mask-edge", (frontToSide < 1
      ? 100 * (1 - frontToSide)
      : 100 * sideToBack).toFixed(2) + "%");
    scene.style.setProperty("--back-mask-edge", (100 * (1 - sideToBack)).toFixed(2) + "%");
    scene.style.setProperty("--camera-yaw", yaw.toFixed(2) + "deg");
    scene.style.setProperty("--camera-tilt", (orbit * 7.2).toFixed(2) + "deg");
    scene.style.setProperty("--character-shift-x", (lateral * 24).toFixed(2) + "px");
    scene.style.setProperty("--character-scale", (1 + .09 * lateral).toFixed(3));
    scene.style.setProperty("--parallax-x", (-70 * orbit + lateral * 82).toFixed(2) + "px");
    scene.style.setProperty("--parallax-y", (-16 * orbit).toFixed(2) + "px");
    scene.style.setProperty("--parallax-scale", (1.07 + .1 * cameraDepth).toFixed(3));
    scene.style.setProperty("--mid-drift", (-14 * orbit).toFixed(2) + "px");
    scene.style.setProperty("--near-drift", (12 * orbit).toFixed(2) + "px");
    scene.style.setProperty("--moon-drift", (-22 * orbit).toFixed(2) + "px");
    scene.style.setProperty("--moon-scale", (.88 + .12 * moon).toFixed(3));
    scene.style.setProperty("--mask-flare-x", (flareProgress * 100).toFixed(2) + "%");
    scene.style.setProperty("--mask-flare-opacity", (flareOpacity * character).toFixed(3));
    scene.style.setProperty("--title-opacity", title.toFixed(3));
    scene.style.setProperty("--title-y", titleY.toFixed(2) + "px");
    scene.style.setProperty("--title-blur", titleBlur.toFixed(2) + "px");
    scene.style.setProperty("--terminal-opacity", terminal.toFixed(3));
    scene.style.setProperty("--horizon-opacity", (.1 + .62 * (sunset + night) * .5).toFixed(3));

    const typingProgress = clamp(progress / .235, 0, 1);
    const typedCharacters = Math.floor(typingProgress * bootMessage.length);
    const nextTypedText = bootMessage.slice(0, typedCharacters);
    if (nextTypedText !== lastTypedText) {
      bootText.textContent = nextTypedText;
      lastTypedText = nextTypedText;
    }

    const nextSceneState = progress < .3 ? "awakening" :
      progress < .6 ? "reveal" :
        progress < .975 ? "orbit" : "final";
    if (nextSceneState !== lastSceneState) {
      scene.dataset.state = nextSceneState;
      lastSceneState = nextSceneState;
    }

    const percentage = Math.round(progress * 100);
    if (percentage !== lastAnnouncedPercent) {
      timeline.setAttribute("aria-valuenow", String(percentage));
      lastAnnouncedPercent = percentage;
    }
  }

  function particleCount() {
    return clamp(Math.round((canvasWidth * canvasHeight) / 28000), 30, 84);
  }

  function createParticle(randomPosition) {
    const life = 2.8 + Math.random() * 5.4;
    return {
      x: Math.random() * canvasWidth,
      y: randomPosition ? Math.random() * canvasHeight : canvasHeight + 8,
      previousX: 0,
      previousY: 0,
      velocityX: (Math.random() - .5) * 13,
      velocityY: -(7 + Math.random() * 26),
      drift: (Math.random() - .5) * 7,
      size: .7 + Math.random() * 2.5,
      life,
      maxLife: life,
      kind: Math.random()
    };
  }

  function resizeCanvas() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = Math.max(1, Math.round(canvasWidth * pixelRatio));
    canvas.height = Math.max(1, Math.round(canvasHeight * pixelRatio));
    if (context) context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const count = particleCount();
    particles = Array.from({ length: count }, () => createParticle(true));
    requestRender();
  }

  function drawParticles(deltaTime) {
    if (!context) return;
    context.clearRect(0, 0, canvasWidth, canvasHeight);
    const ignite = smoothstep((progress - .34) / .3);
    const swirlX = canvasWidth * .52 + (pointerX - canvasWidth * .52) * (pointerActive ? .44 : .08);
    const swirlY = canvasHeight * .57 + (pointerY - canvasHeight * .57) * (pointerActive ? .38 : .08);
    const swirlRadius = Math.min(canvasWidth, canvasHeight) * (.2 + ignite * .1);
    const night = smoothstep((progress - .62) / .33);
    const motionDelta = deltaTime * (1 - smoothstep((progress - .9) / .1));

    particles.forEach(function (particle) {
      particle.previousX = particle.x;
      particle.previousY = particle.y;
      particle.life -= motionDelta;
      if (motionDelta > 0 && (particle.life <= 0 || particle.y < -18 ||
          particle.x < -24 || particle.x > canvasWidth + 24)) {
        Object.assign(particle, createParticle(false));
      }

      const dx = particle.x - swirlX;
      const dy = particle.y - swirlY;
      const distance = Math.max(Math.hypot(dx, dy), 1);
      if (ignite > 0 && distance < swirlRadius) {
        const force = (1 - distance / swirlRadius) * ignite * 40;
        particle.velocityX += (-dy / distance) * force * motionDelta;
        particle.velocityY += (dx / distance) * force * motionDelta - force * .22 * motionDelta;
      }
      if (pointerActive) {
        const pointerDX = pointerX - particle.x;
        const pointerDY = pointerY - particle.y;
        const pointerDistance = Math.max(Math.hypot(pointerDX, pointerDY), 1);
        if (pointerDistance < 150) {
          const reaction = (1 - pointerDistance / 150) * (.18 + ignite * .45);
          particle.velocityX += -pointerDY / pointerDistance * reaction * 28 * motionDelta;
          particle.velocityY += pointerDX / pointerDistance * reaction * 28 * motionDelta;
        }
      }

      particle.velocityX += particle.drift * motionDelta;
      particle.velocityY -= (1.6 + ignite * 3.2) * motionDelta;
      particle.velocityX *= .994;
      particle.velocityY *= .994;
      particle.x += particle.velocityX * motionDelta;
      particle.y += particle.velocityY * motionDelta;

      const age = particle.life / particle.maxLife;
      const alpha = clamp(Math.min(age * 2.4, 1) * (.12 + ignite * .7), 0, .84);
      const cold = night > .45 && particle.kind > .43;
      const color = cold ? "190,218,255" : particle.kind > .78 ? "255,226,150" : "255,126,56";
      context.globalAlpha = alpha;
      context.fillStyle = "rgba(" + color + "," + alpha + ")";
      if (particle.kind < .72 && ignite > .16) {
        context.strokeStyle = "rgba(" + color + "," + alpha + ")";
        context.lineWidth = Math.max(.7, particle.size * .72);
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(
          particle.x - particle.velocityX * .16,
          particle.y - particle.velocityY * .16
        );
        context.stroke();
      }
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * (cold ? .72 : 1), 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  }

  function renderFrame(timestamp) {
    animationFrame = 0;
    const deltaTime = lastFrameTime
      ? clamp((timestamp - lastFrameTime) / 1000, 0, .034)
      : 1 / 60;
    lastFrameTime = timestamp;

    if (reducedMotion) {
      progress = targetProgress;
    } else {
      const remaining = targetProgress - progress;
      progress += remaining * .26;
      if (Math.abs(remaining) < .0005) progress = targetProgress;
    }

    setProgressStyles();
    drawParticles(deltaTime);
    if (!reducedMotion && !(progress >= .999 && targetProgress >= .999)) requestRender();
  }

  function onScroll() {
    inputMode = "scroll";
    targetProgress = desiredFromScroll();
    requestRender();
  }

  function onPointerMove(event) {
    if (event.pointerType === "touch" && inputMode === "scroll") return;
    inputMode = "pointer";
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerActive = true;
    targetProgress = clamp(event.clientY / Math.max(window.innerHeight, 1), 0, 1);
    requestRender();
  }

  function onPointerDown(event) {
    if (event.pointerType !== "touch") return;
    inputMode = "pointer";
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerActive = true;
    targetProgress = clamp(event.clientY / Math.max(window.innerHeight, 1), 0, 1);
    requestRender();
  }

  function resetScene() {
    targetProgress = 0;
    progress = 0;
    lastFrameTime = 0;
    pointerActive = false;
    inputMode = "scroll";
    setProgressStyles();
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    requestRender();
  }

  function onVisibilityChange() {
    if (document.visibilityState === "hidden") {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrameTime = 0;
      return;
    }
    requestRender();
  }

  setFinalTitle();
  images.forEach(bindImage);
  resizeCanvas();
  targetProgress = desiredFromScroll();
  progress = targetProgress;
  setProgressStyles();

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("resize", function () {
    resizeCanvas();
    if (inputMode === "scroll") targetProgress = desiredFromScroll();
  }, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
  restartButton.addEventListener("click", resetScene);
  requestRender();
}());
