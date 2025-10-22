// Connect to the WebSocket server
const wsAddress = `ws://${window.location.hostname}:81/`;
const socket = new WebSocket(wsAddress);
let isStreaming = false;

// DOM Elements
const streamToggle = document.getElementById("streamToggle");
const streamingStatus = document.getElementById("streamingStatus");
const imageElement = document.getElementById("stream");
const flashToggle = document.getElementById("flashToggle");
const fullscreenToggle = document.getElementById("fullscreenToggle");
const streamContainer = document.querySelector(".stream-container");
const darkModeToggle = document.getElementById("darkModeToggle");
const capturePhotoBtn = document.getElementById("capturePhoto");
const viewGalleryBtn = document.getElementById("viewGallery");
const sdCardStatusEl = document.getElementById("sdCardStatus");
const galleryContainer = document.getElementById("gallery");
const imageListContainer = document.getElementById("imageList");

// Dark Mode Toggle Functionality
function initDarkMode() {
  const savedMode = localStorage.getItem("darkMode");

  if (savedMode === "light") {
    document.documentElement.classList.remove("dark-mode");
    document.documentElement.classList.add("light-mode");
  }

  darkModeToggle.addEventListener("click", function () {
    if (document.documentElement.classList.contains("dark-mode")) {
      document.documentElement.classList.remove("dark-mode");
      document.documentElement.classList.add("light-mode");
      localStorage.setItem("darkMode", "light");
    } else {
      document.documentElement.classList.remove("light-mode");
      document.documentElement.classList.add("dark-mode");
      localStorage.setItem("darkMode", "dark");
    }
  });
}

document.addEventListener("DOMContentLoaded", initDarkMode);

// WebSocket event handlers
socket.onopen = function (event) {
  console.log("Connected to WebSocket server");
  document.getElementById("connectionStatus").textContent = "Connected";
  document.getElementById("connectionStatus").classList.remove("disconnected");
  document.getElementById("connectionStatus").classList.add("connected");
};

socket.onclose = function (event) {
  console.log("Disconnected from WebSocket server");
  document.getElementById("connectionStatus").textContent = "Disconnected";
  document.getElementById("connectionStatus").classList.remove("connected");
  document.getElementById("connectionStatus").classList.add("disconnected");

  setTimeout(function () {
    window.location.reload();
  }, 5000);
};

// WebSocket message handler
socket.onmessage = function (event) {
  if (event.data instanceof Blob) {
    const url = URL.createObjectURL(event.data);
    imageElement.src = url;

    const oldUrl = imageElement.dataset.objectUrl;
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
    }
    imageElement.dataset.objectUrl = url;
  } else {
    try {
      const response = JSON.parse(event.data);
      console.log("Received response:", response);

      if (response.command === "flash") {
        if (response.status === "ok") {
          flashToggle.classList.toggle("active", response.value);
          flashToggle.innerHTML = response.value
            ? `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flashlight-icon lucide-flashlight">
              <path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/>
              <line x1="6" x2="18" y1="6" y2="6"/>
              <line x1="12" x2="12" y1="12" y2="12"/>
            </svg>
            Flash ON
          `
            : `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flashlight-off-icon lucide-flashlight-off">
              <path d="M16 16v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4"/>
              <path d="M7 2h11v4c0 2-2 2-2 4v1"/>
              <line x1="11" x2="18" y1="6" y2="6"/>
              <line x1="2" x2="22" y1="2" y2="22"/>
            </svg>
            Flash OFF
          `;
        }
      } else if (response.command === "capture") {
        capturePhotoBtn.disabled = false;
        const captureIcon = `
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            class="lucide lucide-aperture-icon lucide-aperture">
            <circle cx="12" cy="12" r="10" />
            <path d="m14.31 8 5.74 9.94" />
            <path d="M9.69 8h11.48" />
            <path d="m7.38 12 5.74-9.94" />
            <path d="M9.69 16 3.95 6.06" />
            <path d="M14.31 16H2.83" />
            <path d="m16.62 12-5.74 9.94" />
          </svg>
        `;

        if (response.status === "ok") {
          capturePhotoBtn.innerHTML = `${captureIcon} Captured!`;
          capturePhotoBtn.classList.add("success");
          setTimeout(() => {
            capturePhotoBtn.classList.remove("success");
            capturePhotoBtn.innerHTML = `${captureIcon} Capture Photo`;
          }, 3000);

          if (galleryContainer.style.display !== "none") {
            fetchImageList();
          }
        } else {
          capturePhotoBtn.innerHTML = `${captureIcon} Failed!`;
          capturePhotoBtn.classList.add("error");
          setTimeout(() => {
            capturePhotoBtn.classList.remove("error");
            capturePhotoBtn.innerHTML = `${captureIcon} Capture Photo`;
          }, 3000);
        }
      } else if (response.command === "sdstatus") {
        if (response.status === "unknown") {
          sdCardStatusEl.textContent = "Unknown";
          sdCardStatusEl.className = "unknown";
        } else if (response.available) {
          sdCardStatusEl.textContent = "Available";
          sdCardStatusEl.className = "available";
        } else {
          sdCardStatusEl.textContent = "Not Available";
          sdCardStatusEl.className = "unavailable";
        }
      } else if (response.command === "init") {
        isStreaming = response.streaming;
        streamToggle.innerHTML = isStreaming
          ? `
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-pause-icon lucide-circle-pause">
            <circle cx="12" cy="12" r="10"/>
            <line x1="10" x2="10" y1="15" y2="9"/>
            <line x1="14" x2="14" y1="15" y2="9"/>
          </svg>
          Stop Stream
        `
          : `
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polygon points="10 8 16 12 10 16 10 8"></polygon>
          </svg>
          Start Stream
        `;
        streamToggle.classList.toggle("active", isStreaming);
        streamingStatus.textContent = isStreaming ? "Streaming" : "Paused";
        streamingStatus.classList.toggle("active", isStreaming);

        flashToggle.classList.toggle("active", response.flash);
        flashToggle.innerHTML = response.flash
          ? `
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flashlight-icon lucide-flashlight">
            <path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/>
            <line x1="6" x2="18" y1="6" y2="6"/>
            <line x1="12" x2="12" y1="12" y2="12"/>
            </svg>
            Flash ON
          `
          : `
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flashlight-off-icon lucide-flashlight-off">
            <path d="M16 16v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/>
            <line x1="6" x2="18" y1="6" y2="6"/>
            <line x1="12" x2="12" y1="12" y2="12"/>
            <line x1="2" x2="22" y1="2" y2="22"/>
          </svg>
          Flash OFF
        `;

        if (response.sdStatus !== undefined) {
          if (response.sdStatus === "unknown") {
            sdCardStatusEl.textContent = "Unknown";
            sdCardStatusEl.className = "unknown";
          } else if (response.sdStatus === true) {
            sdCardStatusEl.textContent = "Available";
            sdCardStatusEl.className = "available";
          } else {
            sdCardStatusEl.textContent = "Not Available";
            sdCardStatusEl.className = "unavailable";
          }
        }
      }
    } catch (e) {
      console.error("Error parsing WebSocket message:", e);
    }
  }
};

// Stream toggle handler
streamToggle.addEventListener("click", function () {
  isStreaming = !isStreaming;

  streamToggle.innerHTML = isStreaming
    ? `
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-pause-icon lucide-circle-pause">
      <circle cx="12" cy="12" r="10"/>
      <line x1="10" x2="10" y1="15" y2="9"/>
      <line x1="14" x2="14" y1="15" y2="9"/>
    </svg>
    Stop Stream
  `
    : `
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <polygon points="10 8 16 12 10 16 10 8"></polygon>
    </svg>
    Start Stream
  `;

  streamToggle.classList.toggle("active", isStreaming);
  streamingStatus.textContent = isStreaming ? "Streaming" : "Paused";
  streamingStatus.classList.toggle("active", isStreaming);

  const message = {
    command: "stream",
    value: isStreaming,
  };

  socket.send(JSON.stringify(message));
});

// Flash toggle handler
flashToggle.addEventListener("click", function () {
  const isFlashOn = flashToggle.classList.contains("active");

  flashToggle.classList.toggle("active", !isFlashOn);

  if (!isFlashOn) {
    flashToggle.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flashlight-icon lucide-flashlight">
        <path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/>
        <line x1="6" x2="18" y1="6" y2="6"/>
        <line x1="12" x2="12" y1="12" y2="12"/>
      </svg>
      Flash ON
    `;
  } else {
    flashToggle.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flashlight-off-icon lucide-flashlight-off">
        <path d="M16 16v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4"/>
        <path d="M7 2h11v4c0 2-2 2-2 4v1"/>
        <line x1="11" x2="18" y1="6" y2="6"/>
        <line x1="2" x2="22" y1="2" y2="22"/>
      </svg>
      Flash OFF
    `;
  }

  const message = {
    command: "flash",
    value: !isFlashOn,
  };

  socket.send(JSON.stringify(message));
});

// Fullscreen toggle handler
document.addEventListener("DOMContentLoaded", function () {
  const streamContainer = document.querySelector(".stream-container");
  const streamControls = document.querySelector(".stream-controls");
  const fullscreenSidebar = document.createElement("div");
  fullscreenSidebar.className = "fullscreen-sidebar";
  fullscreenSidebar.style.display = "none";
  streamContainer.insertBefore(fullscreenSidebar, streamControls);

  function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
  }

  function setupFullscreenControls() {
    fullscreenSidebar.innerHTML = "";

    const captureControlsSection = document.querySelector(
      ".control-section:first-child"
    );

    if (captureControlsSection) {
      captureControlsSection._originalParent = captureControlsSection.parentNode;
      captureControlsSection._originalNextSibling =
        captureControlsSection.nextSibling;

      captureControlsSection.classList.add("fullscreen-capture-controls");
      fullscreenSidebar.appendChild(captureControlsSection);
    }
  }

  function restoreControls() {
    const captureControlsSection =
      fullscreenSidebar.querySelector(".control-section");

    if (captureControlsSection && captureControlsSection._originalParent) {
      captureControlsSection.classList.remove("fullscreen-capture-controls");
      captureControlsSection._originalParent.insertBefore(
        captureControlsSection,
        captureControlsSection._originalNextSibling
      );
    }
  }

  function enterFullScreen() {
    if (streamContainer.requestFullscreen) {
      streamContainer.requestFullscreen();
    } else if (streamContainer.webkitRequestFullscreen) {
      streamContainer.webkitRequestFullscreen();
    } else if (streamContainer.msRequestFullscreen) {
      streamContainer.msRequestFullscreen();
    }

    if (isMobileDevice() && screen.orientation && screen.orientation.lock) {
      screen.orientation.lock("landscape").catch(function (error) {
        console.log("Could not lock the screen orientation:", error);
      });
    }
  }

  function onFullScreenChange() {
    if (
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement
    ) {
      setupFullscreenControls();
      fullscreenSidebar.style.display = "flex";

      fullscreenToggle.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 14h6v6m10-10h-6V4m0 6V4m0 0H8M4 10V4m0 0h6m10 16h-6v-6m0 6h6m0 0v-6"></path>
        </svg>
        Exit Full Screen
      `;

      streamContainer.classList.add("fullscreen-active");
      streamControls.classList.add("fullscreen-controls");
      streamContainer.style.flexDirection = "row";
    } else {
      fullscreenSidebar.style.display = "none";
      restoreControls();

      fullscreenToggle.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="one" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
        </svg>
        Full Screen
      `;

      streamContainer.classList.remove("fullscreen-active");
      streamControls.classList.remove("fullscreen-controls");
      streamContainer.style.flexDirection = "";

      if (isMobileDevice() && screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
      }
    }
  }

  document.addEventListener("fullscreenchange", onFullScreenChange);
  document.addEventListener("webkitfullscreenchange", onFullScreenChange);
  document.addEventListener("mozfullscreenchange", onFullScreenChange);
  document.addEventListener("MSFullscreenChange", onFullScreenChange);

  fullscreenToggle.addEventListener("click", function () {
    if (
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement
    ) {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
    } else {
      enterFullScreen();
    }
  });
});

// Check SD Card status on load
window.addEventListener("load", function () {
  const message = {
    command: "sdstatus",
  };
  socket.send(JSON.stringify(message));
});

// Capture Photo button handler
capturePhotoBtn.addEventListener("click", function () {
  const captureIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
      class="lucide lucide-aperture-icon lucide-aperture">
      <circle cx="12" cy="12" r="10" />
      <path d="m14.31 8 5.74 9.94" />
      <path d="M9.69 8h11.48" />
      <path d="m7.38 12 5.74-9.94" />
      <path d="M9.69 16 3.95 6.06" />
      <path d="M14.31 16H2.83" />
      <path d="m16.62 12-5.74 9.94" />
    </svg>
  `;

  capturePhotoBtn.innerHTML = `${captureIcon} Capturing...`;
  capturePhotoBtn.disabled = true;

  const message = {
    command: "capture",
  };

  socket.send(JSON.stringify(message));
});

// View Gallery button handler
viewGalleryBtn.addEventListener("click", function () {
  if (galleryContainer.style.display === "none") {
    galleryContainer.style.display = "block";
    viewGalleryBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
        class="lucide lucide-image-icon lucide-image">
        <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
      Hide Gallery
    `;
    fetchImageList();
  } else {
    galleryContainer.style.display = "none";
    viewGalleryBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
        class="lucide lucide-image-icon lucide-image">
        <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
      View Gallery
    `;
  }
});

// Function to fetch image list from server
function fetchImageList() {
  fetch("/api/list")
    .then((response) => response.json())
    .then((data) => {
      imageListContainer.innerHTML = "";

      if (data.files && Array.isArray(data.files)) {
        if (data.files.length === 0) {
          imageListContainer.innerHTML = "<p>No images found</p>";
          return;
        }

        data.files.sort((a, b) => {
          return new Date(b.time) - new Date(a.time);
        });

        data.files.forEach((file) => {
          const imageItem = document.createElement("div");
          imageItem.className = "image-item";

          const link = document.createElement("a");
          link.href = `/capture/${file.name}`;
          link.target = "_blank";

          const img = document.createElement("img");
          img.src = `/capture/${file.name}`;
          img.alt = file.name;
          link.appendChild(img);

          const info = document.createElement("div");
          info.className = "image-info";
          const formattedDate = formatStandardTime(file.time);
          info.innerHTML = `<div>${formattedDate}</div>`;

          const actionContainer = document.createElement("div");
          actionContainer.className = "image-actions";

          const downloadBtn = document.createElement("button");
          downloadBtn.className = "btn download-btn";
          downloadBtn.innerHTML = `
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-download-icon lucide-download">
    <path d="M12 15V3"/>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <path d="m7 10 5 5 5-5"/>
  </svg>
  Download
`;
          downloadBtn.addEventListener("click", () => {
            const a = document.createElement("a");
            a.href = `/capture/${file.name}`;
            a.download = file.name;
            a.click();
          });
          actionContainer.appendChild(downloadBtn);

          const deleteBtn = document.createElement("button");
          deleteBtn.className = "btn delete-btn";
          deleteBtn.innerHTML = `
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-trash2-icon lucide-trash-2">
    <path d="M10 11v6"/>
    <path d="M14 11v6"/>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
    <path d="M3 6h18"/>
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
  </svg>
  Delete
`;
          deleteBtn.addEventListener("click", () => {
            if (confirm(`Delete ${file.name}?`)) {
              fetch("/api/delete", {
                method: "POST",
                headers: {
                  "Content-Type": "application/x-www-form-urlencoded",
                },
                body: `filename=/capture/${encodeURIComponent(file.name)}`,
              })
                .then((res) => res.json())
                .then((result) => {
                  if (result.status === "ok") {
                    imageItem.remove();
                  } else {
                    alert("Delete failed: " + result.message);
                  }
                })
                .catch((err) => {
                  console.error("Delete error:", err);
                  alert("Delete failed.");
                });
            }
          });
          actionContainer.appendChild(deleteBtn);

          imageItem.appendChild(link);
          imageItem.appendChild(info);
          imageItem.appendChild(actionContainer);
          imageListContainer.appendChild(imageItem);
        });
      } else {
        imageListContainer.innerHTML =
          "<p>Error loading images. SD Card may not be available.</p>";
      }
    })
    .catch((error) => {
      console.error("Error fetching image list:", error);
      imageListContainer.innerHTML = "<p>Error loading images</p>";
    });
}

// Format file size to human-readable format
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  else return (bytes / 1048576).toFixed(1) + " MB";
}

function formatStandardTime(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

// Initial update of UI based on default state
streamToggle.innerHTML = isStreaming
  ? `
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-pause-icon lucide-circle-pause">
    <circle cx="12" cy="12" r="10"/>
    <line x1="10" x2="10" y1="15" y2="9"/>
    <line x1="14" x2="14" y1="15" y2="9"/>
  </svg>
  Stop Stream
`
  : `
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"></circle>
    <polygon points="10 8 16 12 10 16 10 8"></polygon>
  </svg>
  Start Stream
`;
streamingStatus.textContent = isStreaming ? "Streaming" : "Paused";

flashToggle.innerHTML = `
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flashlight-off-icon lucide-flashlight-off">
    <path d="M16 16v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4"/>
    <path d="M7 2h11v4c0 2-2 2-2 4v1"/>
    <line x1="11" x2="18" y1="6" y2="6"/>
    <line x1="2" x2="22" y1="2" y2="22"/>
  </svg>
  Flash OFF
`;