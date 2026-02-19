// State
let columns = [];
let tasks = [];
let draggedTask = null;
let editingTaskId = null;
let editingColumnId = null;
let deleteCallback = null;

// DOM Elements
const board = document.getElementById('board');
const searchInput = document.getElementById('searchInput');
const priorityFilter = document.getElementById('priorityFilter');
const themeToggle = document.getElementById('themeToggle');
const addColumnBtn = document.getElementById('addColumnBtn');
const taskModal = document.getElementById('taskModal');
const columnModal = document.getElementById('columnModal');
const confirmModal = document.getElementById('confirmModal');
const closeTaskModal = document.getElementById('closeTaskModal');
const closeColumnModal = document.getElementById('closeColumnModal');
const saveTask = document.getElementById('saveTask');
const cancelTask = document.getElementById('cancelTask');
const saveColumn = document.getElementById('saveColumn');
const cancelColumn = document.getElementById('cancelColumn');
const confirmDelete = document.getElementById('confirmDelete');
const cancelConfirm = document.getElementById('cancelConfirm');
const taskTitle = document.getElementById('taskTitle');
const taskDescription = document.getElementById('taskDescription');
const taskPriority = document.getElementById('taskPriority');
const taskDueDate = document.getElementById('taskDueDate');
const columnName = document.getElementById('columnName');
const modalTitle = document.getElementById('modalTitle');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    loadTheme();
    renderBoard();
    
    addColumnBtn.addEventListener('click', openColumnModal);
    closeTaskModal.addEventListener('click', closeTaskModalHandler);
    closeColumnModal.addEventListener('click', closeColumnModalHandler);
    saveTask.addEventListener('click', saveTaskHandler);
    cancelTask.addEventListener('click', closeTaskModalHandler);
    saveColumn.addEventListener('click', saveColumnHandler);
    cancelColumn.addEventListener('click', closeColumnModalHandler);
    confirmDelete.addEventListener('click', confirmDeleteHandler);
    cancelConfirm.addEventListener('click', () => confirmModal.classList.add('hidden'));
    themeToggle.addEventListener('click', toggleTheme);
    searchInput.addEventListener('input', renderBoard);
    priorityFilter.addEventListener('change', renderBoard);
    
    taskModal.addEventListener('click', (e) => {
        if (e.target === taskModal) closeTaskModalHandler();
    });
    
    columnModal.addEventListener('click', (e) => {
        if (e.target === columnModal) closeColumnModalHandler();
    });
});

// Load Data
const loadData = () => {
    const savedColumns = localStorage.getItem('kanbanColumns');
    const savedTasks = localStorage.getItem('kanbanTasks');
    
    columns = savedColumns ? JSON.parse(savedColumns) : [
        { id: Date.now(), name: 'To Do' },
        { id: Date.now() + 1, name: 'In Progress' },
        { id: Date.now() + 2, name: 'Done' }
    ];
    
    tasks = savedTasks ? JSON.parse(savedTasks) : [];
};

// Save Data
const saveData = () => {
    localStorage.setItem('kanbanColumns', JSON.stringify(columns));
    localStorage.setItem('kanbanTasks', JSON.stringify(tasks));
};

// Load Theme
const loadTheme = () => {
    const theme = localStorage.getItem('kanbanTheme') || 'light';
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
};

// Toggle Theme
const toggleTheme = () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('kanbanTheme', isDark ? 'dark' : 'light');
};

// Render Board
const renderBoard = () => {
    board.innerHTML = '';
    
    const searchTerm = searchInput.value.toLowerCase();
    const priority = priorityFilter.value;
    
    columns.forEach(column => {
        const columnEl = createColumn(column, searchTerm, priority);
        board.appendChild(columnEl);
    });
};

// Create Column
const createColumn = (column, searchTerm, priority) => {
    const columnEl = document.createElement('div');
    columnEl.className = 'column';
    columnEl.dataset.columnId = column.id;
    
    const columnTasks = getFilteredTasks(column.id, searchTerm, priority);
    
    columnEl.innerHTML = `
        <div class="column-header">
            <div class="column-title-wrapper">
                <h2 class="column-title">${column.name}</h2>
                <span class="task-count">${columnTasks.length}</span>
            </div>
            <div class="column-actions">
                <button class="column-btn rename-column" title="Rename">✏️</button>
                <button class="column-btn delete-column" title="Delete">🗑️</button>
            </div>
        </div>
        <div class="tasks-container" data-column-id="${column.id}"></div>
        <button class="add-task-btn">+ Add Task</button>
    `;
    
    const tasksContainer = columnEl.querySelector('.tasks-container');
    columnTasks.forEach(task => {
        const taskEl = createTask(task);
        tasksContainer.appendChild(taskEl);
    });
    
    columnEl.querySelector('.add-task-btn').addEventListener('click', () => openTaskModal(column.id));
    columnEl.querySelector('.rename-column').addEventListener('click', () => renameColumn(column.id));
    columnEl.querySelector('.delete-column').addEventListener('click', () => deleteColumn(column.id));
    
    tasksContainer.addEventListener('dragover', handleDragOver);
    tasksContainer.addEventListener('drop', handleDrop);
    tasksContainer.addEventListener('dragleave', handleDragLeave);
    
    return columnEl;
};

// Get Filtered Tasks
const getFilteredTasks = (columnId, searchTerm, priority) => {
    let filtered = tasks.filter(t => t.columnId === columnId);
    
    if (searchTerm) {
        filtered = filtered.filter(t => 
            t.title.toLowerCase().includes(searchTerm) ||
            (t.description && t.description.toLowerCase().includes(searchTerm))
        );
    }
    
    if (priority !== 'all') {
        filtered = filtered.filter(t => t.priority === priority);
    }
    
    return filtered;
};

// Create Task
const createTask = (task) => {
    const taskEl = document.createElement('div');
    taskEl.className = 'task-card';
    taskEl.draggable = true;
    taskEl.dataset.taskId = task.id;
    
    const dueDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '';
    
    taskEl.innerHTML = `
        <div class="task-header">
            <h3 class="task-title">${task.title}</h3>
            <div class="task-actions">
                <button class="task-btn edit-task" title="Edit">✏️</button>
                <button class="task-btn delete-task" title="Delete">🗑️</button>
            </div>
        </div>
        ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
        <div class="task-footer">
            <span class="priority-badge priority-${task.priority}">${task.priority}</span>
            ${dueDate ? `<span class="task-due-date">📅 ${dueDate}</span>` : ''}
        </div>
    `;
    
    taskEl.querySelector('.edit-task').addEventListener('click', (e) => {
        e.stopPropagation();
        editTask(task.id);
    });
    
    taskEl.querySelector('.delete-task').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(task.id);
    });
    
    taskEl.addEventListener('dragstart', handleDragStart);
    taskEl.addEventListener('dragend', handleDragEnd);
    
    return taskEl;
};

// Drag and Drop Handlers
const handleDragStart = (e) => {
    draggedTask = e.target;
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
};

const handleDragEnd = (e) => {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.tasks-container').forEach(container => {
        container.classList.remove('drag-over');
    });
};

const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const container = e.currentTarget;
    container.classList.add('drag-over');
    
    const afterElement = getDragAfterElement(container, e.clientY);
    const dragging = document.querySelector('.dragging');
    
    if (afterElement == null) {
        container.appendChild(dragging);
    } else {
        container.insertBefore(dragging, afterElement);
    }
};

const handleDrop = (e) => {
    e.preventDefault();
    
    const container = e.currentTarget;
    container.classList.remove('drag-over');
    
    const newColumnId = parseInt(container.dataset.columnId);
    const taskId = parseInt(draggedTask.dataset.taskId);
    
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.columnId = newColumnId;
        saveData();
        renderBoard();
    }
};

const handleDragLeave = (e) => {
    if (e.target.classList.contains('tasks-container')) {
        e.target.classList.remove('drag-over');
    }
};

const getDragAfterElement = (container, y) => {
    const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
};

// Task Modal Handlers
const openTaskModal = (columnId) => {
    editingTaskId = null;
    editingColumnId = columnId;
    modalTitle.textContent = 'Add Task';
    taskTitle.value = '';
    taskDescription.value = '';
    taskPriority.value = 'medium';
    taskDueDate.value = '';
    taskModal.classList.remove('hidden');
    taskTitle.focus();
};

const editTask = (taskId) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    editingTaskId = taskId;
    editingColumnId = task.columnId;
    modalTitle.textContent = 'Edit Task';
    taskTitle.value = task.title;
    taskDescription.value = task.description || '';
    taskPriority.value = task.priority;
    taskDueDate.value = task.dueDate || '';
    taskModal.classList.remove('hidden');
    taskTitle.focus();
};

const saveTaskHandler = () => {
    const title = taskTitle.value.trim();
    if (!title) return;
    
    if (editingTaskId) {
        const task = tasks.find(t => t.id === editingTaskId);
        task.title = title;
        task.description = taskDescription.value.trim();
        task.priority = taskPriority.value;
        task.dueDate = taskDueDate.value;
    } else {
        const newTask = {
            id: Date.now(),
            columnId: editingColumnId,
            title: title,
            description: taskDescription.value.trim(),
            priority: taskPriority.value,
            dueDate: taskDueDate.value
        };
        tasks.push(newTask);
    }
    
    saveData();
    renderBoard();
    closeTaskModalHandler();
};

const closeTaskModalHandler = () => {
    taskModal.classList.add('hidden');
    editingTaskId = null;
    editingColumnId = null;
};

const deleteTask = (taskId) => {
    deleteCallback = () => {
        tasks = tasks.filter(t => t.id !== taskId);
        saveData();
        renderBoard();
    };
    
    document.getElementById('confirmTitle').textContent = 'Delete Task';
    document.getElementById('confirmMessage').textContent = 'Are you sure you want to delete this task?';
    confirmModal.classList.remove('hidden');
};

// Column Modal Handlers
const openColumnModal = () => {
    editingColumnId = null;
    columnName.value = '';
    columnModal.classList.remove('hidden');
    columnName.focus();
};

const renameColumn = (columnId) => {
    const column = columns.find(c => c.id === columnId);
    if (!column) return;
    
    editingColumnId = columnId;
    columnName.value = column.name;
    columnModal.classList.remove('hidden');
    columnName.focus();
};

const saveColumnHandler = () => {
    const name = columnName.value.trim();
    if (!name) return;
    
    if (editingColumnId) {
        const column = columns.find(c => c.id === editingColumnId);
        column.name = name;
    } else {
        const newColumn = {
            id: Date.now(),
            name: name
        };
        columns.push(newColumn);
    }
    
    saveData();
    renderBoard();
    closeColumnModalHandler();
};

const closeColumnModalHandler = () => {
    columnModal.classList.add('hidden');
    editingColumnId = null;
};

const deleteColumn = (columnId) => {
    deleteCallback = () => {
        columns = columns.filter(c => c.id !== columnId);
        tasks = tasks.filter(t => t.columnId !== columnId);
        saveData();
        renderBoard();
    };
    
    document.getElementById('confirmTitle').textContent = 'Delete Column';
    document.getElementById('confirmMessage').textContent = 'This will delete the column and all its tasks. Are you sure?';
    confirmModal.classList.remove('hidden');
};

// Confirm Delete Handler
const confirmDeleteHandler = () => {
    if (deleteCallback) {
        deleteCallback();
        deleteCallback = null;
    }
    confirmModal.classList.add('hidden');
};
