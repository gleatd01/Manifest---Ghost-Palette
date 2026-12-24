<script>
    import { onMount, onDestroy } from 'svelte';
    import { user, currentView, siteConfig } from '../stores/appStore.js';

    const ADMIN_EMAIL = 'taylor.d.gleason@gmail.com';
    const CATEGORIES = ['Announcement', 'Update', 'Game Drop', 'Release', 'Community', 'Tip'];
    const ACCENTS = [
        { hex: '#38bdf8', name: 'Sky' },
        { hex: '#facc15', name: 'Gold' },
        { hex: '#34d399', name: 'Emerald' },
        { hex: '#a78bfa', name: 'Violet' },
        { hex: '#fb923c', name: 'Amber' },
        { hex: '#f43f5e', name: 'Crimson' }
    ];

    let posts = [];
    let loading = true;
    let errorMsg = '';
    let statusMsg = '';
    let activeFilter = 'All';
    let reelIndex = 0;
    let reelPaused = false;
    let reelTimer = null;

    // Admin composer modal state
    let showComposer = false;
    let editingPostId = null;
    let saving = false;
    let formError = '';
    let form = {
        title: '',
        summary: '',
        category: 'Announcement',
        accent_color: '#38bdf8',
        image_url: '',
        link_url: '',
        link_label: '',
        pinned: true
    };

    $: isAdmin = Boolean($user?.email && $user.email.toLowerCase() === ADMIN_EMAIL);

    $: featuredPosts = (() => {
        const pinned = posts.filter((p) => p.pinned);
        if (pinned.length >= 2) return pinned.slice(0, 6);
        return posts.slice(0, 5);
    })();

    $: if (reelIndex >= featuredPosts.length && featuredPosts.length > 0) {
        reelIndex = 0;
    }

    $: activeSlide = featuredPosts[reelIndex] || null;

    $: filteredPosts = activeFilter === 'All'
        ? posts
        : activeFilter === 'Changelogs'
            ? posts.filter((p) => p.source === 'changelog')
            : posts.filter((p) => p.category === activeFilter);

    onMount(() => {
        fetchNews();
        reelTimer = setInterval(() => {
            if (!reelPaused && !showComposer && featuredPosts.length > 1) {
                reelIndex = (reelIndex + 1) % featuredPosts.length;
            }
        }, 7000);
    });

    onDestroy(() => {
        if (reelTimer) clearInterval(reelTimer);
    });

    async function fetchNews() {
        loading = true;
        errorMsg = '';
        try {
            const res = await fetch('/api/news', { credentials: 'include' });
            if (res.ok) {
                const data = await res.json();
                posts = Array.isArray(data.posts) ? data.posts : [];
            } else {
                errorMsg = 'Could not load the News Reel right now.';
            }
        } catch (err) {
            errorMsg = 'Network error loading News Reel.';
        } finally {
            loading = false;
        }
    }

    function prevSlide() {
        if (featuredPosts.length < 2) return;
        reelIndex = (reelIndex - 1 + featuredPosts.length) % featuredPosts.length;
    }

    function nextSlide() {
        if (featuredPosts.length < 2) return;
        reelIndex = (reelIndex + 1) % featuredPosts.length;
    }

    function openCreateComposer() {
        editingPostId = null;
        formError = '';
        form = {
            title: '',
            summary: '',
            category: 'Announcement',
            accent_color: '#38bdf8',
            image_url: '',
            link_url: '',
            link_label: '',
            pinned: true
        };
        showComposer = true;
    }

    function openEditComposer(post) {
        editingPostId = post.id;
        formError = '';
        form = {
            title: post.title || '',
            summary: post.summary || '',
            category: post.category || 'Announcement',
            accent_color: post.accent_color || '#38bdf8',
            image_url: post.image_url || '',
            link_url: post.link_url || '',
            link_label: post.link_label || '',
            pinned: Boolean(post.pinned)
        };
        showComposer = true;
    }

    async function handleImageUpload(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        formError = '';
        try {
            const dataUrl = await compressImageToDataUrl(file, 1080, 0.82);
            form.image_url = dataUrl;
        } catch (err) {
            formError = 'Could not read image file. Try a PNG, JPG, or WebP.';
        }
    }

    function compressImageToDataUrl(file, maxDim, quality) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Read failed'));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error('Image decode failed'));
                img.onload = () => {
                    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                    const w = Math.max(1, Math.round(img.width * scale));
                    const h = Math.max(1, Math.round(img.height * scale));
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    async function submitPost() {
        formError = '';
        if (!form.title.trim() || !form.summary.trim()) {
            formError = 'Please enter both a headline and story details.';
            return;
        }
        saving = true;
        try {
            const url = editingPostId ? `/api/admin/news/${editingPostId}` : '/api/admin/news';
            const method = editingPostId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();
            if (!res.ok) {
                formError = data.error || 'Failed to save news post.';
            } else {
                showComposer = false;
                statusMsg = editingPostId ? 'News post updated!' : 'Published to the News Reel!';
                setTimeout(() => { statusMsg = ''; }, 4000);
                await fetchNews();
                reelIndex = 0;
            }
        } catch (err) {
            formError = 'Network error saving post.';
        } finally {
            saving = false;
        }
    }

    async function togglePin(post) {
        try {
            const res = await fetch(`/api/admin/news/${post.id}`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: post.title,
                    summary: post.summary,
                    category: post.category,
                    accent_color: post.accent_color,
                    image_url: post.image_url,
                    link_url: post.link_url,
                    link_label: post.link_label,
                    pinned: !post.pinned
                })
            });
            if (res.ok) {
                await fetchNews();
            }
        } catch (err) {}
    }

    async function deletePost(post) {
        if (!confirm(`Delete "${post.title}" from the News Reel?`)) return;
        try {
            const res = await fetch(`/api/admin/news/${post.id}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (res.ok) {
                statusMsg = 'News post deleted.';
                setTimeout(() => { statusMsg = ''; }, 3500);
                await fetchNews();
            }
        } catch (err) {}
    }

    function formatDate(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        const diffMs = Date.now() - d.getTime();
        const mins = Math.floor(diffMs / 60000);
        if (mins < 2) return 'Just now';
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        const days = Math.floor(hrs / 24);
        if (days < 7) return `${days}d ago`;
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
</script>

<section class="news-reel-page">
    <!-- Top Masthead -->
    <div class="reel-masthead">
        <div>
            <div class="live-kicker">
                <span class="live-dot"></span>
                MANIFEST NEWS REEL
            </div>
            <h2>Latest Updates &amp; Highlights</h2>
        </div>

        <div class="masthead-actions">
            {#if $siteConfig.features.tools && $siteConfig.features.bible}
                <button class="bible-quick-btn" on:click={() => ($currentView = 'tools')}>
                    📖 Bible Tools
                </button>
            {/if}
            {#if isAdmin}
                <button class="post-btn" on:click={openCreateComposer}>
                    ✦ Post to News Reel
                </button>
            {/if}
        </div>
    </div>

    {#if statusMsg}
        <div class="status-banner">{statusMsg}</div>
    {/if}
    {#if errorMsg}
        <div class="error-banner">{errorMsg}</div>
    {/if}

    <!-- Featured Auto-Advancing Hero News Reel -->
    {#if loading}
        <div class="reel-skeleton">Loading latest stories...</div>
    {:else if activeSlide}
        <div
            class="hero-reel"
            style="--accent: {activeSlide.accent_color || '#38bdf8'};"
            role="region"
            aria-label="Featured News Reel"
            on:mouseenter={() => (reelPaused = true)}
            on:mouseleave={() => (reelPaused = false)}
        >
            {#if activeSlide.image_url}
                <div class="hero-media">
                    <img src={activeSlide.image_url} alt={activeSlide.title} />
                </div>
            {/if}

            <div class="hero-body">
                <div class="hero-meta">
                    <span class="category-pill">{activeSlide.category}</span>
                    {#if activeSlide.source === 'changelog'}
                        <span class="changelog-pill">📜 Changelog</span>
                    {/if}
                    {#if activeSlide.pinned}
                        <span class="pin-pill">📌 Pinned</span>
                    {/if}
                    <span class="meta-text">By {activeSlide.author_name || 'Admin'} · {formatDate(activeSlide.created_at)}</span>
                </div>

                <h3 class="hero-title">{activeSlide.title}</h3>
                <p class="hero-summary">{activeSlide.summary}</p>

                <div class="hero-footer">
                    <div class="hero-cta-group">
                        {#if activeSlide.link_url}
                            <a
                                href={activeSlide.link_url}
                                target={activeSlide.link_url.startsWith('http') ? '_blank' : undefined}
                                rel={activeSlide.link_url.startsWith('http') ? 'noopener noreferrer' : undefined}
                                class="cta-btn"
                            >
                                {activeSlide.link_label || 'Read More →'}
                            </a>
                        {/if}
                        {#if isAdmin && activeSlide.source !== 'changelog'}
                            <button class="mini-admin-btn" on:click={() => openEditComposer(activeSlide)}>Edit</button>
                            <button class="mini-admin-btn" on:click={() => togglePin(activeSlide)}>
                                {activeSlide.pinned ? 'Unpin' : 'Pin'}
                            </button>
                        {/if}
                    </div>

                    {#if featuredPosts.length > 1}
                        <div class="reel-controls">
                            <button class="reel-arrow" on:click={prevSlide} aria-label="Previous story">‹</button>
                            <div class="reel-dots">
                                {#each featuredPosts as slide, idx (slide.id)}
                                    <button
                                        class="reel-dot"
                                        class:active={idx === reelIndex}
                                        on:click={() => (reelIndex = idx)}
                                        aria-label="View story {idx + 1}"
                                    ></button>
                                {/each}
                            </div>
                            <button class="reel-arrow" on:click={nextSlide} aria-label="Next story">›</button>
                        </div>
                    {/if}
                </div>
            </div>
        </div>
    {:else}
        <div class="empty-reel">
            <h3>No stories on the News Reel yet</h3>
            <p>{isAdmin ? 'Click "Post to News Reel" above to publish your first headline!' : 'Check back soon for new Manifest announcements and drops.'}</p>
        </div>
    {/if}

    <!-- Quick-Launch App Dock (Feature-Flag Controlled) -->
    <div class="app-dock">
        {#if $siteConfig.features.planner}
            <div class="dock-card planner-dock">
                <div class="dock-header">
                    <div class="dock-icon">📋</div>
                    <div>
                        <h3>Manifest Planner</h3>
                        <p>Dedicated Task List, Schedule Calendar, Agenda, Gantt &amp; Study Mode app.</p>
                    </div>
                </div>
                <div class="dock-links">
                    <a href="/planner/?view=list" class="dock-primary-btn">Open Planner ↗</a>
                    <a href="/planner/?view=calendar" class="dock-chip">📅 Schedule</a>
                    <a href="/planner/?view=agenda" class="dock-chip">🗓️ Agenda</a>
                    <a href="/planner/?view=gantt" class="dock-chip">📊 Gantt</a>
                </div>
            </div>
        {/if}

        {#if $siteConfig.features.tools && $siteConfig.features.bible}
            <div class="dock-card tools-dock">
                <div class="dock-header">
                    <div class="dock-icon">📖</div>
                    <div>
                        <h3>Worship Direct Bible &amp; Tools</h3>
                        <p>KJV &amp; ASV Scripture lookup, full-Bible search, REST API &amp; embeddable church widgets.</p>
                    </div>
                </div>
                <div class="dock-links">
                    <button class="dock-primary-btn tools-btn" on:click={() => ($currentView = 'tools')}>
                        Open Bible Tool →
                    </button>
                    <a href="/bible/en/kjv.html?ref=John%203:16&format=web" target="_blank" rel="noopener noreferrer" class="dock-chip">KJV Web ↗</a>
                    <a href="/bible/en/asv.html?ref=Psalm%2023&format=web" target="_blank" rel="noopener noreferrer" class="dock-chip">ASV Web ↗</a>
                </div>
            </div>
        {/if}

        {#if $siteConfig.features.games}
            <div class="dock-card games-dock">
                <div class="dock-header">
                    <div class="dock-icon">🎮</div>
                    <div>
                        <h3>Manifest Games Hub</h3>
                        <p>Genesis Worlds, Python.io, Typing Quest, PianoTeacher, Woodsman &amp; TaoRPG.</p>
                    </div>
                </div>
                <div class="dock-links">
                    <button class="dock-primary-btn games-btn" on:click={() => ($currentView = 'games')}>
                        Browse All Games →
                    </button>
                    <a href="/cosmos/" class="dock-chip">🪐 Cosmos</a>
                    <a href="/python/" class="dock-chip">🐍 Python.io</a>
                    <a href="/typing/" class="dock-chip">⌨️ Typing</a>
                </div>
            </div>
        {/if}
    </div>

    <!-- Category Filter Strip -->
    <div class="feed-header">
        <h3>News Feed</h3>
        <div class="filter-pills">
            <button class="filter-pill" class:active={activeFilter === 'All'} on:click={() => (activeFilter = 'All')}>
                All ({posts.length})
            </button>
            {#if $siteConfig.features.newsChangelogs}
                <button
                    class="filter-pill"
                    class:active={activeFilter === 'Changelogs'}
                    on:click={() => (activeFilter = 'Changelogs')}
                >
                    📜 Changelogs ({posts.filter((p) => p.source === 'changelog').length})
                </button>
            {/if}
            {#each CATEGORIES as cat}
                <button
                    class="filter-pill"
                    class:active={activeFilter === cat}
                    on:click={() => (activeFilter = cat)}
                >
                    {cat}
                </button>
            {/each}
        </div>
    </div>

    <!-- Full Story Stream -->
    <div class="story-grid">
        {#each filteredPosts as post (post.id)}
            <article class="story-card" style="--accent: {post.accent_color || '#38bdf8'};">
                {#if post.image_url}
                    <div class="story-thumb">
                        <img src={post.image_url} alt={post.title} />
                    </div>
                {/if}
                <div class="story-content">
                    <div class="story-meta">
                        <span class="category-pill small">{post.category}</span>
                        {#if post.source === 'changelog'}
                            <span class="changelog-pill small">📜 Changelog</span>
                        {/if}
                        {#if post.pinned}
                            <span class="pin-pill small">📌 Pinned</span>
                        {/if}
                        <span class="meta-text">{post.author_name || 'Admin'} · {formatDate(post.created_at)}</span>
                    </div>
                    <h4>{post.title}</h4>
                    <p>{post.summary}</p>
                    <div class="story-actions">
                        {#if post.link_url}
                            <a
                                href={post.link_url}
                                target={post.link_url.startsWith('http') ? '_blank' : undefined}
                                rel={post.link_url.startsWith('http') ? 'noopener noreferrer' : undefined}
                                class="story-link"
                            >
                                {post.link_label || 'Open Link →'}
                            </a>
                        {/if}
                        {#if isAdmin && post.source !== 'changelog'}
                            <div class="admin-card-actions">
                                <button class="mini-admin-btn" on:click={() => togglePin(post)}>
                                    {post.pinned ? 'Unpin' : 'Pin'}
                                </button>
                                <button class="mini-admin-btn" on:click={() => openEditComposer(post)}>Edit</button>
                                <button class="mini-admin-btn danger" on:click={() => deletePost(post)}>Delete</button>
                            </div>
                        {/if}
                    </div>
                </div>
            </article>
        {/each}
    </div>
</section>

<!-- Admin News Reel Composer Modal -->
{#if showComposer && isAdmin}
    <div class="composer-overlay" on:click={() => (showComposer = false)} role="presentation">
        <div class="composer-modal" on:click|stopPropagation role="dialog" aria-modal="true" aria-label="Post to News Reel">
            <div class="composer-top">
                <h3>{editingPostId ? 'Edit News Reel Story' : 'Post to Manifest News Reel'}</h3>
                <button class="close-x" on:click={() => (showComposer = false)}>✕</button>
            </div>

            {#if formError}
                <div class="error-banner">{formError}</div>
            {/if}

            <div class="form-group">
                <label for="news-title">Headline</label>
                <input
                    id="news-title"
                    type="text"
                    bind:value={form.title}
                    maxlength="200"
                    placeholder="e.g., New Weekly Challenge or Platform Update..."
                />
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label for="news-category">Category</label>
                    <select id="news-category" bind:value={form.category}>
                        {#each CATEGORIES as cat}
                            <option value={cat}>{cat}</option>
                        {/each}
                    </select>
                </div>

                <div class="form-group">
                    <span class="field-label">Accent Glow</span>
                    <div class="swatch-row">
                        {#each ACCENTS as swatch}
                            <button
                                type="button"
                                class="swatch-btn"
                                class:selected={form.accent_color === swatch.hex}
                                style="background: {swatch.hex};"
                                title={swatch.name}
                                on:click={() => (form.accent_color = swatch.hex)}
                            ></button>
                        {/each}
                    </div>
                </div>
            </div>

            <div class="form-group">
                <label for="news-summary">Story Content</label>
                <textarea
                    id="news-summary"
                    rows="4"
                    bind:value={form.summary}
                    maxlength="4000"
                    placeholder="Write the update, patch notes, or announcement..."
                ></textarea>
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label for="news-link-url">Action Link URL (optional)</label>
                    <input
                        id="news-link-url"
                        type="text"
                        bind:value={form.link_url}
                        placeholder="/planner/ or /cosmos/ or https://..."
                    />
                </div>
                <div class="form-group">
                    <label for="news-link-label">Button Label (optional)</label>
                    <input
                        id="news-link-label"
                        type="text"
                        bind:value={form.link_label}
                        placeholder="Open Now →"
                    />
                </div>
            </div>

            <div class="form-group">
                <label for="news-img-url">Cover Image URL or Upload Photo (optional)</label>
                <div class="img-input-row">
                    <input
                        id="news-img-url"
                        type="text"
                        bind:value={form.image_url}
                        placeholder="https://... or upload image"
                    />
                    <label class="upload-pill">
                        📷 Upload
                        <input type="file" accept="image/*" on:change={handleImageUpload} hidden />
                    </label>
                </div>
                {#if form.image_url}
                    <div class="img-preview">
                        <img src={form.image_url} alt="Cover preview" />
                        <button type="button" class="remove-img" on:click={() => (form.image_url = '')}>Remove</button>
                    </div>
                {/if}
            </div>

            <label class="pin-checkbox">
                <input type="checkbox" bind:checked={form.pinned} />
                <span>📌 Pin to Top Featured News Reel</span>
            </label>

            <div class="composer-actions">
                <button type="button" class="cancel-btn" on:click={() => (showComposer = false)}>Cancel</button>
                <button type="button" class="publish-btn" disabled={saving} on:click={submitPost}>
                    {saving ? 'Publishing...' : editingPostId ? 'Save Changes' : 'Publish Story'}
                </button>
            </div>
        </div>
    </div>
{/if}

<style>
    .news-reel-page {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .reel-masthead {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 12px;
        flex-wrap: wrap;
    }

    .live-kicker {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.14em;
        color: #38bdf8;
        margin-bottom: 4px;
    }

    .live-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #38bdf8;
        box-shadow: 0 0 10px #38bdf8;
    }

    .reel-masthead h2 {
        margin: 0;
        font-size: 1.45rem;
        color: var(--text-color);
    }

    .post-btn {
        background: linear-gradient(135deg, #f59e0b, #d97706);
        color: #111827;
        border: none;
        padding: 9px 16px;
        border-radius: 8px;
        font-weight: 800;
        font-size: 0.86rem;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(245, 158, 11, 0.3);
        transition: transform 0.12s ease, filter 0.15s ease;
    }
    .post-btn:hover { filter: brightness(1.08); transform: translateY(-1px); }

    .masthead-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }

    .bible-quick-btn {
        background: rgba(245, 158, 11, 0.16);
        color: #fbbf24;
        border: 1px solid rgba(245, 158, 11, 0.45);
        padding: 8px 14px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 0.85rem;
        cursor: pointer;
        transition: filter 0.15s ease, transform 0.12s ease;
    }
    .bible-quick-btn:hover { filter: brightness(1.12); transform: translateY(-1px); }

    .status-banner {
        padding: 10px 14px;
        border-radius: 8px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(52, 211, 153, 0.4);
        color: #34d399;
        font-weight: 600;
        font-size: 0.86rem;
    }

    .error-banner {
        padding: 10px 14px;
        border-radius: 8px;
        background: rgba(244, 63, 94, 0.14);
        border: 1px solid rgba(251, 113, 133, 0.45);
        color: #fda4af;
        font-weight: 600;
        font-size: 0.86rem;
    }

    .reel-skeleton, .empty-reel {
        padding: 32px;
        text-align: center;
        border-radius: 12px;
        background: var(--modal-bg);
        border: 1px dashed var(--border-color);
        opacity: 0.8;
    }

    .hero-reel {
        position: relative;
        border-radius: 14px;
        overflow: hidden;
        border: 1.5px solid color-mix(in srgb, var(--accent) 55%, var(--border-color));
        background:
            radial-gradient(circle at top right, color-mix(in srgb, var(--accent) 18%, transparent), transparent 52%),
            var(--modal-bg);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.25);
    }

    .hero-media {
        width: 100%;
        max-height: 260px;
        overflow: hidden;
        border-bottom: 1px solid var(--border-color);
        background: #0b0f19;
    }

    .hero-media img {
        width: 100%;
        height: 260px;
        object-fit: cover;
        display: block;
    }

    .hero-body {
        padding: 20px 22px;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .hero-meta, .story-meta {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
    }

    .category-pill {
        font-size: 0.72rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        padding: 3px 10px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--accent) 18%, transparent);
        border: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
        color: var(--accent);
    }

    .category-pill.small {
        font-size: 0.66rem;
        padding: 2px 8px;
    }

    .pin-pill {
        font-size: 0.72rem;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
        background: rgba(250, 204, 21, 0.14);
        border: 1px solid rgba(250, 204, 21, 0.4);
        color: #facc15;
    }

    .pin-pill.small {
        font-size: 0.66rem;
        padding: 2px 7px;
    }

    .changelog-pill {
        font-size: 0.72rem;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
        background: rgba(167, 139, 250, 0.16);
        border: 1px solid rgba(167, 139, 250, 0.42);
        color: #c4b5fd;
    }

    .changelog-pill.small {
        font-size: 0.66rem;
        padding: 2px 7px;
    }

    .meta-text {
        font-size: 0.76rem;
        color: var(--text-color);
        opacity: 0.65;
    }

    .hero-title {
        margin: 0;
        font-size: 1.4rem;
        line-height: 1.25;
        color: var(--text-color);
    }

    .hero-summary {
        margin: 0;
        font-size: 0.94rem;
        line-height: 1.55;
        color: var(--text-color);
        opacity: 0.88;
        white-space: pre-line;
    }

    .hero-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-top: 6px;
    }

    .hero-cta-group {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }

    .cta-btn {
        display: inline-flex;
        align-items: center;
        text-decoration: none;
        padding: 9px 16px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 0.86rem;
        background: var(--accent);
        color: #090d16;
        transition: filter 0.15s ease;
    }
    .cta-btn:hover { filter: brightness(1.1); }

    .reel-controls {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .reel-arrow {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1px solid var(--border-color);
        background: var(--container-bg);
        color: var(--text-color);
        font-size: 1.1rem;
        line-height: 1;
        cursor: pointer;
    }
    .reel-arrow:hover { border-color: var(--accent); }

    .reel-dots {
        display: flex;
        gap: 6px;
        align-items: center;
    }

    .reel-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        border: none;
        padding: 0;
        background: var(--border-color);
        cursor: pointer;
        transition: width 0.2s ease, background 0.2s ease;
    }
    .reel-dot.active {
        width: 22px;
        background: var(--accent);
    }

    /* App Dock */
    .app-dock {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 12px;
    }

    .dock-card {
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 15px 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .planner-dock {
        border-color: rgba(56, 189, 248, 0.42);
        background: radial-gradient(circle at top right, rgba(56, 189, 248, 0.1), transparent 55%), var(--modal-bg);
    }

    .games-dock {
        border-color: rgba(52, 211, 153, 0.42);
        background: radial-gradient(circle at top right, rgba(52, 211, 153, 0.1), transparent 55%), var(--modal-bg);
    }

    .tools-dock {
        border-color: rgba(245, 158, 11, 0.45);
        background: radial-gradient(circle at top right, rgba(245, 158, 11, 0.12), transparent 55%), var(--modal-bg);
    }

    .dock-header {
        display: flex;
        gap: 12px;
        align-items: flex-start;
    }

    .dock-icon {
        font-size: 1.65rem;
        line-height: 1;
    }

    .dock-header h3 {
        margin: 0;
        font-size: 1.05rem;
        color: var(--text-color);
    }

    .dock-header p {
        margin: 3px 0 0 0;
        font-size: 0.8rem;
        opacity: 0.78;
        line-height: 1.4;
    }

    .dock-links {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        align-items: center;
    }

    .dock-primary-btn {
        display: inline-flex;
        align-items: center;
        text-decoration: none;
        background: linear-gradient(135deg, #0284c7, #2563eb);
        color: #f8fafc;
        border: none;
        padding: 7px 13px;
        border-radius: 7px;
        font-size: 0.82rem;
        font-weight: 700;
        cursor: pointer;
    }
    .dock-primary-btn.games-btn {
        background: linear-gradient(135deg, #059669, #0284c7);
    }

    .dock-primary-btn.tools-btn {
        background: linear-gradient(135deg, #d97706, #b45309);
    }

    .dock-chip {
        text-decoration: none;
        font-size: 0.76rem;
        font-weight: 600;
        padding: 6px 10px;
        border-radius: 7px;
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
    }
    .dock-chip:hover { border-color: #38bdf8; }

    /* Feed */
    .feed-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 4px;
    }

    .feed-header h3 {
        margin: 0;
        font-size: 1.1rem;
    }

    .filter-pills {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
    }

    .filter-pill {
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        opacity: 0.78;
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 600;
        cursor: pointer;
    }
    .filter-pill.active {
        opacity: 1;
        background: rgba(56, 189, 248, 0.16);
        border-color: #38bdf8;
        color: #38bdf8;
    }

    .story-grid {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .story-card {
        display: flex;
        gap: 14px;
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        border-left: 4px solid var(--accent);
        border-radius: 10px;
        padding: 15px 16px;
    }

    .story-thumb {
        width: 112px;
        height: 86px;
        border-radius: 8px;
        overflow: hidden;
        flex-shrink: 0;
        background: #0b0f19;
    }
    .story-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }

    .story-content {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .story-content h4 {
        margin: 0;
        font-size: 1.05rem;
        color: var(--text-color);
    }

    .story-content p {
        margin: 0;
        font-size: 0.87rem;
        line-height: 1.5;
        opacity: 0.85;
        white-space: pre-line;
    }

    .story-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 4px;
    }

    .story-link {
        text-decoration: none;
        font-size: 0.82rem;
        font-weight: 700;
        color: var(--accent);
    }
    .story-link:hover { text-decoration: underline; }

    .admin-card-actions {
        display: flex;
        gap: 6px;
        margin-left: auto;
    }

    .mini-admin-btn {
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        padding: 4px 9px;
        border-radius: 6px;
        font-size: 0.74rem;
        font-weight: 600;
        cursor: pointer;
    }
    .mini-admin-btn:hover { border-color: #f59e0b; color: #f59e0b; }
    .mini-admin-btn.danger:hover { border-color: #f43f5e; color: #fb7185; }

    /* Composer Modal */
    .composer-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        z-index: 300;
    }

    .composer-modal {
        width: 100%;
        max-width: 560px;
        max-height: 90dvh;
        overflow-y: auto;
        background: var(--container-bg);
        border: 1.5px solid #f59e0b;
        border-radius: 14px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 13px;
        box-sizing: border-box;
    }

    .composer-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .composer-top h3 { margin: 0; color: #f59e0b; }
    .close-x {
        background: none;
        border: none;
        color: var(--text-color);
        font-size: 1.1rem;
        cursor: pointer;
    }

    .form-group {
        display: flex;
        flex-direction: column;
        gap: 5px;
        flex: 1;
    }

    .form-group label, .field-label {
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--text-color);
        opacity: 0.85;
    }

    .form-group input, .form-group select, .form-group textarea {
        background: var(--input-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        border-radius: 7px;
        padding: 9px 11px;
        font-size: 0.88rem;
        font-family: inherit;
        box-sizing: border-box;
        width: 100%;
    }

    .form-row {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
    }

    .swatch-row {
        display: flex;
        gap: 8px;
        align-items: center;
        padding-top: 4px;
    }

    .swatch-btn {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 2px solid transparent;
        cursor: pointer;
    }
    .swatch-btn.selected {
        border-color: #fff;
        box-shadow: 0 0 0 2px #f59e0b;
    }

    .img-input-row {
        display: flex;
        gap: 8px;
        align-items: center;
    }

    .upload-pill {
        display: inline-flex;
        align-items: center;
        white-space: nowrap;
        padding: 8px 12px;
        border-radius: 7px;
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        cursor: pointer;
        font-size: 0.8rem;
        font-weight: 700;
    }

    .img-preview {
        margin-top: 6px;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    .img-preview img {
        width: 110px;
        height: 64px;
        object-fit: cover;
        border-radius: 6px;
        border: 1px solid var(--border-color);
    }
    .remove-img {
        background: none;
        border: 1px solid var(--border-color);
        color: #fb7185;
        padding: 4px 10px;
        border-radius: 6px;
        font-size: 0.76rem;
        cursor: pointer;
    }

    .pin-checkbox {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
    }

    .composer-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 4px;
    }

    .cancel-btn {
        background: var(--btn-secondary-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        padding: 9px 15px;
        border-radius: 8px;
        font-weight: 600;
        cursor: pointer;
    }

    .publish-btn {
        background: linear-gradient(135deg, #f59e0b, #d97706);
        border: none;
        color: #111827;
        padding: 9px 18px;
        border-radius: 8px;
        font-weight: 800;
        cursor: pointer;
    }
    .publish-btn:disabled { opacity: 0.6; cursor: not-allowed; }

    @media (max-width: 640px) {
        .hero-body { padding: 15px; }
        .hero-title { font-size: 1.2rem; }
        .story-card { flex-direction: column; }
        .story-thumb { width: 100%; height: 145px; }
    }
</style>
