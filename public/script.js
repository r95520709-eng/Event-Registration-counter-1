const API_BASE_URL = 'http://localhost:3000/api';

let events = [];
let autoRefreshInterval = null;

// DOM Elements
const eventsGrid = document.getElementById('events-grid');
const eventSelect = document.getElementById('event-select');
const registrationForm = document.getElementById('registration-form');
const formMessage = document.getElementById('form-message');
const attendeeNote = document.getElementById('attendee-note');
const historyFeed = document.getElementById('history-feed');
const charCount = document.getElementById('char-count');
const refreshBtn = document.getElementById('refresh-btn');
const apiStatus = document.getElementById('api-status');
const dashboardError = document.getElementById('dashboard-error');
const historyError = document.getElementById('history-error');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Application initialized');
    checkAPIHealth();
    fetchAndRenderEvents();
    fetchAndRenderLogs();
    setupEventListeners();
    // Auto-refresh logs every 5 seconds
    autoRefreshInterval = setInterval(fetchAndRenderLogs, 5000);
});

// Setup Event Listeners
function setupEventListeners() {
    registrationForm.addEventListener('submit', handleRegistration);
    refreshBtn.addEventListener('click', () => {
        refreshBtn.style.transform = 'rotate(360deg)';
        fetchAndRenderLogs();
    });
    
    attendeeNote.addEventListener('input', (e) => {
        const count = e.target.value.length;
        charCount.textContent = `${count}/500`;
    });
}

// Check API Health
async function checkAPIHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        if (response.ok) {
            apiStatus.textContent = '🟢 Connected';
            console.log('✅ API is healthy');
        } else {
            apiStatus.textContent = '🟡 Error';
            console.warn('⚠️ API returned non-200 status');
        }
    } catch (error) {
        apiStatus.textContent = '🔴 Disconnected';
        console.error('❌ API health check failed:', error);
    }
}

// Fetch and Render Events
async function fetchAndRenderEvents() {
    try {
        clearError('dashboard');
        const response = await fetch(`${API_BASE_URL}/events`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        events = await response.json();
        
        if (!Array.isArray(events)) {
            throw new Error('Invalid response format: expected array');
        }
        
        console.log(`✅ Fetched ${events.length} events`);
        renderEventDashboard();
        populateEventSelect();
    } catch (error) {
        console.error('❌ Error fetching events:', error);
        showError('dashboard', 'Failed to load events. Please check your connection.');
        eventsGrid.innerHTML = '<div class="loading">Error loading events</div>';
    }
}

// Render Event Dashboard
function renderEventDashboard() {
    eventsGrid.innerHTML = '';
    
    if (events.length === 0) {
        eventsGrid.innerHTML = '<div class="loading">No events available</div>';
        return;
    }
    
    events.forEach(event => {
        // Validate event data
        if (!event.id || !event.event_name || !event.max_capacity) {
            console.warn('Invalid event data:', event);
            return;
        }
        
        const capacityPercentage = (event.registered_count / event.max_capacity) * 100;
        let statusClass = '';
        let statusText = '';

        if (capacityPercentage >= 100) {
            statusClass = 'red';
            statusText = '🔴 FULL';
        } else if (capacityPercentage >= 90) {
            statusClass = 'amber';
            statusText = '🟡 ALMOST FULL';
        } else {
            statusClass = '';
            statusText = '🟢 AVAILABLE';
        }

        const card = document.createElement('div');
        card.className = `event-card ${statusClass}`;
        card.setAttribute('data-event-id', event.id);
        card.innerHTML = `
            <h3>${escapeHTML(event.event_name)}</h3>
            <div class="capacity-info">
                <div class="capacity-label">Capacity</div>
                <div class="capacity-bar">
                    <div class="capacity-fill" style="width: ${Math.min(capacityPercentage, 100)}%"></div>
                </div>
                <div class="capacity-text">${event.registered_count} / ${event.max_capacity} (${Math.round(capacityPercentage)}%)</div>
            </div>
            <div class="status ${statusClass === 'red' ? 'full' : statusClass === 'amber' ? 'warning' : 'available'}">
                ${statusText}
            </div>
        `;
        eventsGrid.appendChild(card);
    });
}

// Populate Event Select Dropdown
function populateEventSelect() {
    // Clear existing options except the first one
    while (eventSelect.options.length > 1) {
        eventSelect.remove(1);
    }

    if (events.length === 0) {
        eventSelect.innerHTML = '<option value="">-- No events available --</option>';
        eventSelect.disabled = true;
        return;
    }

    eventSelect.disabled = false;
    events.forEach(event => {
        const option = document.createElement('option');
        option.value = event.id;
        const capacityPercentage = Math.round((event.registered_count / event.max_capacity) * 100);
        option.textContent = `${escapeHTML(event.event_name)} (${event.registered_count}/${event.max_capacity} - ${capacityPercentage}%)`;
        
        // Disable option if event is full
        if (event.registered_count >= event.max_capacity) {
            option.disabled = true;
            option.textContent += ' [FULL]';
        }
        
        eventSelect.appendChild(option);
    });
}

// Handle Registration Form Submission
async function handleRegistration(e) {
    e.preventDefault();
    const eventId = eventSelect.value;
    const note = attendeeNote.value.trim();

    // Validation
    if (!eventId) {
        showMessage('Please select an event', 'error');
        eventSelect.focus();
        return;
    }

    if (note && note.length > 500) {
        showMessage('Note cannot exceed 500 characters', 'error');
        return;
    }

    // Disable form submission during request
    const submitBtn = registrationForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Registering...';

    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                event_id: parseInt(eventId),
                attendee_note: note
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Registration failed');
        }

        console.log('✅ Registration successful:', data);
        showMessage('✅ Registration successful!', 'success');
        registrationForm.reset();
        charCount.textContent = '0/500';
        
        // Refresh dashboard and logs immediately
        await fetchAndRenderEvents();
        await fetchAndRenderLogs();
        
        // Reset focus
        eventSelect.focus();
    } catch (error) {
        console.error('❌ Error during registration:', error);
        showMessage(`❌ ${error.message}`, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// Show Form Message
function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = `message ${type}`;
    setTimeout(() => {
        formMessage.className = 'message';
    }, 5000);
}

// Show Error Message
function showError(section, message) {
    const errorElement = section === 'dashboard' ? dashboardError : historyError;
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
}

// Clear Error Message
function clearError(section) {
    const errorElement = section === 'dashboard' ? dashboardError : historyError;
    if (errorElement) {
        errorElement.style.display = 'none';
        errorElement.textContent = '';
    }
}

// Fetch and Render Logs
async function fetchAndRenderLogs() {
    try {
        clearError('history');
        const response = await fetch(`${API_BASE_URL}/logs`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const logs = await response.json();
        
        if (!Array.isArray(logs)) {
            throw new Error('Invalid response format: expected array');
        }
        
        console.log(`✅ Fetched ${logs.length} logs`);
        renderHistoryFeed(logs);
    } catch (error) {
        console.error('❌ Error fetching logs:', error);
        showError('history', 'Failed to load registration history.');
        historyFeed.innerHTML = '<div class="loading">Error loading registration history</div>';
    }
}

// Render History Feed
function renderHistoryFeed(logs) {
    historyFeed.innerHTML = '';

    if (!Array.isArray(logs) || logs.length === 0) {
        historyFeed.innerHTML = '<div class="loading">No registrations yet</div>';
        return;
    }

    logs.forEach((log, index) => {
        // Validate log data
        if (!log.id || !log.event_name) {
            console.warn('Invalid log data:', log);
            return;
        }
        
        const timestamp = new Date(log.registered_at).toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
        
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.setAttribute('data-log-id', log.id);
        entry.innerHTML = `
            <div class="event-name">${escapeHTML(log.event_name)}</div>
            <div class="attendee-note">"${escapeHTML(log.attendee_note)}"</div>
            <div class="timestamp">${timestamp}</div>
        `;
        historyFeed.appendChild(entry);
    });
}

// Escape HTML to prevent XSS
function escapeHTML(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
});
