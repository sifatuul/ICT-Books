// =========================================================================
// ICT BOOKS WORK MANAGEMENT DATABASE — CONFIGURATION
// =========================================================================
const CONFIG = {
    USERNAME: 'sifatuul',
    REPO: 'ICT-Books',              // <-- আপনার নতুন GitHub Repository-এর নাম এখানে দিন
    BRANCH: 'main',
    ACCESS_PASSWORD: 'ICT2027',     // <-- অ্যাক্সেস পাসওয়ার্ড
    AUTH_DURATION_MS: 24 * 60 * 60 * 1000, // 24 hours
    CACHE_PREFIX: 'ict_books_v3_',
    IGNORED_FOLDERS: [
        'css', 'js', 'assets', 'img', 'images', '.github', '.vscode', 'node_modules'
    ],
    PROFILE: {
        name: 'MD Sifatul Islam',
        trspId: 'TRSP ID - 860',
        phone: '01914510064',
        whatsapp: '8801914510064',
        avatar: 'creator pic.png'   // <-- এই নামের ছবিটি index.html-এর পাশে রাখুন
    }
};

// Base GitHub Contents API URL
const API_BASE = `https://api.github.com/repos/${CONFIG.USERNAME}/${CONFIG.REPO}/contents`;

// Helper: Encode each segment of a nested GitHub path without breaking '/'
function encodeRepoPath(repoPath) {
    return repoPath
        .split('/')
        .map(segment => encodeURIComponent(segment))
        .join('/');
}

function getRawUrl(repoPath) {
    return `https://raw.githubusercontent.com/${CONFIG.USERNAME}/${CONFIG.REPO}/${CONFIG.BRANCH}/${encodeRepoPath(repoPath)}`;
}

// Relative path renders HTML directly as a real webpage on both GitHub Pages and local file://
function getPageViewUrl(repoPath) {
    return encodeRepoPath(repoPath);
}

// Force true file download (bypasses cross-origin text/plain display on raw.githubusercontent.com)
async function downloadFile(url, filename) {
    const cleanName = filename.split('/').pop() || 'download.html';
    try {
        showToast(`ডাউনলোড হচ্ছে: ${cleanName}`, 'info');
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = cleanName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    } catch (err) {
        console.error('File download failed:', err);
        showToast('সরাসরি ডাউনলোড করা যায়নি, নতুন ট্যাবে খোলা হচ্ছে।', 'error');
        window.open(url, '_blank', 'noopener,noreferrer');
    }
}

// =========================================================================
// APPLICATION STATE
// =========================================================================
const state = {
    view: 'home',            // 'home' | 'workspace'
    books: [],
    currentBook: null,       // { name, path }
    chapters: [],            // [{ name, path }]
    bookRootFiles: [],       // files sitting directly inside a book folder
    currentChapter: null,    // { name, path }
    currentAssets: null,     // { docs: [], imageFolders: [] }
    activeFilter: 'all',
    searchQuery: '',
    pendingAuthAction: null,
    lightboxImage: null
};

// =========================================================================
// DOM REFERENCES
// =========================================================================
const els = {
    homeView: document.getElementById('home-view'),
    workspaceView: document.getElementById('workspace-view'),
    booksGrid: document.getElementById('books-grid'),
    booksCountLabel: document.getElementById('books-count-label'),
    statTotalBooks: document.getElementById('stat-total-books'),
    statAuthState: document.getElementById('stat-auth-state'),
    repoLabel: document.getElementById('repo-label'),

    // Topbar & Breadcrumbs
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    brandHomeBtn: document.getElementById('brand-home-btn'),
    globalSearch: document.getElementById('global-search'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    syncBtn: document.getElementById('sync-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    lockBtn: document.getElementById('lock-btn'),
    profileBtn: document.getElementById('profile-btn'),
    crumbHome: document.getElementById('crumb-home'),
    crumbBookSep: document.getElementById('crumb-book-sep'),
    crumbBook: document.getElementById('crumb-book'),
    crumbChapterSep: document.getElementById('crumb-chapter-sep'),
    crumbChapter: document.getElementById('crumb-chapter'),

    // Workspace Sidebar & Content
    sidebar: document.getElementById('chapter-sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    backToBooksBtn: document.getElementById('back-to-books-btn'),
    sidebarBookTitle: document.getElementById('sidebar-book-title'),
    sidebarChapterCount: document.getElementById('sidebar-chapter-count'),
    chapterList: document.getElementById('chapter-list'),
    sidebarProfileTrigger: document.getElementById('sidebar-profile-trigger'),
    bookRootFilesSection: document.getElementById('book-root-files-section'),
    bookRootCount: document.getElementById('book-root-count'),
    bookRootFilesList: document.getElementById('book-root-files-list'),
    chapterPlaceholder: document.getElementById('chapter-placeholder'),
    placeholderBookName: document.getElementById('placeholder-book-name'),
    assetsContainer: document.getElementById('assets-container'),
    chapterBookLabel: document.getElementById('chapter-book-label'),
    chapterTitle: document.getElementById('chapter-title'),
    chapterDocCount: document.getElementById('chapter-doc-count'),
    chapterImgCount: document.getElementById('chapter-img-count'),
    fileFilterBar: document.getElementById('file-filter-bar'),
    documentList: document.getElementById('document-list'),
    imageGallery: document.getElementById('image-gallery'),
    otherFoldersSection: document.getElementById('other-folders-section'),
    otherFoldersCount: document.getElementById('other-folders-count'),
    otherFoldersContainer: document.getElementById('other-folders-container'),

    // Auth Modal
    authModal: document.getElementById('auth-modal'),
    authCloseBtn: document.getElementById('auth-close-btn'),
    authForm: document.getElementById('auth-form'),
    authPasswordInput: document.getElementById('auth-password-input'),
    togglePwVis: document.getElementById('toggle-pw-vis'),
    authErrorMsg: document.getElementById('auth-error-msg'),

    // Profile Modal
    profileModal: document.getElementById('profile-modal'),
    profileCloseBtn: document.getElementById('profile-close-btn'),
    copyPhoneHomeBtn: document.getElementById('copy-phone-home-btn'),

    // Lightbox Modal
    lightboxModal: document.getElementById('lightbox-modal'),
    lightboxFilename: document.getElementById('lightbox-filename'),
    lightboxImg: document.getElementById('lightbox-img'),
    lightboxCopyBtn: document.getElementById('lightbox-copy-btn'),
    lightboxDownloadBtn: document.getElementById('lightbox-download-btn'),
    lightboxCloseBtn: document.getElementById('lightbox-close-btn'),

    toastContainer: document.getElementById('toast-container')
};

// =========================================================================
// STORAGE & CACHE HELPERS (SAFE WRAPPERS)
// =========================================================================
function safeGetLocal(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
}
function safeSetLocal(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
}
function safeRemoveLocal(key) {
    try { localStorage.removeItem(key); } catch (_) {}
}
function safeGetSession(key) {
    try { return sessionStorage.getItem(CONFIG.CACHE_PREFIX + key); } catch (_) { return null; }
}
function safeSetSession(key, val) {
    try { sessionStorage.setItem(CONFIG.CACHE_PREFIX + key, val); } catch (_) {}
}
function clearAppCache() {
    try {
        const keysToRemove = [];
        for (let i = 0; i < sessionStorage.length; i++) {
            const k = sessionStorage.key(i);
            if (k && k.startsWith(CONFIG.CACHE_PREFIX)) keysToRemove.push(k);
        }
        keysToRemove.forEach(k => sessionStorage.removeItem(k));
    } catch (_) {}
}

// =========================================================================
// TOAST NOTIFICATIONS
// =========================================================================
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? 'fa-circle-check'
        : type === 'error' ? 'fa-circle-exclamation'
        : 'fa-circle-info';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'all 0.2s ease';
        setTimeout(() => toast.remove(), 220);
    }, 2800);
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// =========================================================================
// 24-HOUR AUTHENTICATION LOGIC (CUSTOM MODAL)
// =========================================================================
function isAuthenticated() {
    const lastAuth = safeGetLocal(CONFIG.CACHE_PREFIX + 'auth_time');
    if (!lastAuth) return false;
    return (Date.now() - parseInt(lastAuth, 10)) < CONFIG.AUTH_DURATION_MS;
}

function updateAuthUI() {
    const unlocked = isAuthenticated();
    els.lockBtn.classList.toggle('unlocked', unlocked);
    els.lockBtn.innerHTML = unlocked
        ? '<i class="fa-solid fa-lock-open"></i>'
        : '<i class="fa-solid fa-lock"></i>';
    els.lockBtn.title = unlocked ? 'আনলক করা আছে (লক করতে ক্লিক করুন)' : 'লক করা আছে (আনলক করুন)';
    els.statAuthState.textContent = unlocked ? 'আনলক করা' : 'লক করা';
}

function requireAuth(callback) {
    if (isAuthenticated()) {
        callback();
        return;
    }
    state.pendingAuthAction = callback;
    els.authPasswordInput.value = '';
    els.authErrorMsg.hidden = true;
    els.authModal.hidden = false;
    setTimeout(() => els.authPasswordInput.focus(), 60);
}

function closeAuthModal() {
    els.authModal.hidden = true;
    state.pendingAuthAction = null;
}

// =========================================================================
// LEVEL 1: FETCH & RENDER BOOKS (ROOT FOLDERS)
// =========================================================================
async function fetchBooks(forceRefresh = false) {
    els.repoLabel.textContent = `${CONFIG.USERNAME}/${CONFIG.REPO}`;
    els.booksGrid.innerHTML = `
        <div class="status-card">
            <div class="empty-icon"><i class="fa-solid fa-spinner fa-spin"></i></div>
            <h3>বইয়ের তালিকা লোড হচ্ছে...</h3>
            <p>গিটহাব রিপোজিটরি থেকে বইয়ের ফোল্ডার স্ক্যান করা হচ্ছে।</p>
        </div>
    `;

    if (!forceRefresh) {
        const cached = safeGetSession('books');
        if (cached) {
            state.books = JSON.parse(cached);
            renderBooksGrid();
            return;
        }
    }

    try {
        const response = await fetch(API_BASE);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const contents = await response.json();

        const books = contents
            .filter(item =>
                item.type === 'dir' &&
                !item.name.startsWith('.') &&
                !CONFIG.IGNORED_FOLDERS.includes(item.name.toLowerCase())
            )
            .map(item => ({ name: item.name, path: item.path }));

        state.books = books;
        safeSetSession('books', JSON.stringify(books));
        renderBooksGrid();
    } catch (err) {
        console.error('Failed to fetch books:', err);
        els.booksCountLabel.textContent = 'সংযোগ ত্রুটি';
        els.booksGrid.innerHTML = `
            <div class="status-card">
                <div class="empty-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
                <h3>গিটহাব থেকে বই লোড করা যায়নি</h3>
                <p>রিপোজিটরি <strong>${escapeHtml(CONFIG.USERNAME + '/' + CONFIG.REPO)}</strong> এখনও তৈরি না হয়ে থাকলে বা API লিমিট শেষ হলে এই ত্রুটি দেখাবে। <code>script.js</code>-এ <code>REPO</code> নাম ঠিক আছে কিনা যাচাই করুন।</p>
                <div class="status-card-actions">
                    <button id="retry-books-btn" class="btn-primary" type="button"><i class="fa-solid fa-rotate"></i> আবার চেষ্টা করুন</button>
                </div>
            </div>
        `;
        const retryBtn = document.getElementById('retry-books-btn');
        if (retryBtn) retryBtn.addEventListener('click', () => fetchBooks(true));
    }
}

function renderBooksGrid() {
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.books.filter(book =>
        !q || book.name.toLowerCase().includes(q)
    );

    els.statTotalBooks.textContent = String(state.books.length);
    els.booksCountLabel.textContent = `${filtered.length}টি বই`;

    if (filtered.length === 0) {
        els.booksGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fa-solid fa-folder-open"></i></div>
                <h2>কোনো বই পাওয়া যায়নি</h2>
                <p>${q ? 'আপনার সার্চের সাথে কোনো বই মেলেনি।' : 'রিপোজিটরির রুট ফোল্ডারে বইয়ের নামে ফোল্ডার তৈরি করুন।'}</p>
            </div>
        `;
        return;
    }

    els.booksGrid.innerHTML = '';
    filtered.forEach((book, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'book-card';
        card.innerHTML = `
            <div class="book-card-top">
                <span class="book-icon-box"><i class="fa-solid fa-book"></i></span>
                <span class="book-folder-badge">বই #${idx + 1}</span>
            </div>
            <div class="book-card-title">${escapeHtml(book.name)}</div>
            <div class="book-card-footer">
                <span>অধ্যায়সমূহ খুলুন</span>
                <i class="fa-solid fa-arrow-right"></i>
            </div>
        `;
        card.addEventListener('click', () => openBook(book));
        els.booksGrid.appendChild(card);
    });
}

// =========================================================================
// LEVEL 2: OPEN BOOK & FETCH CHAPTER SUBFOLDERS
// =========================================================================
function openBook(book) {
    requireAuth(() => loadBookWorkspace(book));
}

async function loadBookWorkspace(book, forceRefresh = false) {
    state.view = 'workspace';
    state.currentBook = book;
    state.currentChapter = null;
    state.currentAssets = null;
    state.activeFilter = 'all';

    els.homeView.hidden = true;
    els.workspaceView.hidden = false;
    els.assetsContainer.hidden = true;
    els.chapterPlaceholder.hidden = false;
    els.placeholderBookName.textContent = `${book.name} — একটি অধ্যায় নির্বাচন করুন`;
    els.sidebarBookTitle.textContent = book.name;
    els.sidebarChapterCount.textContent = 'অধ্যায় লোড হচ্ছে...';
    els.chapterList.innerHTML = '<li class="chapter-item"><i class="fa-solid fa-spinner fa-spin"></i><span>লোড হচ্ছে...</span></li>';
    els.bookRootFilesSection.hidden = true;
    updateBreadcrumbs();

    const cacheKey = `book_${book.path}`;
    if (!forceRefresh) {
        const cached = safeGetSession(cacheKey);
        if (cached) {
            const parsed = JSON.parse(cached);
            state.chapters = parsed.chapters;
            state.bookRootFiles = parsed.rootFiles;
            renderBookChapters();
            return;
        }
    }

    try {
        const res = await fetch(`${API_BASE}/${encodeRepoPath(book.path)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const contents = await res.json();

        const chapters = contents
            .filter(item => item.type === 'dir' && !item.name.startsWith('.'))
            .map(item => ({ name: item.name, path: item.path }));

        const rootFiles = contents
            .filter(item => item.type === 'file' && !item.name.startsWith('.'))
            .map(item => ({ name: item.name, path: item.path, size: item.size || 0 }));

        state.chapters = chapters;
        state.bookRootFiles = rootFiles;
        safeSetSession(cacheKey, JSON.stringify({ chapters, rootFiles }));
        renderBookChapters();
    } catch (err) {
        console.error('Failed to fetch book chapters:', err);
        els.sidebarChapterCount.textContent = 'লোড ব্যর্থ';
        els.chapterList.innerHTML = '<li class="chapter-item"><i class="fa-solid fa-triangle-exclamation"></i><span>অধ্যায় লোড করা যায়নি।</span></li>';
        showToast('অধ্যায় লোড করতে সমস্যা হয়েছে (API Limit হতে পারে)', 'error');
    }
}

function renderBookChapters() {
    const q = state.searchQuery.trim().toLowerCase();
    const filteredChapters = state.chapters.filter(ch =>
        !q || ch.name.toLowerCase().includes(q)
    );

    els.sidebarChapterCount.textContent = `${state.chapters.length}টি অধ্যায়`;
    els.chapterList.innerHTML = '';

    if (filteredChapters.length === 0) {
        els.chapterList.innerHTML = '<li class="chapter-item"><i class="fa-regular fa-folder-open"></i><span>কোনো অধ্যায় ফোল্ডার নেই</span></li>';
    } else {
        filteredChapters.forEach(chapter => {
            const li = document.createElement('li');
            li.className = 'chapter-item';
            if (state.currentChapter && state.currentChapter.path === chapter.path) {
                li.classList.add('active');
            }
            li.innerHTML = `<i class="fa-solid fa-folder"></i><span>${escapeHtml(chapter.name)}</span>`;
            li.addEventListener('click', () => {
                closeMobileSidebar();
                loadChapterContents(chapter);
            });
            els.chapterList.appendChild(li);
        });
    }

    // Render book-level root files if any
    if (state.bookRootFiles.length > 0) {
        els.bookRootFilesSection.hidden = false;
        els.bookRootCount.textContent = `${state.bookRootFiles.length}টি ফাইল`;
        els.bookRootFilesList.innerHTML = '';
        state.bookRootFiles.forEach(doc => {
            els.bookRootFilesList.appendChild(createDocCardElement(doc));
        });
    } else {
        els.bookRootFilesSection.hidden = true;
    }
}

// =========================================================================
// LEVEL 3: LOAD CHAPTER DOCUMENTS & IMAGE SUBFOLDERS
// =========================================================================
async function loadChapterContents(chapter, forceRefresh = false) {
    state.currentChapter = chapter;
    state.activeFilter = 'all';
    updateFilterPills();
    updateBreadcrumbs();
    renderBookChapters();

    els.chapterPlaceholder.hidden = true;
    els.assetsContainer.hidden = false;
    els.chapterBookLabel.textContent = state.currentBook ? state.currentBook.name : '';
    els.chapterTitle.textContent = chapter.name;
    els.documentList.innerHTML = '<li class="status-card"><i class="fa-solid fa-spinner fa-spin"></i> ফাইল স্ক্যান করা হচ্ছে...</li>';
    els.imageGallery.innerHTML = '<div class="status-card"><i class="fa-solid fa-spinner fa-spin"></i> ছবির ফোল্ডার স্ক্যান করা হচ্ছে...</div>';
    els.otherFoldersSection.hidden = true;
    els.otherFoldersContainer.innerHTML = '';

    const cacheKey = `chapter_${chapter.path}`;
    if (!forceRefresh) {
        const cached = safeGetSession(cacheKey);
        if (cached) {
            state.currentAssets = JSON.parse(cached);
            renderChapterAssets();
            return;
        }
    }

    try {
        const chapterRes = await fetch(`${API_BASE}/${encodeRepoPath(chapter.path)}`);
        if (!chapterRes.ok) throw new Error(`HTTP ${chapterRes.status}`);
        const chapterContents = await chapterRes.json();

        const docs = [];
        const directImages = [];
        const subDirs = [];
        const imageRegex = /\.(png|jpg|jpeg|gif|webp|svg)$/i;

        chapterContents.forEach(item => {
            if (item.type === 'file' && !item.name.startsWith('.')) {
                if (imageRegex.test(item.name)) {
                    directImages.push({ name: item.name, path: item.path });
                } else {
                    docs.push({ name: item.name, path: item.path, size: item.size || 0 });
                }
            } else if (item.type === 'dir' && !item.name.startsWith('.')) {
                subDirs.push(item);
            }
        });

        const imageFolders = [];
        const otherFolders = [];
        if (directImages.length > 0) {
            imageFolders.push({ folderName: 'অধ্যায়ের সরাসরি ছবিসমূহ', images: directImages });
        }

        for (const dir of subDirs) {
            const dirRes = await fetch(`${API_BASE}/${encodeRepoPath(dir.path)}`);
            if (!dirRes.ok) continue;
            const dirContents = await dirRes.json();

            const imgs = [];
            const miscFiles = [];
            const nestedDirs = [];

            dirContents.forEach(item => {
                if (item.type === 'file' && !item.name.startsWith('.')) {
                    if (imageRegex.test(item.name)) {
                        imgs.push({ name: item.name, path: item.path });
                    } else {
                        miscFiles.push({ name: item.name, path: item.path, size: item.size || 0 });
                    }
                } else if (item.type === 'dir' && !item.name.startsWith('.')) {
                    nestedDirs.push(item);
                }
            });

            // Also scan 1 level deeper inside non-image/mixed folders so nested code/font assets appear
            for (const sub of nestedDirs) {
                try {
                    const subRes = await fetch(`${API_BASE}/${encodeRepoPath(sub.path)}`);
                    if (!subRes.ok) continue;
                    const subContents = await subRes.json();
                    subContents.forEach(subItem => {
                        if (subItem.type === 'file' && !subItem.name.startsWith('.')) {
                            if (imageRegex.test(subItem.name)) {
                                imgs.push({ name: `${sub.name}/${subItem.name}`, path: subItem.path });
                            } else {
                                miscFiles.push({ name: `${sub.name}/${subItem.name}`, path: subItem.path, size: subItem.size || 0 });
                            }
                        }
                    });
                } catch (_) {}
            }

            if (imgs.length > 0) {
                imageFolders.push({ folderName: dir.name, images: imgs });
            }
            if (miscFiles.length > 0) {
                miscFiles.sort((a, b) => a.name.localeCompare(b.name));
                otherFolders.push({ folderName: dir.name, folderPath: dir.path, files: miscFiles });
            }
        }

        // Put Master ZIP/RAR files first
        docs.sort((a, b) => {
            const aMaster = /\.(zip|rar|7z)$/i.test(a.name) ? 0 : 1;
            const bMaster = /\.(zip|rar|7z)$/i.test(b.name) ? 0 : 1;
            return aMaster - bMaster || a.name.localeCompare(b.name);
        });

        state.currentAssets = { docs, imageFolders, otherFolders };
        safeSetSession(cacheKey, JSON.stringify(state.currentAssets));
        renderChapterAssets();
    } catch (err) {
        console.error('Failed to load chapter assets:', err);
        els.documentList.innerHTML = '<li class="status-card">ফাইলের তথ্য লোড করতে সমস্যা হয়েছে। (GitHub API Limit হতে পারে)</li>';
        els.imageGallery.innerHTML = '';
        showToast('অধ্যায়ের ফাইল লোড করা যায়নি', 'error');
    }
}

function getFileCategory(filename) {
    const lower = filename.toLowerCase();
    if (/\.(zip|rar|7z)$/.test(lower)) return 'master';
    if (lower.endsWith('.pdf')) return 'pdf';
    if (/\.(doc|docx)$/.test(lower)) return 'word';
    if (/\.(ai|psd|indd|eps|fig)$/.test(lower)) return 'design';
    return 'code';
}

function formatBytes(bytes) {
    if (!bytes) return 'ফাইল';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let val = bytes;
    while (val >= 1024 && i < units.length - 1) {
        val /= 1024;
        i++;
    }
    return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function createDocCardElement(doc) {
    const li = document.createElement('li');
    const lower = doc.name.toLowerCase();
    const downloadUrl = getRawUrl(doc.path);

    let iconClass = 'fa-solid fa-file icon-default';
    let cardClass = 'doc-card';
    let typeTag = 'ফাইল';

    if (/\.(zip|rar|7z)$/.test(lower)) {
        iconClass = 'fa-solid fa-file-zipper';
        cardClass = 'doc-card master-file';
        typeTag = 'মাস্টার আর্কাইভ';
    } else if (lower.endsWith('.pdf')) {
        iconClass = 'fa-solid fa-file-pdf icon-pdf';
        typeTag = 'PDF ডকুমেন্ট';
    } else if (/\.(doc|docx)$/.test(lower)) {
        iconClass = 'fa-solid fa-file-word icon-word';
        typeTag = 'Word ফাইল';
    } else if (/\.(ai|psd|indd|eps)$/.test(lower)) {
        iconClass = 'fa-solid fa-pen-nib icon-ai';
        typeTag = 'ডিজাইন সোর্স';
    } else if (/\.(xls|xlsx|csv)$/.test(lower)) {
        iconClass = 'fa-solid fa-file-excel icon-excel';
        typeTag = 'স্প্রেডশিট';
    } else if (/\.(ppt|pptx)$/.test(lower)) {
        iconClass = 'fa-solid fa-file-powerpoint icon-ppt';
        typeTag = 'প্রেজেন্টেশন';
    } else if (/\.(ttf|otf|woff|woff2)$/.test(lower)) {
        iconClass = 'fa-solid fa-font icon-font';
        typeTag = 'ফন্ট ফাইল';
    } else if (/\.(html|htm)$/.test(lower)) {
        iconClass = 'fa-brands fa-html5 icon-html';
        typeTag = 'HTML ওয়েবপেজ';
    } else if (/\.(css|js|ts|py|c|cpp|java|sql|json|xml|md|txt)$/.test(lower)) {
        iconClass = 'fa-solid fa-file-code icon-code';
        typeTag = 'কোড / টেক্সট ফাইল';
    }

    // HTML files get 2 explicit options: View (rendered webpage) & Download (actual .html file)
    if (/\.(html|htm)$/.test(lower)) {
        const viewUrl = getPageViewUrl(doc.path);
        const card = document.createElement('div');
        card.className = 'doc-card html-doc-card';

        card.innerHTML = `
            <div class="doc-card-main">
                <span class="doc-icon-wrap"><i class="${iconClass}"></i></span>
                <span class="doc-info">
                    <span class="doc-name">${escapeHtml(doc.name)}</span>
                    <span class="doc-meta">${typeTag} • ${formatBytes(doc.size)}</span>
                </span>
            </div>
            <div class="doc-card-actions">
                <a class="doc-action-btn view-btn" href="${viewUrl}" target="_blank" rel="noopener noreferrer">
                    <span class="material-symbols-rounded" aria-hidden="true">visibility</span>
                    <span>View</span>
                </a>
                <button type="button" class="doc-action-btn dl-btn">
                    <span class="material-symbols-rounded" aria-hidden="true">download</span>
                    <span>Download</span>
                </button>
            </div>
        `;

        const dlBtn = card.querySelector('.dl-btn');
        dlBtn.addEventListener('click', () => downloadFile(downloadUrl, doc.name));

        li.appendChild(card);
        return li;
    }

    const a = document.createElement('a');
    a.className = cardClass;
    a.href = downloadUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('download', doc.name.split('/').pop() || doc.name);

    a.innerHTML = `
        <span class="doc-icon-wrap"><i class="${iconClass}"></i></span>
        <span class="doc-info">
            <span class="doc-name">${escapeHtml(doc.name)}</span>
            <span class="doc-meta">${typeTag} • ${formatBytes(doc.size)}</span>
        </span>
        <i class="fa-solid fa-download doc-dl-icon"></i>
    `;
    li.appendChild(a);
    return li;
}

function renderChapterAssets() {
    if (!state.currentAssets) return;
    const { docs, imageFolders } = state.currentAssets;
    const q = state.searchQuery.trim().toLowerCase();

    const totalImages = imageFolders.reduce((sum, f) => sum + f.images.length, 0);
    els.chapterDocCount.textContent = String(docs.length);
    els.chapterImgCount.textContent = String(totalImages);

    // Filter documents
    const filteredDocs = docs.filter(doc => {
        const matchesType = state.activeFilter === 'all' || getFileCategory(doc.name) === state.activeFilter;
        const matchesQuery = !q || doc.name.toLowerCase().includes(q);
        return matchesType && matchesQuery;
    });

    els.documentList.innerHTML = '';
    if (filteredDocs.length === 0) {
        els.documentList.innerHTML = '<li class="empty-state">এই ফিল্টারে কোনো ডকুমেন্ট পাওয়া যায়নি।</li>';
    } else {
        filteredDocs.forEach(doc => els.documentList.appendChild(createDocCardElement(doc)));
    }

    // Render Images
    els.imageGallery.innerHTML = '';
    let renderedImgCount = 0;

    imageFolders.forEach(folder => {
        const matchedImages = folder.images.filter(img =>
            !q || img.name.toLowerCase().includes(q) || folder.folderName.toLowerCase().includes(q)
        );
        if (matchedImages.length === 0) return;

        const heading = document.createElement('h4');
        heading.className = 'gallery-folder-heading';
        heading.innerHTML = `<i class="fa-regular fa-folder-open"></i> <span>ফোল্ডার: ${escapeHtml(folder.folderName)} (${matchedImages.length})</span>`;
        els.imageGallery.appendChild(heading);

        matchedImages.forEach(img => {
            renderedImgCount++;
            const imgUrl = getRawUrl(img.path);
            const card = document.createElement('div');
            card.className = 'image-card';

            const thumbWrap = document.createElement('div');
            thumbWrap.className = 'image-thumb-wrap';
            const imgEl = document.createElement('img');
            imgEl.src = imgUrl;
            imgEl.alt = img.name;
            imgEl.loading = 'lazy';
            thumbWrap.appendChild(imgEl);
            thumbWrap.addEventListener('click', () => openLightbox(img.name, imgUrl));

            const label = document.createElement('p');
            label.className = 'image-filename';
            label.textContent = img.name;

            const actions = document.createElement('div');
            actions.className = 'image-card-actions';

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'copy-btn';
            copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> কপি করুন';
            copyBtn.addEventListener('click', () => copyImageToClipboard(imgUrl));

            const dlBtn = document.createElement('a');
            dlBtn.className = 'img-dl-btn';
            dlBtn.href = imgUrl;
            dlBtn.target = '_blank';
            dlBtn.rel = 'noopener noreferrer';
            dlBtn.setAttribute('download', img.name);
            dlBtn.title = 'ডাউনলোড করুন';
            dlBtn.innerHTML = '<i class="fa-solid fa-download"></i>';

            actions.appendChild(copyBtn);
            actions.appendChild(dlBtn);

            card.appendChild(thumbWrap);
            card.appendChild(label);
            card.appendChild(actions);
            els.imageGallery.appendChild(card);
        });
    });

    if (renderedImgCount === 0) {
        els.imageGallery.innerHTML = '<div class="empty-state">এই অধ্যায়ে কোনো ছবি পাওয়া যায়নি।</div>';
    }

    // Render Other / Miscellaneous Subfolders at bottom
    const otherFolders = state.currentAssets.otherFolders || [];
    els.otherFoldersContainer.innerHTML = '';

    if (otherFolders.length === 0) {
        els.otherFoldersSection.hidden = true;
    } else {
        let visibleFolderCount = 0;
        otherFolders.forEach(folder => {
            const matchedFiles = folder.files.filter(f =>
                !q || f.name.toLowerCase().includes(q) || folder.folderName.toLowerCase().includes(q)
            );
            if (matchedFiles.length === 0) return;

            visibleFolderCount++;
            const details = document.createElement('details');
            details.className = 'other-folder-group';
            details.open = true;

            const summary = document.createElement('summary');
            summary.className = 'other-folder-summary';
            summary.innerHTML = `
                <span class="other-folder-title">
                    <span class="material-symbols-rounded" aria-hidden="true">folder</span>
                    <span>${escapeHtml(folder.folderName)}</span>
                </span>
                <span class="other-folder-right">
                    <span class="count-chip">${matchedFiles.length}টি ফাইল</span>
                    <span class="material-symbols-rounded other-folder-chevron" aria-hidden="true">expand_more</span>
                </span>
            `;

            const body = document.createElement('div');
            body.className = 'other-folder-body';
            const ul = document.createElement('ul');
            ul.className = 'doc-list';
            matchedFiles.forEach(file => ul.appendChild(createDocCardElement(file)));
            body.appendChild(ul);

            details.appendChild(summary);
            details.appendChild(body);
            els.otherFoldersContainer.appendChild(details);
        });

        els.otherFoldersSection.hidden = visibleFolderCount === 0;
        els.otherFoldersCount.textContent = `${visibleFolderCount}টি ফোল্ডার`;
    }
}

// =========================================================================
// IMAGE COPY, TEXT COPY & LIGHTBOX
// =========================================================================
async function copyImageToClipboard(imageUrl) {
    try {
        const res = await fetch(imageUrl);
        const blob = await res.blob();
        const item = new ClipboardItem({ [blob.type]: blob });
        await navigator.clipboard.write([item]);
        showToast('ছবি সফলভাবে ক্লিপবোর্ডে কপি হয়েছে!', 'success');
    } catch (err) {
        console.error('Clipboard image copy failed:', err);
        showToast('ছবি সরাসরি কপি করা যায়নি — রাইট-ক্লিক করে Copy Image ব্যবহার করুন।', 'error');
    }
}

async function copyText(text, label = 'তথ্য') {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
        } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        showToast(`${label} কপি হয়েছে: ${text}`, 'success');
    } catch (_) {
        showToast('কপি করা যায়নি', 'error');
    }
}

function openLightbox(filename, url) {
    state.lightboxImage = { filename, url };
    els.lightboxFilename.textContent = filename;
    els.lightboxImg.src = url;
    els.lightboxDownloadBtn.href = url;
    els.lightboxDownloadBtn.setAttribute('download', filename);
    els.lightboxModal.hidden = false;
}

function closeLightbox() {
    els.lightboxModal.hidden = true;
    els.lightboxImg.src = '';
    state.lightboxImage = null;
}

// =========================================================================
// NAVIGATION, BREADCRUMBS, THEME & MOBILE DRAWER
// =========================================================================
function goHome() {
    state.view = 'home';
    state.currentBook = null;
    state.currentChapter = null;
    state.currentAssets = null;
    els.homeView.hidden = false;
    els.workspaceView.hidden = true;
    closeMobileSidebar();
    updateBreadcrumbs();
    renderBooksGrid();
}

function updateBreadcrumbs() {
    els.crumbHome.classList.toggle('active', state.view === 'home');
    if (state.view === 'workspace' && state.currentBook) {
        els.crumbBookSep.hidden = false;
        els.crumbBook.hidden = false;
        els.crumbBook.textContent = state.currentBook.name;
        els.crumbBook.classList.toggle('active', !state.currentChapter);

        if (state.currentChapter) {
            els.crumbChapterSep.hidden = false;
            els.crumbChapter.hidden = false;
            els.crumbChapter.textContent = state.currentChapter.name;
        } else {
            els.crumbChapterSep.hidden = true;
            els.crumbChapter.hidden = true;
        }
    } else {
        els.crumbBookSep.hidden = true;
        els.crumbBook.hidden = true;
        els.crumbChapterSep.hidden = true;
        els.crumbChapter.hidden = true;
    }
}

function updateFilterPills() {
    els.fileFilterBar.querySelectorAll('.filter-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === state.activeFilter);
    });
}

function openMobileSidebar() {
    els.sidebar.classList.add('open');
    els.sidebarBackdrop.hidden = false;
}

function closeMobileSidebar() {
    els.sidebar.classList.remove('open');
    els.sidebarBackdrop.hidden = true;
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    safeSetLocal(CONFIG.CACHE_PREFIX + 'theme', theme);
    els.themeToggleBtn.innerHTML = theme === 'dark'
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

// =========================================================================
// EVENT LISTENERS & INITIALIZATION
// =========================================================================
function bindEvents() {
    els.brandHomeBtn.addEventListener('click', goHome);
    els.crumbHome.addEventListener('click', goHome);
    els.backToBooksBtn.addEventListener('click', goHome);

    els.crumbBook.addEventListener('click', () => {
        if (state.currentBook) {
            state.currentChapter = null;
            els.assetsContainer.hidden = true;
            els.chapterPlaceholder.hidden = false;
            updateBreadcrumbs();
            renderBookChapters();
        }
    });

    // Global Search
    els.globalSearch.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        els.clearSearchBtn.hidden = !state.searchQuery;
        if (state.view === 'home') {
            renderBooksGrid();
        } else {
            renderBookChapters();
            if (state.currentAssets) renderChapterAssets();
        }
    });

    els.clearSearchBtn.addEventListener('click', () => {
        els.globalSearch.value = '';
        state.searchQuery = '';
        els.clearSearchBtn.hidden = true;
        if (state.view === 'home') renderBooksGrid();
        else {
            renderBookChapters();
            if (state.currentAssets) renderChapterAssets();
        }
    });

    // Sync / Refresh Cache
    els.syncBtn.addEventListener('click', () => {
        clearAppCache();
        showToast('ক্যাশ রিফ্রেশ করে নতুন ডাটা আনা হচ্ছে...', 'info');
        if (state.view === 'home') {
            fetchBooks(true);
        } else if (state.currentChapter) {
            loadChapterContents(state.currentChapter, true);
        } else if (state.currentBook) {
            loadBookWorkspace(state.currentBook, true);
        }
    });

    // Theme Toggle
    els.themeToggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Lock / Unlock Button
    els.lockBtn.addEventListener('click', () => {
        if (isAuthenticated()) {
            safeRemoveLocal(CONFIG.CACHE_PREFIX + 'auth_time');
            updateAuthUI();
            goHome();
            showToast('সেশন লক করা হয়েছে।', 'info');
        } else {
            requireAuth(() => {
                updateAuthUI();
                showToast('অ্যাক্সেস আনলক হয়েছে (২৪ ঘণ্টা)!', 'success');
            });
        }
    });

    // Auth Modal
    els.authCloseBtn.addEventListener('click', closeAuthModal);
    els.authModal.addEventListener('click', (e) => {
        if (e.target === els.authModal) closeAuthModal();
    });

    els.togglePwVis.addEventListener('click', () => {
        const isPw = els.authPasswordInput.type === 'password';
        els.authPasswordInput.type = isPw ? 'text' : 'password';
        els.togglePwVis.innerHTML = isPw
            ? '<i class="fa-regular fa-eye-slash"></i>'
            : '<i class="fa-regular fa-eye"></i>';
    });

    els.authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (els.authPasswordInput.value === CONFIG.ACCESS_PASSWORD) {
            safeSetLocal(CONFIG.CACHE_PREFIX + 'auth_time', String(Date.now()));
            updateAuthUI();
            const nextAction = state.pendingAuthAction;
            closeAuthModal();
            showToast('স্বাগতম! ২৪ ঘণ্টার জন্য অ্যাক্সেস আনলক হয়েছে।', 'success');
            if (typeof nextAction === 'function') nextAction();
        } else {
            els.authErrorMsg.hidden = false;
            els.authPasswordInput.select();
        }
    });

    // Profile Modal
    const openProfile = () => { els.profileModal.hidden = false; };
    const closeProfile = () => { els.profileModal.hidden = true; };
    els.profileBtn.addEventListener('click', openProfile);
    els.sidebarProfileTrigger.addEventListener('click', openProfile);
    els.profileCloseBtn.addEventListener('click', closeProfile);
    els.profileModal.addEventListener('click', (e) => {
        if (e.target === els.profileModal) closeProfile();
    });

    els.copyPhoneHomeBtn.addEventListener('click', () => {
        copyText(CONFIG.PROFILE.phone, 'ফোন/হোয়াটসঅ্যাপ নম্বর');
    });

    document.querySelectorAll('.mini-copy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            copyText(btn.dataset.copy, 'তথ্য');
        });
    });

    // Filter Pills
    els.fileFilterBar.querySelectorAll('.filter-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            state.activeFilter = btn.dataset.filter;
            updateFilterPills();
            renderChapterAssets();
        });
    });

    // Mobile Sidebar
    els.mobileMenuBtn.addEventListener('click', openMobileSidebar);
    els.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Lightbox
    els.lightboxCloseBtn.addEventListener('click', closeLightbox);
    els.lightboxModal.addEventListener('click', (e) => {
        if (e.target === els.lightboxModal) closeLightbox();
    });
    els.lightboxCopyBtn.addEventListener('click', () => {
        if (state.lightboxImage) copyImageToClipboard(state.lightboxImage.url);
    });

    // Keyboard Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!els.lightboxModal.hidden) closeLightbox();
            else if (!els.profileModal.hidden) els.profileModal.hidden = true;
            else if (!els.authModal.hidden) closeAuthModal();
            else closeMobileSidebar();
        }
    });
}

function initProfileAvatars() {
    document.querySelectorAll('[data-profile-avatar] img.avatar-img').forEach(img => {
        if (CONFIG.PROFILE.avatar) {
            img.src = encodeURI(CONFIG.PROFILE.avatar);
        }
        img.addEventListener('error', () => {
            img.style.display = 'none';
        });
        if (img.complete && img.naturalWidth === 0) {
            img.style.display = 'none';
        }
    });
}

// Boot
(function init() {
    const savedTheme = safeGetLocal(CONFIG.CACHE_PREFIX + 'theme') || 'light';
    applyTheme(savedTheme);
    updateAuthUI();
    initProfileAvatars();
    bindEvents();
    fetchBooks();
})();