<script>
    const games = [
        {
            id: 'taorpg',
            title: 'Xianxia Lineage & Cultivation RPG',
            subtitle: 'Ink-Wash Cultivation & Bloodline Strategy RPG',
            href: '/taorpg/',
            ctaLabel: '▶ Play TaoRPG',
            description:
                'Cultivate Qi across mortal and immortal realms, challenge sect trials, refine alchemy pills, and found new generations with Dao Companions to pass down Spirit Roots and rare mythic Physiques.',
            badges: ['Manifest Login Protected', 'Auto-Save', 'Mobile & Desktop'],
            highlights: [
                'Interactive Lineage Tree with flowing Qi particles',
                'Dao Companions & Bloodline Physique mutations',
                'Realm Breakthroughs, Alchemy & Wu Xing Resonance',
                'Sect Trials, Combat Logs & Random Dao Events'
            ]
        },
        {
            id: 'woodsman',
            title: 'Woodsman: Frontier Dao',
            subtitle: '2D Backcountry Platformer, Loot ARPG & Real-Time Multiplayer',
            href: '/woodsman/',
            ctaLabel: '🪓 Play Woodsman',
            description:
                'Climb misty Appalachian ridges, smash supply crates, open treasure chests, and forge Legendary gear across 11 American survival zones. Play as Woodsman, Hunter, Hiker, or Off-Grid with real-time Manifest multiplayer, co-op world bosses, and +100 EP player duels.',
            badges: ['Manifest Login Protected', 'Real-Time Multiplayer', '2D Platformer', 'Loot & Dao RPG'],
            highlights: [
                '4 outdoor survival classes with 24 unique Dao techniques',
                '12-slot gear, sockets, set bonuses & Chance-on-Hit relics',
                '11 platformer zones with co-op bosses, harvesting & campfire crafting',
                'Live Socket.IO players, chat, gear inspect & +100 EP duels'
            ]
        },
        {
            id: 'pianoteacher',
            title: 'PianoTeacher Studio',
            subtitle: '35-Song Progressive Piano Trainer & Local Sheet Music Studio',
            href: '/pianoteacher/',
            ctaLabel: '🎹 Open PianoTeacher',
            description:
                'Progress step-by-step from Day-1 5-finger melodies to classical masterpieces across 35 pre-1920 public-domain songs, or import your own MusicXML, MIDI, PDF, and photo sheet music 100% locally in your browser.',
            badges: ['35 Public Domain Songs', '5 Difficulty Levels', '100% Local Cache', 'Mic Pitch Validation'],
            highlights: [
                'Structured 5-level Learning Path (#1–#35) with saved star progress',
                'Real-time iPad/desktop microphone pitch detection & blue timing line',
                '1-Hand & 2-Hand Grand Staff with Tempo, Wait, and Demo modes',
                'Client-side MusicXML, MIDI, PDF & photo sheet-music importer'
            ]
        },
        {
            id: 'typing',
            title: 'Typing Quest Studio',
            subtitle: 'Kid-Friendly Learn-to-Type Game with Short Stories & Comic OCR',
            href: '/typing/',
            ctaLabel: '⌨️ Play Typing Quest',
            description:
                'Built for ages 7–8! Configure your keyboard and find the F/J bumps, then type through 16 public-domain short stories, 20 illustrated comics & superhero issues, or snap any age-appropriate comic with built-in browser OCR while letters turn green right inside speech bubbles.',
            badges: ['Ages 7–8 Friendly', '16 Short Stories', '20 Comic Issues + OCR', 'Virtual Keyboard + Tips'],
            highlights: [
                '3-step Key Setup Wizard (US/UK QWERTY, Dvorak, Colemak + F/J bumps)',
                'Color-coded Virtual Keyboard, opposite-hand Shift & glowing hands coach',
                '20 illustrated superhero & classic comics + Tesseract.js Comic OCR studio',
                'All 10 typing tips, key mastery heatmap, read-aloud & smart weak-key drills'
            ]
        },
        {
            id: 'python',
            title: 'Python.io: Endless Scale Arena',
            subtitle: 'Real-Time Multiplayer Snake Arena with Scale-Based Visibility',
            href: '/python/',
            ctaLabel: '🐍 Play Python.io',
            description:
                'Slither through a neon multiplayer arena eating glowing orbs to grow endlessly bigger and thicker. As your python zooms out into a Titan or World Serpent, the smallest snakes and NPCs fade out of sight—and can no longer take you down!',
            badges: ['Real-Time Multiplayer', 'Endless Growth', 'Scale Visibility', 'NPC & PvP Arena'],
            highlights: [
                'Server-authoritative Socket.IO arena with 24 smart multi-scale NPCs',
                'Uncapped continuous mass/radius growth with dynamic camera zoom-out',
                'Smooth opacity fade-out & scale-fair collision for outgrown micro-snakes',
                '10 vibrant skins, live Top-10 leaderboard, radar & mobile touch joystick'
            ]
        },
        {
            id: 'cosmos',
            title: 'Genesis Worlds',
            subtitle: 'Big Bang Creation, Newtonian Gravity & Comet Collision Shattering',
            href: '/cosmos/',
            ctaLabel: '🪐 Play Genesis Worlds',
            description:
                'Speak the universe into existence from the primordial void. Pull cosmic stardust into your gravity well to evolve into a Blazing Star, slingshot comets with real collision physics to shatter collectible debris off rival worlds, and claim every planet in the sector.',
            badges: ['Big Bang Intro', 'Real Gravity & Recoil', 'Comet Shattering', 'Endless Sectors'],
            highlights: [
                'Cinematic divine spark & Big Bang expansion popping newborn worlds into orbit',
                'Live gravity-curved slingshot trajectory preview with Newton’s 3rd Law recoil',
                'Momentum-conserving comet impacts that blast collectible rock & core chunks loose',
                'Genesis Claim Beams, Gravity Pulse, Rival AI Empires & friendly planet feeding'
            ]
        },
        {
            id: 'history',
            title: 'Liberty Quest: K–12 U.S. History',
            subtitle: 'Sequential Kindergarten-to-12th-Grade Mastery Campaign & Boss Exams',
            href: '/history/',
            ctaLabel: '🔔 Play Liberty Quest',
            description:
                'Journey sequentially through all 13 grades of U.S. History—from Kindergarten American symbols with read-aloud support up to 12th-grade constitutional and modern economic policy analysis. Defeat each grade’s Mastery Boss (80%+) to unlock the next grade and earn your K–12 Honors Diploma.',
            badges: ['Grades K–12 Sequential', '100% Original Content', 'COPPA-Safe & Parental Gate', 'Ad-Free School Mode'],
            highlights: [
                '4 separated grade-band JSON datasets (K–2, 3–5, 6–8, 9–12) with 65 original challenges',
                'Symbol match, chronological timelines, cause-and-effect & gated Mastery Boss exams',
                'KJV Scripture & civic character morals integrated into every grade level',
                'Isolated COPPA / Families contextual ad wrapper, Parental Gate & School Build flag'
            ]
        },
        {
            id: 'math',
            title: 'Apex Math: K–12 Mastery Quest',
            subtitle: 'Sequential Kindergarten-to-Calculus Procedural Mastery Game & Boss Exams',
            href: '/math/',
            ctaLabel: '📐 Play Apex Math',
            description:
                'Master mathematics sequentially across all 13 grades—from Kindergarten counting, shapes, and basic sums through Elementary fractions, decimals, angles, and PEMDAS, Middle School ratios, signed integers, slope, and Pythagoras, up to High School Algebra I & II, Geometry proofs, Trigonometry, Statistics, and Calculus.',
            badges: ['Grades K–12 Sequential', 'Procedural Problem Engine', 'COPPA-Safe & Parental Gate', 'Ad-Free School Mode'],
            highlights: [
                '54 procedural skill generators across 4 separated grade-band JSON schemas',
                'Fresh randomized values, validated answer keys, SVG diagrams & step-by-step hints',
                'Gated Mastery Boss exams (80%+) with KJV Scripture morals & K–12 Honors Diploma',
                'Isolated COPPA / Families contextual ad wrapper, Parental Gate & School Build flag'
            ]
        }
    ];
</script>

<div class="games-view">
    <div class="games-header">
        <div>
            <h2>Manifest Games</h2>
            <p class="games-subtitle">Side realms and interactive trainers linked from your Manifest workspace.</p>
        </div>
        <span class="games-count">{games.length} Available</span>
    </div>

    <div class="games-grid">
        {#each games as game (game.id)}
            <article class="game-card {game.id === 'pianoteacher' ? 'featured-piano' : game.id === 'woodsman' ? 'featured-woodsman' : game.id === 'typing' ? 'featured-typing' : game.id === 'python' ? 'featured-python' : game.id === 'cosmos' ? 'featured-cosmos' : game.id === 'history' ? 'featured-history' : game.id === 'math' ? 'featured-math' : 'featured'}">
                <div class="card-top">
                    <div class="emblem-box" aria-hidden="true">
                        {#if game.id === 'taorpg'}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#f4f1ea" stroke="#1f7a5c" stroke-width="2" />
                                <circle cx="40" cy="40" r="24" stroke="#b8862d" stroke-width="1.3" stroke-dasharray="4 3" />
                                <path d="M40 18C50 18 59 27.8 59 40C59 52.2 50 62 40 62C45.5 62 50 57 50 51C50 45 45.5 40 40 40C34.5 40 30 35 30 29C30 23 34.5 18 40 18Z" fill="#1f2421" opacity="0.9" />
                                <circle cx="40" cy="29" r="3.2" fill="#f4f1ea" />
                                <circle cx="40" cy="51" r="3.2" fill="#1f7a5c" />
                                <path d="M18 57C26 51 32 54 40 49C48 44 55 48 62 42" stroke="#b53a2d" stroke-width="1.3" stroke-linecap="round" opacity="0.55" />
                            </svg>
                        {:else if game.id === 'woodsman'}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#1f1912" stroke="#d99416" stroke-width="2" />
                                <circle cx="52" cy="25" r="8" fill="#fbbf24" opacity="0.9" />
                                <path d="M12 56L29 31L42 48L53 35L68 56Z" fill="#2d4a36" stroke="#120f0b" stroke-width="1.8" stroke-linejoin="round" />
                                <path d="M18 58L25 42L32 58Z" fill="#1f7a5c" />
                                <path d="M48 58L55 39L62 58Z" fill="#155943" />
                                <line x1="27" y1="62" x2="54" y2="22" stroke="#a86832" stroke-width="4.5" stroke-linecap="round" />
                                <path d="M44 21C53 19 60 27 56 37C50 33 45 29 41 26Z" fill="#e2e8f0" stroke="#120f0b" stroke-width="2" />
                                <rect x="12" y="58" width="56" height="4" rx="2" fill="#d99416" opacity="0.7" />
                            </svg>
                        {:else if game.id === 'typing'}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#fffbeb" stroke="#7c3aed" stroke-width="2.5" />
                                <rect x="13" y="13" width="44" height="24" rx="9" fill="#fef08a" stroke="#1e293b" stroke-width="2.2" />
                                <text x="20" y="30" font-size="13" font-weight="900" fill="#16a34a" font-family="monospace">Ab</text>
                                <text x="37" y="30" font-size="13" font-weight="900" fill="#7c3aed" font-family="monospace">c!</text>
                                <rect x="12" y="44" width="56" height="22" rx="5" fill="#e2e8f0" stroke="#1e293b" stroke-width="2.2" />
                                <rect x="17" y="49" width="8" height="6" rx="1.5" fill="#f43f5e" />
                                <rect x="27" y="49" width="8" height="6" rx="1.5" fill="#f97316" />
                                <rect x="37" y="49" width="8" height="6" rx="1.5" fill="#22c55e" />
                                <rect x="47" y="49" width="8" height="6" rx="1.5" fill="#06b6d4" />
                                <rect x="57" y="49" width="6" height="6" rx="1.5" fill="#a855f7" />
                                <rect x="24" y="57" width="32" height="5" rx="2" fill="#f59e0b" />
                            </svg>
                        {:else if game.id === 'python'}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#071520" stroke="#10b981" stroke-width="2.5" />
                                <circle cx="56" cy="22" r="6" fill="#facc15" opacity="0.35" />
                                <circle cx="56" cy="22" r="3.5" fill="#fde047" />
                                <circle cx="22" cy="54" r="3" fill="#38bdf8" />
                                <path d="M18 52C18 39 30 35 40 38C50 41 58 34 54 25C51 18 38 18 34 25" stroke="#10b981" stroke-width="9" stroke-linecap="round" fill="none" />
                                <path d="M18 52C18 39 30 35 40 38C50 41 58 34 54 25" stroke="#34d399" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 6" fill="none" />
                                <circle cx="33" cy="25" r="7" fill="#10b981" stroke="#064e3b" stroke-width="2" />
                                <circle cx="31" cy="23" r="1.8" fill="#fef08a" />
                                <circle cx="35" cy="23" r="1.8" fill="#fef08a" />
                                <path d="M27 28L21 31M27 28L23 33" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" />
                            </svg>
                        {:else if game.id === 'cosmos'}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#050a1a" stroke="#facc15" stroke-width="2.2" />
                                <circle cx="18" cy="18" r="1.5" fill="#fef08a" />
                                <circle cx="62" cy="17" r="1.3" fill="#7dd3fc" />
                                <circle cx="60" cy="60" r="1.6" fill="#fde047" />
                                <ellipse cx="40" cy="43" rx="26" ry="9" transform="rotate(-18 40 43)" stroke="#7dd3fc" stroke-width="3" opacity="0.7" />
                                <circle cx="40" cy="42" r="14" fill="#0284c7" stroke="#bae6fd" stroke-width="1.6" />
                                <circle cx="35" cy="37" r="4" fill="#e0f2fe" opacity="0.45" />
                                <path d="M16 26L30 33" stroke="#fde047" stroke-width="2.8" stroke-linecap="round" />
                                <circle cx="15" cy="25" r="3.4" fill="#fef08a" />
                                <circle cx="57" cy="24" r="2.8" fill="#fb923c" />
                                <circle cx="63" cy="28" r="1.8" fill="#fde047" />
                            </svg>
                        {:else if game.id === 'history'}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#0f172a" stroke="#f59e0b" stroke-width="2.2" />
                                <rect x="20" y="14" width="40" height="7" rx="3" fill="#92400e" />
                                <path d="M27 21C25 33 19 44 16 53H64C61 44 55 33 53 21H27Z" fill="#d97706" stroke="#fde047" stroke-width="2" />
                                <path d="M44 33L40 42L45 53" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
                                <circle cx="40" cy="58" r="5" fill="#facc15" />
                                <circle cx="18" cy="22" r="2.2" fill="#38bdf8" />
                                <circle cx="62" cy="22" r="2.2" fill="#ef4444" />
                            </svg>
                        {:else if game.id === 'math'}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#070d1a" stroke="#38bdf8" stroke-width="2.2" />
                                <path d="M16 58L40 16L64 58H16Z" fill="#38bdf8" fill-opacity="0.14" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round" />
                                <path d="M22 46H58" stroke="#818cf8" stroke-width="1.6" stroke-dasharray="3 3" />
                                <text x="27" y="44" font-size="22" font-weight="900" fill="#fde047" font-family="serif">π</text>
                                <text x="45" y="54" font-size="18" font-weight="900" fill="#38bdf8" font-family="serif">∑</text>
                                <circle cx="40" cy="16" r="3" fill="#34d399" />
                            </svg>
                        {:else}
                            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
                                <rect x="4" y="4" width="72" height="72" rx="16" fill="#0f172a" stroke="#38bdf8" stroke-width="2" />
                                <rect x="14" y="24" width="52" height="34" rx="5" fill="#f8fafc" stroke="#1e293b" stroke-width="2" />
                                <line x1="24.4" y1="24" x2="24.4" y2="58" stroke="#cbd5e1" stroke-width="1.5" />
                                <line x1="34.8" y1="24" x2="34.8" y2="58" stroke="#cbd5e1" stroke-width="1.5" />
                                <line x1="45.2" y1="24" x2="45.2" y2="58" stroke="#cbd5e1" stroke-width="1.5" />
                                <line x1="55.6" y1="24" x2="55.6" y2="58" stroke="#cbd5e1" stroke-width="1.5" />
                                <rect x="20.5" y="24" width="7.8" height="20" rx="1.5" fill="#0f172a" />
                                <rect x="30.9" y="24" width="7.8" height="20" rx="1.5" fill="#0f172a" />
                                <rect x="51.7" y="24" width="7.8" height="20" rx="1.5" fill="#0f172a" />
                                <circle cx="40" cy="15" r="3" fill="#38bdf8" />
                                <path d="M43 15V10L51 8V13" stroke="#818cf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                                <rect x="14" y="62" width="52" height="3" rx="1.5" fill="#38bdf8" opacity="0.6" />
                            </svg>
                        {/if}
                    </div>
                    <div class="card-meta">
                        <div class="title-row">
                            <h3>{game.title}</h3>
                            <span class="path-pill">{game.href}</span>
                        </div>
                        <p class="tagline" class:piano-tagline={game.id === 'pianoteacher'} class:woodsman-tagline={game.id === 'woodsman'} class:typing-tagline={game.id === 'typing'} class:python-tagline={game.id === 'python'} class:cosmos-tagline={game.id === 'cosmos'} class:history-tagline={game.id === 'history'} class:math-tagline={game.id === 'math'}>{game.subtitle}</p>
                        <div class="badge-row">
                            {#each game.badges as badge}
                                <span class="info-badge" class:piano-badge={game.id === 'pianoteacher'} class:woodsman-badge={game.id === 'woodsman'} class:typing-badge={game.id === 'typing'} class:python-badge={game.id === 'python'} class:cosmos-badge={game.id === 'cosmos'} class:history-badge={game.id === 'history'} class:math-badge={game.id === 'math'}>{badge}</span>
                            {/each}
                        </div>
                    </div>
                </div>

                <p class="description">{game.description}</p>

                <ul class="highlights">
                    {#each game.highlights as item}
                        <li><span class={game.id === 'pianoteacher' ? 'cyan-dot' : game.id === 'woodsman' ? 'amber-dot' : game.id === 'typing' ? 'violet-dot' : game.id === 'python' ? 'neon-dot' : game.id === 'cosmos' ? 'gold-dot' : game.id === 'history' ? 'liberty-dot' : game.id === 'math' ? 'math-dot' : 'jade-dot'}>✦</span> {item}</li>
                    {/each}
                </ul>

                <div class="actions">
                    <a href={game.href} class="play-btn" class:piano-btn={game.id === 'pianoteacher'} class:woodsman-btn={game.id === 'woodsman'} class:typing-btn={game.id === 'typing'} class:python-btn={game.id === 'python'} class:cosmos-btn={game.id === 'cosmos'} class:history-btn={game.id === 'history'} class:math-btn={game.id === 'math'}>{game.ctaLabel}</a>
                    <a href={game.href} target="_blank" rel="noopener noreferrer" class="secondary-link">Open in New Tab ↗</a>
                </div>
            </article>
        {/each}

        <article class="game-card coming-soon">
            <div class="coming-icon" aria-hidden="true">🏮</div>
            <div>
                <h3>More Manifest Games Coming Soon</h3>
                <p>Future experiments and idle realms will appear here behind your existing Manifest login.</p>
            </div>
        </article>
    </div>
</div>

<style>
    .games-view {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .games-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
    }

    .games-header h2 {
        margin: 0;
        font-size: 1.4rem;
        color: var(--text-color);
    }

    .games-subtitle {
        margin: 4px 0 0 0;
        font-size: 0.88rem;
        color: var(--text-color);
        opacity: 0.72;
    }

    .games-count {
        font-size: 0.75rem;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(52, 211, 153, 0.14);
        color: #10b981;
        border: 1px solid rgba(52, 211, 153, 0.35);
    }

    .games-grid {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    .game-card {
        background: var(--modal-bg);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 20px;
        transition: border-color 0.2s ease, transform 0.15s ease;
    }

    .game-card.featured {
        border-color: rgba(31, 122, 92, 0.5);
        background:
            radial-gradient(circle at top right, rgba(184, 134, 45, 0.08), transparent 45%),
            radial-gradient(circle at bottom left, rgba(31, 122, 92, 0.09), transparent 45%),
            var(--modal-bg);
    }

    .game-card.featured-piano {
        border-color: rgba(56, 189, 248, 0.45);
        background:
            radial-gradient(circle at top right, rgba(129, 140, 248, 0.1), transparent 48%),
            radial-gradient(circle at bottom left, rgba(56, 189, 248, 0.1), transparent 48%),
            var(--modal-bg);
    }

    .piano-tagline {
        color: #38bdf8;
    }

    .piano-badge {
        background: rgba(56, 189, 248, 0.14);
        border-color: rgba(56, 189, 248, 0.35);
        color: #7dd3fc;
    }

    .cyan-dot {
        color: #38bdf8;
        font-size: 0.78rem;
    }

    .play-btn.piano-btn {
        background: linear-gradient(135deg, #0284c7, #4f46e5);
        border-color: rgba(125, 211, 252, 0.4);
    }

    .game-card.featured-woodsman {
        border-color: rgba(217, 148, 22, 0.52);
        background:
            radial-gradient(circle at top right, rgba(251, 191, 36, 0.11), transparent 46%),
            radial-gradient(circle at bottom left, rgba(16, 185, 129, 0.1), transparent 46%),
            var(--modal-bg);
    }

    .woodsman-tagline {
        color: #f59e0b;
    }

    .woodsman-badge {
        background: rgba(217, 148, 22, 0.14);
        border-color: rgba(245, 158, 11, 0.38);
        color: #fcd34d;
    }

    .amber-dot {
        color: #f59e0b;
        font-size: 0.78rem;
    }

    .play-btn.woodsman-btn {
        background: linear-gradient(135deg, #b45309, #15803d);
        border-color: rgba(251, 191, 36, 0.45);
    }

    .game-card.featured-typing {
        border-color: rgba(139, 92, 246, 0.5);
        background:
            radial-gradient(circle at top right, rgba(251, 191, 36, 0.12), transparent 46%),
            radial-gradient(circle at bottom left, rgba(139, 92, 246, 0.12), transparent 48%),
            var(--modal-bg);
    }

    .typing-tagline {
        color: #a78bfa;
    }

    .typing-badge {
        background: rgba(139, 92, 246, 0.15);
        border-color: rgba(167, 139, 250, 0.4);
        color: #c4b5fd;
    }

    .violet-dot {
        color: #a78bfa;
        font-size: 0.78rem;
    }

    .play-btn.typing-btn {
        background: linear-gradient(135deg, #7c3aed, #d97706);
        border-color: rgba(253, 224, 71, 0.45);
    }

    .game-card.featured-python {
        border-color: rgba(16, 185, 129, 0.55);
        background:
            radial-gradient(circle at top right, rgba(6, 182, 212, 0.14), transparent 46%),
            radial-gradient(circle at bottom left, rgba(16, 185, 129, 0.14), transparent 48%),
            var(--modal-bg);
    }

    .python-tagline {
        color: #34d399;
    }

    .python-badge {
        background: rgba(16, 185, 129, 0.14);
        border-color: rgba(52, 211, 153, 0.4);
        color: #6ee7b7;
    }

    .neon-dot {
        color: #34d399;
        font-size: 0.78rem;
    }

    .play-btn.python-btn {
        background: linear-gradient(135deg, #059669, #0284c7);
        border-color: rgba(110, 231, 183, 0.48);
    }

    .game-card.featured-cosmos {
        border-color: rgba(250, 204, 21, 0.52);
        background:
            radial-gradient(circle at top right, rgba(250, 204, 21, 0.14), transparent 46%),
            radial-gradient(circle at bottom left, rgba(56, 189, 248, 0.14), transparent 48%),
            var(--modal-bg);
    }

    .cosmos-tagline {
        color: #fde047;
    }

    .cosmos-badge {
        background: rgba(250, 204, 21, 0.14);
        border-color: rgba(250, 204, 21, 0.4);
        color: #fef08a;
    }

    .gold-dot {
        color: #facc15;
        font-size: 0.78rem;
    }

    .play-btn.cosmos-btn {
        background: linear-gradient(135deg, #ca8a04, #0284c7);
        border-color: rgba(254, 240, 138, 0.5);
    }

    .game-card.featured-history {
        border-color: rgba(245, 158, 11, 0.58);
        background:
            radial-gradient(circle at top right, rgba(239, 68, 68, 0.14), transparent 46%),
            radial-gradient(circle at bottom left, rgba(59, 130, 246, 0.15), transparent 48%),
            var(--modal-bg);
    }

    .history-tagline {
        color: #fbbf24;
    }

    .history-badge {
        background: rgba(245, 158, 11, 0.15);
        border-color: rgba(251, 191, 36, 0.45);
        color: #fde68a;
    }

    .liberty-dot {
        color: #fbbf24;
        font-size: 0.78rem;
    }

    .play-btn.history-btn {
        background: linear-gradient(135deg, #b91c1c, #1d4ed8);
        border-color: rgba(253, 224, 71, 0.55);
    }

    .game-card.featured-math {
        border-color: rgba(56, 189, 248, 0.58);
        background:
            radial-gradient(circle at top right, rgba(99, 102, 241, 0.16), transparent 46%),
            radial-gradient(circle at bottom left, rgba(56, 189, 248, 0.16), transparent 48%),
            var(--modal-bg);
    }

    .math-tagline {
        color: #38bdf8;
    }

    .math-badge {
        background: rgba(56, 189, 248, 0.14);
        border-color: rgba(56, 189, 248, 0.42);
        color: #bae6fd;
    }

    .math-dot {
        color: #38bdf8;
        font-size: 0.78rem;
    }

    .play-btn.math-btn {
        background: linear-gradient(135deg, #0284c7, #4f46e5);
        border-color: rgba(125, 211, 252, 0.55);
    }

    .card-top {
        display: flex;
        gap: 16px;
        align-items: flex-start;
    }

    .emblem-box {
        flex-shrink: 0;
        filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.2));
    }

    .card-meta {
        flex: 1;
        min-width: 0;
    }

    .title-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }

    .title-row h3 {
        margin: 0;
        font-size: 1.2rem;
        color: var(--text-color);
    }

    .path-pill {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.72rem;
        padding: 2px 7px;
        border-radius: 6px;
        background: var(--container-bg);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        opacity: 0.8;
    }

    .tagline {
        margin: 4px 0 10px 0;
        font-size: 0.88rem;
        color: #b8862d;
        font-weight: 600;
    }

    .badge-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    .info-badge {
        font-size: 0.72rem;
        font-weight: 600;
        padding: 3px 9px;
        border-radius: 999px;
        background: rgba(31, 122, 92, 0.14);
        border: 1px solid rgba(31, 122, 92, 0.35);
        color: #34d399;
    }

    .description {
        margin: 14px 0 12px 0;
        font-size: 0.9rem;
        line-height: 1.5;
        color: var(--text-color);
        opacity: 0.86;
    }

    .highlights {
        list-style: none;
        padding: 0;
        margin: 0 0 16px 0;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 8px;
    }

    .highlights li {
        font-size: 0.83rem;
        color: var(--text-color);
        opacity: 0.88;
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .jade-dot {
        color: #10b981;
        font-size: 0.78rem;
    }

    .actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
    }

    .play-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        background: linear-gradient(135deg, #1f7a5c, #155943);
        color: #f9f7f2;
        font-weight: 700;
        font-size: 0.92rem;
        padding: 10px 20px;
        border-radius: 8px;
        border: 1px solid rgba(52, 211, 153, 0.35);
        transition: filter 0.15s ease, transform 0.1s ease;
    }

    .play-btn:hover {
        filter: brightness(1.08);
        transform: translateY(-1px);
    }

    .secondary-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        background: var(--btn-secondary-bg);
        color: var(--text-color);
        border: 1px solid var(--border-color);
        font-weight: 600;
        font-size: 0.85rem;
        padding: 10px 14px;
        border-radius: 8px;
    }

    .secondary-link:hover {
        border-color: #34d399;
    }

    .coming-soon {
        display: flex;
        align-items: center;
        gap: 14px;
        opacity: 0.75;
        border-style: dashed;
        padding: 14px 18px;
    }

    .coming-icon {
        font-size: 1.5rem;
        flex-shrink: 0;
    }

    .coming-soon h3 {
        margin: 0;
        font-size: 0.95rem;
        color: var(--text-color);
    }

    .coming-soon p {
        margin: 3px 0 0 0;
        font-size: 0.82rem;
        color: var(--text-color);
        opacity: 0.75;
    }

    @media (max-width: 640px) {
        .game-card {
            padding: 14px;
        }
        .card-top {
            flex-direction: column;
            gap: 10px;
        }
        .actions {
            flex-direction: column;
            align-items: stretch;
        }
        .play-btn, .secondary-link {
            width: 100%;
            box-sizing: border-box;
        }
    }
</style>
