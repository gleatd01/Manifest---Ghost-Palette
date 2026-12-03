/**
 * Client-Side Handwriting Machine Learning Engine
 * - Extracts 138-dim trajectory + tangent + geometric features from 1..N Apple Pencil strokes
 * - Trains a 2-layer MLP Neural Network (138 -> 48 ReLU -> K Softmax) with Adam + data augmentation right in the browser
 * - Ensembles MLP Softmax + Prototype Nearest-Centroid similarity for <2ms on-device inference
 * - Serializes compactly to JSON for storage in the user's Google Drive (manifest-ghost/manifest-handwriting-model.json)
 */

export const MODEL_VERSION = 1;
export const LOCAL_STORAGE_KEY = 'manifest_handwriting_ml_model_v1';
const RESAMPLE_N = 32;
const FEATURE_DIM = RESAMPLE_N * 4 + 10; // 138 features

export const TRAINING_DECKS = [
    {
        id: 'math_structures',
        name: 'Math Structures & Operators',
        description: 'Teaches integrals, fraction boxes, exponents, roots, and operators.',
        items: [
            { id: 'struct_int', label: 'Integral (∫)', speak: 'Integral symbol', kind: 'int', latex: '\\int', display: '∫', category: 'structure' },
            { id: 'struct_frac_slash', label: 'Fraction Slash (/)', speak: 'Division slash for fraction', kind: 'frac', latex: '\\frac', display: '/', category: 'structure' },
            { id: 'struct_frac_bar', label: 'Fraction Bar (—)', speak: 'Long horizontal fraction bar', kind: 'frac', latex: '\\frac', display: '—', category: 'structure' },
            { id: 'struct_sup', label: 'Power / Exponent (^)', speak: 'Caret for exponent', kind: 'sup', latex: '^', display: '^', category: 'structure' },
            { id: 'struct_sqrt', label: 'Square Root (√)', speak: 'Square root', kind: 'sqrt', latex: '\\sqrt', display: '√', category: 'structure' },
            { id: 'sym_plus', label: 'Plus (+)', speak: 'Plus sign', kind: 'sym', latex: '+', display: '+', category: 'operator' },
            { id: 'sym_minus', label: 'Minus (−)', speak: 'Minus sign', kind: 'sym', latex: '-', display: '−', category: 'operator' },
            { id: 'sym_eq', label: 'Equals (=)', speak: 'Equals sign', kind: 'sym', latex: '=', display: '=', category: 'operator' },
            { id: 'sym_lparen', label: 'Left Paren (()', speak: 'Open parenthesis', kind: 'sym', latex: '(', display: '(', category: 'operator' },
            { id: 'sym_rparen', label: 'Right Paren ())', speak: 'Close parenthesis', kind: 'sym', latex: ')', display: ')', category: 'operator' }
        ]
    },
    {
        id: 'math_symbols',
        name: 'Variables, Numbers & Greek',
        description: 'Calibrate your personal style for e, j, ω, π, θ, x, t, and digits.',
        items: [
            { id: 'sym_e', label: 'Euler e', speak: 'Lowercase e', kind: 'sym', latex: 'e', display: 'e', category: 'symbol' },
            { id: 'sym_j', label: 'Imaginary j', speak: 'Lowercase j', kind: 'sym', latex: 'j', display: 'j', category: 'symbol' },
            { id: 'sym_omega', label: 'Omega (ω)', speak: 'Greek letter omega', kind: 'sym', latex: '\\omega', display: 'ω', category: 'symbol' },
            { id: 'sym_pi', label: 'Pi (π)', speak: 'Greek letter pi', kind: 'sym', latex: '\\pi', display: 'π', category: 'symbol' },
            { id: 'sym_theta', label: 'Theta (θ)', speak: 'Greek letter theta', kind: 'sym', latex: '\\theta', display: 'θ', category: 'symbol' },
            { id: 'sym_x', label: 'Variable x', speak: 'Variable x', kind: 'sym', latex: 'x', display: 'x', category: 'symbol' },
            { id: 'sym_y', label: 'Variable y', speak: 'Variable y', kind: 'sym', latex: 'y', display: 'y', category: 'symbol' },
            { id: 'sym_t', label: 'Variable t', speak: 'Variable t', kind: 'sym', latex: 't', display: 't', category: 'symbol' },
            { id: 'sym_infty', label: 'Infinity (∞)', speak: 'Infinity symbol', kind: 'sym', latex: '\\infty', display: '∞', category: 'symbol' },
            { id: 'sym_0', label: 'Digit 0', speak: 'Zero', kind: 'sym', latex: '0', display: '0', category: 'symbol' },
            { id: 'sym_1', label: 'Digit 1', speak: 'One', kind: 'sym', latex: '1', display: '1', category: 'symbol' },
            { id: 'sym_2', label: 'Digit 2', speak: 'Two', kind: 'sym', latex: '2', display: '2', category: 'symbol' }
        ]
    },
    {
        id: 'equations',
        name: 'Math Functions & Shorthand',
        description: 'Write full math tokens or shorthand equations in cursive or print.',
        items: [
            { id: 'eq_ejw', label: 'e^{-jω}', speak: 'e to the negative j omega', kind: 'sym', latex: 'e^{-j\\omega}', display: 'e⁻ʲᵂ', category: 'equation' },
            { id: 'eq_sin', label: 'sin', speak: 'Write sine', kind: 'sym', latex: '\\sin', display: 'sin', category: 'equation' },
            { id: 'eq_cos', label: 'cos', speak: 'Write cosine', kind: 'sym', latex: '\\cos', display: 'cos', category: 'equation' },
            { id: 'eq_lim', label: 'lim', speak: 'Write limit', kind: 'sym', latex: '\\lim', display: 'lim', category: 'equation' },
            { id: 'eq_ln', label: 'ln', speak: 'Write natural log l n', kind: 'sym', latex: '\\ln', display: 'ln', category: 'equation' },
            { id: 'eq_dx', label: 'dx', speak: 'Write d x', kind: 'sym', latex: '\\,dx', display: 'dx', category: 'equation' },
            { id: 'eq_dt', label: 'dt', speak: 'Write d t', kind: 'sym', latex: '\\,dt', display: 'dt', category: 'equation' }
        ]
    },
    {
        id: 'cursive_words',
        name: 'Cursive & Note Words',
        description: 'Train cursive or connected words you write frequently in math notes.',
        items: [
            { id: 'word_the', label: 'the', speak: 'Write the word: the', kind: 'sym', latex: '\\text{the }', display: 'the', category: 'word' },
            { id: 'word_and', label: 'and', speak: 'Write the word: and', kind: 'sym', latex: '\\text{and }', display: 'and', category: 'word' },
            { id: 'word_let', label: 'let', speak: 'Write the word: let', kind: 'sym', latex: '\\text{Let }', display: 'Let', category: 'word' },
            { id: 'word_note', label: 'note', speak: 'Write the word: note', kind: 'sym', latex: '\\text{Note: }', display: 'Note:', category: 'word' },
            { id: 'word_where', label: 'where', speak: 'Write the word: where', kind: 'sym', latex: '\\text{where }', display: 'where', category: 'word' },
            { id: 'word_find', label: 'find', speak: 'Write the word: find', kind: 'sym', latex: '\\text{Find }', display: 'Find', category: 'word' },
            { id: 'word_solve', label: 'solve', speak: 'Write the word: solve', kind: 'sym', latex: '\\text{Solve }', display: 'Solve', category: 'word' },
            { id: 'word_given', label: 'given', speak: 'Write the word: given', kind: 'sym', latex: '\\text{Given }', display: 'Given', category: 'word' }
        ]
    }
];

export function createEmptyModel() {
    return {
        version: MODEL_VERSION,
        updatedAt: new Date().toISOString(),
        classes: {}, // { [classId]: { id, label, kind, latex, display, category, samples: [ { features: number[], strokeCount: number } ] } }
        mlp: null,   // { inputDim, hiddenDim, outputDim, labels: string[], W1, b1, W2, b2, accuracy, trainedAt }
        centroids: {} // { [classId]: number[] }
    };
}

// --- Geometry & Feature Extraction ---
function pathLength(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
        len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    return len;
}

function resampleStroke(pts, count) {
    if (!pts || pts.length === 0) return [];
    if (count <= 1 || pts.length === 1) return [[pts[0][0], pts[0][1]]];

    const totalLen = pathLength(pts);
    if (totalLen < 1e-5) {
        return Array.from({ length: count }, () => [pts[0][0], pts[0][1]]);
    }

    const step = totalLen / (count - 1);
    const out = [[pts[0][0], pts[0][1]]];
    let accum = 0;
    let prev = [pts[0][0], pts[0][1]];

    for (let i = 1; i < pts.length; i++) {
        let curr = [pts[i][0], pts[i][1]];
        let d = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
        while (accum + d >= step && out.length < count) {
            const t = (step - accum) / Math.max(1e-6, d);
            const nx = prev[0] + t * (curr[0] - prev[0]);
            const ny = prev[1] + t * (curr[1] - prev[1]);
            out.push([nx, ny]);
            prev = [nx, ny];
            d = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
            accum = 0;
        }
        accum += d;
        prev = curr;
    }

    while (out.length < count) {
        const last = pts[pts.length - 1];
        out.push([last[0], last[1]]);
    }
    return out;
}

/**
 * Normalizes a multi-stroke gesture into a fixed 138-dim ML feature vector.
 * Preserves aspect ratio, stroke direction tangents, and geometric descriptors.
 */
export function extractFeatures(rawStrokes, augment = null) {
    if (!rawStrokes || rawStrokes.length === 0) return null;

    // Extract point arrays (accepts either [{points: [...]}] or [[x,y], ...])
    const strokeArrays = rawStrokes
        .map(s => (Array.isArray(s) ? s : s.points))
        .filter(pts => pts && pts.length > 0);
    if (strokeArrays.length === 0) return null;

    // Allocate RESAMPLE_N points proportionally across strokes by arc length
    const lengths = strokeArrays.map(pathLength);
    const totalLen = lengths.reduce((a, b) => a + b, 0);
    const counts = strokeArrays.map((pts, idx) => {
        if (totalLen < 1e-5) return Math.max(1, Math.floor(RESAMPLE_N / strokeArrays.length));
        return Math.max(2, Math.round((lengths[idx] / totalLen) * RESAMPLE_N));
    });

    // Adjust counts so sum === RESAMPLE_N
    let sum = counts.reduce((a, b) => a + b, 0);
    while (sum > RESAMPLE_N) {
        let maxIdx = 0;
        for (let i = 1; i < counts.length; i++) if (counts[i] > counts[maxIdx]) maxIdx = i;
        if (counts[maxIdx] <= 1) break;
        counts[maxIdx]--;
        sum--;
    }
    while (sum < RESAMPLE_N) {
        counts[counts.length - 1]++;
        sum++;
    }

    // Resample each stroke
    const resampled = [];
    for (let sIdx = 0; sIdx < strokeArrays.length; sIdx++) {
        const pts = resampleStroke(strokeArrays[sIdx], counts[sIdx]);
        for (const p of pts) resampled.push([p[0], p[1]]);
    }

    // Bounding box & centroid
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of resampled) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
    }

    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    const scale = Math.max(w, h);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    // Normalize to [-0.5, 0.5] preserving aspect ratio
    let normPts = resampled.map(([x, y]) => [(x - cx) / scale, (y - cy) / scale]);

    // Optional data augmentation for training generalization
    if (augment) {
        const cosA = Math.cos(augment.angle);
        const sinA = Math.sin(augment.angle);
        normPts = normPts.map(([x, y]) => {
            const sx = x * augment.scaleX;
            const sy = y * augment.scaleY;
            const rx = sx * cosA - sy * sinA + (Math.random() - 0.5) * augment.jitter;
            const ry = sx * sinA + sy * cosA + (Math.random() - 0.5) * augment.jitter;
            return [rx, ry];
        });
    }

    // Compute unit tangent vectors (dx, dy) along trajectory
    const tangents = new Array(RESAMPLE_N);
    let turnSum = 0;
    let upperCount = 0;
    let leftCount = 0;

    for (let i = 0; i < RESAMPLE_N; i++) {
        const pPrev = normPts[Math.max(0, i - 1)];
        const pNext = normPts[Math.min(RESAMPLE_N - 1, i + 1)];
        const dx = pNext[0] - pPrev[0];
        const dy = pNext[1] - pPrev[1];
        const mag = Math.hypot(dx, dy);
        tangents[i] = mag > 1e-5 ? [dx / mag, dy / mag] : [0, 0];

        if (normPts[i][1] < 0) upperCount++;
        if (normPts[i][0] < 0) leftCount++;

        if (i > 1) {
            const tPrev = tangents[i - 1];
            const dot = Math.max(-1, Math.min(1, tPrev[0] * tangents[i][0] + tPrev[1] * tangents[i][1]));
            turnSum += Math.acos(dot);
        }
    }

    const first = normPts[0];
    const last = normPts[RESAMPLE_N - 1];
    const closedness = Math.hypot(last[0] - first[0], last[1] - first[1]);
    const logAspect = Math.max(-2, Math.min(2, Math.log(w / h))) / 2;

    const features = new Array(FEATURE_DIM);
    let offset = 0;
    for (let i = 0; i < RESAMPLE_N; i++) {
        features[offset++] = normPts[i][0];
        features[offset++] = normPts[i][1];
    }
    for (let i = 0; i < RESAMPLE_N; i++) {
        features[offset++] = tangents[i][0] * 0.6;
        features[offset++] = tangents[i][1] * 0.6;
    }

    // 10 Global Geometric Descriptors
    features[offset++] = Math.min(1, strokeArrays.length / 5);
    features[offset++] = logAspect;
    features[offset++] = Math.min(1.5, closedness);
    features[offset++] = first[0];
    features[offset++] = first[1];
    features[offset++] = last[0];
    features[offset++] = last[1];
    features[offset++] = upperCount / RESAMPLE_N - 0.5;
    features[offset++] = leftCount / RESAMPLE_N - 0.5;
    features[offset++] = Math.min(2, turnSum / 10);

    return features.map(v => Math.round(v * 10000) / 10000);
}

// --- Client-Side Neural Network (2-Layer MLP with Adam Optimizer) ---
function softmax(logits) {
    let maxVal = -Infinity;
    for (let i = 0; i < logits.length; i++) if (logits[i] > maxVal) maxVal = logits[i];
    const exps = new Array(logits.length);
    let sum = 0;
    for (let i = 0; i < logits.length; i++) {
        const e = Math.exp(logits[i] - maxVal);
        exps[i] = e;
        sum += e;
    }
    for (let i = 0; i < logits.length; i++) exps[i] /= sum;
    return exps;
}

function mlpForward(x, mlp) {
    const { inputDim, hiddenDim, outputDim, W1, b1, W2, b2 } = mlp;
    const h = new Float64Array(hiddenDim);
    for (let j = 0; j < hiddenDim; j++) {
        let sum = b1[j];
        const rowOffset = j * inputDim;
        for (let i = 0; i < inputDim; i++) {
            sum += W1[rowOffset + i] * x[i];
        }
        h[j] = sum > 0 ? sum : 0; // ReLU
    }

    const logits = new Float64Array(outputDim);
    for (let k = 0; k < outputDim; k++) {
        let sum = b2[k];
        const rowOffset = k * hiddenDim;
        for (let j = 0; j < hiddenDim; j++) {
            sum += W2[rowOffset + j] * h[j];
        }
        logits[k] = sum;
    }

    return { h, probs: softmax(logits) };
}

/**
 * Trains (bakes) the client-side neural network + class centroids from all collected user samples.
 * Runs asynchronously in chunks so the UI remains responsive and reports live progress.
 */
export async function trainHandwritingModel(model, onProgress = null) {
    const classEntries = Object.values(model.classes || {}).filter(c => c.samples && c.samples.length > 0);
    if (classEntries.length < 2) {
        throw new Error('Please record at least 2 different symbols or words before training the ML model.');
    }

    const labels = classEntries.map(c => c.id);
    const inputDim = FEATURE_DIM;
    const hiddenDim = Math.min(64, Math.max(32, labels.length * 2));
    const outputDim = labels.length;

    // 1. Compute Class Centroids (for fast prototype ensemble)
    const centroids = {};
    const dataset = [];

    for (let cIdx = 0; cIdx < classEntries.length; cIdx++) {
        const cls = classEntries[cIdx];
        const centroid = new Float64Array(inputDim);

        for (const sample of cls.samples) {
            const feat = sample.features;
            for (let i = 0; i < inputDim; i++) centroid[i] += feat[i];
            dataset.push({ x: feat, y: cIdx });

            // Add 5 jittered augmented samples per real sample for handwriting variance robustness
            for (let a = 0; a < 5; a++) {
                const augFeat = feat.map((v, idx) => {
                    const noiseScale = idx < RESAMPLE_N * 4 ? 0.035 : 0.02;
                    return v + (Math.random() - 0.5) * 2 * noiseScale;
                });
                dataset.push({ x: augFeat, y: cIdx });
            }
        }

        const n = cls.samples.length;
        centroids[cls.id] = Array.from(centroid, v => Math.round((v / n) * 10000) / 10000);
    }

    // 2. Xavier / He Weight Initialization
    const W1 = new Float64Array(hiddenDim * inputDim);
    const b1 = new Float64Array(hiddenDim);
    const W2 = new Float64Array(outputDim * hiddenDim);
    const b2 = new Float64Array(outputDim);

    const s1 = Math.sqrt(2 / inputDim);
    for (let i = 0; i < W1.length; i++) W1[i] = (Math.random() * 2 - 1) * s1;
    const s2 = Math.sqrt(2 / hiddenDim);
    for (let i = 0; i < W2.length; i++) W2[i] = (Math.random() * 2 - 1) * s2;

    // Adam optimizer buffers
    const mW1 = new Float64Array(W1.length), vW1 = new Float64Array(W1.length);
    const mb1 = new Float64Array(b1.length), vb1 = new Float64Array(b1.length);
    const mW2 = new Float64Array(W2.length), vW2 = new Float64Array(W2.length);
    const mb2 = new Float64Array(b2.length), vb2 = new Float64Array(b2.length);

    const lr = 0.008;
    const beta1 = 0.9, beta2 = 0.999, eps = 1e-8, l2 = 0.0005;
    const epochs = 55;
    let stepT = 0;

    const tempMlp = { inputDim, hiddenDim, outputDim, W1, b1, W2, b2 };

    for (let epoch = 1; epoch <= epochs; epoch++) {
        // Shuffle dataset
        for (let i = dataset.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = dataset[i];
            dataset[i] = dataset[j];
            dataset[j] = tmp;
        }

        const gW1 = new Float64Array(W1.length);
        const gb1 = new Float64Array(b1.length);
        const gW2 = new Float64Array(W2.length);
        const gb2 = new Float64Array(b2.length);

        let totalLoss = 0;
        let correct = 0;

        for (let s = 0; s < dataset.length; s++) {
            const { x, y } = dataset[s];
            const { h, probs } = mlpForward(x, tempMlp);

            totalLoss -= Math.log(Math.max(1e-9, probs[y]));
            let pred = 0;
            for (let k = 1; k < outputDim; k++) if (probs[k] > probs[pred]) pred = k;
            if (pred === y) correct++;

            // Backprop output -> hidden
            const dHidden = new Float64Array(hiddenDim);
            for (let k = 0; k < outputDim; k++) {
                const dLogit = probs[k] - (k === y ? 1 : 0);
                gb2[k] += dLogit;
                const rowOffset = k * hiddenDim;
                for (let j = 0; j < hiddenDim; j++) {
                    gW2[rowOffset + j] += dLogit * h[j];
                    dHidden[j] += dLogit * W2[rowOffset + j];
                }
            }

            // Backprop hidden -> input
            for (let j = 0; j < hiddenDim; j++) {
                if (h[j] <= 0) continue; // ReLU derivative
                const dPre = dHidden[j];
                gb1[j] += dPre;
                const rowOffset = j * inputDim;
                for (let i = 0; i < inputDim; i++) {
                    gW1[rowOffset + i] += dPre * x[i];
                }
            }
        }

        // Adam update (full batch for smooth convergence on small personalized datasets)
        stepT++;
        const invN = 1 / dataset.length;
        const bc1 = 1 - Math.pow(beta1, stepT);
        const bc2 = 1 - Math.pow(beta2, stepT);

        function adamUpdate(params, grads, m, v, applyL2) {
            for (let i = 0; i < params.length; i++) {
                const g = grads[i] * invN + (applyL2 ? l2 * params[i] : 0);
                m[i] = beta1 * m[i] + (1 - beta1) * g;
                v[i] = beta2 * v[i] + (1 - beta2) * g * g;
                const mHat = m[i] / bc1;
                const vHat = v[i] / bc2;
                params[i] -= (lr * mHat) / (Math.sqrt(vHat) + eps);
            }
        }

        adamUpdate(W1, gW1, mW1, vW1, true);
        adamUpdate(b1, gb1, mb1, vb1, false);
        adamUpdate(W2, gW2, mW2, vW2, true);
        adamUpdate(b2, gb2, mb2, vb2, false);

        if (onProgress && (epoch % 5 === 0 || epoch === epochs)) {
            onProgress({
                epoch,
                epochs,
                loss: +(totalLoss / dataset.length).toFixed(4),
                accuracy: Math.round((correct / dataset.length) * 100)
            });
            // Yield to browser paint loop
            await new Promise(r => setTimeout(r, 0));
        }
    }

    // Evaluate accuracy on real (unaugmented) user samples
    let realCorrect = 0;
    let realTotal = 0;
    for (let cIdx = 0; cIdx < classEntries.length; cIdx++) {
        for (const sample of classEntries[cIdx].samples) {
            const { probs } = mlpForward(sample.features, tempMlp);
            let pred = 0;
            for (let k = 1; k < outputDim; k++) if (probs[k] > probs[pred]) pred = k;
            if (pred === cIdx) realCorrect++;
            realTotal++;
        }
    }

    const roundArr = arr => Array.from(arr, v => Math.round(v * 10000) / 10000);
    const finalAcc = realTotal > 0 ? Math.round((realCorrect / realTotal) * 100) : 0;

    return {
        ...model,
        updatedAt: new Date().toISOString(),
        centroids,
        mlp: {
            inputDim,
            hiddenDim,
            outputDim,
            labels,
            W1: roundArr(W1),
            b1: roundArr(b1),
            W2: roundArr(W2),
            b2: roundArr(b2),
            accuracy: finalAcc,
            sampleCount: realTotal,
            trainedAt: new Date().toISOString()
        }
    };
}

function featureDistance(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
        const d = a[i] - b[i];
        sum += d * d;
    }
    return Math.sqrt(sum);
}

/**
 * Runs client-side inference on drawn strokes using the user's baked ML model.
 * Combines MLP Softmax probability (65%) + Nearest-Centroid similarity (35%).
 */
export function predictHandwriting(strokes, model) {
    if (!model || !model.mlp || !model.mlp.labels || model.mlp.labels.length < 2) {
        return null;
    }

    const feat = extractFeatures(strokes);
    if (!feat) return null;

    const { probs } = mlpForward(feat, model.mlp);
    const labels = model.mlp.labels;

    // Compute prototype similarity scores
    const protoScores = new Array(labels.length);
    let maxProto = 0;
    for (let i = 0; i < labels.length; i++) {
        const cid = labels[i];
        const centroid = model.centroids?.[cid];
        if (!centroid) {
            protoScores[i] = 0;
            continue;
        }
        const dist = featureDistance(feat, centroid);
        const sim = Math.exp(-dist * 0.45);
        protoScores[i] = sim;
        if (sim > maxProto) maxProto = sim;
    }

    const candidates = labels.map((cid, i) => {
        const cls = model.classes[cid];
        const normProto = maxProto > 0 ? protoScores[i] / maxProto : 0;
        const score = 0.65 * probs[i] + 0.35 * normProto * probs[i] + 0.15 * normProto;
        return {
            id: cid,
            label: cls?.label || cid,
            kind: cls?.kind || 'sym',
            latex: cls?.latex || cid,
            display: cls?.display || cid,
            category: cls?.category || 'symbol',
            confidence: Math.min(0.99, score),
            mlpProb: probs[i]
        };
    });

    candidates.sort((a, b) => b.confidence - a.confidence);
    return {
        top: candidates[0],
        candidates: candidates.slice(0, 3)
    };
}

// --- Persistence: LocalStorage + User's Google Drive Files (/api/settings/handwriting-model) ---
export function getCachedHandwritingModel() {
    try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

export async function loadUserHandwritingModel() {
    const cached = getCachedHandwritingModel();
    try {
        const res = await fetch('/api/settings/handwriting-model');
        if (res.ok) {
            const data = await res.json();
            if (data.model) {
                try { localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.model)); } catch (e) {}
                return { model: data.model, source: data.source, driveFileId: data.driveFileId };
            }
        }
    } catch (e) {
        console.warn('Could not sync handwriting model from server, using cache:', e);
    }
    return { model: cached, source: cached ? 'local-cache' : 'none', driveFileId: null };
}

export async function saveUserHandwritingModel(model) {
    try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(model));
    } catch (e) {}

    const res = await fetch('/api/settings/handwriting-model', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model })
    });
    if (!res.ok) {
        throw new Error('Failed to save calibration file to server/Google Drive');
    }
    return await res.json();
}
