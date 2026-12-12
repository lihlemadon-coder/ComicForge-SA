(function () {
  "use strict";

  const scene = document.getElementById("cinematicScene");
  const promptInstruction = document.getElementById("promptInstruction");
  const typingOutput = document.getElementById("typingOutput");
  const phaseLabel = document.getElementById("phaseLabel");
  const promptStatus = document.getElementById("promptStatus");
  const motionHint = document.getElementById("motionHint");
  const scenePercent = document.getElementById("scenePercent");
  const viewLabel = document.getElementById("viewLabel");
  const timeline = document.querySelector(".timeline");
  const restartButton = document.getElementById("restartButton");
  const frames = [
    document.getElementById("warriorFrameA"),
    document.getElementById("warriorFrameB")
  ];
  const generatedText = "Generating Zulu warrior... adding Shaka-era attire... placing in savannah...";
  const imageFiles = {
    front: "warrior_front.png",
    side: "warrior_side.png",
    back: "warrior_back.png"
  };
  const imageDescriptions = {
    front: "Zulu warrior, front view, standing barefoot with a spear in imaginative Shaka-era attire",
    side: "Zulu warrior, side profile, standing barefoot with a spear against the night savannah",
    back: "Zulu warrior, back view, looking out over a moonlit savannah"
  };

  let initialized = false;
  let progress = 0;
  let activeFrame = 0;
  let currentAngle = "front";
  const outgoingTimers = [null, null];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function updateImageStatus(image, loaded) {
    const visualAsset = image.closest(".visual-asset");
    const placeholder = visualAsset.querySelector(".asset-placeholder");
    const heading = placeholder.querySelector("strong");
    const fileName = image.dataset.assetFile;

    visualAsset.classList.toggle("has-image", loaded);
    if (loaded) {
      return;
    }

    heading.textContent = fileName ? "Missing image: " + fileName : "Camera view will appear here";
    placeholder.querySelector("span").textContent = fileName
      ? "Drop this file into story-architect/assets/"
      : "Side and back views are used during the orbit.";
  }

  function bindImage(image) {
    image.addEventListener("load", function () {
      updateImageStatus(image, true);
    });
    image.addEventListener("error", function () {
      updateImageStatus(image, false);
    });

    if (image.getAttribute("src")) {
      if (image.complete) {
        updateImageStatus(image, image.naturalWidth > 0);
      } else {
        const heading = image.closest(".visual-asset").querySelector(".asset-placeholder strong");
        heading.textContent = "Loading image: " + image.dataset.assetFile;
      }
    }
  }

  function changeFrameImage(frame, angle) {
    const image = frame.querySelector("img");
    const fileName = imageFiles[angle];
    const imagePath = "assets/" + fileName;

    if (image.dataset.assetFile === fileName && image.getAttribute("src") === imagePath) {
      return;
    }

    image.dataset.assetFile = fileName;
    image.alt = imageDescriptions[angle];
    frame.classList.remove("has-image");
    frame.querySelector(".asset-placeholder strong").textContent = "Loading image: " + fileName;
    frame.querySelector(".asset-placeholder span").textContent = "Drop this file into story-architect/assets/";
    image.src = imagePath;
  }

  function showAngle(angle) {
    if (angle === currentAngle) {
      return;
    }

    const nextFrame = 1 - activeFrame;
    const oldFrame = activeFrame;
    const incoming = frames[nextFrame];
    const outgoing = frames[oldFrame];

    changeFrameImage(incoming, angle);
    window.clearTimeout(outgoingTimers[oldFrame]);
    window.clearTimeout(outgoingTimers[nextFrame]);
    outgoing.classList.remove("is-active");
    outgoing.classList.add("is-outgoing");
    incoming.classList.remove("is-outgoing");
    incoming.classList.add("is-active");

    outgoingTimers[oldFrame] = window.setTimeout(function () {
      if (!outgoing.classList.contains("is-active")) {
        outgoing.classList.remove("is-outgoing");
      }
    }, 700);

    activeFrame = nextFrame;
    currentAngle = angle;
  }

  function getAngle(value) {
    if (value >= 0.9) {
      return "back";
    }
    if (value >= 0.8) {
      return "side";
    }
    return "front";
  }

  function updateProgressBar() {
    const percentage = Math.round(progress * 100);
    scene.style.setProperty("--progress", progress.toFixed(4));
    scene.style.setProperty("--night-opacity", (0.5 + progress * 0.5).toFixed(3));
    scene.style.setProperty("--character-reveal", clamp(progress / 0.4, 0, 1).toFixed(3));
    scene.style.setProperty("--float-y", (-82 * clamp(progress / 0.4, 0, 1)).toFixed(1) + "px");
    scene.style.setProperty("--aura-opacity", clamp((progress - 0.4) / 0.3, 0, 1).toFixed(3));
    scene.style.setProperty("--moon-opacity", (0.2 + progress * 0.8).toFixed(3));
    scene.style.setProperty("--horizon-opacity", (0.38 + progress * 0.5).toFixed(3));
    scene.style.setProperty("--background-orbit", (-11 * clamp((progress - 0.7) / 0.3, 0, 1)).toFixed(2) + "deg");
    scenePercent.textContent = String(percentage).padStart(2, "0") + "%";
    timeline.setAttribute("aria-valuenow", String(percentage));

    const angle = getAngle(progress);
    showAngle(angle);
    viewLabel.textContent = angle.toUpperCase() + " VIEW";

    if (!initialized) {
      scene.dataset.state = "waiting";
      phaseLabel.textContent = "AWAITING INITIALIZATION";
      promptStatus.textContent = "SYSTEM STANDBY";
      typingOutput.textContent = "";
      return;
    }

    if (progress < 0.006) {
      typingOutput.textContent = "Cursor linked; move down to compose the scene.";
    } else {
      const typedCount = Math.round(clamp(progress / 0.4, 0, 1) * generatedText.length);
      typingOutput.textContent = generatedText.slice(0, typedCount);
    }

    if (progress < 0.4) {
      scene.dataset.state = "composing";
      phaseLabel.textContent = "COMPOSING THE SCENE";
      promptStatus.textContent = "GENERATION IN PROGRESS";
    } else if (progress < 0.7) {
      scene.dataset.state = "ascending";
      phaseLabel.textContent = "EMBER AURA FORMING";
      promptStatus.textContent = "ATMOSPHERE ACTIVE";
    } else if (progress < 0.8) {
      scene.dataset.state = "orbit-front";
      phaseLabel.textContent = "CAMERA ORBIT · FRONT";
      promptStatus.textContent = "ORBIT 01 / 03";
    } else if (progress < 0.9) {
      scene.dataset.state = "orbit-side";
      phaseLabel.textContent = "CAMERA ORBIT · SIDE";
      promptStatus.textContent = "ORBIT 02 / 03";
    } else {
      scene.dataset.state = "complete";
      phaseLabel.textContent = "MOONLIT REAR VIEW";
      promptStatus.textContent = "SCENE COMPLETE";
    }

    motionHint.textContent = progress >= 0.9
      ? "Scene complete · reset to experience it again"
      : "Keep moving down to reveal the next moment";
  }

  function onPointerMove(event) {
    const nextProgress = clamp(event.clientY / Math.max(window.innerHeight, 1), 0, 1);

    if (!initialized) {
      if (nextProgress > 0.08) {
        return;
      }
      initialized = true;
      promptInstruction.hidden = true;
      motionHint.textContent = "Move down to begin generating the scene";
    }

    progress = nextProgress;
    updateProgressBar();
  }

  function resetScene() {
    initialized = false;
    progress = 0;
    promptInstruction.hidden = false;
    motionHint.textContent = "Place your pointer near the top edge, then travel down";
    frames[0].classList.add("is-active");
    frames[0].classList.remove("is-outgoing");
    frames[1].classList.remove("is-active", "is-outgoing");
    window.clearTimeout(outgoingTimers[0]);
    window.clearTimeout(outgoingTimers[1]);
    activeFrame = 0;
    currentAngle = "front";
    changeFrameImage(frames[0], "front");
    updateProgressBar();
  }

  document.querySelectorAll("img[data-asset-file]").forEach(bindImage);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  restartButton.addEventListener("click", resetScene);
  updateProgressBar();
}());
