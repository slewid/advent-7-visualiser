const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const canvas = document.getElementById("canvas"); // the tag we draw our visualiser to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

let audioCtx; // lets us interact with the browser's audio
let analyser; // the audio analyser!
let source;
let frequencyData; // frequency data
let waveformData;
let animationId;

function initialiseAudio() {
    if (!audioCtx) { // make sure everything is only initialised once
        audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 16384;
        analyser.smoothingTimeConstant = 0.75;

        frequencyData = new Uint8Array(analyser.frequencyBinCount);
        waveformData = new Uint8Array(analyser.fftSize);
        source = audioCtx.createMediaElementSource(audio);

        source.connect(analyser); // connect analyser to the audio 
        analyser.connect(audioCtx.destination); // send to your speakers           

    }
}

file.addEventListener("change", () => {
    if (!file.files.length) return;

    const newURL = URL.createObjectURL(file.files[0]);

    audio.pause();

    const oldURL = audio.dataset.objectURL;
    if (oldURL) URL.revokeObjectURL(oldURL);
    
    audio.dataset.objectURL = newURL;
    audio.src = newURL;
    audio.load();
});

audio.addEventListener("play", async () => {
    initialiseAudio();

    await audioCtx.resume();

    if (!animationId) draw();
});

audio.addEventListener("pause", stopDrawing);
audio.addEventListener("ended", stopDrawing);

function stopDrawing() {
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function draw() { // define a function called 'draw'
    animationId = requestAnimationFrame(draw);
    analyser.getByteFrequencyData(frequencyData);

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height); // clear any other rectangles

    const barCount = 128;
    const barWidth = width / barCount; // define a bar width

    const minFrequency = 20;
    const maxFrequency = 20000;

    const sampleRate = audioCtx.sampleRate;
    const nyquist = sampleRate / 2;

    for (let i = 0; i < barCount; i++) { // loop through all frequencies in our data
        const startFreq = minFrequency * Math.pow(maxFrequency / minFrequency, i / barCount);
        const endFreq = minFrequency * Math.pow(maxFrequency / minFrequency, (i + 1) / barCount);

        const startIndex = Math.floor(startFreq / nyquist * frequencyData.length);
        const endIndex = Math.max(startIndex + 1, Math.floor(endFreq / nyquist * frequencyData.length));

        let sum = 0;
        let count = 0

        for (let j = startIndex; j < Math.min(endIndex, frequencyData.length); j++) {
            sum += frequencyData[j];
            count++
        }

        const value = count > 0 ? sum / count : 0;
        const barHeight = (value / 255) * height;

        const hue = (i / barCount) * 300 + 220;
        ctx.fillStyle = `hsl(${hue}, 85%, 60%)`;

        ctx.fillRect(
            i * barWidth,
            height / 2 - (barHeight/2),
            barWidth - 1,
            barHeight
        );
    }
}

const box = document.querySelector('.box');
let isDragging = false;
let offsetX, offsetY;
let fadeTimer;

box.addEventListener('mousedown', (e) => {
    // Don't start dragging if clicking the file button or audio controls
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'AUDIO') return;

    isDragging = true;
    const rect = box.getBoundingClientRect();
    
    // Remove initial centering transform so pixel coordinates work cleanly
    box.style.transform = 'none';
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;

    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
});

document.addEventListener('mousemove', (e) => {
    resetFadeTimer(); // Keep box visible whenever mouse moves

    if (!isDragging) return;
    box.style.left = `${e.clientX - offsetX}px`;
    box.style.top = `${e.clientY - offsetY}px`;
});

document.addEventListener('mouseup', () => {
    isDragging = false;
});

function resetFadeTimer() {
    box.classList.remove('faded');
    clearTimeout(fadeTimer);
    
    fadeTimer = setTimeout(() => {
        if (!isDragging) {
            box.classList.add('faded');
        }
    }, 1500); 
}

// Start the timer when the page loads
resetFadeTimer();
