"use strict";

// store sprite animation frames
const fl1nkAnimationData = {fl1nk_frames: []};

// set size of each frame in sprite sheet
const frameWidth = 362;
const frameHeight = 724;
const frameCount = 6;

// get canvas elements and create image object
const canvases = document.querySelectorAll("#fl1nk-mascot, #profile-mascot");
const spriteSheet = new Image();

// setting starting frame and animation speed
let currentFrame = 0;
let lastFrameTime = 0;
const frameDelay = 120;


// Loop over to get position and size of all frames
for (let column = 0; column < frameCount; column++) {
  fl1nkAnimationData.fl1nk_frames.push({
    position: {
      x: column * frameWidth,
      y: 0,
      width: frameWidth,
      height: frameHeight
    }
  });
}

// function to animate the character fl1nk
function animate(timestamp) {
  if (timestamp - lastFrameTime >= frameDelay) {
    const frame = fl1nkAnimationData.fl1nk_frames[currentFrame].position;

    // display the animation on both canvases
    for (const canvas of canvases) {
      const context = canvas.getContext("2d");

      // clear previous frames and draw the new frames
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        spriteSheet,
        frame.x, frame.y, frame.width, frame.height,
        0, 0, canvas.width, canvas.height
      );
    }
    
    // update the frames and frame time
    currentFrame = (currentFrame + 1) % frameCount;
    lastFrameTime = timestamp;
  }

  // continue the animation
  requestAnimationFrame(animate);
}

// load the sprite sheet and start animation
spriteSheet.onload = () => requestAnimationFrame(animate);
spriteSheet.src = "images/fl1nk_sprite_sheet.png";