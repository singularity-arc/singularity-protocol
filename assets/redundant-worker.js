self.onmessage = ({ data: { seed, drift } }) => {
    // A small deterministic integer dot product. Drift injects an output fault.
    let state = seed;
    let result = 0;
    for (let i = 0; i < 4096; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        result += ((state >>> 24) - 128) * (((state >>> 16) & 255) - 128);
    }
    self.postMessage(result + drift);
};
