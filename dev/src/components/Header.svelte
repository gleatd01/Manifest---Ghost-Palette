<script>
    import { user, isHeaderCollapsed, currentView, isStudyMode, theme, siteConfig } from '../stores/appStore.js';

    const ADMIN_EMAIL = 'taylor.d.gleason@gmail.com';
    $: isAdmin = $user?.email && $user.email.toLowerCase() === ADMIN_EMAIL;

    function handleLogout() {
        window.location.href = '/auth/logout?returnTo=/dev/';
    }
</script>

<div class="header {$isHeaderCollapsed ? 'collapsed' : ''}">
    <div class="header-title-area">
        <h1>
            {$siteConfig.siteName || 'Manifest'} <span class="dev-badge">DEV</span>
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
    {:else}
        <div class="header-actions">
            <a href="/auth/google?returnTo=/dev/" class="header-login-btn">Sign in with Google</a>
        </div>
    {/if}
</div>

{#if !$isStudyMode}
    <div class="view-tabs">
        {#if $siteConfig.features.newsReel}
            <button class:active={$currentView === 'news'} on:click={() => $currentView = 'news'} style="color: #38bdf8;">📰 News Reel</button>
        {/if}
        {#if $siteConfig.features.planner}
            <a href="/planner/" class="tab-link" style="color: #7dd3fc;">📋 Planner ↗</a>
        {/if}
        {#if $siteConfig.features.tools}
            <button class:active={$currentView === 'tools'} on:click={() => $currentView = 'tools'} style="color: #fbbf24;">📖 Bible &amp; Tools</button>
        {/if}
        {#if $siteConfig.features.games}
            <button class:active={$currentView === 'games'} on:click={() => $currentView = 'games'} style="color: #34d399;">🎮 Games</button>
        {/if}
        {#if $user && $siteConfig.features.mathLab}
            <button class:active={$currentView === 'mathlab'} on:click={() => $currentView = 'mathlab'} style="color: #a5b4fc;">🧮 Math Lab</button>
        {/if}
        {#if $user}
            <button class:active={$currentView === 'settings'} on:click={() => $currentView = 'settings'}>Settings</button>
        {/if}
        {#if isAdmin}
            <button class:active={$currentView === 'admin'} on:click={() => $currentView = 'admin'} style="color: #f59e0b;">Admin ⚡</button>
        {/if}
    </div>
{/if}

<style>
    .header { transition: all 0.3s ease; overflow: hidden; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #232323; padding-bottom: 15px; margin-bottom: 20px; }
    .header.collapsed { padding-bottom: 5px; margin-bottom: 10px; border-bottom: 1px solid var(--border-color); }
    .header.collapsed h1 { font-size: 1.1rem; color: var(--text-color); margin: 0; }
    .header-title-area h1 { margin: 0; font-size: 1.5rem; display: flex; align-items: center; gap: 8px; }
    .dev-badge { font-size: 0.7rem; background: #f59e0b; color: #000; padding: 2px 6px; border-radius: 4px; font-weight: 800; letter-spacing: 0.5px; }
    .header-actions { display: flex; align-items: center; gap: 15px; }
    .header-login-btn {
        text-decoration: none;
        background: var(--btn-primary-bg);
        color: var(--text-color);
        padding: 7px 14px;
        border-radius: 6px;
        font-size: 0.82rem;
        font-weight: 700;
        white-space: nowrap;
    }

    .view-tabs { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
    .view-tabs::-webkit-scrollbar { display: none; }
    .view-tabs button, .view-tabs .tab-link { background: none; border: none; color: #777; padding: 8px 14px; cursor: pointer; font-weight: 600; white-space: nowrap; flex-shrink: 0; text-decoration: none; font-size: 0.9rem; border-radius: 4px; }
    .view-tabs button.active { background: var(--border-color); color: var(--text-color); border-radius: 4px; }
    .view-tabs .tab-link:hover { background: rgba(56, 189, 248, 0.12); }

    .logout-btn { background: var(--btn-secondary-bg); color: #ccc; border: none; padding: 8px 14px; border-radius: 6px; cursor: pointer; font-weight: bold; }

    .theme-toggle { margin-right: auto; margin-left: 20px; }
    .yin-yang-btn { background: none; border: none; font-size: 1.5rem; cursor: pointer; transition: transform 0.3s ease; color: var(--text-color, #fff); }
    .yin-yang-btn:hover { transform: rotate(180deg); }

    @media (max-width: 768px) {
        .header { padding-bottom: 10px; margin-bottom: 12px; }
        .header-title-area h1 { font-size: 1.2rem; }
        .theme-toggle { margin-left: 10px; }
        .header-actions { gap: 8px; }
        .logout-btn, .header-login-btn { padding: 6px 10px; font-size: 0.78rem; }
        .view-tabs { gap: 4px; margin-bottom: 12px; padding-bottom: 8px; }
        .view-tabs button, .view-tabs .tab-link { padding: 6px 10px; font-size: 0.82rem; }
    }
</style>
