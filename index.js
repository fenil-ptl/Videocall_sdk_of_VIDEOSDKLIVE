// Getting Elements from DOM
const joinButton = document.getElementById("joinBtn");
const leaveButton = document.getElementById("leaveBtn");
const toggleMicButton = document.getElementById("toggleMicBtn");
const toggleWebCamButton = document.getElementById("toggleWebCamBtn");
const createButton = document.getElementById("createMeetingBtn");
const videoContainer = document.getElementById("videoContainer");
const textDiv = document.getElementById("textDiv");

// Declare Variables
let meeting = null;
let meetingId = "";
let isMicOn = false;
let isWebCamOn = false;

// Initialize meeting
function initializeMeeting() {
  // Add validation before initializing
  if (!meetingId || meetingId.trim() === "") {
    console.error("Meeting ID is empty");
    alert("Meeting ID is required. Please create a new meeting or enter a valid meeting ID.");
    // Reset UI
    document.getElementById("grid-screen").style.display = "none";
    document.getElementById("join-screen").style.display = "block";
    textDiv.textContent = "";
    return;
  }

  try {
    window.VideoSDK.config(TOKEN);

    meeting = window.VideoSDK.initMeeting({
      meetingId: meetingId, // required
      name: "Thomas Edison", // required
      micEnabled: true, // optional, default: true
      webcamEnabled: true, // optional, default: true
    });

    meeting.join();

    // Creating local participant
    createLocalParticipant();

    // Setting local participant stream
    meeting.localParticipant.on("stream-enabled", (stream) => {
      setTrack(stream, null, meeting.localParticipant, true);
    });

    // meeting joined event
    meeting.on("meeting-joined", () => {
      textDiv.style.display = "none";
      document.getElementById("grid-screen").style.display = "block";
      document.getElementById("meetingIdHeading").textContent = `Meeting Id: ${meetingId}`;
    });

    // meeting left event
    meeting.on("meeting-left", () => {
      videoContainer.innerHTML = "";
    });

    // participant joined
    meeting.on("participant-joined", (participant) => {
      let videoElement = createVideoElement(participant.id, participant.displayName);
      let audioElement = createAudioElement(participant.id);
      
      // stream-enabled
      participant.on("stream-enabled", (stream) => {
        setTrack(stream, audioElement, participant, false);
      });
      
      videoContainer.appendChild(videoElement);
      videoContainer.appendChild(audioElement);
    });

    // participants left
    meeting.on("participant-left", (participant) => {
      let vElement = document.getElementById(`f-${participant.id}`);
      if (vElement) vElement.remove();

      let aElement = document.getElementById(`a-${participant.id}`);
      if (aElement) aElement.remove();
    });

  } catch (error) {
    console.error("Error initializing meeting:", error);
    alert("Failed to initialize meeting: " + error.message);
    // Reset UI
    document.getElementById("grid-screen").style.display = "none";
    document.getElementById("join-screen").style.display = "block";
    textDiv.textContent = "";
  }
}

// creating video element
function createVideoElement(pId, name) {
  let videoFrame = document.createElement("div");
  videoFrame.setAttribute("id", `f-${pId}`);

  //create video
  let videoElement = document.createElement("video");
  videoElement.classList.add("video-frame");
  videoElement.setAttribute("id", `v-${pId}`);
  videoElement.setAttribute("playsinline", true);
  videoElement.setAttribute("width", "300");
  videoFrame.appendChild(videoElement);

  let displayName = document.createElement("div");
  displayName.innerHTML = `Name : ${name}`;

  videoFrame.appendChild(displayName);
  return videoFrame;
}

// creating audio element
function createAudioElement(pId) {
  let audioElement = document.createElement("audio");
  audioElement.setAttribute("autoplay", "false");
  audioElement.setAttribute("playsinline", "true");
  audioElement.setAttribute("controls", "false");
  audioElement.setAttribute("id", `a-${pId}`);
  audioElement.style.display = "none";
  return audioElement;
}

// creating local participant
function createLocalParticipant() {
  let localParticipant = createVideoElement(
    meeting.localParticipant.id,
    meeting.localParticipant.displayName
  );
  videoContainer.appendChild(localParticipant);
}

// setting media track
function setTrack(stream, audioElement, participant, isLocal) {
  if (stream.kind == "video") {
    isWebCamOn = true;
    const mediaStream = new MediaStream();
    mediaStream.addTrack(stream.track);
    let videoElm = document.getElementById(`v-${participant.id}`);
    if (videoElm) {
      videoElm.srcObject = mediaStream;
      videoElm
        .play()
        .catch((error) => console.error("videoElem.current.play() failed", error));
    }
  }
  if (stream.kind == "audio") {
    if (isLocal) {
      isMicOn = true;
    } else {
      const mediaStream = new MediaStream();
      mediaStream.addTrack(stream.track);
      if (audioElement) {
        audioElement.srcObject = mediaStream;
        audioElement
          .play()
          .catch((error) => console.error("audioElem.play() failed", error));
      }
    }
  }
}

// Join Meeting Button Event Listener
joinButton.addEventListener("click", async () => {
  const roomId = document.getElementById("meetingIdTxt").value.trim();
  
  // Validate input
  if (!roomId) {
    alert("Please enter a meeting ID");
    return;
  }

  document.getElementById("join-screen").style.display = "none";
  textDiv.textContent = "Joining the meeting...";

  meetingId = roomId;
  initializeMeeting();
});

// Create Meeting Button Event Listener - FIXED VERSION
createButton.addEventListener("click", async () => {
  try {
    document.getElementById("join-screen").style.display = "none";
    textDiv.textContent = "Please wait, we are creating the meeting...";

    console.log("Creating new meeting...");
    console.log("TOKEN:", TOKEN ? "Token exists" : "Token missing");

    // API call to create meeting
    const url = `https://api.videosdk.live/v2/rooms`;
    const options = {
      method: "POST",
      headers: { 
        "Authorization": TOKEN, 
        "Content-Type": "application/json" 
      },
    };

    console.log("Making API request to:", url);
    
    const response = await fetch(url, options);
    
    console.log("Response status:", response.status);
    
    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log("API Response:", data);

    if (!data.roomId) {
      throw new Error("API response doesn't contain roomId");
    }

    meetingId = data.roomId;
    console.log("Meeting ID set to:", meetingId);

    textDiv.textContent = "Meeting created! Joining...";
    initializeMeeting();

  } catch (error) {
    console.error("Error creating meeting:", error);
    
    // More specific error messages
    let errorMessage = "Failed to create meeting. ";
    if (error.message.includes("401")) {
      errorMessage += "Invalid token. Please check your VideoSDK token.";
    } else if (error.message.includes("network")) {
      errorMessage += "Network error. Please check your internet connection.";
    } else {
      errorMessage += error.message;
    }
    
    alert(errorMessage);
    
    // Reset UI
    document.getElementById("join-screen").style.display = "block";
    textDiv.textContent = "";
  }
});

// leave Meeting Button Event Listener
leaveButton.addEventListener("click", async () => {
  meeting?.leave();
  document.getElementById("grid-screen").style.display = "none";
  document.getElementById("join-screen").style.display = "block";
  textDiv.textContent = "";
});

// Toggle Mic Button Event Listener
toggleMicButton.addEventListener("click", async () => {
  if (isMicOn) {
    meeting?.muteMic();
  } else {
    meeting?.unmuteMic();
  }
  isMicOn = !isMicOn;
});

// Toggle Web Cam Button Event Listener
toggleWebCamButton.addEventListener("click", async () => {
  if (isWebCamOn) {
    meeting?.disableWebcam();
    let vElement = document.getElementById(`f-${meeting.localParticipant.id}`);
    if (vElement) vElement.style.display = "none";
  } else {
    meeting?.enableWebcam();
    let vElement = document.getElementById(`f-${meeting.localParticipant.id}`);
    if (vElement) vElement.style.display = "inline";
  }
  isWebCamOn = !isWebCamOn;
});