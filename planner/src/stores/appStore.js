import { writable, derived } from 'svelte/store';

export const user = writable(null);

export const theme = writable((typeof localStorage !== 'undefined' && localStorage.getItem('theme')) || 'dark');
theme.subscribe(val => {
    if (typeof localStorage !== 'undefined') {
        localStorage.setItem('theme', val);
    }
    if (typeof document !== 'undefined') {
        document.body.className = val;
    }
});

export const allUsers = writable([]);
export const topics = writable([]);

export const topicsMap = derived(topics, $topics => {
    const map = {};
    for (const topic of $topics) {
        map[topic.id] = topic;
    }
    return map;
});

export const tasks = writable([]);

/**
 * currentView options: 'list', 'calendar', 'agenda', 'gantt', 'topics'
 */
export const currentView = writable('list');
export const editingTask = writable(null);
export const isStudyMode = writable(false);
export const isHeaderCollapsed = writable(false);

export const activeTasks = derived(tasks, $tasks => $tasks.filter(t => !t.completed));

export const agendaTasks = derived(activeTasks, $activeTasks => {
    return [...$activeTasks].sort((a, b) => {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date) - new Date(b.due_date);
    });
});

export async function loadTasks() {
    try {
        const res = await fetch('/api/tasks', { credentials: 'include' });
        if (res.ok) {
            const data = await res.json();
            tasks.set(data);
        }
    } catch (e) {
        console.error('Failed to load tasks', e);
    }
}

export async function loadTopics() {
    try {
        const res = await fetch('/api/topics', { credentials: 'include' });
        if (res.ok) {
            const data = await res.json();
            topics.set(data);
        }
    } catch (e) {
        console.error('Failed to load topics', e);
    }
}
