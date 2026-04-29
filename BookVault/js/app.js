/* =========================================================
   BookVault — app.js
   Book library CRUD, search, filter, stats, modal, toasts
   Runs only on dashboard.html (after guard.js check)
========================================================= */

/* ── API helpers ────────────────────────── */
async function loadBooks() {
  try { 
    const response = await BV.fetchWithAuth('/books');
    if (response && response.ok) return await response.json();
    return [];
  } catch (err) { 
    console.error('Failed to load books:', err);
    return []; 
  }
}

/* ── State ────────────────────────────────── */
let books         = [];
let activeFilter  = 'all';
let searchQuery   = '';
let modalRating   = 0;

/* ── DOM References ───────────────────────── */
const bookGrid    = document.getElementById('book-grid');
const emptyState  = document.getElementById('empty-state');
const toastContainer = document.getElementById('toast-container');

/* ── Init ─────────────────────────────────── */
window.addEventListener('DOMContentLoaded', async () => {
  initUserInfo();
  books = await loadBooks(); // Fetch from DB
  renderStats();
  renderBooks();
  bindEvents();
});

/* ── User Info ────────────────────────────── */
function initUserInfo() {
  const user = window.BV_USER;
  if (!user) return;

  // Sidebar user info
  const avatarEl = document.getElementById('sidebar-avatar');
  const nameEl   = document.getElementById('sidebar-name');
  const emailEl  = document.getElementById('sidebar-email');

  if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();
  if (nameEl)   nameEl.textContent   = user.name;
  if (emailEl)  emailEl.textContent  = user.email;

  // Topbar greeting
  const greetEl = document.getElementById('topbar-greeting');
  if (greetEl) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    greetEl.textContent = `${greeting}, ${user.name.split(' ')[0]}`;
  }
}

/* ── Stats ─────────────────────────────────── */
function renderStats() {
  const total   = books.length;
  const read    = books.filter(b => b.status === 'read').length;
  const reading = books.filter(b => b.status === 'reading').length;
  const unread  = books.filter(b => b.status === 'unread').length;

  setText('stat-total',   total);
  setText('stat-read',    read);
  setText('stat-reading', reading);
  setText('stat-unread',  unread);

  // Update nav badge
  const badge = document.getElementById('nav-badge-all');
  if (badge) badge.textContent = total;
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

/* ── Render Books ─────────────────────────── */
function renderBooks() {
  let filtered = books.filter(b => {
    const matchFilter = activeFilter === 'all' || b.status === activeFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = !q ||
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.genre.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  if (filtered.length === 0) {
    bookGrid.innerHTML = '';
    emptyState.classList.add('show');
    return;
  }

  emptyState.classList.remove('show');
  bookGrid.innerHTML = filtered.map(bookCardHTML).join('');
}

function bookCardHTML(book) {
  const statusLabel = {
    unread:  '📖 Want to Read',
    reading: '🔖 Reading',
    read:    '✅ Finished'
  }[book.status] || '';

  const badgeClass = {
    unread:  'badge-unread',
    reading: 'badge-reading',
    read:    'badge-read'
  }[book.status] || '';

  const filledStars = '★'.repeat(book.stars);
  const emptyStars  = `<span class="empty-star">${'★'.repeat(5 - book.stars)}</span>`;
  const toggleLabel = book.status === 'read' ? '↩ Unmark' : '✓ Mark Read';

  return `
  <div class="book-card" data-id="${book.id}">
    <div class="card-genre">${esc(book.genre)}</div>
    <div class="card-title">${esc(book.title)}</div>
    <div class="card-author">by ${esc(book.author)}</div>
    ${book.year ? `<div class="card-meta">${esc(String(book.year))}</div>` : ''}
    ${book.stars > 0 ? `<div class="card-stars">${filledStars}${emptyStars}</div>` : ''}
    <span class="card-badge ${badgeClass}">${statusLabel}</span>
    <div class="card-actions">
      <button class="card-btn btn-mark-read" onclick="toggleRead('${book.id}')">${toggleLabel}</button>
      <button class="card-btn btn-delete"    onclick="deleteBook('${book.id}')">🗑 Remove</button>
    </div>
  </div>`;
}

function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

/* ── CRUD ──────────────────────────────────── */
async function addBook(data) {
  const bookData = {
    title:     data.title.trim(),
    author:    data.author.trim(),
    genre:     data.genre,
    year:      data.year ? parseInt(data.year) : '',
    status:    data.status,
    stars:     modalRating
  };

  try {
    const response = await BV.fetchWithAuth('/books', {
      method: 'POST',
      body: JSON.stringify(bookData)
    });
    
    if (response && response.ok) {
      const newBook = await response.json();
      books.unshift(newBook);
      renderBooks();
      renderStats();
      showToast(`"${newBook.title}" added to your library 📚`, 'success');
    } else {
      showToast('Failed to add book to database.', 'error');
    }
  } catch (err) {
    showToast('Connection error. Is the server running?', 'error');
  }
}

async function deleteBook(id) {
  try {
    const response = await BV.fetchWithAuth(`/books/${id}`, { method: 'DELETE' });
    if (response && response.ok) {
      const book = books.find(b => b.id === id);
      books = books.filter(b => b.id !== id);
      renderBooks();
      renderStats();
      if (book) showToast(`"${book.title}" removed.`);
    } else {
      showToast('Failed to delete book.', 'error');
    }
  } catch (err) {
    showToast('Connection error.', 'error');
  }
}

async function toggleRead(id) {
  const book = books.find(b => b.id === id);
  if (!book) return;
  
  const newStatus = book.status === 'read' ? 'unread' : 'read';

  try {
    const response = await BV.fetchWithAuth(`/books/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });

    if (response && response.ok) {
      book.status = newStatus;
      renderBooks();
      renderStats();
      showToast(book.status === 'read' ? `Marked "${book.title}" as finished ✅` : `Moved to reading list.`);
    } else {
      showToast('Failed to update book status.', 'error');
    }
  } catch (err) {
    showToast('Connection error.', 'error');
  }
}

/* ── Modal ──────────────────────────────────── */
const modal       = document.getElementById('add-modal');
const modalForm   = document.getElementById('modal-form');

function openModal() {
  modal.classList.add('open');
  modalRating = 0;
  document.querySelectorAll('.modal-star').forEach(s => s.classList.remove('lit'));
  modalForm.reset();
  document.getElementById('modal-title-input').focus();
}

function closeModal() {
  modal.classList.remove('open');
}

function bindStarRating() {
  document.querySelectorAll('.modal-star').forEach(star => {
    star.addEventListener('mouseover', () => {
      const val = +star.dataset.val;
      document.querySelectorAll('.modal-star').forEach(s => s.classList.toggle('lit', +s.dataset.val <= val));
    });
    star.addEventListener('click', () => {
      modalRating = +star.dataset.val;
      document.querySelectorAll('.modal-star').forEach(s => s.classList.toggle('lit', +s.dataset.val <= modalRating));
    });
  });
  document.getElementById('modal-stars')?.addEventListener('mouseleave', () => {
    document.querySelectorAll('.modal-star').forEach(s => s.classList.toggle('lit', +s.dataset.val <= modalRating));
  });
}

/* ── Events ─────────────────────────────────── */
function bindEvents() {
  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderBooks();
    });
  });

  // Search
  const searchInput = document.getElementById('topbar-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      renderBooks();
    });
  }

  // Add book button
  document.getElementById('btn-open-modal')?.addEventListener('click', openModal);
  document.getElementById('btn-nav-add')?.addEventListener('click', openModal);

  // Modal close
  document.getElementById('modal-close')?.addEventListener('click', closeModal);
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  // Modal form submit
  modalForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title  = document.getElementById('modal-title-input').value.trim();
    const author = document.getElementById('modal-author-input').value.trim();
    if (!title || !author) {
      showToast('Please enter title and author.', 'error');
      return;
    }
    addBook({
      title,
      author,
      genre:  document.getElementById('modal-genre').value,
      year:   document.getElementById('modal-year').value,
      status: document.getElementById('modal-status').value
    });
    closeModal();
  });

  // Logout button
  document.getElementById('btn-logout')?.addEventListener('click', () => {
    window.location.href = 'logout.html';
  });

  // Sidebar mobile toggle
  const sidebarToggle   = document.getElementById('sidebar-toggle');
  const sidebar         = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');

  sidebarToggle?.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarBackdrop.classList.toggle('show');
  });
  sidebarBackdrop?.addEventListener('click', () => {
    sidebar.classList.remove('open');
    sidebarBackdrop.classList.remove('show');
  });

  bindStarRating();
}

/* ── Toast ───────────────────────────────────── */
function showToast(msg, type = '') {
  const toast = document.createElement('div');
  toast.className = `toast ${type ? 'toast-' + type : ''}`;
  const icons = { success: '✅', error: '❌', '': '📌' };
  toast.innerHTML = `<span>${icons[type] || '📌'}</span> ${msg}`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
