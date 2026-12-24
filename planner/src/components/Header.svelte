<script>
    import { user, isHeaderCollapsed, currentView, isStudyMode, theme } from '../stores/appStore.js';

    function handleLogout() {
        window.location.href = '/auth/logout?returnTo=/planner/';
    }
</script>

<div class="header {$isHeaderCollapsed ? 'collapsed' : ''}">
    <div class="header-title-area">
        <a href="/" class="back-home-link" title="Back to Manifest News Reel">← Manifest</a>
        <h1>
            Planner
            <span class="suite-badge">TASKS &amp; SCHEDULE</span>
        </h1>
    </div>
    <div class="theme-toggle">
        <button on:click={() => $theme = $theme === 'dark' ? 'light' : 'dark'} title="Toggle Theme" class="yin-yang-btn">
            ☯
        </button>
    </div>
    {#if $user}
        <div class="header-actions">
            <button class="btn secondary small-btn" style="padding: 4px 8px; font-size: 0.75rem;" on:click={() => $isHeaderCollapsed = !$isHeaderCollapsed} title="Toggle Header">
                {$isHeaderCollapsed ? '⛶ Expand' : '🗕 Collapse'}
            </button>
            {#if !$isHeaderCollapsed}
                <button class="logout-btn" on:click={handleLogout}>Logout</button>
            {/if}
        </div>
    {/if}
</div>

{#if $user && !$isStudyMode}
    <div class="view-tabs">
        <button class:active={$currentView === 'list'} on:click={() => $currentView = 'list'}>📋 Task List</button>
        <button class:active={$currentView === 'calendar'} on:click={() => $currentView = 'calendar'}>📅 Schedule</button>
        <button class:active={$currentView === 'agenda'} on:click={() => $currentView = 'agenda'}>🗓️ Agenda</button>
        <button class:active={$currentView === 'gantt'} on:click={() => $currentView = 'gantt'}>📊 Gantt</button>
        <button class:active={$currentView === 'topics'} on:click={() => $currentView = 'topics'}>🏷️ Topics</button>
    </div>
{/if}

<style>
    .header { transition: all 0.3s ease; overflow: hidden; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; margin-bottom: 20px; gap: 10px; }
    .header.collapsed { padding-bottom: 5px; margin-bottom: 10px; }
    .header.collapsed h1 { font-size: 1.1rem; color: var(--text-color); margin: 0; }
    .header-title-area { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .header-title-area h1 { margin: 0; font-size: 1.45rem; display: flex; align-items: center; gap: 8px; }
    .back-home-link {
        text-decoration: none;
        font-size: 0.78rem;
        font-weight: 700;
        padding: 5px 10px;
        border-radius: 6px;
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        white-space: nowrap;
        transition: border-color 0.15s ease;
    }
    .back-home-link:hover { border-color: #38bdf8; color: #38bdf8; }
    .suite-badge { font-size: 0.65rem; background: rgba(56, 189, 248, 0.16); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.38); padding: 2px 7px; border-radius: 999px; font-weight: 800; letter-spacing: 0.5px; }
    .header-actions { display: flex; align-items: center; gap: 12px; }

    .view-tabs { display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
    .view-tabs::-webkit-scrollbar { display: none; }
    .view-tabs button { background: none; border: none; color: #888; padding: 8px 14px; cursor: pointer; font-weight: 600; white-space: nowrap; flex-shrink: 0; border-radius: 6px; }
    .view-tabs button.active { background: var(--border-color); color: var(--text-color); }

    .logout-btn { background: var(--btn-secondary-bg); color: var(--text-color); border: 1px solid var(--border-color); padding: 7px 12px; border-radius: 6px; cursor: pointer; font-weight: bold; }

    .theme-toggle { margin-right: auto; margin-left: 8px; }
    .yin-yang-btn { background: none; border: none; font-size: 1.45rem; cursor: pointer; transition: transform 0.3s ease; color: var(--text-color, #fff); }
    .yin-yang-btn:hover { transform: rotate(180deg); }

    @media (max-width: 768px) {
        .header { padding-bottom: 10px; margin-bottom: 12px; }
        .header-title-area h1 { font-size: 1.15rem; }
        .suite-badge { display: none; }
        .header-actions { gap: 8px; }
        .logout-btn { padding: 6px 10px; font-size: 0.78rem; }
        .view-tabs { gap: 4px; margin-bottom: 12px; padding-bottom: 8px; }
        .view-tabs button { padding: 6px 10px; font-size: 0.82rem; }
    }
</style>
