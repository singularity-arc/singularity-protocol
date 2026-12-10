self.onmessage = ({ data: { seed, drift = 0, checkpoint, end = 4096, trace = false } }) => {
    // Replaying a segment starts from the previous matching checkpoint.
    let { step = 0, state = seed, output = 0 } = checkpoint ?? {};
    const checkpoints = [];
    while (step < end) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        output += ((state >>> 24) - 128) * (((state >>> 16) & 255) - 128);
        step++;
        if (trace && step % 512 === 0) {
            checkpoints.push({ step, state, output: output + (step === 4096 ? drift : 0) });
        }
    }
    self.postMessage(trace ? { output: output + drift, checkpoints } : output + drift);
};
