(function () {
    const VERSIONS = [
        {
            id: 'latest',
            label: 'v5 (Latest) — Offline PWA, Church Sync, Play with Song',
            shortNote: 'Offline PWA, Church Mic Sync, Play with Song, disable notes, adaptive BPM',
            path: '/piano/'
        },
        {
            id: 'v4',
            label: 'v4 (d0fc5f6) — Voice/Drum Filter + Line-In/MIDI',
            shortNote: 'Frozen snapshot before settings menu & adaptive BPM',
            path: '/piano/versions/v4/'
        },
        {
            id: 'v3',
            label: 'v3 (373d08b) — Blue-Line Margin (Pre-Voice Filter)',
            shortNote: 'Frozen snapshot before voice/drum DSP filter',
            path: '/piano/versions/v3/'
        },
        {
            id: 'v2',
            label: 'v2 (24c6efe) — Boosted Hybrid FFT (Wide Window)',
            shortNote: 'Frozen snapshot before strict blue-line margin',
            path: '/piano/versions/v2/'
        },
        {
            id: 'v1',
            label: 'v1 (baea617) — Original YIN + Auto-Recovery',
            shortNote: 'Original monophonic YIN detector snapshot',
            path: '/piano/versions/v1/'
        }
    ];

    function detectCurrentVersion() {
        const pathname = window.location.pathname || '/piano/';
        if (pathname.includes('/piano/versions/v4')) return VERSIONS[1];
        if (pathname.includes('/piano/versions/v3')) return VERSIONS[2];
        if (pathname.includes('/piano/versions/v2')) return VERSIONS[3];
        if (pathname.includes('/piano/versions/v1')) return VERSIONS[4];
        return VERSIONS[0];
    }

    function injectStyles() {
        if (document.getElementById('piano-version-switcher-style')) return;
        const style = document.createElement('style');
        style.id = 'piano-version-switcher-style';
        style.textContent = `
            .piano-version-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                flex-wrap: wrap;
                height: auto;
                min-height: 28px;
                padding: 3px 10px;
                background: rgba(15, 23, 42, 0.92);
                border: 1px solid #2a3a5c;
                border-radius: 10px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                font-size: 0.72rem;
                color: #94a3b8;
                flex-shrink: 0;
            }
            .piano-version-left {
                display: flex;
                align-items: center;
                gap: 7px;
            }
            .piano-version-label {
                font-weight: 700;
                color: #cbd5e1;
                white-space: nowrap;
            }
            .piano-version-select {
                background: #1c2842;
                color: #f8fafc;
                border: 1px solid #334155;
                border-radius: 6px;
                padding: 2px 7px;
                font-size: 0.72rem;
                font-weight: 600;
                cursor: pointer;
                max-width: 310px;
            }
            .piano-version-badge {
                font-size: 0.69rem;
                color: #38bdf8;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .piano-version-badge.frozen {
                color: #fbbf24;
            }
            @media (max-width: 640px) {
                .piano-version-badge { display: none; }
                .piano-version-select { max-width: 220px; }
            }
        `;
        document.head.appendChild(style);
    }

    function mount() {
        if (document.getElementById('pianoVersionSelect')) return;

        const current = detectCurrentVersion();

        const select = document.createElement('select');
        select.id = 'pianoVersionSelect';
        select.setAttribute('aria-label', 'Select Piano App Version');

        VERSIONS.forEach((v) => {
            const opt = document.createElement('option');
            opt.value = v.path;
            opt.textContent = v.label;
            if (v.id === current.id) opt.selected = true;
            select.appendChild(opt);
        });

        select.addEventListener('change', (e) => {
            const targetPath = e.target.value;
            if (targetPath && targetPath !== current.path) {
                window.location.href = targetPath;
            }
        });

        const inlineMount = document.getElementById('versionSwitcherMount');
        if (inlineMount) {
            select.className = 'pill-select compact-select version-select';
            inlineMount.appendChild(select);
            const noteEl = document.getElementById('versionSwitcherNote');
            if (noteEl) {
                noteEl.textContent = current.shortNote;
            }
            return;
        }

        injectStyles();
        select.className = 'piano-version-select';

        const bar = document.createElement('footer');
        bar.className = 'piano-version-bar';
        bar.setAttribute('aria-label', 'Piano Version Selector');

        const left = document.createElement('div');
        left.className = 'piano-version-left';

        const label = document.createElement('label');
        label.className = 'piano-version-label';
        label.htmlFor = 'pianoVersionSelect';
        label.textContent = '🧪 Dev Version:';

        left.appendChild(label);
        left.appendChild(select);

        const badge = document.createElement('span');
        badge.className = current.id === 'latest' ? 'piano-version-badge' : 'piano-version-badge frozen';
        badge.textContent = current.shortNote;

        bar.appendChild(left);
        bar.appendChild(badge);

        const shell = document.querySelector('.app-shell') || document.body;
        shell.appendChild(bar);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})();
