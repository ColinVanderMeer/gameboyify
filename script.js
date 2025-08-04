const imageLoader = document.getElementById('imageLoader');
const resultCanvas = document.getElementById('resultCanvas');
const downloadLink = document.getElementById('downloadLink');
const statusDiv = document.getElementById('status');
const resultCtx = resultCanvas.getContext('2d');

// Game Boy screen dimensions
const GB_WIDTH = 160;
const GB_HEIGHT = 144;
const SCALE_FACTOR = 8;

// Define the color mapping
const colorMap = {
    0:   [15, 56, 16, 255],   // #000000 -> #0f3810
    85:  [48, 98, 50, 255],   // #555555 -> #306232
    170: [119, 162, 24, 255], // #aaaaaa -> #77a218
    255: [154, 189, 23, 255]  // #ffffff -> #9abd17
};

// --- NEW: Pre-load the overlay image ---
const overlayImage = new Image();

overlayImage.onload = () => {
    console.log('Overlay.png loaded successfully.');
    // Enable the file input now that we're ready
    imageLoader.disabled = false;
    statusDiv.textContent = 'Ready. Please select an image.';
};

overlayImage.onerror = () => {
    console.error('Failed to load overlay.png');
    statusDiv.style.color = 'red';
    statusDiv.textContent = 'Error: Could not load overlay.png. Make sure it exists in the root directory.';
};

// Start loading the overlay image
overlayImage.src = 'overlay.png';
// --- END NEW ---


imageLoader.addEventListener('change', handleImage, false);

function handleImage(e) {
    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            processImage(img);
        }
        img.src = event.target.result;
    }
    const file = e.target.files[0];
    if (file) {
        reader.readAsDataURL(file);
        statusDiv.textContent = 'Loading image...';
    }
}

function processImage(img) {
    // 1. Validate input image dimensions
    if (img.width !== 128 || img.height !== 112) {
        statusDiv.style.color = 'red';
        statusDiv.textContent = `Error: Image must be 128x112 pixels. Your image is ${img.width}x${img.height}.`;
        return;
    }
    statusDiv.style.color = 'inherit';
    statusDiv.textContent = 'Processing... Step 1: Recoloring...';

    // Create an in-memory canvas for the initial recoloring
    const recolorCanvas = document.createElement('canvas');
    recolorCanvas.width = 128;
    recolorCanvas.height = 112;
    const recolorCtx = recolorCanvas.getContext('2d');

    // Draw the source image to the in-memory canvas
    recolorCtx.drawImage(img, 0, 0);

    const imageData = recolorCtx.getImageData(0, 0, 128, 112);
    const data = imageData.data;

    // 2. Convert colors to Game Boy green
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const newColor = colorMap[r];
        
        if (newColor) {
            data[i] = newColor[0];     // R
            data[i + 1] = newColor[1]; // G
            data[i + 2] = newColor[2]; // B
        } else {
            data[i] = colorMap[0][0];
            data[i + 1] = colorMap[0][1];
            data[i + 2] = colorMap[0][2];
        }
    }
    recolorCtx.putImageData(imageData, 0, 0);

    statusDiv.textContent = 'Processing... Step 2: Overlaying...';

    // 3. Overlay on a Game Boy screen-sized canvas
    const gbCanvas = document.createElement('canvas');
    gbCanvas.width = GB_WIDTH;
    gbCanvas.height = GB_HEIGHT;
    const gbCtx = gbCanvas.getContext('2d');

    // --- MODIFIED: Draw the pre-loaded overlay image instead of a solid color ---
    gbCtx.drawImage(overlayImage, 0, 0, GB_WIDTH, GB_HEIGHT);
    // --- END MODIFIED ---

    // Draw the recolored 128x112 image on top of the overlay at offset (16, 16)
    gbCtx.drawImage(recolorCanvas, 16, 16);

    statusDiv.textContent = 'Processing... Step 3: Scaling...';

    // 4. Scale up the final image
    resultCanvas.width = GB_WIDTH * SCALE_FACTOR;
    resultCanvas.height = GB_HEIGHT * SCALE_FACTOR;
    
    resultCtx.imageSmoothingEnabled = false;
    resultCtx.drawImage(gbCanvas, 0, 0, resultCanvas.width, resultCanvas.height);
    
    statusDiv.textContent = 'Done!';

    // 5. Prepare the download link
    downloadLink.href = resultCanvas.toDataURL('image/png');
    downloadLink.download = 'gameboy-image.png';
    downloadLink.style.display = 'inline-block';
}