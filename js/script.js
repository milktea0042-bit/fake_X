document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const feedContainer = document.getElementById('feed-container');
    const loadSentinel = document.getElementById('loading-indicator');
    const bookmarkModal = document.getElementById('bookmark-modal');
    const bookmarkListContainer = document.getElementById('bookmark-list');
    const bookmarkEmptyState = document.getElementById('bookmark-empty-state');
    const themeToggle = document.getElementById('theme-toggle');
    const app = document.getElementById('app');

    // --- State ---
    let users = [];
    let posts = [];
    let bookmarks = new Set();
    let userProfilesMap = new Map();

    // --- Icons ---
    const ICONS = {
        reply: '<svg viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z"/></svg>',
        repost: '<svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.209 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2z"/></svg>',
        like: '<svg viewBox="0 0 24 24"><path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91zm4.187 7.69c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.605 3.01.894 1.81.846 4.17-.514 6.67z"/></svg>',
        likeFilled: '<svg viewBox="0 0 24 24"><path d="M20.884 13.19c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.605 3.01.894 1.81.846 4.17-.514 6.67z"/></svg>',
        bookmark: '<svg viewBox="0 0 24 24"><path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5zM6.5 4c-.276 0-.5.22-.5.5v14.56l6-4.29 6 4.29V4.5c0-.28-.224-.5-.5-.5h-11z"/></svg>',
        bookmarkFilled: '<svg viewBox="0 0 24 24"><path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5z"/></svg>',
        share: '<svg viewBox="0 0 24 24"><path d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.12 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"/></svg>'
    };

    // --- Logic ---
    Promise.all([
        fetch('data/users.json').then(r => r.json()),
        fetch('data/posts.json').then(r => r.json())
    ]).then(([usersData, postsData]) => {
        users = usersData;
        posts = postsData;
        loadMorePosts(10);

        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) setTimeout(() => loadMorePosts(5), 400);
        }, { rootMargin: '200px' });
        if (loadSentinel) observer.observe(loadSentinel);
    }).catch(e => console.error(e));

    let availablePosts = [];
    let initialLoadDone = false;
    function getNextPost() {
        if (!initialLoadDone) {
            availablePosts = [...posts].sort(() => 0.5 - Math.random());
            initialLoadDone = true;
        }
        return availablePosts.pop();
    }

    function createPostElement(user, text) {
        const div = document.createElement('div');
        div.className = 'post';
        const postId = Date.now() + Math.random().toString(36).substr(2, 9);
        div.dataset.id = postId;

        const timeAgo = Math.floor(Math.random() * 12) + 1 + '時間';
        const stats = generateUserProfile(user);

        // Generate counts using new strict logic
        const replyCount = formatCount(generateStat());
        const repostCount = formatCount(generateStat());
        const likeCount = formatCount(generateStat());

        div.innerHTML = `
            <div class="post-avatar"><div class="user-icon" style="background-image: url('icon.png'); background-color: #333;"></div></div>
            <div class="post-content">
                <div class="post-header">
                    <span class="display-name">${escapeHtml(user.username)}</span>
                    <span class="user-id">${escapeHtml(user.id)}</span>
                    <span class="post-time">· ${timeAgo}</span>
                </div>
                <div class="post-text">${escapeHtml(text)}</div>
                <div class="post-actions">
                    <div class="action-item reply btn-dummy"><span class="icon">${ICONS.reply}</span><span class="count">${replyCount}</span></div>
                    <div class="action-item repost btn-dummy-toggle"><span class="icon">${ICONS.repost}</span><span class="count">${repostCount}</span></div>
                    <div class="action-item like btn-dummy-toggle"><span class="icon">${ICONS.like}</span><span class="count">${likeCount}</span></div>
                    <div class="action-item bookmark" title="ブックマーク"><span class="icon">${ICONS.bookmark}</span></div>
                    <div class="action-item share btn-dummy"><span class="icon">${ICONS.share}</span></div>
                </div>
            </div>
        `;

        if (window.innerWidth > 500) {
            setupTooltip(div.querySelector('.user-icon'), user, stats);
            setupTooltip(div.querySelector('.display-name'), user, stats);
        }

        const bmBtn = div.querySelector('.action-item.bookmark');
        bmBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleBookmark(postId, user, text, timeAgo, bmBtn);
        });

        div.querySelectorAll('.btn-dummy-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const iconSpan = btn.querySelector('.icon');
                const countSpan = btn.querySelector('.count');

                // Note: Simple increment/decrement doesn't propagate to formatted string perfectly 
                // but for "k" notation it's hard to increment "1.2k". 
                // For now, logic assumes we only increment if it's small or we parse it.
                // Given the requirement is mostly about display, we'll try to parse or just append '+1' visually?
                // Actually the simplest way is to parse, add 1, then re-format.
                // But formatCount is one-way. 
                // Let's simplified interactive logic: If it has 'k', we don't change text visually for one increment 
                // (Common behavior, 1.2k + 1 is still 1.2k). 
                // Only change if it's a raw number?
                // User requirement is about *generation*. Interactive behavior wasn't strictly specified to change "1.2k".
                // We'll leave the click handler logical but it might not update '10k' to '10001'.

                let currentText = countSpan.innerText;
                let isK = currentText.includes('k');

                if (!isK) {
                    let c = parseInt(currentText.replace(/,/g, ''));
                    if (btn.classList.contains('like')) {
                        btn.classList.toggle('liked');
                        if (btn.classList.contains('liked')) {
                            iconSpan.innerHTML = ICONS.likeFilled;
                            countSpan.innerText = c + 1;
                        } else {
                            iconSpan.innerHTML = ICONS.like;
                            countSpan.innerText = c - 1;
                        }
                    } else if (btn.classList.contains('repost')) {
                        btn.classList.toggle('reposted');
                        btn.classList.contains('reposted') ? countSpan.innerText = c + 1 : countSpan.innerText = c - 1;
                    }
                } else {
                    // For K notation, just toggle icon state for feedback
                    if (btn.classList.contains('like')) {
                        btn.classList.toggle('liked');
                        btn.classList.contains('liked') ? iconSpan.innerHTML = ICONS.likeFilled : iconSpan.innerHTML = ICONS.like;
                    } else if (btn.classList.contains('repost')) {
                        btn.classList.toggle('reposted');
                    }
                }
            });
        });

        return div;
    }

    function toggleBookmark(id, user, text, time, btn) {
        if (bookmarks.has(id)) {
            bookmarks.delete(id);
            btn.classList.remove('bookmarked');
            btn.querySelector('.icon').innerHTML = ICONS.bookmark;
        } else {
            bookmarks.add(id);
            if (!window.bookmarkMeta) window.bookmarkMeta = new Map();
            window.bookmarkMeta.set(id, { user, text, time });
            btn.classList.add('bookmarked');
            btn.querySelector('.icon').innerHTML = ICONS.bookmarkFilled;
        }
    }

    // [Simplified helper functions omitted for brevity, logic identical to previous]
    function renderBookmarks() {
        bookmarkListContainer.innerHTML = '';
        if (bookmarks.size === 0) {
            bookmarkEmptyState.style.display = 'block';
            return;
        }
        bookmarkEmptyState.style.display = 'none';
        bookmarks.forEach(id => {
            const data = window.bookmarkMeta.get(id);
            if (data) {
                const el = createPostElement(data.user, data.text);
                el.querySelector('.post-time').innerText = '· ' + data.time;
                el.querySelector('.bookmark').classList.add('bookmarked');
                el.querySelector('.bookmark .icon').innerHTML = ICONS.bookmarkFilled;
                const bmBtn = el.querySelector('.bookmark');
                const newBmBtn = bmBtn.cloneNode(true);
                bmBtn.parentNode.replaceChild(newBmBtn, bmBtn);
                newBmBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    toggleBookmark(id, data.user, data.text, data.time, newBmBtn);
                    renderBookmarks();
                });
                bookmarkListContainer.appendChild(el);
            }
        });
    }

    function generateUserProfile(user) {
        if (!userProfilesMap.has(user.username)) {
            // Use same strictly skewed logic for user stats
            userProfilesMap.set(user.username, {
                following: generateStat(),
                followers: generateStat()
            });
        }
        return userProfilesMap.get(user.username);
    }

    function loadMorePosts(count) {
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < count; i++) {
            const text = getNextPost();
            if (!text) { loadSentinel.style.display = 'none'; break; }
            fragment.appendChild(createPostElement(users[rInt(users.length)], text));
        }
        feedContainer.appendChild(fragment);
        if (feedContainer.children.length > 60) {
            for (let j = 0; j < 10; j++) if (feedContainer.children[0]) feedContainer.children[0].remove();
        }
    }

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        const html = document.documentElement;
        const isDark = html.getAttribute('data-theme') === 'dark';
        if (isDark) {
            html.removeAttribute('data-theme');
            app.classList.add('theme-light');
        } else {
            html.setAttribute('data-theme', 'dark');
            app.classList.remove('theme-light');
        }
    });

    function generateStat() {
        const r = Math.random();
        if (r < 0.60) return Math.floor(Math.random() * 1000); // 0 - 999 (60%)
        if (r < 0.90) return Math.floor(Math.random() * 9000) + 1000; // 1,000 - 9,999 (30%)
        if (r < 0.98) return Math.floor(Math.random() * 40000) + 10000; // 10,000 - 49,999 (8%)
        return Math.floor(Math.random() * 50001) + 50000; // 50,000 - 100,000 (2%)
    }

    function formatCount(n) {
        if (n < 1000) return n.toString();
        if (n < 10000) return (n / 1000).toFixed(1) + 'k';
        return Math.floor(n / 1000) + 'k';
        // 100,000 -> 100k handled by floor(100) = 100k
    }

    // Tooltip
    let tooltipTimer;
    let tooltipEl = document.querySelector('.profile-tooltip') || document.createElement('div');
    if (!tooltipEl.parentNode) { tooltipEl.className = 'profile-tooltip'; document.body.appendChild(tooltipEl); }

    // Tooltip - Strict Implementation
    let activeTarget = null;
    // tooltipEl and tooltipTimer are already declared above, so we don't redeclare them here.

    const updatePosition = () => {
        if (!activeTarget || !tooltipEl.classList.contains('visible')) return;

        const rect = activeTarget.getBoundingClientRect();
        const tipRect = tooltipEl.getBoundingClientRect();

        // Check if target is out of view
        if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) {
            tooltipEl.classList.remove('visible');
            return;
        }

        // Default: Bottom-Left aligned with icon (X-style) or Right side?
        // User requested: "Immediately to the right of the avatar"
        let top = rect.top;
        let left = rect.right + 10; // 10px gap

        // Vertical Collision (Bottom)
        if (top + tipRect.height > window.innerHeight) {
            top = window.innerHeight - tipRect.height - 10;
        }
        // Vertical Collision (Top - if we shifted it up too much, though rect.top should be fine usually)
        if (top < 10) top = 10;

        // Horizontal Collision (Right)
        if (left + tipRect.width > window.innerWidth) {
            // Flip to Left
            left = rect.left - tipRect.width - 10;
        }

        tooltipEl.style.top = top + 'px';
        tooltipEl.style.left = left + 'px';
    };

    // Attach global listeners once (or could attach/detach on show/hide)
    // For performance, let's attach but only run logic if visible
    window.addEventListener('scroll', updatePosition, { passive: true });
    window.addEventListener('resize', updatePosition, { passive: true });

    function setupTooltip(target, user, stats) {
        target.addEventListener('mouseenter', (e) => {
            clearTimeout(tooltipTimer);
            activeTarget = target;

            // Format stats
            const fFollowers = formatCount(stats.followers);
            const fFollowing = formatCount(stats.following);

            tooltipEl.innerHTML = `
                <div class="tooltip-header"><div class="tooltip-avatar" style="background-image: url('icon.png'); background-color: #333; background-size: cover;"></div><button class="tooltip-follow-btn">フォロー</button></div>
                <div class="tooltip-name">${escapeHtml(user.username)}</div>
                <div class="tooltip-id">${escapeHtml(user.id)}</div>
                <div class="tooltip-bio">${escapeHtml(user.bio)}</div>
                <div class="tooltip-stats"><div class="stat-item"><span class="stat-val">${fFollowing}</span> フォロー中</div><div class="stat-item"><span class="stat-val">${fFollowers}</span> フォロワー</div></div>`;

            // Show temporarily to get dimensions? 
            // Or just show and update pos immediately
            tooltipEl.classList.add('visible');
            updatePosition();
        });

        target.addEventListener('mouseleave', () => {
            tooltipTimer = setTimeout(() => {
                tooltipEl.classList.remove('visible');
                activeTarget = null;
            }, 300);
        });
    }

    tooltipEl.addEventListener('mouseenter', () => clearTimeout(tooltipTimer));
    tooltipEl.addEventListener('mouseleave', () => {
        tooltipEl.classList.remove('visible');
        activeTarget = null;
    });

    document.getElementById('btn-bookmarks-pc')?.addEventListener('click', (e) => { e.preventDefault(); openBookmarks(); });
    document.getElementById('btn-bookmarks-mobile')?.addEventListener('click', (e) => { e.preventDefault(); openBookmarks(); });
    document.getElementById('close-modal')?.addEventListener('click', () => { bookmarkModal.classList.add('hidden'); });
    function openBookmarks() { renderBookmarks(); bookmarkModal.classList.remove('hidden'); }
    function escapeHtml(text) { if (!text) return ''; return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); }
    function rInt(max) { return Math.floor(Math.random() * max); }
});
