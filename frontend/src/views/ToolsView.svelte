<script>
    import { onMount } from 'svelte';
    import { siteConfig } from '../stores/appStore.js';

    let version = 'kjv';
    let compareMode = false;
    let mode = 'read'; // 'read' | 'search' | 'api'

    let books = [];
    let selectedBook = 'Genesis';
    let selectedChapter = 1;
    let totalChapters = 50;

    let refInput = 'Genesis 1:1-5';
    let passage = null;
    let comparePassage = null;
    let highlightVerse = null;
    let loading = false;
    let errorMsg = '';
    let copyToast = '';

    // Full-Bible search
    let searchQuery = '';
    let searchResults = [];
    let searchTotal = 0;
    let searching = false;

    const QUICK_REFS = [
        'Genesis 1:1-5',
        'Psalm 23',
        'Proverbs 3:5-6',
        'John 3:16-17',
        'Romans 8:28',
        'Philippians 4:6-7'
    ];

    $: selectedBookMeta = books.find((b) => b.name === selectedBook) || { chapters: totalChapters };
    $: chapterNumbers = Array.from({ length: selectedBookMeta.chapters || 1 }, (_, i) => i + 1);
    $: origin = typeof window !== 'undefined' ? window.location.origin : '';
    $: activeRef = passage?.reference || `${selectedBook} ${selectedChapter}`;
    $: embedSnippet = `<iframe src="${origin}/bible/en/${version}.html?ref=${encodeURIComponent(activeRef)}&format=widget" width="100%" height="220" frameborder="0"></iframe>`;

    onMount(async () => {
        await loadBooks();
        await runLookup('Genesis 1:1-5');
    });

    async function loadBooks() {
        try {
            const res = await fetch(`/api/bible/books?version=${version}`);
            if (res.ok) {
                const data = await res.json();
                books = data.books || [];
            }
        } catch (err) {}
    }

    async function runLookup(refStr) {
        const queryRef = (refStr ?? refInput).trim();
        if (!queryRef) return;
        refInput = queryRef;
        mode = 'read';
        loading = true;
        errorMsg = '';
        highlightVerse = null;
        try {
            const res = await fetch(`/api/bible/lookup?version=${version}&ref=${encodeURIComponent(queryRef)}`);
            const data = await res.json();
            if (!res.ok) {
                errorMsg = data.error || 'Passage not found';
                passage = null;
                comparePassage = null;
            } else {
                passage = data;
                selectedBook = data.book;
                selectedChapter = data.chapter;
                if (compareMode) {
                    const otherVer = version === 'kjv' ? 'asv' : 'kjv';
                    const res2 = await fetch(`/api/bible/lookup?version=${otherVer}&ref=${encodeURIComponent(queryRef)}`);
                    comparePassage = res2.ok ? await res2.json() : null;
                } else {
                    comparePassage = null;
                }
            }
        } catch (err) {
            errorMsg = 'Network error querying Bible API.';
        } finally {
            loading = false;
        }
    }

    async function loadChapter(book, ch, focusVerse = null) {
        mode = 'read';
        selectedBook = book;
        selectedChapter = Number(ch);
        refInput = `${book} ${ch}`;
        highlightVerse = focusVerse;
        loading = true;
        errorMsg = '';
        try {
            const res = await fetch(`/api/bible/chapter?version=${version}&book=${encodeURIComponent(book)}&chapter=${ch}`);
            const data = await res.json();
            if (!res.ok) {
                errorMsg = data.error || 'Chapter not found';
                passage = null;
                comparePassage = null;
            } else {
                passage = data;
                totalChapters = data.totalChapters || totalChapters;
                if (compareMode) {
                    const otherVer = version === 'kjv' ? 'asv' : 'kjv';
                    const res2 = await fetch(`/api/bible/chapter?version=${otherVer}&book=${encodeURIComponent(book)}&chapter=${ch}`);
                    comparePassage = res2.ok ? await res2.json() : null;
                } else {
                    comparePassage = null;
                }
            }
        } catch (err) {
            errorMsg = 'Network error loading chapter.';
        } finally {
            loading = false;
        }
    }

    async function runSearch() {
        const q = searchQuery.trim();
        if (q.length < 2) {
            errorMsg = 'Enter at least 2 characters to search Scripture.';
            return;
        }
        errorMsg = '';
        searching = true;
        try {
            const res = await fetch(`/api/bible/search?version=${version}&q=${encodeURIComponent(q)}&limit=40`);
            const data = await res.json();
            if (!res.ok) {
                errorMsg = data.error || 'Search failed';
            } else {
                searchResults = data.results || [];
                searchTotal = data.totalMatches || 0;
            }
        } catch (err) {
            errorMsg = 'Network error searching Bible.';
        } finally {
            searching = false;
        }
    }

    async function switchVersion(nextVer) {
        if (version === nextVer) return;
        version = nextVer;
        await loadBooks();
        if (mode === 'search' && searchQuery.trim().length >= 2) {
            await runSearch();
        } else if (passage) {
            await runLookup(passage.reference);
        }
    }

    async function toggleCompare() {
        compareMode = !compareMode;
        if (passage) {
            if (compareMode) {
                const otherVer = version === 'kjv' ? 'asv' : 'kjv';
                const res = await fetch(`/api/bible/lookup?version=${otherVer}&ref=${encodeURIComponent(passage.reference)}`);
                comparePassage = res.ok ? await res.json() : null;
            } else {
                comparePassage = null;
            }
        }
    }

    function prevChapter() {
        if (selectedChapter > 1) {
            loadChapter(selectedBook, selectedChapter - 1);
        }
    }

    function nextChapter() {
        if (selectedChapter < (selectedBookMeta.chapters || 1)) {
            loadChapter(selectedBook, selectedChapter + 1);
        }
    }

    async function copyText(str, label) {
        try {
            await navigator.clipboard.writeText(str);
            copyToast = label;
            setTimeout(() => { copyToast = ''; }, 2400);
        } catch (err) {
            copyToast = 'Copy blocked by browser permissions.';
            setTimeout(() => { copyToast = ''; }, 2400);
        }
    }

    function copyCurrentPassage() {
        if (!passage?.verses?.length) return;
        const formatted = `${passage.reference} (${passage.version})\n` +
            passage.verses.map((v) => `${v.verse}. ${v.text}`).join('\n');
        copyText(formatted, `Copied ${passage.reference} (${passage.version})!`);
    }
</script>

<section class="tools-view">
    <div class="tools-header">
        <div>
            <div class="tools-kicker">MANIFEST · PLATFORM TOOLS</div>
            <h2>Manifest Tools &amp; Bible API</h2>
            <p class="tools-subtitle">
                Launch Manifest Planner (tasks, calendar, agenda &amp; Gantt) or study Scripture with the local <a href="https://github.com/worship-direct/webpage" target="_blank" rel="noopener noreferrer">worship-direct/webpage</a> KJV &amp; ASV Bible API.
            </p>
        </div>
        <span class="preset-pill">Preset: {$siteConfig.preset}</span>
    </div>

    {#if $siteConfig.features.planner}
        <div class="planner-tool-card">
            <div class="planner-tool-head">
                <div class="planner-tool-icon" aria-hidden="true">📋</div>
                <div>
                    <div class="planner-tool-kicker">PRODUCTIVITY SUITE · /planner/</div>
                    <h3>Manifest Planner</h3>
                    <p>Dedicated Task List, Calendar Schedule, Agenda, Gantt timeline, Topics &amp; Study Mode workspace.</p>
                </div>
            </div>
            <div class="planner-tool-links">
                <a href="/planner/?view=list" class="planner-primary-btn">Open Planner ↗</a>
                <a href="/planner/?view=calendar" class="planner-chip">📅 Schedule</a>
                <a href="/planner/?view=agenda" class="planner-chip">🗓️ Agenda</a>
                <a href="/planner/?view=gantt" class="planner-chip">📊 Gantt</a>
            </div>
        </div>
    {/if}

    {#if !$siteConfig.features.bible}
        <div class="disabled-card">
            Bible tool is currently disabled by site configuration (`FEATURE_BIBLE=false`).
        </div>
    {:else}
        <!-- Tool Mode Tabs & Translation Selector -->
        <div class="bible-toolbar">
            <div class="mode-group">
                <button class:active={mode === 'read'} on:click={() => (mode = 'read')}>📖 Read &amp; Lookup</button>
                <button class:active={mode === 'search'} on:click={() => (mode = 'search')}>🔍 Keyword Search</button>
                <button class:active={mode === 'api'} on:click={() => (mode = 'api')}>🔌 API &amp; Embed</button>
            </div>

            <div class="version-group">
                <button class="ver-btn" class:active={version === 'kjv'} on:click={() => switchVersion('kjv')}>KJV</button>
                <button class="ver-btn" class:active={version === 'asv'} on:click={() => switchVersion('asv')}>ASV</button>
                <button class="ver-btn compare" class:active={compareMode} on:click={toggleCompare} title="Compare KJV & ASV side-by-side">
                    ⇄ Compare
                </button>
            </div>
        </div>

        {#if copyToast}
            <div class="copy-toast">{copyToast}</div>
        {/if}
        {#if errorMsg}
            <div class="error-box">{errorMsg}</div>
        {/if}

        <!-- MODE 1: READ & LOOKUP -->
        {#if mode === 'read'}
            <div class="lookup-card">
                <form class="lookup-form" on:submit|preventDefault={() => runLookup(refInput)}>
                    <input
                        type="text"
                        bind:value={refInput}
                        placeholder="Enter reference (e.g. John 3:16, Genesis 1:1-5, Psalm 23)..."
                    />
                    <button type="submit" class="primary-btn">Lookup</button>
                </form>

                <div class="quick-refs">
                    {#each QUICK_REFS as qr}
                        <button type="button" class="ref-chip" on:click={() => runLookup(qr)}>{qr}</button>
                    {/each}
                </div>

                <div class="browser-row">
                    <select bind:value={selectedBook} on:change={() => loadChapter(selectedBook, 1)} aria-label="Select Bible Book">
                        {#each books as b}
                            <option value={b.name}>{b.name}</option>
                        {/each}
                    </select>
                    <select bind:value={selectedChapter} on:change={() => loadChapter(selectedBook, selectedChapter)} aria-label="Select Chapter">
                        {#each chapterNumbers as ch}
                            <option value={ch}>Chapter {ch}</option>
                        {/each}
                    </select>
                    <button type="button" class="nav-btn" disabled={selectedChapter <= 1} on:click={prevChapter}>‹ Prev</button>
                    <button type="button" class="nav-btn" disabled={selectedChapter >= (selectedBookMeta.chapters || 1)} on:click={nextChapter}>Next ›</button>
                </div>
            </div>

            {#if loading}
                <div class="loading-box">Loading Scripture...</div>
            {:else if passage}
                <div class="passage-grid" class:dual={compareMode && comparePassage}>
                    <article class="scripture-card">
                        <div class="scripture-top">
                            <div>
                                <h3>{passage.reference}</h3>
                                <span class="ver-tag">{passage.version}</span>
                            </div>
                            <div class="scripture-actions">
                                <button type="button" class="mini-btn" on:click={copyCurrentPassage}>📋 Copy</button>
                                <button type="button" class="mini-btn" on:click={() => copyText(embedSnippet, 'Copied iframe embed widget!')}>🧩 Embed</button>
                                <a
                                    href="/qr.html?page={encodeURIComponent(`bible/en/${version}.html?ref=${encodeURIComponent(passage.reference)}&format=web`)}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="mini-btn link"
                                >
                                    📱 QR ↗
                                </a>
                                <a
                                    href="/bible/en/{version}.html?ref={encodeURIComponent(passage.reference)}&format=web"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="mini-btn link"
                                >
                                    Web View ↗
                                </a>
                            </div>
                        </div>

                        <div class="verses-list">
                            {#each passage.verses as v}
                                <p class="verse-line" class:highlighted={highlightVerse === v.verse}>
                                    <sup class="verse-num">{v.verse}</sup>
                                    <span>{v.text}</span>
                                </p>
                            {/each}
                        </div>
                    </article>

                    {#if compareMode && comparePassage}
                        <article class="scripture-card secondary-ver">
                            <div class="scripture-top">
                                <div>
                                    <h3>{comparePassage.reference}</h3>
                                    <span class="ver-tag alt">{comparePassage.version}</span>
                                </div>
                            </div>
                            <div class="verses-list">
                                {#each comparePassage.verses as v}
                                    <p class="verse-line" class:highlighted={highlightVerse === v.verse}>
                                        <sup class="verse-num">{v.verse}</sup>
                                        <span>{v.text}</span>
                                    </p>
                                {/each}
                            </div>
                        </article>
                    {/if}
                </div>
            {/if}

        <!-- MODE 2: FULL-BIBLE KEYWORD SEARCH -->
        {:else if mode === 'search'}
            <div class="lookup-card">
                <form class="lookup-form" on:submit|preventDefault={runSearch}>
                    <input
                        type="text"
                        bind:value={searchQuery}
                        placeholder="Search all 31,100+ verses in {version.toUpperCase()} (e.g. let there be light, shepherd, grace)..."
                    />
                    <button type="submit" class="primary-btn" disabled={searching}>
                        {searching ? 'Searching...' : 'Search'}
                    </button>
                </form>
                {#if searchTotal > 0}
                    <p class="search-meta">
                        Showing {searchResults.length} of {searchTotal.toLocaleString()} matching verses in {version.toUpperCase()}. Click any verse to read full chapter.
                    </p>
                {/if}
            </div>

            <div class="search-results">
                {#each searchResults as item (item.reference)}
                    <button
                        type="button"
                        class="result-card"
                        on:click={() => loadChapter(item.book, item.chapter, item.verse)}
                    >
                        <div class="result-ref">{item.reference} ({version.toUpperCase()})</div>
                        <div class="result-text">{item.text}</div>
                    </button>
                {/each}
                {#if !searching && searchResults.length === 0 && searchQuery.trim().length >= 2}
                    <div class="loading-box">No verses matched "{searchQuery}".</div>
                {/if}
            </div>

        <!-- MODE 3: REST API & CHURCH CMS EMBED REFERENCE -->
        {:else if mode === 'api'}
            <div class="api-panel">
                <h3>Worship Direct Bible API Endpoints</h3>
                <p class="api-desc">
                    Hosted natively on this server for both Manifest Tools and future Worship Direct church CMS websites — zero external rate limits.
                </p>

                <div class="endpoint-list">
                    <div class="endpoint-item">
                        <span class="method">GET</span>
                        <code>/api/bible/lookup?version={version}&amp;ref={encodeURIComponent(activeRef)}</code>
                        <a href="/api/bible/lookup?version={version}&ref={encodeURIComponent(activeRef)}" target="_blank" rel="noopener noreferrer" class="mini-btn link">Test ↗</a>
                    </div>
                    <div class="endpoint-item">
                        <span class="method">GET</span>
                        <code>/api/bible/lookup?version={version}&amp;ref={encodeURIComponent(activeRef)}&amp;format=txt</code>
                        <a href="/api/bible/lookup?version={version}&ref={encodeURIComponent(activeRef)}&format=txt" target="_blank" rel="noopener noreferrer" class="mini-btn link">Plain Text ↗</a>
                    </div>
                    <div class="endpoint-item">
                        <span class="method">GET</span>
                        <code>/api/bible/search?version={version}&amp;q=light&amp;limit=20</code>
                        <a href="/api/bible/search?version={version}&q=light&limit=20" target="_blank" rel="noopener noreferrer" class="mini-btn link">Test ↗</a>
                    </div>
                    <div class="endpoint-item">
                        <span class="method">GET</span>
                        <code>/bible/en/kjv.json</code> &amp; <code>/bible/en/asv.json</code>
                        <a href="/bible/en/{version}.json" target="_blank" rel="noopener noreferrer" class="mini-btn link">Static JSON ↗</a>
                    </div>
                </div>

                <h4>Embeddable Church Website Widget (HTML iframe)</h4>
                <pre class="code-block">{embedSnippet}</pre>
                <button type="button" class="primary-btn" on:click={() => copyText(embedSnippet, 'Copied iframe embed code!')}>
                    📋 Copy Embed Snippet
                </button>
            </div>
        {/if}
    {/if}
</section>

<style>
    .tools-view {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    .tools-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
    }

    .tools-kicker {
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.14em;
        color: #f59e0b;
        margin-bottom: 4px;
    }

    .tools-header h2 {
        margin: 0;
        font-size: 1.4rem;
    }

    .tools-subtitle {
        margin: 4px 0 0 0;
        font-size: 0.85rem;
        opacity: 0.78;
        line-height: 1.45;
    }

    .tools-subtitle a {
        color: #38bdf8;
    }

    .preset-pill {
        font-size: 0.74rem;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(245, 158, 11, 0.35);
        color: #fbbf24;
        text-transform: uppercase;
    }

    .planner-tool-card {
        background:
            radial-gradient(circle at top right, rgba(56, 189, 248, 0.14), transparent 55%),
            var(--modal-bg);
        border: 1px solid rgba(56, 189, 248, 0.4);
        border-radius: 12px;
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .planner-tool-head {
        display: flex;
        align-items: flex-start;
        gap: 12px;
    }

    .planner-tool-icon {
        font-size: 1.65rem;
        line-height: 1;
        flex-shrink: 0;
        margin-top: 2px;
    }

    .planner-tool-kicker {
        font-size: 0.68rem;
        font-weight: 800;
        letter-spacing: 0.12em;
        color: #38bdf8;
    }

    .planner-tool-head h3 {
        margin: 2px 0 3px 0;
        font-size: 1.12rem;
    }

    .planner-tool-head p {
        margin: 0;
        font-size: 0.84rem;
        opacity: 0.8;
        line-height: 1.4;
    }

    .planner-tool-links {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
    }

    .planner-primary-btn {
        display: inline-flex;
        align-items: center;
        text-decoration: none;
        background: linear-gradient(135deg, #0284c7, #2563eb);
        color: #fff;
        font-weight: 700;
        font-size: 0.84rem;
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid rgba(125, 211, 252, 0.45);
    }

    .planner-primary-btn:hover {
        filter: brightness(1.08);
    }

    .planner-chip {
        display: inline-flex;
        align-items: center;
        text-decoration: none;
        background: var(--container-bg);
        color: var(--text-color);
        border: 1px solid var(--border-color);
        font-weight: 600;
        font-size: 0.8rem;
        padding: 7px 11px;
        border-radius: 8px;
    }

    .planner-chip:hover {
        border-color: #38bdf8;
    }

    .bible-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        border-radius: 10px;
        padding: 10px 12px;
    }

    .mode-group, .version-group {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
    }

    .mode-group button, .ver-btn {
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        padding: 6px 12px;
        border-radius: 7px;
        font-size: 0.82rem;
        font-weight: 700;
        cursor: pointer;
    }

    .mode-group button.active {
        background: rgba(56, 189, 248, 0.18);
        border-color: #38bdf8;
        color: #38bdf8;
    }

    .ver-btn.active {
        background: rgba(245, 158, 11, 0.2);
        border-color: #f59e0b;
        color: #fbbf24;
    }

    .copy-toast {
        padding: 8px 12px;
        border-radius: 8px;
        background: rgba(16, 185, 129, 0.16);
        border: 1px solid rgba(52, 211, 153, 0.45);
        color: #34d399;
        font-size: 0.84rem;
        font-weight: 700;
    }

    .error-box, .disabled-card {
        padding: 12px 14px;
        border-radius: 8px;
        background: rgba(244, 63, 94, 0.14);
        border: 1px solid rgba(251, 113, 133, 0.45);
        color: #fda4af;
        font-size: 0.86rem;
    }

    .lookup-card {
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .lookup-form {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
    }

    .lookup-form input {
        flex: 1;
        min-width: 200px;
        padding: 9px 12px;
        border-radius: 8px;
        border: 1px solid var(--border-color);
        background: var(--input-bg);
        color: var(--text-color);
        font-size: 0.9rem;
    }

    .primary-btn {
        background: linear-gradient(135deg, #d97706, #b45309);
        color: #fffbeb;
        border: 1px solid rgba(251, 191, 36, 0.45);
        padding: 9px 16px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 0.86rem;
        cursor: pointer;
    }

    .quick-refs {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
    }

    .ref-chip {
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        opacity: 0.85;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 0.74rem;
        font-weight: 600;
        cursor: pointer;
    }
    .ref-chip:hover { border-color: #f59e0b; color: #fbbf24; opacity: 1; }

    .browser-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: center;
    }

    .browser-row select {
        background: var(--input-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        padding: 7px 10px;
        border-radius: 7px;
        font-size: 0.85rem;
    }

    .nav-btn {
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        padding: 7px 12px;
        border-radius: 7px;
        font-size: 0.82rem;
        font-weight: 700;
        cursor: pointer;
    }
    .nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }

    .loading-box {
        padding: 28px;
        text-align: center;
        border-radius: 10px;
        background: var(--modal-bg);
        border: 1px dashed var(--border-color);
        opacity: 0.8;
    }

    .passage-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 14px;
    }

    .passage-grid.dual {
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    }

    .scripture-card {
        background: var(--modal-bg);
        border: 1px solid rgba(245, 158, 11, 0.35);
        border-radius: 12px;
        padding: 18px 20px;
    }

    .scripture-card.secondary-ver {
        border-color: rgba(56, 189, 248, 0.35);
    }

    .scripture-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        border-bottom: 1px solid var(--border-color);
        padding-bottom: 12px;
        margin-bottom: 14px;
    }

    .scripture-top h3 {
        margin: 0;
        font-size: 1.2rem;
        display: inline;
        margin-right: 8px;
    }

    .ver-tag {
        font-size: 0.72rem;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(245, 158, 11, 0.16);
        color: #fbbf24;
    }
    .ver-tag.alt {
        background: rgba(56, 189, 248, 0.16);
        color: #38bdf8;
    }

    .scripture-actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
    }

    .mini-btn {
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        padding: 5px 10px;
        border-radius: 6px;
        font-size: 0.76rem;
        font-weight: 700;
        cursor: pointer;
        text-decoration: none;
    }
    .mini-btn:hover { border-color: #f59e0b; color: #fbbf24; }

    .verses-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .verse-line {
        margin: 0;
        font-size: 0.98rem;
        line-height: 1.65;
        padding: 4px 6px;
        border-radius: 6px;
    }

    .verse-line.highlighted {
        background: rgba(250, 204, 21, 0.16);
        border-left: 3px solid #facc15;
    }

    .verse-num {
        font-size: 0.74rem;
        font-weight: 800;
        color: #f59e0b;
        margin-right: 6px;
    }

    .search-meta {
        margin: 0;
        font-size: 0.8rem;
        opacity: 0.78;
    }

    .search-results {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .result-card {
        text-align: left;
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        border-radius: 10px;
        padding: 12px 14px;
        cursor: pointer;
        color: var(--text-color);
        transition: border-color 0.15s ease;
    }
    .result-card:hover { border-color: #f59e0b; }
    .result-ref {
        font-size: 0.8rem;
        font-weight: 800;
        color: #fbbf24;
        margin-bottom: 4px;
    }
    .result-text {
        font-size: 0.9rem;
        line-height: 1.48;
        opacity: 0.9;
    }

    .api-panel {
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    .api-panel h3, .api-panel h4 { margin: 0; }
    .api-desc { margin: 0; font-size: 0.86rem; opacity: 0.82; }

    .endpoint-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .endpoint-item {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        border-radius: 8px;
        padding: 9px 12px;
    }

    .method {
        font-size: 0.7rem;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 5px;
        background: rgba(16, 185, 129, 0.18);
        color: #34d399;
    }

    .endpoint-item code {
        font-size: 0.8rem;
        flex: 1;
        word-break: break-all;
    }

    .code-block {
        margin: 0;
        padding: 12px;
        border-radius: 8px;
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        font-size: 0.78rem;
        overflow-x: auto;
        white-space: pre-wrap;
        word-break: break-all;
    }
</style>
