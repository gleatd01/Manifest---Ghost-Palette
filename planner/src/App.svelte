<script>
    import { onMount } from 'svelte';
    import {
        user, allUsers, currentView, editingTask, isStudyMode,
        loadTasks, loadTopics
    } from './stores/appStore.js';

    import Header from './components/Header.svelte';
    import TaskEditModal from './components/TaskEditModal.svelte';
    import ListView from './views/ListView.svelte';

    const ViewMap = {
        list: () => Promise.resolve({ default: ListView }),
        calendar: () => import('./views/CalendarView.svelte'),
        agenda: () => import('./views/AgendaView.svelte'),
        gantt: () => import('./views/GanttView.svelte'),
        topics: () => import('./components/TopicManager.svelte'),
    };

    let activeComponent = ListView;
    let chunkReloadAttempted = false;

    function loadViewComponent(loader) {
        if (!loader) return;
        loader().then(module => {
            activeComponent = module.default;
        }).catch(err => {
            console.error('Failed to load planner view:', err);
            if (!chunkReloadAttempted) {
                chunkReloadAttempted = true;
                window.location.reload();
            }
        });
    }

    $: if ($currentView && !$isStudyMode) {
        if (!ViewMap[$currentView]) {
            $currentView = 'list';
        } else {
            loadViewComponent(ViewMap[$currentView]);
        }
    }

    $: if ($isStudyMode) {
        loadViewComponent(() => import('./views/StudyMode.svelte'));
    }

    onMount(async () => {
        // Optional deep link via ?view=calendar|agenda|gantt|list|topics
        try {
            const params = new URLSearchParams(window.location.search);
            const initialView = params.get('view');
            if (initialView && ViewMap[initialView]) {
                currentView.set(initialView);
            }
        } catch (e) {}

        if ('serviceWorker' in navigator) {
            try {
                await navigator.serviceWorker.register('/planner/sw.js');
            } catch (err) {
                console.error('Planner SW registration failed:', err);
            }
        }

        await checkUser();
        if ($user) {
            loadTasks();
            loadUsers();
            loadTopics();
        }
    });

    async function checkUser() {
        const res = await fetch('/api/user', { credentials: 'include' });
        if (res.ok) {
            const userData = await res.json();
            user.set(userData);
            try {
                const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                fetch('/api/user/timezone', {
                    method: 'PUT',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ timezone: tz })
                }).catch(() => {});
            } catch (e) {}
        }
    }

    async function loadUsers() {
        const res = await fetch('/api/users', { credentials: 'include' });
        if (res.ok) {
            allUsers.set(await res.json());
        }
    }

    const appVersion = __APP_VERSION__;
</script>

<main>
    <div class="container {$isStudyMode ? 'study-expanded' : ''}">
        <Header />

        {#if !$user}
            <div class="login-box">
                <h2>Manifest Planner</h2>
                <p>Sign in with your Manifest Google account to access your Task List, Calendar Schedule, Agenda, Gantt chart, and Study Mode.</p>
                <div class="login-actions">
                    <a href="/auth/google?returnTo=/planner/" class="btn google-btn">Login with Google</a>
                    <a href="/" class="btn secondary-btn">← Back to Manifest News Reel</a>
                </div>
            </div>
        {:else}
            {#if activeComponent}
                <svelte:component this={activeComponent} />
            {/if}
        {/if}

        {#if $editingTask && !$isStudyMode}
            <TaskEditModal />
        {/if}
    </div>

    <div class="version-info">
        Manifest Planner · {appVersion}
    </div>
</main>

<style>
    main { padding: 20px; display: flex; flex-direction: column; align-items: center; min-height: 100vh; min-height: 100dvh; box-sizing: border-box; }
    .container { width: 100%; max-width: 960px; background: var(--container-bg); padding: 25px; border-radius: 10px; border: 1px solid var(--border-color); position: relative; transition: background 0.3s ease; box-sizing: border-box; }
    .study-expanded { max-width: 1500px; height: 95vh; height: 95dvh; display: flex; flex-direction: column; overflow: hidden; }

    .version-info {
        text-align: center;
        font-size: 0.7rem;
        color: var(--text-color);
        opacity: 0.5;
        margin-top: auto;
        padding-top: 8px;
    }

    .login-box { text-align: center; padding: 40px 24px; background: var(--modal-bg); border: 1px solid var(--border-color); border-radius: 10px; margin-top: 12px; }
    .login-box h2 { margin: 0 0 10px 0; }
    .login-box p { max-width: 500px; margin: 0 auto 20px auto; opacity: 0.85; line-height: 1.5; }
    .login-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
    .google-btn { display: inline-block; background: var(--btn-primary-bg); color: var(--text-color); text-decoration: none; padding: 10px 20px; border-radius: 6px; font-weight: 600; }
    .secondary-btn { display: inline-block; background: var(--btn-secondary-bg); color: var(--text-color); border: 1px solid var(--border-color); text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 600; }

    @media (max-width: 768px) {
        main { padding: 6px; }
        .container { padding: 12px; border-radius: 8px; }
        .study-expanded { height: 97dvh; padding: 10px; }
        .version-info { display: none; }
    }
</style>
