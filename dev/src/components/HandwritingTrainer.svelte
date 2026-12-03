<script>
    import { onMount, onDestroy } from 'svelte';
    import { getStroke } from 'perfect-freehand';
    import {
        TRAINING_DECKS,
        createEmptyModel,
        extractFeatures,
        trainHandwritingModel,
        predictHandwriting,
        loadUserHandwritingModel,
        saveUserHandwritingModel
    } from '../lib/handwritingML.js';

    let model = createEmptyModel();
    let syncStatus = 'Loading your handwriting profile...';
    let driveFileId = null;

    // Guided calibration deck state
    let selectedDeckId = TRAINING_DECKS[0].id;
    let promptIndex = 0;
    let speakPrompts = false;
    let isTestMode = false;

    // Custom prompt creator
    let customLabel = '';
    let customLatex = '';
    let customCategory = 'word';

    // Training state
    let isTraining = false;
    let trainProgress = null; // { epoch, epochs, loss, accuracy }
    let trainStatusMsg = '';
    let testPrediction = null;

    // Drawing pad state (240Hz Apple Pencil)
    let padRef;
    let activePathRef;
    let strokes = [];
    let currentPoints = [];
    let activePointerId = null;
    let cachedRect = null;
    let rafId = null;

    $: currentDeck = TRAINING_DECKS.find(d => d.id === selectedDeckId) || TRAINING_DECKS[0];
    $: customItems = Object.values(model.classes || {}).filter(c => c.isCustom);
    $: activeDeckItems = selectedDeckId === 'custom' ? customItems : currentDeck.items;
    $: activePrompt = activeDeckItems[promptIndex] || activeDeckItems[0] || null;
    $: activePromptSamples = activePrompt ? (model.classes[activePrompt.id]?.samples?.length || 0) : 0;

    $: totalTrainedClasses = Object.values(model.classes || {}).filter(c => c.samples && c.samples.length > 0).length;
    $: totalSamples = Object.values(model.classes || {}).reduce((acc, c) => acc + (c.samples ? c.samples.length : 0), 0);

    function speakText(text) {
        if (!speakPrompts || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.rate = 1.0;
            window.speechSynthesis.speak(utter);
        } catch (e) {}
    }

    function selectDeck(deckId) {
        selectedDeckId = deckId;
        promptIndex = 0;
        clearPad();
        if (activePrompt) speakText(activePrompt.speak || `Write ${activePrompt.label}`);
    }

    function selectPrompt(idx) {
        promptIndex = idx;
        clearPad();
        const item = activeDeckItems[idx];
        if (item) speakText(item.speak || `Write ${item.label}`);
    }

    function nextPrompt() {
        if (activeDeckItems.length === 0) return;
        promptIndex = (promptIndex + 1) % activeDeckItems.length;
        clearPad();
        const item = activeDeckItems[promptIndex];
        if (item) speakText(item.speak || `Write ${item.label}`);
    }

    function prevPrompt() {
        if (activeDeckItems.length === 0) return;
        promptIndex = (promptIndex - 1 + activeDeckItems.length) % activeDeckItems.length;
        clearPad();
        const item = activeDeckItems[promptIndex];
        if (item) speakText(item.speak || `Write ${item.label}`);
    }

    function addCustomPrompt() {
        const label = customLabel.trim();
        if (!label) return;
        const latex = customLatex.trim() || (customCategory === 'word' ? `\\text{${label} }` : label);
        const id = 'custom_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + Date.now().toString(36).slice(-3);

        model.classes[id] = {
            id,
            label,
            speak: `Write ${label}`,
            kind: 'sym',
            latex,
            display: label,
            category: customCategory,
            isCustom: true,
            samples: []
        };
        model = { ...model };
        customLabel = '';
        customLatex = '';
        selectedDeckId = 'custom';
        promptIndex = Object.values(model.classes).filter(c => c.isCustom).length - 1;
        clearPad();
    }

    // --- Ink Rendering ---
    function computePath(points) {
        const outline = getStroke(points, {
            size: 5,
            thinning: 0.45,
            smoothing: 0.5,
            streamline: 0.5,
            simulatePressure: false
        });
        if (!outline.length) return '';
        const d = outline.reduce(
            (acc, [x0, y0], i, arr) => {
                const [x1, y1] = arr[(i + 1) % arr.length];
                acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
                return acc;
            },
            ['M', ...outline[0], 'Q']
        );
        d.push('Z');
        return d.join(' ');
    }

    function getPos(e) {
        if (!cachedRect && padRef) cachedRect = padRef.getBoundingClientRect();
        return [
            e.clientX - cachedRect.left,
            e.clientY - cachedRect.top,
            e.pressure && e.pressure > 0 ? e.pressure : 0.5
        ];
    }

    function scheduleRender() {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
            rafId = null;
            if (!activePathRef) return;
            activePathRef.setAttribute('d', currentPoints.length > 0 ? computePath(currentPoints) : '');
        });
    }

    function onPadDown(e) {
        if (e.cancelable) e.preventDefault();
        activePointerId = e.pointerId;
        cachedRect = padRef.getBoundingClientRect();
        try {
            if (e.pointerId !== undefined && padRef.setPointerCapture) {
                padRef.setPointerCapture(e.pointerId);
            }
        } catch (err) {}
        currentPoints = [getPos(e)];
        scheduleRender();
    }

    function onPadMove(e) {
        if (activePointerId === null || e.pointerId !== activePointerId) return;
        if (currentPoints.length === 0) return;
        if (e.cancelable) e.preventDefault();
        const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        const list = events.length > 0 ? events : [e];
        for (let i = 0; i < list.length; i++) {
            currentPoints.push(getPos(list[i]));
        }
        scheduleRender();
    }

    function onPadUp(e) {
        if (activePointerId === null || (e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
        try {
            if (e.pointerId !== undefined && padRef && padRef.releasePointerCapture) {
                padRef.releasePointerCapture(e.pointerId);
            }
        } catch (err) {}
        activePointerId = null;
        cachedRect = null;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (activePathRef) activePathRef.setAttribute('d', '');
        if (currentPoints.length === 0) return;

        const pts = currentPoints;
        currentPoints = [];
        strokes = [...strokes, { id: Date.now() + '_' + Math.random(), points: pts, path: computePath(pts) }];

        if (isTestMode && model.mlp) {
            testPrediction = predictHandwriting(strokes, model);
        }
    }

    function clearPad() {
        strokes = [];
        currentPoints = [];
        testPrediction = null;
        if (activePathRef) activePathRef.setAttribute('d', '');
    }

    function saveCurrentSample() {
        if (!activePrompt || strokes.length === 0) return;
        const features = extractFeatures(strokes);
        if (!features) return;

        if (!model.classes[activePrompt.id]) {
            model.classes[activePrompt.id] = {
                id: activePrompt.id,
                label: activePrompt.label,
                speak: activePrompt.speak,
                kind: activePrompt.kind,
                latex: activePrompt.latex,
                display: activePrompt.display,
                category: activePrompt.category,
                isCustom: !!activePrompt.isCustom,
                samples: []
            };
        }

        model.classes[activePrompt.id].samples = [
            ...model.classes[activePrompt.id].samples,
            { features, strokeCount: strokes.length, recordedAt: Date.now() }
        ];
        model = { ...model };
        clearPad();

        // Automatically advance to next prompt once user hits 3 samples for the current prompt
        if (model.classes[activePrompt.id].samples.length === 3) {
            setTimeout(() => {
                nextPrompt();
            }, 180);
        }
    }

    function clearSamplesForPrompt() {
        if (!activePrompt || !model.classes[activePrompt.id]) return;
        model.classes[activePrompt.id].samples = [];
        model = { ...model };
    }

    async function bakeAndSaveModel() {
        isTraining = true;
        trainProgress = { epoch: 0, epochs: 55, loss: 0, accuracy: 0 };
        trainStatusMsg = 'Training client-side neural network...';

        try {
            const trained = await trainHandwritingModel(model, (p) => {
                trainProgress = p;
            });
            model = trained;
            trainStatusMsg = `Baked client-side ML (${trained.mlp.labels.length} classes, ${trained.mlp.accuracy}% accuracy). Saving to your files...`;

            const saveRes = await saveUserHandwritingModel(model);
            driveFileId = saveRes.driveFileId || driveFileId;
            if (saveRes.savedToDrive) {
                syncStatus = `✅ Saved to Google Drive: manifest-ghost/${saveRes.fileName}`;
                trainStatusMsg = `✅ Model baked (${trained.mlp.accuracy}% acc) & saved to your Google Drive files!`;
            } else {
                syncStatus = `✅ Saved to account profile (local + DB backup)`;
                trainStatusMsg = `✅ Model baked (${trained.mlp.accuracy}% acc) & saved to your profile!`;
            }
        } catch (err) {
            trainStatusMsg = `⚠️ ${err.message}`;
        } finally {
            isTraining = false;
        }
    }

    function exportModelJson() {
        const blob = new Blob([JSON.stringify(model, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'manifest-handwriting-model.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    async function importModelJson(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!parsed || !parsed.classes) throw new Error('Invalid model file');
            model = parsed;
            await saveUserHandwritingModel(model);
            syncStatus = '✅ Imported calibration file & synced to your account!';
        } catch (err) {
            alert('Could not import calibration JSON: ' + err.message);
        }
    }

    function preventTouchScroll(e) {
        if (e.cancelable) e.preventDefault();
    }

    onMount(async () => {
        const loaded = await loadUserHandwritingModel();
        if (loaded.model) {
            model = loaded.model;
            driveFileId = loaded.driveFileId;
            const clsCount = loaded.model.mlp?.labels?.length || 0;
            const acc = loaded.model.mlp?.accuracy || 0;
            syncStatus = loaded.source === 'google-drive'
                ? `☁️ Synced from Google Drive (manifest-ghost/manifest-handwriting-model.json) • ${clsCount} trained classes (${acc}% acc)`
                : `💾 Loaded from ${loaded.source} • ${clsCount} trained classes (${acc}% acc)`;
        } else {
            syncStatus = 'No personal handwriting model yet — record a few symbols/words below and click Bake!';
        }

        if (padRef) {
            padRef.addEventListener('touchstart', preventTouchScroll, { passive: false });
            padRef.addEventListener('touchmove', preventTouchScroll, { passive: false });
        }
    });

    onDestroy(() => {
        if (rafId) cancelAnimationFrame(rafId);
        if (padRef) {
            padRef.removeEventListener('touchstart', preventTouchScroll);
            padRef.removeEventListener('touchmove', preventTouchScroll);
        }
    });
</script>

<div class="trainer-card">
    <div class="trainer-header">
        <div>
            <h2>🧠 Personal Handwriting ML Calibration</h2>
            <p class="sync-subtitle">{syncStatus}</p>
        </div>
        <div class="header-badges">
            <span class="stat-pill">Classes: <strong>{totalTrainedClasses}</strong></span>
            <span class="stat-pill">Samples: <strong>{totalSamples}</strong></span>
            {#if model.mlp}
                <span class="stat-pill ok">ML Accuracy: <strong>{model.mlp.accuracy}%</strong></span>
            {/if}
        </div>
    </div>

    <!-- Deck Selector Tabs -->
    <div class="deck-tabs">
        {#each TRAINING_DECKS as deck}
            <button
                class="deck-btn {selectedDeckId === deck.id ? 'active' : ''}"
                on:click={() => selectDeck(deck.id)}
            >
                {deck.name}
            </button>
        {/each}
        <button
            class="deck-btn {selectedDeckId === 'custom' ? 'active' : ''}"
            on:click={() => selectDeck('custom')}
        >
            ✨ Custom Words & Equations ({customItems.length})
        </button>
    </div>

    <!-- Mode Switch: Calibration vs Live ML Test -->
    <div class="trainer-toolbar">
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button class="mode-pill {!isTestMode ? 'active' : ''}" on:click={() => { isTestMode = false; clearPad(); }}>
                ✍️ Train / Calibrate
            </button>
            <button
                class="mode-pill {isTestMode ? 'active' : ''}"
                disabled={!model.mlp}
                on:click={() => { isTestMode = true; clearPad(); }}
                title={model.mlp ? 'Test your baked client-side ML model live' : 'Bake your model first to test it'}
            >
                🧪 Live Test ML
            </button>
            <label class="voice-toggle">
                <input type="checkbox" bind:checked={speakPrompts} />
                <span>🔊 Read Prompts Aloud</span>
            </label>
        </div>

        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button class="btn primary bake-btn" disabled={isTraining || totalTrainedClasses < 2} on:click={bakeAndSaveModel}>
                {#if isTraining}
                    ⚙️ Baking ML ({trainProgress ? `${trainProgress.epoch}/${trainProgress.epochs}` : '...'})
                {:else}
                    🧠 Bake ML Model & Save to Files
                {/if}
            </button>
            <button class="btn secondary mini-btn" on:click={exportModelJson} title="Download manifest-handwriting-model.json">⬇ Export</button>
            <label class="btn secondary mini-btn" style="cursor:pointer;">
                ⬆ Import
                <input type="file" accept="application/json" style="display:none;" on:change={importModelJson} />
            </label>
        </div>
    </div>

    {#if trainStatusMsg}
        <div class="train-banner">{trainStatusMsg}</div>
    {/if}

    <!-- Custom Word / Equation Adder -->
    {#if selectedDeckId === 'custom'}
        <div class="custom-adder">
            <input type="text" bind:value={customLabel} placeholder="Word, cursive phrase, or symbol (e.g. 'therefore' or 'λ')" />
            <input type="text" bind:value={customLatex} placeholder="LaTeX output (optional, e.g. \therefore or \lambda)" />
            <select bind:value={customCategory}>
                <option value="word">Cursive / Text Word</option>
                <option value="equation">Equation / Shorthand</option>
                <option value="symbol">Math Symbol</option>
            </select>
            <button class="btn primary mini-btn" on:click={addCustomPrompt}>+ Add Prompt</button>
        </div>
    {/if}

    {#if !isTestMode}
        <!-- Guided Prompt Strip -->
        <div class="prompt-chips">
            {#each activeDeckItems as item, idx}
                {@const count = model.classes[item.id]?.samples?.length || 0}
                <button
                    class="prompt-chip {idx === promptIndex ? 'current' : ''} {count >= 3 ? 'done' : count > 0 ? 'partial' : ''}"
                    on:click={() => selectPrompt(idx)}
                >
                    <span>{item.display}</span>
                    <span class="chip-count">{count}</span>
                </button>
            {/each}
        </div>

        {#if activePrompt}
            <div class="active-prompt-card">
                <div class="prompt-left">
                    <button class="btn secondary mini-btn" on:click={prevPrompt}>◀</button>
                    <div class="prompt-display-box">
                        <span class="prompt-big">{activePrompt.display}</span>
                        <div>
                            <div class="prompt-title">Write: <strong>{activePrompt.label}</strong></div>
                            <div class="prompt-meta">
                                LaTeX: <code>{activePrompt.latex}</code> • Recorded: <strong>{activePromptSamples}</strong> sample{activePromptSamples === 1 ? '' : 's'} (3+ recommended)
                            </div>
                        </div>
                    </div>
                    <button class="btn secondary mini-btn" on:click={nextPrompt}>▶</button>
                </div>

                <div class="prompt-actions">
                    <button class="btn secondary mini-btn" on:click={() => speakText(activePrompt.speak || `Write ${activePrompt.label}`)}>🔊 Say</button>
                    <button class="btn secondary mini-btn" on:click={clearPad}>🧹 Clear Ink</button>
                    <button class="btn primary" disabled={strokes.length === 0} on:click={saveCurrentSample}>
                        ✓ Save Sample ({strokes.length} stroke{strokes.length === 1 ? '' : 's'})
                    </button>
                    {#if activePromptSamples > 0}
                        <button class="btn secondary mini-btn danger-outline" on:click={clearSamplesForPrompt} title="Reset samples for this item">Reset</button>
                    {/if}
                </div>
            </div>
        {/if}
    {:else}
        <div class="test-results-bar">
            <div>
                <strong>🧪 Client-Side ML Test Mode:</strong> Write any trained symbol, equation, or cursive word below!
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
                {#if testPrediction}
                    {#each testPrediction.candidates as cand, idx}
                        <span class="pred-pill {idx === 0 ? 'top' : ''}">
                            {cand.display} ({Math.round(cand.confidence * 100)}%)
                        </span>
                    {/each}
                {/if}
                <button class="btn secondary mini-btn" on:click={clearPad}>🧹 Clear</button>
            </div>
        </div>
    {/if}

    <!-- 240Hz Apple Pencil Calibration Canvas -->
    <div class="pad-wrapper">
        <svg
            bind:this={padRef}
            class="calibration-pad"
            on:pointerdown={onPadDown}
            on:pointermove={onPadMove}
            on:pointerup={onPadUp}
            on:pointercancel={onPadUp}
        >
            <!-- Subtle notebook baseline guides -->
            <line x1="0" y1="50%" x2="100%" y2="50%" stroke="rgba(148,163,184,0.18)" stroke-dasharray="6 6" />
            <line x1="0" y1="75%" x2="100%" y2="75%" stroke="rgba(148,163,184,0.28)" />

            {#each strokes as s (s.id)}
                <path d={s.path} fill="#60a5fa" />
            {/each}
            <path bind:this={activePathRef} d="" fill="#93c5fd" />
        </svg>
        {#if strokes.length === 0}
            <div class="pad-placeholder">
                {#if isTestMode}
                    Write here with Apple Pencil to test client-side ML inference...
                {:else if activePrompt}
                    Write "{activePrompt.label}" here with Apple Pencil (multi-stroke & cursive supported), then tap "Save Sample"
                {/if}
            </div>
        {/if}
    </div>
</div>

<style>
    .trainer-card {
        background: var(--modal-bg);
        padding: 20px;
        border-radius: 8px;
        border: 1px solid var(--border-color);
        margin-top: 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        -webkit-user-select: none;
        user-select: none;
    }
    .trainer-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 10px; }
    .trainer-header h2 { margin: 0; font-size: 1.2rem; }
    .sync-subtitle { margin: 4px 0 0 0; font-size: 0.8rem; color: #94a3b8; }
    .header-badges { display: flex; gap: 8px; flex-wrap: wrap; }
    .stat-pill { background: var(--input-bg); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 99px; font-size: 0.78rem; }
    .stat-pill.ok { border-color: #10b981; color: #34d399; }

    .deck-tabs { display: flex; gap: 6px; flex-wrap: wrap; border-bottom: 1px solid var(--border-color); padding-bottom: 10px; }
    .deck-btn { background: var(--input-bg); color: #94a3b8; border: 1px solid var(--border-color); padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
    .deck-btn.active { background: var(--btn-primary-bg); color: white; border-color: var(--btn-primary-bg); }

    .trainer-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    .mode-pill { background: var(--input-bg); color: var(--text-color); border: 1px solid var(--border-color); padding: 6px 12px; border-radius: 6px; font-size: 0.82rem; font-weight: bold; cursor: pointer; }
    .mode-pill.active { background: #2563eb; border-color: #3b82f6; color: white; }
    .mode-pill:disabled { opacity: 0.45; cursor: not-allowed; }
    .voice-toggle { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; color: #cbd5e1; cursor: pointer; }
    .bake-btn { padding: 8px 14px; font-size: 0.84rem; }
    .mini-btn { padding: 6px 10px; font-size: 0.78rem; }
    .danger-outline { color: #f87171; border: 1px solid #991b1b; }

    .train-banner { background: rgba(16, 185, 129, 0.12); border: 1px solid #065f46; color: #34d399; padding: 8px 12px; border-radius: 6px; font-size: 0.82rem; font-weight: 600; }

    .custom-adder { display: flex; gap: 8px; flex-wrap: wrap; background: var(--input-bg); padding: 10px; border-radius: 6px; border: 1px solid var(--border-color); }
    .custom-adder input, .custom-adder select { background: var(--sidebar-bg); color: var(--text-color); border: 1px solid var(--border-color); padding: 7px 10px; border-radius: 5px; font-size: 0.82rem; flex: 1; min-width: 140px; }

    .prompt-chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .prompt-chip { display: inline-flex; align-items: center; gap: 6px; background: var(--input-bg); color: var(--text-color); border: 1px solid var(--border-color); padding: 5px 10px; border-radius: 6px; font-size: 0.85rem; cursor: pointer; }
    .prompt-chip.current { border: 2px solid #3b82f6; background: rgba(59, 130, 246, 0.16); }
    .prompt-chip.partial { border-color: #f59e0b; }
    .prompt-chip.done { border-color: #10b981; }
    .chip-count { font-size: 0.7rem; background: var(--sidebar-bg); padding: 1px 5px; border-radius: 99px; color: #94a3b8; }

    .active-prompt-card { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: var(--input-bg); border: 1px solid var(--border-color); padding: 12px 14px; border-radius: 8px; }
    .prompt-left { display: flex; align-items: center; gap: 12px; }
    .prompt-display-box { display: flex; align-items: center; gap: 12px; }
    .prompt-big { font-family: 'Times New Roman', Georgia, serif; font-size: 2rem; font-weight: bold; color: #60a5fa; min-width: 44px; text-align: center; }
    .prompt-title { font-size: 0.95rem; }
    .prompt-meta { font-size: 0.76rem; color: #94a3b8; margin-top: 2px; }
    .prompt-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }

    .test-results-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; background: var(--input-bg); border: 1px solid #3b82f6; padding: 10px 14px; border-radius: 8px; font-size: 0.85rem; }
    .pred-pill { background: var(--sidebar-bg); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 6px; font-size: 0.82rem; }
    .pred-pill.top { background: rgba(16, 185, 129, 0.2); border-color: #10b981; color: #34d399; font-weight: bold; }

    .pad-wrapper { position: relative; width: 100%; height: 240px; background: #0a0a0f; border: 2px dashed var(--border-color); border-radius: 8px; overflow: hidden; }
    .calibration-pad { width: 100%; height: 100%; display: block; touch-action: none; cursor: crosshair; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
    .pad-placeholder { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; color: #475569; font-size: 0.85rem; padding: 16px; text-align: center; }
</style>
