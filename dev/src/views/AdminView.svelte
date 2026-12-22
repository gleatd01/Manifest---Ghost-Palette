<script>
    import { onMount } from 'svelte';
    import { user } from '../stores/appStore.js';

    let usersList = [];
    let loading = true;
    let errorMsg = '';
    let successMsg = '';

    // PianoTeacher MusicXML Database Manager state
    let dbSongs = [];
    let localReferenceCount = 0;
    let songsLoading = false;
    let songsError = '';
    let songsSuccess = '';
    let songSearch = '';
    let songLevelFilter = 'all';

    let uploadFiles = [];
    let fileInputEl;
    let uploading = false;
    let syncing = false;
    let upTitle = '';
    let upCategory = "Nursery Rhymes & Children's Classics";
    let upSource = '';
    let upLicense = 'Public Domain';
    let upDifficulty = 'auto';
    let upOrder = '';
    let upSkillFocus = '';

    let editingSongId = null;
    let editForm = {
        title: '',
        composer: '',
        category: '',
        source: '',
        license: '',
        difficulty_level: 1,
        difficulty_order: 1,
        skill_focus: ''
    };

    const SONG_CATEGORIES = [
        "Nursery Rhymes & Children's Classics",
        'Christmas Carols & Holiday',
        "Children's Church & Hymns",
        'Folk & Patriotic Favorites',
        'Easy Classical & Piano',
        'Custom'
    ];

    const ADMIN_EMAIL = 'taylor.d.gleason@gmail.com';
    const isDevEnv = typeof window !== 'undefined' && window.location.pathname.startsWith('/dev');

    $: isAdmin = $user?.email && $user.email.toLowerCase() === ADMIN_EMAIL;

    $: filteredSongs = dbSongs.filter((s) => {
        const matchesLvl = songLevelFilter === 'all' || String(s.difficulty_level) === songLevelFilter;
        const q = songSearch.trim().toLowerCase();
        const matchesQ = !q ||
            (s.title || '').toLowerCase().includes(q) ||
            (s.composer || '').toLowerCase().includes(q) ||
            (s.category || '').toLowerCase().includes(q) ||
            (s.source || '').toLowerCase().includes(q);
        return matchesLvl && matchesQ;
    });

    function switchEnvironment(targetPath) {
        window.location.href = targetPath;
    }

    onMount(() => {
        if (isAdmin) {
            fetchUsers();
            fetchDbSongs();
        } else {
            loading = false;
        }
    });

    async function fetchUsers() {
        loading = true;
        errorMsg = '';
        try {
            const res = await fetch('/api/admin/users');
            if (res.ok) {
                usersList = await res.json();
            } else {
                const err = await res.json();
                errorMsg = err.error || 'Failed to fetch users';
            }
        } catch (e) {
            errorMsg = 'Network error loading admin user list';
        } finally {
            loading = false;
        }
    }

    async function updatePlan(userId, newPlan) {
        errorMsg = '';
        successMsg = '';
        try {
            const res = await fetch(`/api/admin/users/${userId}/plan`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ plan_type: newPlan })
            });
            if (res.ok) {
                const data = await res.json();
                successMsg = `Updated user ${data.user.username || data.user.id} plan to ${data.user.plan_type.toUpperCase()}`;
                fetchUsers();
            } else {
                const err = await res.json();
                errorMsg = err.error || 'Failed to update user plan';
            }
        } catch (e) {
            errorMsg = 'Network error updating user plan';
        }
    }

    // --- PianoTeacher MusicXML DB Actions ---
    async function fetchDbSongs() {
        songsLoading = true;
        songsError = '';
        try {
            const res = await fetch('/api/admin/pianoteacher/songs');
            if (res.ok) {
                const data = await res.json();
                dbSongs = data.songs || [];
                localReferenceCount = data.localReferenceCount ?? 0;
            } else {
                const err = await res.json();
                songsError = err.error || 'Failed to load MusicXML library';
            }
        } catch (e) {
            songsError = 'Network error loading MusicXML library';
        } finally {
            songsLoading = false;
        }
    }

    function handleFilePick(e) {
        uploadFiles = Array.from(e.target.files || []);
    }

    async function uploadMusicXmlToDb() {
        songsError = '';
        songsSuccess = '';
        if (!uploadFiles || uploadFiles.length === 0) {
            songsError = 'Select at least one .musicxml, .xml, or .mxl file first.';
            return;
        }
        uploading = true;
        try {
            const fd = new FormData();
            for (const f of uploadFiles) fd.append('files', f);
            if (uploadFiles.length === 1 && upTitle.trim()) fd.append('title', upTitle.trim());
            fd.append('category', upCategory);
            if (upSource.trim()) fd.append('source', upSource.trim());
            fd.append('license', upLicense.trim() || 'Public Domain');
            if (upDifficulty !== 'auto') fd.append('difficulty_level', upDifficulty);
            if (uploadFiles.length === 1 && upOrder.trim()) fd.append('difficulty_order', upOrder.trim());
            if (uploadFiles.length === 1 && upSkillFocus.trim()) fd.append('skill_focus', upSkillFocus.trim());

            const res = await fetch('/api/admin/pianoteacher/songs', {
                method: 'POST',
                body: fd
            });
            const data = await res.json();
            if (res.ok) {
                const okCount = (data.uploaded || []).length;
                const errCount = (data.errors || []).length;
                songsSuccess = `Uploaded ${okCount} MusicXML song(s) to database & local reference folder${errCount ? ` (${errCount} skipped: ${data.errors.map(x => `${x.file}: ${x.error}`).join('; ')})` : ''}.`;
                uploadFiles = [];
                if (fileInputEl) fileInputEl.value = '';
                upTitle = '';
                upOrder = '';
                upSkillFocus = '';
                await fetchDbSongs();
            } else {
                songsError = data.error || 'MusicXML upload failed';
            }
        } catch (e) {
            songsError = 'Network error uploading MusicXML files';
        } finally {
            uploading = false;
        }
    }

    async function syncLocalReferenceSongs() {
        songsError = '';
        songsSuccess = '';
        syncing = true;
        try {
            const res = await fetch('/api/admin/pianoteacher/sync-local', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ overwrite: false })
            });
            const data = await res.json();
            if (res.ok) {
                songsSuccess = `Synced local reference MusicXML files → DB: ${data.inserted} inserted, ${data.skipped} already present (${data.totalLocal} in catalog).`;
                await fetchDbSongs();
            } else {
                songsError = data.error || 'Sync failed';
            }
        } catch (e) {
            songsError = 'Network error syncing local MusicXML files';
        } finally {
            syncing = false;
        }
    }

    function startEditSong(song) {
        editingSongId = song.id;
        editForm = {
            title: song.title || '',
            composer: song.composer || '',
            category: song.category || 'Public Domain',
            source: song.source || '',
            license: song.license || 'Public Domain',
            difficulty_level: song.difficulty_level || 1,
            difficulty_order: song.difficulty_order || 1,
            skill_focus: song.skill_focus || ''
        };
    }

    function cancelEditSong() {
        editingSongId = null;
    }

    async function saveSongMetadata(songId) {
        songsError = '';
        songsSuccess = '';
        try {
            const res = await fetch(`/api/admin/pianoteacher/songs/${songId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...editForm,
                    difficulty_level: Number(editForm.difficulty_level),
                    difficulty_order: Number(editForm.difficulty_order)
                })
            });
            const data = await res.json();
            if (res.ok) {
                songsSuccess = `Updated metadata for "${data.song.title}".`;
                editingSongId = null;
                await fetchDbSongs();
            } else {
                songsError = data.error || 'Failed to update song';
            }
        } catch (e) {
            songsError = 'Network error saving song metadata';
        }
    }

    async function deleteDbSong(song) {
        if (!confirm(`Remove "${song.title}" from the shared PianoTeacher database?`)) return;
        songsError = '';
        songsSuccess = '';
        try {
            const res = await fetch(`/api/admin/pianoteacher/songs/${song.id}`, { method: 'DELETE' });
            const data = await res.json();
            if (res.ok) {
                songsSuccess = `Deleted "${song.title}" from database.`;
                await fetchDbSongs();
            } else {
                songsError = data.error || 'Failed to delete song';
            }
        } catch (e) {
            songsError = 'Network error deleting song';
        }
    }
</script>

<div class="admin-card">
    <h2>Admin Dashboard - API Paid Tier Management</h2>
    <p class="subtitle">Access restricted to: <code>{ADMIN_EMAIL}</code></p>

    {#if !isAdmin}
        <div class="alert danger">
            Access Denied: You must be logged in as <strong>{ADMIN_EMAIL}</strong> to view this page.
        </div>
    {:else}
        <div class="env-switch-card">
            <div>
                <h3 style="margin: 0 0 4px 0; font-size: 1rem;">Environment Switcher (iPad / Web App)</h3>
                <p style="margin: 0; font-size: 0.85rem; color: #888;">
                    Currently running: <span class="badge {isDevEnv ? 'warning' : 'success'}">{isDevEnv ? 'DEV (/dev/)' : 'PRODUCTION (/)'}</span>
                </p>
            </div>
            <div style="display: flex; gap: 10px;">
                {#if isDevEnv}
                    <button class="btn pro-btn" on:click={() => switchEnvironment('/')}>
                        🏠 Switch to Production (/)
                    </button>
                {:else}
                    <button class="btn env-dev-btn" on:click={() => switchEnvironment('/dev/')}>
                        🧪 Switch to Dev Environment (/dev/)
                    </button>
                {/if}
            </div>
        </div>

        {#if errorMsg}
            <div class="alert danger">{errorMsg}</div>
        {/if}
        {#if successMsg}
            <div class="alert success">{successMsg}</div>
        {/if}

        {#if loading}
            <p>Loading user accounts...</p>
        {:else}
            <div class="table-container">
                <table class="user-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Username</th>
                            <th>Email</th>
                            <th>Offline Tokens (Google Drive Server Access)</th>
                            <th>Current Plan</th>
                            <th>Admin Manual Override Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each usersList as u}
                            <tr>
                                <td>{u.id}</td>
                                <td>{u.username || 'N/A'}</td>
                                <td>{u.email || 'N/A'}</td>
                                <td>
                                    {#if u.has_offline_token}
                                        <span class="badge success">Active Stored Token</span>
                                    {:else}
                                        <span class="badge warning">No Refresh Token</span>
                                    {/if}
                                </td>
                                <td>
                                    <span class="badge {u.plan_type === 'pro' || u.plan_type === 'paid' ? 'pro' : 'free'}">
                                        {(u.plan_type || 'free').toUpperCase()}
                                    </span>
                                </td>
                                <td>
                                    {#if u.plan_type === 'pro' || u.plan_type === 'paid'}
                                        <button class="btn danger-btn" on:click={() => updatePlan(u.id, 'free')}>
                                            Remove Paid Tier Access
                                        </button>
                                    {:else}
                                        <button class="btn pro-btn" on:click={() => updatePlan(u.id, 'pro')}>
                                            Enable Paid Pro Status
                                        </button>
                                    {/if}
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            </div>
        {/if}

        <!-- PianoTeacher MusicXML Database Library Manager -->
        <section class="pt-admin-section">
            <div class="pt-header">
                <div>
                    <h3 style="margin: 0 0 4px 0;">🎹 PianoTeacher MusicXML Library (Database)</h3>
                    <p class="pt-note">
                        MusicXML files uploaded here are validated, saved to PostgreSQL (plus a local reference copy in
                        <code>pianoteacher/songs/</code>), and served to all PianoTeacher users. Uploads inside
                        <code>/pianoteacher/</code> stay strictly on each user's device and never pollute this database.
                    </p>
                </div>
                <div class="pt-header-actions">
                    <span class="badge pro">DB: {dbSongs.length}</span>
                    <span class="badge success">Local Ref: {localReferenceCount}</span>
                    <button class="btn pro-btn" disabled={syncing} on:click={syncLocalReferenceSongs}>
                        {syncing ? 'Syncing...' : '🔄 Sync Local Reference Files → DB'}
                    </button>
                    <a class="btn secondary-link" href="/pianoteacher/" target="_blank" rel="noreferrer">
                        🎹 Open PianoTeacher
                    </a>
                </div>
            </div>

            {#if songsError}
                <div class="alert danger">{songsError}</div>
            {/if}
            {#if songsSuccess}
                <div class="alert success">{songsSuccess}</div>
            {/if}

            <div class="pt-upload-box">
                <h4 style="margin: 0 0 10px 0;">Upload MusicXML (.musicxml / .xml / .mxl) to Database</h4>
                <div class="pt-form-grid">
                    <label class="pt-field pt-field-full">
                        <span>MusicXML / MXL Files (select 1 or batch up to 25)</span>
                        <input
                            bind:this={fileInputEl}
                            type="file"
                            accept=".musicxml,.xml,.mxl"
                            multiple
                            on:change={handleFilePick}
                        />
                        {#if uploadFiles.length > 0}
                            <small class="pt-hint">{uploadFiles.length} file(s) selected: {uploadFiles.map(f => f.name).join(', ')}</small>
                        {/if}
                    </label>

                    <label class="pt-field">
                        <span>Title Override (single file only; blank = read from XML)</span>
                        <input type="text" bind:value={upTitle} placeholder="Auto-detect from MusicXML" disabled={uploadFiles.length > 1} />
                    </label>

                    <label class="pt-field">
                        <span>Category</span>
                        <select bind:value={upCategory}>
                            {#each SONG_CATEGORIES as cat}
                                <option value={cat}>{cat}</option>
                            {/each}
                        </select>
                    </label>

                    <label class="pt-field">
                        <span>Source / Edition Citation</span>
                        <input type="text" bind:value={upSource} placeholder="e.g., Open Hymnal Project, IMSLP, MuseScore PD" />
                    </label>

                    <label class="pt-field">
                        <span>License</span>
                        <input type="text" bind:value={upLicense} placeholder="Public Domain" />
                    </label>

                    <label class="pt-field">
                        <span>Difficulty Level</span>
                        <select bind:value={upDifficulty}>
                            <option value="auto">Auto-calculate from notes</option>
                            <option value="1">Lv.1 • First Steps</option>
                            <option value="2">Lv.2 • Growing Range</option>
                            <option value="3">Lv.3 • Keys, 3/4 &amp; Phrasing</option>
                            <option value="4">Lv.4 • Hymns, Carols &amp; Endurance</option>
                            <option value="5">Lv.5 • Advancing Repertoire</option>
                        </select>
                    </label>

                    <label class="pt-field">
                        <span>Play Order (single file only)</span>
                        <input type="number" min="1" bind:value={upOrder} placeholder="Auto (999)" disabled={uploadFiles.length > 1} />
                    </label>

                    <label class="pt-field pt-field-full">
                        <span>Skill Focus (single file only; optional)</span>
                        <input type="text" bind:value={upSkillFocus} placeholder="Auto-generated from key, meter, and range" disabled={uploadFiles.length > 1} />
                    </label>
                </div>

                <div style="margin-top: 12px; display: flex; gap: 10px; align-items: center;">
                    <button class="btn pro-btn" disabled={uploading || uploadFiles.length === 0} on:click={uploadMusicXmlToDb}>
                        {uploading ? 'Uploading & Validating...' : '⬆ Upload MusicXML to Database'}
                    </button>
                    <small class="pt-hint">Zero invented notes: every uploaded score is validated directly and stored verbatim.</small>
                </div>
            </div>

            <div class="pt-filter-bar">
                <input
                    class="pt-search"
                    type="text"
                    bind:value={songSearch}
                    placeholder="Filter songs by title, composer, category, or source..."
                />
                <select class="pt-level-sel" bind:value={songLevelFilter}>
                    <option value="all">All Levels ({dbSongs.length})</option>
                    <option value="1">Level 1</option>
                    <option value="2">Level 2</option>
                    <option value="3">Level 3</option>
                    <option value="4">Level 4</option>
                    <option value="5">Level 5</option>
                </select>
                <span class="pt-hint">Showing {filteredSongs.length} / {dbSongs.length}</span>
            </div>

            {#if songsLoading}
                <p>Loading MusicXML database catalog...</p>
            {:else if filteredSongs.length === 0}
                <p class="pt-hint">No MusicXML songs match your filter. Click "Sync Local Reference Files → DB" to load the 100 public-domain starter files.</p>
            {:else}
                <div class="table-container">
                    <table class="user-table pt-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Level</th>
                                <th>Title / Composer / Category</th>
                                <th>Details</th>
                                <th>Source</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {#each filteredSongs as s}
                                {#if editingSongId === s.id}
                                    <tr class="pt-edit-row">
                                        <td><input class="pt-mini-inp" type="number" min="1" bind:value={editForm.difficulty_order} /></td>
                                        <td>
                                            <select class="pt-mini-sel" bind:value={editForm.difficulty_level}>
                                                <option value={1}>Lv.1</option>
                                                <option value={2}>Lv.2</option>
                                                <option value={3}>Lv.3</option>
                                                <option value={4}>Lv.4</option>
                                                <option value={5}>Lv.5</option>
                                            </select>
                                        </td>
                                        <td colspan="3">
                                            <div class="pt-inline-grid">
                                                <input type="text" bind:value={editForm.title} placeholder="Title" />
                                                <input type="text" bind:value={editForm.composer} placeholder="Composer" />
                                                <input type="text" bind:value={editForm.category} placeholder="Category" />
                                                <input type="text" bind:value={editForm.source} placeholder="Source citation" />
                                                <input type="text" bind:value={editForm.skill_focus} placeholder="Skill focus" />
                                                <input type="text" bind:value={editForm.license} placeholder="License" />
                                            </div>
                                        </td>
                                        <td>
                                            <div class="pt-row-actions">
                                                <button class="btn pro-btn" on:click={() => saveSongMetadata(s.id)}>💾 Save</button>
                                                <button class="btn secondary-btn" on:click={cancelEditSong}>Cancel</button>
                                            </div>
                                        </td>
                                    </tr>
                                {:else}
                                    <tr>
                                        <td><strong>{s.difficulty_order}</strong></td>
                                        <td><span class="badge pro">Lv.{s.difficulty_level}</span></td>
                                        <td>
                                            <div><strong>{s.title}</strong></div>
                                            {#if s.composer}<div class="pt-sub">{s.composer}</div>{/if}
                                            <div class="pt-sub">{s.category}</div>
                                        </td>
                                        <td>
                                            <div>{s.key_signature} • {s.beats_per_measure === 3 ? '3/4' : s.beats_per_measure === 2 ? '2/4' : s.beats_per_measure === 6 ? '6/4' : '4/4'} • {s.bpm} BPM</div>
                                            <div class="pt-sub">
                                                {s.note_count} notes
                                                {#if s.has_left_hand}<span class="badge success" style="margin-left: 4px;">2-Hand</span>{/if}
                                            </div>
                                        </td>
                                        <td>
                                            <div class="pt-source">{s.source || '—'}</div>
                                            <div class="pt-sub">{s.license || 'Public Domain'}</div>
                                        </td>
                                        <td>
                                            <div class="pt-row-actions">
                                                <button class="btn secondary-btn" on:click={() => startEditSong(s)}>✏️ Edit</button>
                                                <a class="btn secondary-link" href={`/api/admin/pianoteacher/songs/${s.id}/download`}>⬇ XML</a>
                                                <button class="btn danger-btn" on:click={() => deleteDbSong(s)}>🗑️</button>
                                            </div>
                                        </td>
                                    </tr>
                                {/if}
                            {/each}
                        </tbody>
                    </table>
                </div>
            {/if}
        </section>
    {/if}
</div>

<style>
    .admin-card {
        background: var(--modal-bg);
        padding: 25px;
        border-radius: 8px;
        border: 1px solid var(--border-color);
        transition: background 0.3s ease;
    }

    .subtitle {
        color: #888;
        font-size: 0.9rem;
        margin-bottom: 20px;
    }

    .alert {
        padding: 12px 16px;
        border-radius: 6px;
        margin-bottom: 15px;
        font-size: 0.9rem;
    }
    .alert.danger {
        background: rgba(239, 68, 68, 0.15);
        color: #f87171;
        border: 1px solid #991b1b;
    }
    .alert.success {
        background: rgba(16, 185, 129, 0.15);
        color: #34d399;
        border: 1px solid #065f46;
    }

    .table-container {
        overflow-x: auto;
        margin-top: 15px;
    }

    .user-table {
        width: 100%;
        border-collapse: collapse;
        text-align: left;
    }

    .user-table th, .user-table td {
        padding: 12px 14px;
        border-bottom: 1px solid var(--border-color);
        vertical-align: top;
    }

    .user-table th {
        background: rgba(255, 255, 255, 0.05);
        font-size: 0.85rem;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }

    .badge {
        display: inline-block;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 0.75rem;
        font-weight: bold;
    }
    .badge.success { background: rgba(16, 185, 129, 0.2); color: #34d399; }
    .badge.warning { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
    .badge.pro { background: rgba(99, 102, 241, 0.2); color: #818cf8; border: 1px solid #4338ca; }
    .badge.free { background: rgba(156, 163, 175, 0.2); color: #9ca3af; }

    .btn {
        padding: 6px 12px;
        border-radius: 4px;
        font-size: 0.8rem;
        cursor: pointer;
        border: none;
        transition: opacity 0.2s;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 4px;
    }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn:hover:not(:disabled) { opacity: 0.85; }
    .pro-btn { background: #4f46e5; color: white; }
    .env-dev-btn { background: #f59e0b; color: #000; font-weight: bold; }
    .secondary-btn, .secondary-link {
        background: rgba(255, 255, 255, 0.08);
        color: var(--text-color, #e2e8f0);
        border: 1px solid var(--border-color);
    }
    .danger-btn { background: rgba(239, 68, 68, 0.2); color: #f87171; border: 1px solid #991b1b; }
    .env-switch-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        background: var(--input-bg);
        border: 1px solid var(--border-color);
        padding: 15px;
        border-radius: 8px;
        margin-bottom: 20px;
    }

    /* PianoTeacher MusicXML Admin Manager */
    .pt-admin-section {
        margin-top: 32px;
        padding-top: 24px;
        border-top: 1px solid var(--border-color);
    }
    .pt-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 14px;
    }
    .pt-header-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
    }
    .pt-note {
        margin: 0;
        font-size: 0.85rem;
        color: #9ca3af;
        max-width: 720px;
    }
    .pt-upload-box {
        background: var(--input-bg);
        border: 1px solid var(--border-color);
        border-radius: 8px;
        padding: 16px;
        margin-bottom: 16px;
    }
    .pt-form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px 14px;
    }
    .pt-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 0.82rem;
    }
    .pt-field-full { grid-column: 1 / -1; }
    .pt-field input[type="text"],
    .pt-field input[type="number"],
    .pt-field select,
    .pt-search,
    .pt-level-sel,
    .pt-mini-inp,
    .pt-mini-sel,
    .pt-inline-grid input {
        padding: 7px 10px;
        border-radius: 5px;
        border: 1px solid var(--border-color);
        background: var(--modal-bg);
        color: inherit;
        font-size: 0.85rem;
    }
    .pt-hint { font-size: 0.78rem; color: #9ca3af; }
    .pt-filter-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        margin-bottom: 8px;
    }
    .pt-search { flex: 1; min-width: 220px; }
    .pt-sub { font-size: 0.78rem; color: #9ca3af; margin-top: 2px; }
    .pt-source { font-size: 0.82rem; max-width: 260px; }
    .pt-row-actions { display: flex; flex-wrap: wrap; gap: 6px; }
    .pt-mini-inp { width: 64px; }
    .pt-inline-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 6px;
    }
</style>
