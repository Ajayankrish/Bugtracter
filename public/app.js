document.addEventListener('DOMContentLoaded', () => {
  // --- DOM ELEMENTS ---
  const bugForm = document.getElementById('bug-form');
  const titleInput = document.getElementById('bug-title');
  const descInput = document.getElementById('bug-desc');
  const prioritySelect = document.getElementById('bug-priority');
  const btnSubmit = document.getElementById('btn-submit');
  
  // Errors
  const titleError = document.getElementById('title-error');
  const descError = document.getElementById('desc-error');

  // Stats Counters
  const statTotal = document.getElementById('stat-total-count');
  const statOpen = document.getElementById('stat-open-count');
  const statClosed = document.getElementById('stat-closed-count');
  const backlogCount = document.getElementById('backlog-count');

  // Filter & Sort
  const filterButtons = document.querySelectorAll('.btn-filter');
  const sortSelect = document.getElementById('bug-sort');
  const bugsList = document.getElementById('bugs-list');
  const noBugsView = document.getElementById('no-bugs-view');

  // --- APP STATE ---
  let bugs = [];
  let currentFilter = 'all';
  let currentSort = 'newest';

  const priorityWeights = {
    'Low': 1,
    'Medium': 2,
    'High': 3
  };

  // --- API CALLS ---
  
  // Fetch all bugs
  async function fetchBugs() {
    try {
      const response = await fetch('/api/bugs');
      if (!response.ok) throw new Error('Network response was not ok');
      bugs = await response.json();
      updateDashboard();
      renderBugsList();
    } catch (error) {
      console.error('Error fetching bugs:', error);
      showToast('Failed to load bugs from the server.', 'error');
    }
  }

  // Create a new bug
  async function createBug(title, description, priority) {
    setLoadingState(true);
    try {
      const response = await fetch('/api/bugs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, priority })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create bug');
      }
      
      const newBug = await response.json();
      bugs.unshift(newBug); // Add to the top since default view is newest first
      
      // Reset form & errors
      bugForm.reset();
      clearErrors();
      
      updateDashboard();
      renderBugsList();
      showToast('Bug reported successfully!', 'success');
    } catch (error) {
      console.error('Error creating bug:', error);
      showToast(error.message, 'error');
    } finally {
      setLoadingState(false);
    }
  }

  // Close a bug
  async function closeBug(id) {
    try {
      const response = await fetch(`/api/bugs/${id}/close`, {
        method: 'PATCH'
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to close bug');
      }

      const updatedBug = await response.json();
      
      // Update local state
      bugs = bugs.map(b => b.id === id ? updatedBug : b);
      
      updateDashboard();
      renderBugsList();
      showToast('Bug marked as Closed.', 'success');
    } catch (error) {
      console.error('Error closing bug:', error);
      showToast(error.message, 'error');
    }
  }

  // Delete a bug
  async function deleteBug(id) {
    try {
      const response = await fetch(`/api/bugs/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete bug');
      }

      // Update local state
      bugs = bugs.filter(b => b.id !== id);

      updateDashboard();
      renderBugsList();
      showToast('Bug deleted successfully.', 'success');
    } catch (error) {
      console.error('Error deleting bug:', error);
      showToast(error.message, 'error');
    }
  }

  // --- RENDERING & UI UPDATES ---

  function updateDashboard() {
    const totalCount = bugs.length;
    const openCount = bugs.filter(b => b.status === 'Open').length;
    const closedCount = bugs.filter(b => b.status === 'Closed').length;

    statTotal.textContent = totalCount;
    statOpen.textContent = openCount;
    statClosed.textContent = closedCount;
    backlogCount.textContent = totalCount;
  }

  function renderBugsList() {
    // 1. Filter bugs
    let filteredBugs = [...bugs];
    if (currentFilter !== 'all') {
      filteredBugs = bugs.filter(b => b.status === currentFilter);
    }

    // 2. Sort bugs
    filteredBugs.sort((a, b) => {
      if (currentSort === 'newest') {
        return new Date(b.created_at) - new Date(a.created_at);
      } else if (currentSort === 'oldest') {
        return new Date(a.created_at) - new Date(b.created_at);
      } else if (currentSort === 'priority-desc') {
        return priorityWeights[b.priority] - priorityWeights[a.priority] || new Date(b.created_at) - new Date(a.created_at);
      } else if (currentSort === 'priority-asc') {
        return priorityWeights[a.priority] - priorityWeights[b.priority] || new Date(b.created_at) - new Date(a.created_at);
      }
      return 0;
    });

    // 3. Render HTML
    bugsList.innerHTML = '';
    
    if (filteredBugs.length === 0) {
      bugsList.appendChild(noBugsView);
      noBugsView.style.display = 'block';
      return;
    }

    noBugsView.style.display = 'none';

    filteredBugs.forEach(bug => {
      const bugCard = document.createElement('div');
      bugCard.className = `bug-card priority-${bug.priority.toLowerCase()} status-${bug.status.toLowerCase()}`;
      bugCard.id = `bug-${bug.id}`;

      // Date Format
      const createdDate = new Date(bug.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // Actions section depending on status
      const actionButtons = bug.status === 'Open' 
        ? `<button class="btn-action btn-close" data-id="${bug.id}">
            <span>Mark Closed</span>
           </button>`
        : '';

      bugCard.innerHTML = `
        <div class="bug-header">
          <div class="bug-title-group">
            <h3>${escapeHtml(bug.title)}</h3>
            <div class="bug-meta-row">
              <span class="card-badge badge-${bug.priority.toLowerCase()}">${bug.priority}</span>
              <span class="card-badge badge-${bug.status.toLowerCase()}">${bug.status}</span>
            </div>
          </div>
        </div>
        <p class="bug-desc">${escapeHtml(bug.description)}</p>
        <div class="bug-footer">
          <span class="bug-date">Reported: ${createdDate}</span>
          <div class="bug-actions">
            ${actionButtons}
            <button class="btn-action btn-delete" data-id="${bug.id}">
              <span>Delete</span>
            </button>
          </div>
        </div>
      `;

      // Event Listeners for actions inside the card
      const closeBtn = bugCard.querySelector('.btn-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => closeBug(bug.id));
      }

      const deleteBtn = bugCard.querySelector('.btn-delete');
      deleteBtn.addEventListener('click', () => {
        if (confirm(`Are you sure you want to delete bug #${bug.id}: "${bug.title}"?`)) {
          deleteBug(bug.id);
        }
      });

      bugsList.appendChild(bugCard);
    });
  }

  // --- FORM VALIDATION & HELPERS ---

  bugForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = titleInput.value.trim();
    const desc = descInput.value.trim();
    const priority = prioritySelect.value;
    
    let isValid = true;
    clearErrors();

    if (!title) {
      showError(titleInput, titleError, 'Please specify a descriptive title.');
      isValid = false;
    }
    if (!desc) {
      showError(descInput, descError, 'Please describe the bug symptoms and steps to reproduce.');
      isValid = false;
    }

    if (isValid) {
      createBug(title, desc, priority);
    }
  });

  function showError(input, errorElement, msg) {
    input.classList.add('input-error');
    errorElement.textContent = msg;
    errorElement.classList.add('visible');
  }

  function clearErrors() {
    titleInput.classList.remove('input-error');
    descInput.classList.remove('input-error');
    titleError.classList.remove('visible');
    descError.classList.remove('visible');
    titleError.textContent = '';
    descError.textContent = '';
  }

  function setLoadingState(isLoading) {
    if (isLoading) {
      btnSubmit.disabled = true;
      btnSubmit.classList.add('loading');
    } else {
      btnSubmit.disabled = false;
      btnSubmit.classList.remove('loading');
    }
  }

  // --- CONTROLS LISTENERS ---

  // Filters (All, Open, Closed)
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      renderBugsList();
    });
  });

  // Sort Selector
  sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderBugsList();
  });

  // Utility to prevent XSS injection
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Simple clean toast message system
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.position = 'fixed';
    toast.style.bottom = '20px';
    toast.style.right = '20px';
    toast.style.padding = '10px 20px';
    toast.style.borderRadius = '8px';
    toast.style.color = '#fff';
    toast.style.zIndex = '1000';
    toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    toast.style.fontSize = '0.9rem';
    toast.style.fontWeight = '600';
    toast.style.transition = 'all 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';

    if (type === 'success') {
      toast.style.background = '#10b981'; // Emerald green
    } else if (type === 'error') {
      toast.style.background = '#f43f5e'; // Rose red
    } else {
      toast.style.background = '#6366f1'; // Indigo blue
    }

    toast.textContent = message;
    document.body.appendChild(toast);

    // Trigger transition
    setTimeout(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    }, 10);

    // Dismiss toast after 3.5 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // --- INITIALIZATION ---
  fetchBugs();
});
