<script>
    import { onMount } from 'svelte';
    import {
        user, allUsers, currentView, editingTask, isStudyMode,
        isHeaderCollapsed, loadTasks, loadTopics
    } from './stores/appStore.js';

    import Header from './components/Header.svelte';
    import TaskEditModal from './components/TaskEditModal.svelte';

    import ListView from './views/ListView.svelte';

    // Lazy load secondary views to improve initial render time and segregate features
    const ViewMap = {
        list: () => Promise.resolve({ default: ListView }),
        calendar: () => import('./views/CalendarView.svelte'),
        agenda: () => import('./views/AgendaView.svelte'),
        gantt: () => import('./views/GanttView.svelte'),
        settings: () => import('./views/SettingsView.svelte'),
        games: () => import('./views/GamesView.svelte'),
        admin: () => import('./views/AdminView.svelte'),
        mathlab: () => import('./views/MathLabView.svelte'),
    };

    let activeComponent = ListView;
    let chunkReloadAttempted = false;

    function loadViewComponent(loader) {
        if (!loader) return;
        loader().then(module => {
            activeComponent = module.default;
        }).catch(err => {
            console.error("Failed to load view:", err);
            if (!chunkReloadAttempted) {
                chunkReloadAttempted = true;
                window.location.reload();
            }
        });
    }

    // Reactively load the correct component when the currentView changes
    $: if ($currentView && !$isStudyMode) {
        if (!ViewMap[$currentView]) {
            $currentView = 'list';
        } else {
            loadViewComponent(ViewMap[$currentView]);
        }
    }

    // Reactively load Study Mode if it is activated
    $: if ($isStudyMode) {
        loadViewComponent(() => import('./views/StudyMode.svelte'));
    }

    onMount(async () => {
        // Register Service Worker
        if ('serviceWorker' in navigator) {
            try {
                const swUrl = `${import.meta.env.BASE_URL}sw.js`;
                const registration = await navigator.serviceWorker.register(swUrl);
                console.log("Service Worker registered successfully:", registration);
                navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());
            } catch (err) {
                console.error("Service worker registration failed:", err);
            }
        }

        await checkUser();
        if ($user) {
            loadTasks();
            loadUsers();
            loadTopics();
        }
    });

    /**
     * Checks if a user is authenticated on the backend.
     */
    async function checkUser() {
        const res = await fetch('/api/user');
        if (res.ok) {
            const userData = await res.json();
            user.set(userData);

            // Sync timezone if possible
            try {
                const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                fetch('/api/user/timezone', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ timezone: tz })
                }).catch(e => console.log("Timezone sync backgrounded"));
            } catch(e){}
        }
    }

    /**
     * Loads the list of all available users (for sharing tasks).
     */
    async function loadUsers() {
        const res = await fetch('/api/users');
        if (res.ok) {
            allUsers.set(await res.json());
        }
    }

    // Catch the build-arg value injected by Vite at compile time
    const appVersion = __APP_VERSION__;
</script>

<main>
    <!-- Container dynamically expands if Study Mode is active -->
    <div class="container {$isStudyMode ? 'study-expanded' : ''}">

        <Header />

        {#if !$user}
            <div class="login-box">
                <p>Welcome! V30 requires Google Drive access to save your audio recordings and PDFs securely into the Manifest Ghost folder.</p>
                <a href="/auth/google?returnTo=/dev/" class="btn google-btn">Login with Google</a>
            </div>
        {:else}
            <!-- Dynamically injected view based on currentView or isStudyMode state -->
            {#if activeComponent}
                <svelte:component this={activeComponent} />
            {/if}
        {/if}

        <!-- The Modal sits at the top level so it can be triggered from ANY view via the editingTask store -->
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
    .container { width: 100%; max-width: 900px; background: var(--container-bg); padding: 25px; border-radius: 10px; border: 1px solid var(--border-color); position: relative; transition: background 0.3s ease; box-sizing: border-box; }
    .study-expanded { max-width: 1500px; height: 95vh; height: 95dvh; display: flex; flex-direction: column; overflow: hidden; }

    .version-info {
        text-align: center;
        font-size: 0.7rem;
        color: var(--text-color);
        opacity: 0.5;
        margin-top: auto;
        padding-top: 8px;
    }

    .login-box { text-align: center; padding: 40px; background: var(--modal-bg); border: 1px solid var(--border-color); border-radius: 8px; margin-top: 20px;}
    .google-btn { display: inline-block; background: var(--btn-primary-bg); color: var(--text-color); text-decoration: none; padding: 10px 20px; border-radius: 4px; font-weight: 500; margin-top: 15px; }

    @media (max-width: 768px) {
        main { padding: 6px; }
        .container { padding: 12px; border-radius: 8px; }
        .study-expanded { height: 97dvh; padding: 10px; }
        .version-info { display: none; }
    }
</style>