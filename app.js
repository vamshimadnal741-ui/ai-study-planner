/**
 * AI Study Planner Main Controller
 */

import { 
    generateId, 
    formatDate, 
    getDeadlineStatus, 
    showToast, 
    triggerConfetti 
} from './utils.js';

import { 
    generateStudyPlan, 
    getSimulatedCoachResponse 
} from './ai-planner.js';

// --- State Management ---
const STATE = {
    tasks: [],
    theme: 'dark',
    activeTab: 'dashboard',
    plannerSubjects: ['Mathematics', 'Computer Science', 'Physics'],
    generatedPlan: null
};

// --- Mock Seed Data ---
const MOCK_TASKS = [
    {
        id: '_mathcalc',
        title: 'Solve Calculus limits worksheet',
        subject: 'Mathematics',
        priority: 'high',
        deadline: (() => {
            const d = new Date();
            d.setDate(d.getDate() + 2);
            return d.toISOString().split('T')[0];
        })(),
        duration: 2.0,
        notes: 'Work on questions 1-15. Focus on L\'Hopital\'s Rule and squeeze theorem.',
        completed: false,
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
    },
    {
        id: '_csreact',
        title: 'Read React Component Lifecycle & Hook structure',
        subject: 'Computer Science',
        priority: 'medium',
        deadline: (() => {
            const d = new Date();
            d.setDate(d.getDate() - 2);
            return d.toISOString().split('T')[0];
        })(),
        duration: 1.5,
        notes: 'Take notes on useEffect cleanup phase and useMemo optimization vectors.',
        completed: true,
        createdAt: new Date(Date.now() - 3600000 * 48).toISOString()
    },
    {
        id: '_histoutline',
        title: 'Draft thesis outline for French Revolution essay',
        subject: 'History',
        priority: 'high',
        deadline: (() => {
            const d = new Date();
            d.setDate(d.getDate() - 1);
            return d.toISOString().split('T')[0];
        })(),
        duration: 1.0,
        notes: 'Ensure thesis statement incorporates economic crisis and class divisions. Needs primary citations.',
        completed: false,
        createdAt: new Date(Date.now() - 3600000 * 10).toISOString()
    },
    {
        id: '_spanishverb',
        title: 'Review Spanish subjunctive verb conjugations',
        subject: 'Languages',
        priority: 'low',
        deadline: (() => {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            return d.toISOString().split('T')[0];
        })(),
        duration: 0.5,
        notes: 'Practice with flashcard set 4. Spend 20 minutes on irregular stems.',
        completed: false,
        createdAt: new Date().toISOString()
    },
    {
        id: '_biophotosyn',
        title: 'Complete active recall quiz on Photosynthesis light reactions',
        subject: 'Biology',
        priority: 'low',
        deadline: (() => {
            const d = new Date();
            d.setDate(d.getDate() - 4);
            return d.toISOString().split('T')[0];
        })(),
        duration: 1.0,
        notes: 'Recall ATP synthase function and Photosystem I/II electron transport chain.',
        completed: true,
        createdAt: new Date(Date.now() - 3600000 * 120).toISOString()
    }
];

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initData();
    initNavigation();
    initTaskHandlers();
    initPlannerHandlers();
    initCoachHandlers();
    
    // Initial Render
    renderAll();
});

// --- Theme Management ---
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    STATE.theme = savedTheme;
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    const themeBtn = document.getElementById('theme-toggle');
    const themeText = themeBtn.querySelector('.theme-text');
    themeText.textContent = savedTheme === 'dark' ? 'Light Mode' : 'Dark Mode';
    
    themeBtn.addEventListener('click', () => {
        const nextTheme = STATE.theme === 'dark' ? 'light' : 'dark';
        STATE.theme = nextTheme;
        document.documentElement.setAttribute('data-theme', nextTheme);
        localStorage.setItem('theme', nextTheme);
        themeText.textContent = nextTheme === 'dark' ? 'Light Mode' : 'Dark Mode';
        showToast(`Theme switched to ${nextTheme} mode`, 'info');
    });
}

// --- Data Hydration ---
function initData() {
    // Sync Tasks
    const localTasks = localStorage.getItem('study_tasks');
    if (localTasks) {
        try {
            STATE.tasks = JSON.parse(localTasks);
        } catch (e) {
            console.error('Failed to parse cached tasks', e);
            STATE.tasks = MOCK_TASKS;
        }
    } else {
        STATE.tasks = MOCK_TASKS;
        saveTasks();
    }

    // Sync Planner Subjects
    const localSubjects = localStorage.getItem('planner_subjects');
    if (localSubjects) {
        try {
            STATE.plannerSubjects = JSON.parse(localSubjects);
        } catch (e) {
            console.error('Failed to parse cached subjects', e);
        }
    } else {
        saveSubjects();
    }
}

function saveTasks() {
    localStorage.setItem('study_tasks', JSON.stringify(STATE.tasks));
}

function saveSubjects() {
    localStorage.setItem('planner_subjects', JSON.stringify(STATE.plannerSubjects));
}

// --- Navigation Controller ---
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const tabPanels = document.querySelectorAll('.tab-panel');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');
    
    const pageDetails = {
        dashboard: { title: 'Dashboard', subtitle: 'Track your learning velocity and daily goals.' },
        tasks: { title: 'Study Tasks', subtitle: 'Organize, schedule, and complete your learning tasks.' },
        planner: { title: 'AI Scheduler', subtitle: 'Automatically block out study intervals based on subjects.' },
        coach: { title: 'AI Chat Coach', subtitle: 'Learn study techniques, resolve doubts, and stay motivated.' }
    };
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const tabName = item.getAttribute('data-tab');
            
            // Set active navigation button
            navItems.forEach(btn => btn.classList.remove('active'));
            item.classList.add('active');
            
            // Set active panel
            tabPanels.forEach(panel => panel.classList.remove('active'));
            document.getElementById(`tab-${tabName}`).classList.add('active');
            
            // Update Header
            pageTitle.textContent = pageDetails[tabName].title;
            pageSubtitle.textContent = pageDetails[tabName].subtitle;
            
            STATE.activeTab = tabName;
            
            // Trigger specific renders if needed
            if (tabName === 'dashboard') {
                renderDashboard();
            } else if (tabName === 'tasks') {
                renderTasks();
            }
        });
    });

    // View all tasks link from Dashboard
    document.getElementById('view-all-tasks-link').addEventListener('click', () => {
        const tasksTabBtn = document.querySelector('.nav-item[data-tab="tasks"]');
        if (tasksTabBtn) tasksTabBtn.click();
    });
}

// --- Task Manager Controllers (CRUD) ---
function initTaskHandlers() {
    const modal = document.getElementById('task-modal');
    const openBtn = document.getElementById('header-add-task-btn');
    const closeBtn = document.getElementById('modal-close-btn');
    const cancelBtn = document.getElementById('modal-cancel-btn');
    const form = document.getElementById('task-modal-form');
    
    // Search & Filter listeners
    const searchInput = document.getElementById('task-search-input');
    const filterStatus = document.getElementById('filter-status');
    const filterPriority = document.getElementById('filter-priority');
    const sortBy = document.getElementById('sort-by');
    
    const triggerFilters = () => renderTasks();
    
    searchInput.addEventListener('input', triggerFilters);
    filterStatus.addEventListener('change', triggerFilters);
    filterPriority.addEventListener('change', triggerFilters);
    sortBy.addEventListener('change', triggerFilters);

    // Modal Control Toggle
    const toggleModal = (show = true) => {
        if (show) {
            modal.classList.remove('hidden');
        } else {
            modal.classList.add('hidden');
            form.reset();
            document.getElementById('task-id-field').value = '';
            document.getElementById('modal-title').textContent = 'Create Study Task';
        }
    };

    openBtn.addEventListener('click', () => {
        toggleModal(true);
        // Autofill target exam date if set in planner
        const plannerExamDate = document.getElementById('planner-exam-date').value;
        if (plannerExamDate) {
            document.getElementById('task-deadline').value = plannerExamDate;
        }
    });
    
    closeBtn.addEventListener('click', () => toggleModal(false));
    cancelBtn.addEventListener('click', () => toggleModal(false));
    
    // Close modal on background click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) toggleModal(false);
    });

    // Handle Task Form Submit (Save / Edit)
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const taskId = document.getElementById('task-id-field').value;
        const title = document.getElementById('task-title').value.trim();
        const subject = document.getElementById('task-subject').value.trim() || 'General';
        const priority = document.getElementById('task-priority').value;
        const deadline = document.getElementById('task-deadline').value;
        const duration = parseFloat(document.getElementById('task-duration').value) || 1.0;
        const notes = document.getElementById('task-notes').value.trim();
        
        if (!title) return;
        
        if (taskId) {
            // Edit existing task
            const index = STATE.tasks.findIndex(t => t.id === taskId);
            if (index !== -1) {
                STATE.tasks[index] = {
                    ...STATE.tasks[index],
                    title,
                    subject,
                    priority,
                    deadline,
                    duration,
                    notes
                };
                showToast(`Task "${title}" updated successfully!`, 'success');
            }
        } else {
            // Add new task
            const newTask = {
                id: generateId(),
                title,
                subject,
                priority,
                deadline,
                duration,
                notes,
                completed: false,
                createdAt: new Date().toISOString()
            };
            STATE.tasks.push(newTask);
            showToast(`Task "${title}" added!`, 'success');
        }
        
        saveTasks();
        toggleModal(false);
        renderAll();
    });
}

// --- Render Operations ---
function renderAll() {
    renderDashboard();
    renderTasks();
    populateSubjectsDatalist();
}

// --- Dashboard View Renderer ---
function renderDashboard() {
    const totalCount = STATE.tasks.length;
    const completedTasks = STATE.tasks.filter(t => t.completed);
    const completedCount = completedTasks.length;
    const pendingTasks = STATE.tasks.filter(t => !t.completed);
    const pendingCount = pendingTasks.length;
    
    // Calculate study hours from pending tasks
    const pendingHours = pendingTasks.reduce((sum, t) => sum + (t.duration || 1.0), 0);
    
    // Set text contents
    document.getElementById('stat-total-tasks').textContent = totalCount;
    document.getElementById('stat-pending-tasks').textContent = pendingCount;
    document.getElementById('stat-completed-tasks').textContent = completedCount;
    document.getElementById('stat-study-hours').textContent = `${pendingHours.toFixed(1)}h`;
    
    // Render Progress Ring
    const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
    document.getElementById('dashboard-percentage').textContent = `${percentage}%`;
    
    const ring = document.getElementById('dashboard-progress-ring');
    // Circle perimeter of radius 74 is 2 * PI * 74 = ~465
    const perimeter = 465;
    const strokeOffset = perimeter - (percentage / 100) * perimeter;
    ring.style.strokeDashoffset = strokeOffset;
    
    // Render progress message description
    const statusDesc = document.getElementById('progress-status-desc');
    if (totalCount === 0) {
        statusDesc.textContent = "Start by adding a study target task!";
    } else if (percentage === 100) {
        statusDesc.textContent = "Incredible job! All study tasks completed! 🎉";
    } else if (percentage >= 70) {
        statusDesc.textContent = "Almost there! Keep up the momentum!";
    } else if (percentage >= 40) {
        statusDesc.textContent = "Making steady progress. Stay focused!";
    } else {
        statusDesc.textContent = "Set a 25-minute Pomodoro session to begin study.";
    }
    
    // Render Subject Distribution Graph
    renderSubjectBarChart();
    
    // Render upcoming deadlines list (limit to 3 soonest deadlines)
    renderUpcomingDeadlines(pendingTasks);
}

// Render Subject Chart using HTML bars
function renderSubjectBarChart() {
    const container = document.getElementById('subject-bars-container');
    container.innerHTML = '';
    
    if (STATE.tasks.length === 0) {
        container.innerHTML = `
            <div class="empty-chart-state">
                <svg viewBox="0 0 24 24" width="48" height="48" stroke="currentColor" stroke-width="1.5" fill="none" opacity="0.4"><path d="M18 20V10M12 20V4M6 20v-6"></path></svg>
                <p>No study tasks logged yet</p>
            </div>
        `;
        return;
    }
    
    // Count tasks per subject
    const subjectCounts = {};
    STATE.tasks.forEach(t => {
        const subj = t.subject || 'General';
        subjectCounts[subj] = (subjectCounts[subj] || 0) + 1;
    });
    
    // Find maximum count to scale bars proportionally
    const maxCount = Math.max(...Object.values(subjectCounts));
    
    // Sort subjects by count descending
    const sortedSubjects = Object.entries(subjectCounts).sort((a,b) => b[1] - a[1]);
    
    sortedSubjects.forEach(([subject, count]) => {
        const percentage = Math.round((count / maxCount) * 100);
        
        const row = document.createElement('div');
        row.className = 'subject-bar-row';
        row.innerHTML = `
            <div class="subject-bar-header">
                <span>${subject}</span>
                <span class="subtext">${count} task${count > 1 ? 's' : ''}</span>
            </div>
            <div class="subject-bar-track">
                <div class="subject-bar-fill" style="width: 0%"></div>
            </div>
        `;
        container.appendChild(row);
        
        // Trigger CSS animation flow
        setTimeout(() => {
            row.querySelector('.subject-bar-fill').style.width = `${percentage}%`;
        }, 50);
    });
}

// Render Upcoming Deadlines List on Dashboard
function renderUpcomingDeadlines(pendingTasks) {
    const listContainer = document.getElementById('upcoming-deadlines-list');
    listContainer.innerHTML = '';
    
    if (pendingTasks.length === 0) {
        listContainer.innerHTML = `
            <p class="empty-state">No pending tasks found. Relax or add a new task!</p>
        `;
        return;
    }
    
    // Sort tasks by deadline. Items without deadline go to the bottom.
    const sortedTasks = [...pendingTasks].sort((a,b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
    });
    
    // Render top 3 soonest deadlines
    sortedTasks.slice(0, 3).forEach(task => {
        const status = getDeadlineStatus(task.deadline);
        
        const card = document.createElement('div');
        card.className = 'due-card-mini glass';
        card.innerHTML = `
            <div class="due-card-details">
                <h4>${task.title}</h4>
                <p>${task.subject || 'General'} • ${formatDate(task.deadline)}</p>
            </div>
            <span class="badge badge-${task.priority === 'high' ? 'high' : task.priority === 'medium' ? 'medium' : 'low'}">${task.priority}</span>
            <div class="task-deadline-badge ${status.class}" style="margin-left: 0.5rem">
                ${status.text}
            </div>
        `;
        
        // Quick complete click handler directly from dashboard
        card.addEventListener('click', (e) => {
            // only check off if user clicks the details and not badges if we had a checkbox
        });
        
        listContainer.appendChild(card);
    });
}

// --- Tasks List Board View Renderer ---
function renderTasks() {
    const grid = document.getElementById('tasks-list-grid');
    grid.innerHTML = '';
    
    // Fetch filter values
    const searchVal = document.getElementById('task-search-input').value.toLowerCase().trim();
    const statusFilter = document.getElementById('filter-status').value;
    const priorityFilter = document.getElementById('filter-priority').value;
    const sortVal = document.getElementById('sort-by').value;
    
    // Filter array
    let filteredTasks = STATE.tasks.filter(task => {
        // Status filter
        if (statusFilter === 'completed' && !task.completed) return false;
        if (statusFilter === 'pending' && task.completed) return false;
        
        // Priority filter
        if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
        
        // Search filter
        if (searchVal) {
            const titleMatch = task.title.toLowerCase().includes(searchVal);
            const subjectMatch = task.subject.toLowerCase().includes(searchVal);
            const notesMatch = task.notes ? task.notes.toLowerCase().includes(searchVal) : false;
            if (!titleMatch && !subjectMatch && !notesMatch) return false;
        }
        
        return true;
    });
    
    // Sort array
    filteredTasks.sort((a, b) => {
        if (sortVal === 'deadline-asc') {
            if (!a.deadline) return 1;
            if (!b.deadline) return -1;
            return new Date(a.deadline) - new Date(b.deadline);
        } else if (sortVal === 'deadline-desc') {
            if (!a.deadline) return 1;
            if (!b.deadline) return -1;
            return new Date(b.deadline) - new Date(a.deadline);
        } else if (sortVal === 'priority-desc') {
            const weights = { high: 3, medium: 2, low: 1 };
            return weights[b.priority] - weights[a.priority];
        } else if (sortVal === 'title-asc') {
            return a.title.localeCompare(b.title);
        }
        return 0;
    });
    
    if (filteredTasks.length === 0) {
        grid.innerHTML = `
            <div class="empty-state-card glass">
                <svg viewBox="0 0 24 24" width="48" height="48" stroke="currentColor" stroke-width="1.5" fill="none"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                <h4>No Study Tasks Found</h4>
                <p>Create a task or alter your filters to get started.</p>
                <button class="btn btn-primary btn-sm" id="btn-empty-state-add">Add Task</button>
            </div>
        `;
        
        document.getElementById('btn-empty-state-add').addEventListener('click', () => {
            document.getElementById('header-add-task-btn').click();
        });
        return;
    }
    
    filteredTasks.forEach(task => {
        const deadlineStatus = getDeadlineStatus(task.deadline);
        
        const card = document.createElement('div');
        card.className = `task-card glass ${task.completed ? 'completed' : ''}`;
        card.id = `task-card-${task.id}`;
        
        card.innerHTML = `
            <div class="task-card-header">
                <label class="checkbox-container">
                    <input type="checkbox" ${task.completed ? 'checked' : ''} class="task-toggle-checkbox">
                    <span class="checkbox-custom"></span>
                </label>
                <div class="task-card-title">
                    <h4 class="task-title-text">${task.title}</h4>
                    <span class="task-subject-tag">${task.subject}</span>
                </div>
                <span class="badge badge-${task.priority === 'high' ? 'high' : task.priority === 'medium' ? 'medium' : 'low'}">${task.priority}</span>
            </div>
            
            <div class="task-card-body">
                <p class="task-notes-text">${task.notes ? task.notes : '<em class="subtext">No additional notes.</em>'}</p>
            </div>
            
            <div class="task-card-footer">
                <div class="task-deadline-badge ${deadlineStatus.class}">
                    <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                    <span>${deadlineStatus.text}</span>
                </div>
                
                <div class="task-actions">
                    <button class="task-action-btn edit-btn" title="Edit Task">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="task-action-btn delete-btn" title="Delete Task">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                    </button>
                </div>
            </div>
        `;
        
        // --- Card Event Bindings ---
        
        // Checkbox Completion Trigger
        const checkbox = card.querySelector('.task-toggle-checkbox');
        checkbox.addEventListener('change', (e) => {
            const isCompleted = e.target.checked;
            
            // Completion animations
            if (isCompleted) {
                card.classList.add('completed');
                triggerConfetti();
                showToast(`Objective completed! Brilliant work! 🌟`, 'success');
            } else {
                card.classList.remove('completed');
                showToast(`Task marked as pending.`, 'info');
            }
            
            // Set State & Re-render delayed slightly for smooth transitions
            setTimeout(() => {
                const targetTask = STATE.tasks.find(t => t.id === task.id);
                if (targetTask) {
                    targetTask.completed = isCompleted;
                    saveTasks();
                    renderAll();
                }
            }, 300);
        });
        
        // Edit Trigger
        card.querySelector('.edit-btn').addEventListener('click', () => {
            populateEditForm(task);
        });
        
        // Delete Trigger (with shrink-exit visual feedback)
        card.querySelector('.delete-btn').addEventListener('click', () => {
            if (confirm(`Are you sure you want to delete "${task.title}"?`)) {
                card.style.transform = 'scale(0.95)';
                card.style.opacity = '0';
                
                setTimeout(() => {
                    STATE.tasks = STATE.tasks.filter(t => t.id !== task.id);
                    saveTasks();
                    showToast(`Task deleted`, 'warning');
                    renderAll();
                }, 200);
            }
        });
        
        grid.appendChild(card);
    });
}

// Prefill form for editing task
function populateEditForm(task) {
    document.getElementById('task-id-field').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-subject').value = task.subject;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-deadline').value = task.deadline || '';
    document.getElementById('task-duration').value = task.duration || 1.0;
    document.getElementById('task-notes').value = task.notes || '';
    
    document.getElementById('modal-title').textContent = 'Modify Study Task';
    document.getElementById('task-modal').classList.remove('hidden');
}

// Populate search suggestions lists
function populateSubjectsDatalist() {
    const list = document.getElementById('subjects-datalist');
    list.innerHTML = '';
    
    // Unique list of subjects in tasks
    const subjects = new Set(STATE.tasks.map(t => t.subject));
    
    // Add default core subjects as helper datalist values
    subjects.add('Mathematics');
    subjects.add('Computer Science');
    subjects.add('Physics');
    subjects.add('Biology');
    subjects.add('Chemistry');
    subjects.add('History');
    subjects.add('Languages');
    subjects.add('Literature');
    
    subjects.forEach(subj => {
        if (subj) {
            const opt = document.createElement('option');
            opt.value = subj;
            list.appendChild(opt);
        }
    });
}

// --- AI Scheduler Tab Controllers ---
function initPlannerHandlers() {
    const form = document.getElementById('ai-planner-form');
    const hoursInput = document.getElementById('planner-hours');
    const hoursVal = document.getElementById('hours-display-val');
    
    // Range Slider value feedback
    hoursInput.addEventListener('input', (e) => {
        hoursVal.textContent = `${parseFloat(e.target.value).toFixed(1)}h`;
    });
    
    // Set default target exam date to +7 days
    const examInput = document.getElementById('planner-exam-date');
    const d = new Date();
    d.setDate(d.getDate() + 7);
    examInput.value = d.toISOString().split('T')[0];

    // Subject Tags manager
    const tagInput = document.getElementById('planner-subject-input');
    
    const renderTagChips = () => {
        const list = document.getElementById('planner-tags-list');
        list.innerHTML = '';
        
        STATE.plannerSubjects.forEach((subj, idx) => {
            const chip = document.createElement('div');
            chip.className = 'tag-chip';
            chip.innerHTML = `
                <span>${subj}</span>
                <button type="button" data-index="${idx}">&times;</button>
            `;
            
            chip.querySelector('button').addEventListener('click', () => {
                STATE.plannerSubjects.splice(idx, 1);
                saveSubjects();
                renderTagChips();
            });
            
            list.appendChild(chip);
        });
    };
    
    tagInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const val = tagInput.value.trim();
            if (val && !STATE.plannerSubjects.includes(val)) {
                STATE.plannerSubjects.push(val);
                saveSubjects();
                renderTagChips();
                tagInput.value = '';
            }
        }
    });
    
    renderTagChips();
    
    // Handle form schedule generation submission (loader animation + render results)
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (STATE.plannerSubjects.length === 0) {
            showToast('Please add at least one subject to study!', 'error');
            return;
        }
        
        const hours = parseFloat(hoursInput.value);
        const intensity = document.getElementById('planner-intensity').value;
        const technique = document.getElementById('planner-technique').value;
        const examDate = examInput.value;
        
        // Toggle view containers
        const emptyState = document.querySelector('.results-empty-state');
        const contentState = document.getElementById('planner-results-content');
        const loadingState = document.getElementById('planner-loading-state');
        const progressBar = document.getElementById('loading-bar-fill');
        const stageTitle = document.getElementById('loading-stage-title');
        const stageDesc = document.getElementById('loading-stage-desc');
        
        if (emptyState) emptyState.classList.add('hidden');
        contentState.classList.add('hidden');
        loadingState.classList.remove('hidden');
        
        // Simulated AI Stepper flow
        const stages = [
            { t: 'Analyzing Subjects & Weight...', d: 'Balancing review distributions across subject logs...', p: 25 },
            { t: 'Applying Technique Blocks...', d: `Injecting timed study and rest breaks according to ${technique}...`, p: 55 },
            { t: 'Synthesizing Learning Prompts...', d: 'Assigning active recall exercises for each study slot...', p: 80 },
            { t: 'Compiling Daily Blocks...', d: 'Finalizing schedule timeline constraints...', p: 100 }
        ];
        
        let currentStageIdx = 0;
        progressBar.style.width = '0%';
        
        const runStepper = () => {
            if (currentStageIdx < stages.length) {
                const stage = stages[currentStageIdx];
                stageTitle.textContent = stage.t;
                stageDesc.textContent = stage.d;
                progressBar.style.width = `${stage.p}%`;
                currentStageIdx++;
                setTimeout(runStepper, 550);
            } else {
                // Done loading
                loadingState.classList.add('hidden');
                
                // Generate
                STATE.generatedPlan = generateStudyPlan(STATE.plannerSubjects, hours, intensity, technique, examDate);
                renderPlannerResults();
            }
        };
        
        runStepper();
    });
}

// Render generated AI timetable
function renderPlannerResults() {
    const container = document.getElementById('planner-results-content');
    container.classList.remove('hidden');
    container.innerHTML = '';
    
    if (!STATE.generatedPlan) return;
    
    const plan = STATE.generatedPlan;
    
    const card = document.createElement('div');
    card.className = 'generated-schedule-card glass';
    
    let daysAccordionHTML = '';
    
    plan.days.forEach((day, dayIdx) => {
        // Render study blocks for the day
        let blocksHTML = '';
        day.blocks.forEach(block => {
            blocksHTML += `
                <div class="time-slot-block ${block.type === 'break' ? 'slot-type-break' : 'slot-type-study'}">
                    <div class="slot-time">
                        <span class="slot-time-range">${block.time}</span>
                        <span class="slot-duration">${block.duration} mins</span>
                    </div>
                    <div class="slot-content">
                        ${block.type === 'study' ? `<span class="slot-subject-badge">${block.subject}</span>` : ''}
                        <h5>${block.type === 'study' ? block.activity : block.subject}</h5>
                        <p>${block.notes}</p>
                    </div>
                </div>
            `;
        });
        
        daysAccordionHTML += `
            <div class="schedule-day-section ${dayIdx === 0 ? 'expanded' : ''}" id="day-accordion-${dayIdx}">
                <button type="button" class="schedule-day-toggle">
                    <span>${day.dayName} <span class="subtext" style="font-weight:400; font-size:0.85rem">(${formatDate(day.date)})</span></span>
                    <span class="toggle-arrow">
                        <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </span>
                </button>
                <div class="schedule-day-blocks">
                    ${blocksHTML}
                </div>
            </div>
        `;
    });
    
    card.innerHTML = `
        <div class="schedule-header">
            <div>
                <h3>Personalized Study Calendar</h3>
                <div class="schedule-meta">
                    <span><strong>Technique:</strong> ${plan.technique}</span>
                    <span><strong>Duration:</strong> ${plan.dailyHours} hours/day</span>
                    <span><strong>Intensity:</strong> ${plan.intensity}</span>
                </div>
            </div>
            <button class="btn btn-primary" id="btn-import-schedule">
                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                <span>Import to Tasks</span>
            </button>
        </div>
        
        <div class="schedule-days-accordion">
            ${daysAccordionHTML}
        </div>
    `;
    
    container.appendChild(card);
    
    // Accordion Toggle Handlers
    plan.days.forEach((day, dayIdx) => {
        const sect = document.getElementById(`day-accordion-${dayIdx}`);
        const toggle = sect.querySelector('.schedule-day-toggle');
        toggle.addEventListener('click', () => {
            sect.classList.toggle('expanded');
        });
    });
    
    // Import Schedule to Task Manager Handler
    document.getElementById('btn-import-schedule').addEventListener('click', () => {
        let importedCount = 0;
        
        plan.days.forEach(day => {
            day.blocks.forEach(block => {
                // Only import study blocks, skip rest breaks
                if (block.type === 'study') {
                    const newTask = {
                        id: generateId(),
                        title: `[AI Block] ${block.activity}`,
                        subject: block.subject,
                        priority: plan.intensity === 'intense' ? 'high' : 'medium',
                        deadline: block.rawDate,
                        duration: block.duration / 60, // convert back to hours
                        notes: `AI Scheduled Slot: ${block.time}. Recommended active study strategy: ${block.notes}`,
                        completed: false,
                        createdAt: new Date().toISOString()
                    };
                    STATE.tasks.push(newTask);
                    importedCount++;
                }
            });
        });
        
        if (importedCount > 0) {
            saveTasks();
            renderAll();
            showToast(`Successfully imported ${importedCount} study blocks to tasks list!`, 'success');
            
            // Redirect to Tasks page automatically
            setTimeout(() => {
                const tasksTabBtn = document.querySelector('.nav-item[data-tab="tasks"]');
                if (tasksTabBtn) tasksTabBtn.click();
            }, 800);
        }
    });
}

// --- AI Study Coach Chat Tab Controllers ---
function initCoachHandlers() {
    const chatLog = document.getElementById('chat-messages-log');
    const form = document.getElementById('chat-input-form');
    const input = document.getElementById('chat-input-field');
    const quickPrompts = document.querySelectorAll('.quick-prompt-btn');
    
    // Welcoming text
    appendCoachMessage(`
### 👋 Welcome to your AI Study Coach Console!
I am programmed to help you optimize your study blocks, beat procrastination, and explain visual learning techniques.

**Quick tips to try:**
1. Type \`How to explain Feynman Technique\` to learn concept breakdown.
2. Ask \`What should I study first?\` and I will scan your live study board to prioritize!
    `);
    
    // Handle Chat Submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const msg = input.value.trim();
        if (!msg) return;
        
        // Append user text bubble
        appendUserMessage(msg);
        input.value = '';
        
        // Show Typing Indicator
        const indicator = showTypingIndicator();
        
        // Simulate thinking lag & streaming response
        setTimeout(() => {
            indicator.remove();
            const aiText = getSimulatedCoachResponse(msg, STATE.tasks);
            appendCoachMessage(aiText, true);
        }, 1100);
    });
    
    // Quick prompt buttons
    quickPrompts.forEach(btn => {
        btn.addEventListener('click', () => {
            const promptText = btn.getAttribute('data-prompt');
            input.value = promptText;
            form.dispatchEvent(new Event('submit'));
        });
    });
}

// Render User bubble in logs
function appendUserMessage(text) {
    const chatLog = document.getElementById('chat-messages-log');
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble bubble-user';
    
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    bubble.innerHTML = `
        <div class="bubble-text">${escapeHTML(text)}</div>
        <div class="bubble-time">${timeStr}</div>
    `;
    
    chatLog.appendChild(bubble);
    chatLog.scrollTop = chatLog.scrollHeight;
}

// Render Coach bubble with typing stream option
function appendCoachMessage(markdownText, animateTypewriter = false) {
    const chatLog = document.getElementById('chat-messages-log');
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble bubble-coach';
    
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Parse markdown headers, bold, bullets, code block
    const formattedHTML = parseSimpleMarkdown(markdownText);
    
    if (animateTypewriter) {
        // Stream text simulation
        bubble.innerHTML = `
            <div class="bubble-text"></div>
            <div class="bubble-time">${timeStr}</div>
        `;
        chatLog.appendChild(bubble);
        
        const txtContainer = bubble.querySelector('.bubble-text');
        typewriterEffect(txtContainer, formattedHTML, () => {
            chatLog.scrollTop = chatLog.scrollHeight;
        });
    } else {
        bubble.innerHTML = `
            <div class="bubble-text">${formattedHTML}</div>
            <div class="bubble-time">${timeStr}</div>
        `;
        chatLog.appendChild(bubble);
    }
    
    chatLog.scrollTop = chatLog.scrollHeight;
}

// Typing indicators
function showTypingIndicator() {
    const chatLog = document.getElementById('chat-messages-log');
    const indicator = document.createElement('div');
    indicator.className = 'chat-bubble bubble-coach typing-indicator-wrapper';
    indicator.innerHTML = `
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;
    chatLog.appendChild(indicator);
    chatLog.scrollTop = chatLog.scrollHeight;
    return indicator;
}

// HTML Escaper helper
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Simple Parser for Markdown subsets (Headings, bold text, lists, linebreaks)
function parseSimpleMarkdown(text) {
    let html = text.trim();
    
    // Headings ### -> h3, ## -> h2, etc.
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    
    // Bold text **word** -> strong
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Backticks code `code` -> code
    html = html.replace(/`(.*?)`/g, '<code>$1</code>');
    
    // Bullet points: - item -> li
    html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');
    
    // Wrap groups of <li> inside a <ul>. Handled simply:
    // This regex wraps consecutive li elements with ul
    html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>');
    // clean nested multiple ul tags if any
    html = html.replace(/<\/ul>\s*<ul>/g, '');
    
    // Line breaks
    html = html.replace(/\n$/gim, '<br />');
    // replace remaining single linebreaks to spacing
    html = html.split('\n').map(line => {
        if (!line.startsWith('<h') && !line.startsWith('<u') && !line.startsWith('<l') && line.trim() !== '') {
            return `<p>${line}</p>`;
        }
        return line;
    }).join('');

    return html;
}

// Typewriter visual rendering stream
function typewriterEffect(element, htmlContent, onUpdate) {
    // To make typewriter safe for HTML syntax, we write it incrementally.
    // Setting HTML char by char breaks tags halfway, so we simulate writing the html structure
    // safely by writing a dummy element and injecting chunks, or just typing characters with a slight delay.
    // Let's do a smart container insertion: we insert the content directly but with a class that animates,
    // or type it word-by-word/tag-by-tag.
    // Let's implement a neat word-by-word timer.
    
    // Prepare HTML tags array
    const div = document.createElement('div');
    div.innerHTML = htmlContent;
    
    // Retrieve text/elements
    const nodes = Array.from(div.childNodes);
    element.innerHTML = '';
    
    let nodeIdx = 0;
    
    const typeNextNode = () => {
        if (nodeIdx < nodes.length) {
            const cloneNode = nodes[nodeIdx].cloneNode(true);
            element.appendChild(cloneNode);
            
            // Apply slight fade effect to the appended node
            if (cloneNode.nodeType === Node.ELEMENT_NODE) {
                cloneNode.style.opacity = '0';
                cloneNode.style.transition = 'opacity 0.25s ease';
                setTimeout(() => { cloneNode.style.opacity = '1'; }, 10);
            }
            
            nodeIdx++;
            onUpdate();
            // speed depending on node density
            setTimeout(typeNextNode, cloneNode.nodeType === Node.TEXT_NODE ? 100 : 250);
        }
    };
    
    typeNextNode();
}
