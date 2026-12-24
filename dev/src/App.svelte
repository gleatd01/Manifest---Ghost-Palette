<script>
    import { onMount } from 'svelte';
    import {
        user, allUsers, currentView, editingTask, isStudyMode,
        loadTasks, loadTopics, loadSiteConfig
    } from './stores/appStore.js';

    import Header from './components/Header.svelte';
    import TaskEditModal from './components/TaskEditModal.svelte';
    import NewsReelView from './views/NewsReelView.svelte';

    const ViewMap = {
        news: () => Promise.resolve({ default: NewsReelView }),
        tools: () => import('./views/ToolsView.svelte'),
        games: () => import('./views/GamesView.svelte'),
        mathlab: () => import('./views/MathLabView.svelte'),
        settings: () => import('./views/SettingsView.svelte'),
        admin: () => import('./views/AdminView.svelte'),
    };

    const PUBLIC_VIEWS = new Set(['news', 'tools', 'games']);

    let activeComponent = NewsReelView;
    let chunkReloadAttempted = false;

    function loadViewComponent(loader) {
        if (!loader) return;
        loader().then(module => {
            activeComponent = module.default;
        }).catch(err => {
            console.error('Failed to load view:', err);
            if (!chunkReloadAttempted) {
                chunkReloadAttempted = true;
                window.location.reload();
            }
        });
    }

    $: if ($currentView && !$isStudyMode) {
        if (!ViewMap[$currentView]) {
            $currentView = 'news';
        } else {
            loadViewComponent(ViewMap[$currentView]);
        }
    }

    $: if ($isStudyMode) {
        loadViewComponent(() => import('./views/StudyMode.svelte'));
    }

    onMount(async () => {
        // Support direct deep links like /dev/bible, /dev/tools, /dev/?view=bible, /dev/?view=tools
        try {
            const p = window.location.pathname.replace(/\/+$/, '').toLowerCase();
            const qView = new URLSearchParams(window.location.search).get('view')?.toLowerCase();
            if (p.endsWith('/bible') || p.endsWith('/tools') || qView === 'bible' || qView === 'tools') {
                currentView.set('tools');
            } else if (qView && ViewMap[qView]) {
                currentView.set(qView);
            }
        } catch (e) {}

        if ('serviceWorker' in navigator) {
            try {
                const swUrl = `${import.meta.env.BASE_URL}sw.js`;
                const registration = await navigator.serviceWorker.register(swUrl);
                console.log('Service Worker registered successfully:', registration);
                navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());
            } catch (err) {
                console.error('Service worker registration failed:', err);
            }
        }

        loadSiteConfig();
        await checkUser();
        if ($user) {
            loadTasks();
            loadUsers();
            loadTopics();
        }
    });

    async function checkUser() {
        const res = await fetch('/api/user');
        if (res.ok) {
            const userData = await res.json();
            user.set(userData);
            try {
                const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                fetch('/api/user/timezone', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ timezone: tz })
                }).catch(() => {});
            } catch (e) {}
        }
    }

    async function loadUsers() {
        const res = await fetch('/api/users');
        if (res.ok) {
            allUsers.set(await res.json());
        }
    }

    const appVersion = __APP_VERSION__;
</script>

<main>
    <div class="container {$isStudyMode ? 'study-expanded' : ''}">
        <Header />

        {#if !$user && !PUBLIC_VIEWS.has($currentView)}
            <div class="login-box">
                <p>Sign in with your Google account to access Math Lab, Settings, Planner, and Admin tools.</p>
                <a href="/auth/google?returnTo=/dev/" class="btn google-btn">Login with Google</a>
            </div>
        {:else if activeComponent}
            <svelte:component this={activeComponent} />
        {/if}

        {#if $editingTask && !$isStudyMode}
            <TaskEditModal />
        {/if}
    </div>

    <div class="version-info">
        Version: {appVersion}
    </div>
</main>

<style>
    main { padding: 20px; display: flex; flex-direction: column; align-items: center; min-height: 100vh; min-height: 100dvh; box-sizing: border-box; }
    .container { width: 100%; max-width: 940px; background: var(--container-bg); padding: 25px; border-radius: 10px; border: 1px solid var(--border-color); position: relative; transition: background 0.3s ease; box-sizing: border-box; }
    .study-expanded { max-width: 1500px; height: 95vh; height: 95dvh; display: flex; flex-direction: column; overflow: hidden; }

    .version-info {
        text-align: center;
        font-size: 0.7rem;
        color: var(--text-color);
        opacity: 0.5;
        margin-top: auto;
        padding-top: 8px;
    }

    .login-box { text-align: center; padding: 40px; background: var(--modal-bg); border: 1px solid var(--border-color); border-radius: 8px; margin-top: 20px; }
    .google-btn { display: inline-block; background: var(--btn-primary-bg); color: var(--text-color); text-decoration: none; padding: 10px 20px; border-radius: 4px; font-weight: 500; margin-top: 15px; }

    @media (max-width: 768px) {
        main { padding: 6px; }
        .container { padding: 12px; border-radius: 8px; }
        .study-expanded { height: 97dvh; padding: 10px; }
        .version-info { display: none; }
    }
</style>
