/**
 * Praise Scripture & Practice Morals companion for PianoTeacher Studio.
 * Self-contained and does not alter any MusicXML scores, notes, or audio detection.
 */
(function () {
    const PRAISE_VERSES = [
        {
            title: 'Play Skilfully With Joy',
            ref: 'Psalms 33:3 (KJV)',
            verse: 'Sing unto him a new song; play skilfully with a loud noise.',
            moral: 'Practicing patiently sharpens the musical gift God gave you so you can bless others with joy.'
        },
        {
            title: 'Make a Joyful Noise',
            ref: 'Psalms 98:4 (KJV)',
            verse: 'Make a joyful noise unto the LORD, all the earth: make a loud noise, and rejoice, and sing praise.',
            moral: 'Even when you miss a note, keep smiling and playing with a thankful heart.'
        },
        {
            title: 'Music From the Heart',
            ref: 'Colossians 3:16 (KJV)',
            verse: 'Let the word of Christ dwell in you richly in all wisdom; teaching and admonishing one another in psalms and hymns and spiritual songs, singing with grace in your hearts to the Lord.',
            moral: 'The best music comes from a grateful, humble heart rather than trying to show off.'
        },
        {
            title: 'Serve With Gladness',
            ref: 'Psalms 100:1-2 (KJV)',
            verse: 'Make a joyful noise unto the LORD, all ye lands. Serve the LORD with gladness: come before his presence with singing.',
            moral: 'Every song you learn can lift someone’s spirit at home or at church.'
        },
        {
            title: 'Do Not Grow Weary',
            ref: 'Galatians 6:9 (KJV)',
            verse: 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.',
            moral: 'Hard songs become easy one careful measure at a time—keep going and celebrate steady progress!'
        },
        {
            title: 'Every Breath Praises',
            ref: 'Psalms 150:6 (KJV)',
            verse: 'Let every thing that hath breath praise the LORD. Praise ye the LORD.',
            moral: 'Music is a gift for everyone—young and old—to give thanks and praise.'
        }
    ];

    let idx = Math.floor(Math.random() * PRAISE_VERSES.length);

    function renderModal(modal) {
        const item = PRAISE_VERSES[idx];
        modal.querySelector('[data-praise-title]').textContent = item.title;
        modal.querySelector('[data-praise-ref]').textContent = item.ref;
        modal.querySelector('[data-praise-verse]').textContent = `\u201C${item.verse}\u201D`;
        modal.querySelector('[data-praise-moral]').textContent = item.moral;
    }

    function init() {
        const cluster = document.querySelector('.controls-cluster');
        if (cluster && !document.getElementById('praiseVerseBtn')) {
            const btn = document.createElement('button');
            btn.id = 'praiseVerseBtn';
            btn.type = 'button';
            btn.className = 'pill-btn secondary';
            btn.title = 'Worship Scripture & Practice Moral';
            btn.textContent = '📖 Verse';
            btn.style.borderColor = 'rgba(250, 204, 21, 0.45)';
            btn.style.color = '#fde047';
            cluster.appendChild(btn);

            const modal = document.createElement('div');
            modal.id = 'praiseScriptureModal';
            modal.className = 'modal-overlay hidden';
            modal.innerHTML = `
                <div class="modal-card" style="max-width:440px; text-align:left; border:1.5px solid rgba(250,204,21,0.45);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                        <span style="font-size:11px; font-weight:800; letter-spacing:0.12em; text-transform:uppercase; color:#facc15;">📖 Worship &amp; Practice Moral</span>
                        <span data-praise-ref style="font-size:11px; font-weight:700; color:#94a3b8;"></span>
                    </div>
                    <h2 data-praise-title style="margin:0 0 10px 0; font-size:1.25rem; color:#fef08a;"></h2>
                    <blockquote data-praise-verse style="margin:0 0 12px 0; padding:12px 14px; border-radius:10px; background:rgba(15,23,42,0.85); border:1px solid rgba(250,204,21,0.3); font-style:italic; line-height:1.55; color:#f8fafc;"></blockquote>
                    <p data-praise-moral style="margin:0 0 16px 0; font-size:0.9rem; line-height:1.5; color:#cbd5e1;"></p>
                    <div class="modal-actions" style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button type="button" data-praise-next class="pill-btn secondary">Next Verse →</button>
                        <a href="/bible" class="pill-btn secondary" style="text-decoration:none;">Open Bible ↗</a>
                        <button type="button" data-praise-close class="pill-btn primary">Back to Piano</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            renderModal(modal);

            btn.addEventListener('click', () => {
                renderModal(modal);
                modal.classList.remove('hidden');
            });
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.add('hidden');
            });
            modal.querySelector('[data-praise-next]').addEventListener('click', () => {
                idx = (idx + 1) % PRAISE_VERSES.length;
                renderModal(modal);
            });
            modal.querySelector('[data-praise-close]').addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        }

        // Also show an encouraging KJV praise verse inside the Celebration Modal when a song finishes
        const celCard = document.querySelector('#celebrationModal .modal-card');
        if (celCard && !document.getElementById('celebrationScriptureBox')) {
            const box = document.createElement('div');
            box.id = 'celebrationScriptureBox';
            box.style.cssText = 'margin:12px 0; padding:10px 12px; border-radius:10px; background:rgba(250,204,21,0.1); border:1px solid rgba(250,204,21,0.35); text-align:left; font-size:0.84rem; line-height:1.45;';
            const item = PRAISE_VERSES[idx];
            box.innerHTML = `<div style="font-size:10px; font-weight:800; letter-spacing:0.1em; text-transform:uppercase; color:#facc15;">📖 ${item.ref}</div><div style="font-style:italic; color:#fef9c3; margin-top:3px;">\u201C${item.verse}\u201D</div><div style="color:#cbd5e1; margin-top:4px; font-size:0.78rem;">${item.moral}</div>`;
            const actions = celCard.querySelector('.modal-actions');
            if (actions) celCard.insertBefore(box, actions);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
