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
  const images = Array.from(document.querySelectorAll("img[data-asset-file]"));
  const dustMotes = Array.from(document.querySelectorAll(".dust-field i"));
  const generatedText = "Generating Zulu warrior... adding Shaka-era attire... placing in savannah...";
  const assetDirectory = new URL("./assets/", document.baseURI);

  let initialized = false;
  let progress = 0;
  let lastPointerX = null;
  let lastPointerY = null;
  let dustResetTimer = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function expectedAssetUrl(fileName) {
    return new URL(fileName, assetDirectory).href;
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

    const expectedUrl = expectedAssetUrl(fileName);
    const requestedUrl = image.currentSrc || image.src;
    if (requestedUrl !== expectedUrl) {
      heading.textContent = "Asset path error: " + fileName;
      placeholder.querySelector("span").textContent =
        "Expected ./assets/" + fileName + "; check the image src path.";
      return;
    }

    heading.textContent = "Image missing or unreadable: " + fileName;
    placeholder.querySelector("span").textContent = "Check that ./assets/" + fileName + " exists and is a valid image.";
  }

  function bindImage(image) {
    image.addEventListener("load", function () {
      updateImageStatus(image, true);
    });
    image.addEventListener("error", function () {
      updateImageStatus(image, false);
    });

    const expectedUrl = expectedAssetUrl(image.dataset.assetFile);
    if (image.src !== expectedUrl) {
      updateImageStatus(image, false);
      return;
    }
    if (image.complete) {
      updateImageStatus(image, image.naturalWidth > 0);
    } else {
      image.closest(".visual-asset").querySelector(".asset-placeholder strong").textContent =
        "Loading image: " + image.dataset.assetFile;
    }
  }

  function updateDust(deltaX, deltaY) {
    const movement = Math.hypot(deltaX, deltaY);
    const intensity = clamp(movement / Math.max(window.innerHeight * 0.16, 1), 0, 1);
    scene.style.setProperty("--dust-opacity", (0.18 + intensity * 0.62).toFixed(2));

    dustMotes.forEach(function (mote, index) {
      const depth = 0.35 + ((index % 5) + 1) * 0.13;
      const shiftX = clamp(-deltaX * depth * 0.1, -24, 24);
      const shiftY = clamp(-deltaY * depth * 0.1, -28, 28);
      mote.style.setProperty("--shift-x", shiftX.toFixed(1) + "px");
      mote.style.setProperty("--shift-y", shiftY.toFixed(1) + "px");
    });

    window.clearTimeout(dustResetTimer);
    dustResetTimer = window.setTimeout(function () {
      scene.style.setProperty("--dust-opacity", "0.2");
      dustMotes.forEach(function (mote) {
        mote.style.setProperty("--shift-x", "0px");
        mote.style.setProperty("--shift-y", "0px");
      });
    }, 180);
  }

  function currentView() {
    if (progress >= 0.9) {
      return "back";
    }
    if (progress >= 0.8) {
      return "side";
    }
    return "front";
  }

  function updateProgressBar() {
    const percentage = Math.round(progress * 100);
    const characterReveal = clamp(progress / 0.4, 0, 1);
    const frontToSide = clamp((progress - 0.7) / 0.1, 0, 1);
    const sideToBack = clamp((progress - 0.8) / 0.1, 0, 1);

    scene.style.setProperty("--progress", progress.toFixed(4));
    scene.style.setProperty("--night-opacity", (0.5 + progress * 0.5).toFixed(3));
    scene.style.setProperty("--character-reveal", characterReveal.toFixed(3));
    scene.style.setProperty("--float-y", (-82 * characterReveal).toFixed(1) + "px");
    scene.style.setProperty("--aura-opacity", clamp((progress - 0.4) / 0.3, 0, 1).toFixed(3));
    scene.style.setProperty("--moon-opacity", (0.2 + progress * 0.8).toFixed(3));
    scene.style.setProperty("--horizon-opacity", (0.38 + progress * 0.5).toFixed(3));
    scene.style.setProperty("--background-orbit", (-11 * clamp((progress - 0.7) / 0.3, 0, 1)).toFixed(2) + "deg");
    scene.style.setProperty("--copy-opacity", (1 - characterReveal).toFixed(3));
    scene.style.setProperty("--front-opacity", (1 - frontToSide).toFixed(3));
    scene.style.setProperty("--side-opacity", (frontToSide * (1 - sideToBack)).toFixed(3));
    scene.style.setProperty("--back-opacity", sideToBack.toFixed(3));
    scenePercent.textContent = String(percentage).padStart(2, "0") + "%";
    timeline.setAttribute("aria-valuenow", String(percentage));
    viewLabel.textContent = currentView().toUpperCase() + " VIEW";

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
    const deltaX = lastPointerX === null ? 0 : event.clientX - lastPointerX;
    const deltaY = lastPointerY === null ? 0 : event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    updateDust(deltaX, deltaY);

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
    lastPointerX = null;
    lastPointerY = null;
    window.clearTimeout(dustResetTimer);
    promptInstruction.hidden = false;
    motionHint.textContent = "Place your pointer near the top edge, then travel down";
    dustMotes.forEach(function (mote) {
      mote.style.setProperty("--shift-x", "0px");
      mote.style.setProperty("--shift-y", "0px");
    });
    scene.style.setProperty("--dust-opacity", "0.2");
    updateProgressBar();
  }

  images.forEach(bindImage);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  restartButton.addEventListener("click", resetScene);
  updateProgressBar();
}());
