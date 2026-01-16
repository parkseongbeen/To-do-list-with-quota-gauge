// --- 전역 변수 및 상태 관리 ---
let currentDate = new Date(); // 달력 표시에 사용 (월 단위 이동용)
let selectedDate = new Date(); // 현재 선택된 날짜 (할 일 목록용)
let tasks = JSON.parse(localStorage.getItem('brewPlanTasks')) || {}; // 데이터 저장소

// --- 초기화 (페이지 로드 시 즉시 실행) ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. 시계 즉시 업데이트
    updateClock();
    setInterval(updateClock, 1000); // 1초마다 갱신

    // 2. 오늘 날짜로 초기화
    // 시스템의 "오늘" 날짜를 확실하게 잡음
    const today = new Date();
    currentDate = new Date(today); // 달력도 오늘이 속한 달로
    
    // 3. 달력 렌더링 및 오늘 날짜 선택
    renderCalendar();
    selectDate(today); 
    
    // 4. 이벤트 리스너 등록
    document.getElementById('add-task-btn').addEventListener('click', addNewTask);
    document.getElementById('new-task-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addNewTask();
    });

    document.getElementById('prev-month').addEventListener('click', () => changeMonth(-1));
    document.getElementById('next-month').addEventListener('click', () => changeMonth(1));
});

// --- 날짜 포맷 유틸리티 (YYYY-MM-DD) ---
function getDateString(date) {
    // 로컬 시간 기준 날짜 문자열 생성 (timezone 이슈 방지)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function saveTasks() {
    localStorage.setItem('brewPlanTasks', JSON.stringify(tasks));
    updateProgress();
}

// --- 시계 및 헤더 업데이트 ---
function updateClock() {
    const now = new Date();
    // 시간 표시 (예: 14:05)
    document.getElementById('clock-time').textContent = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    
    // 요일 표시 (예: Wednesday)
    const options = { weekday: 'long' };
    document.getElementById('clock-day').textContent = new Intl.DateTimeFormat('en-US', options).format(now);
    
    // 인사말 (Good morning/afternoon/evening)
    const hour = now.getHours();
    let greeting = "Good evening";
    if (hour >= 5 && hour < 12) greeting = "Good morning";
    else if (hour >= 12 && hour < 18) greeting = "Good afternoon";
    document.getElementById('greeting').textContent = greeting;
}

// --- 달력 기능 ---
function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // 월/년 표시 (예: October 2023)
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    document.getElementById('current-month-year').textContent = `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';
    
    // 빈 칸 (지난달 날짜 공간)
    for(let i=0; i<firstDay.getDay(); i++) {
        const empty = document.createElement('span');
        grid.appendChild(empty);
    }
    
    // 날짜 버튼 생성
    const todayStr = getDateString(new Date()); // 실제 오늘 (파란 테두리용)
    const selectedStr = getDateString(selectedDate); // 현재 선택된 날짜 (배경색용)

    for(let i=1; i<=lastDay.getDate(); i++) {
        const dayBtn = document.createElement('span');
        dayBtn.textContent = i;
        dayBtn.className = "p-1 rounded-full cursor-pointer transition hover:bg-accent-light dark:hover:bg-accent-dark flex items-center justify-center w-8 h-8 mx-auto";
        
        // 현재 렌더링 중인 날짜
        const renderDate = new Date(year, month, i);
        const renderDateStr = getDateString(renderDate);

        // 스타일: 오늘 날짜 (파란 테두리)
        if (renderDateStr === todayStr) {
            dayBtn.classList.add('border', 'border-primary', 'font-bold');
        }

        // 스타일: 선택된 날짜 (배경색 채움)
        if (renderDateStr === selectedStr) {
            dayBtn.classList.add('bg-primary', 'text-white', 'shadow-md');
            dayBtn.classList.remove('hover:bg-accent-light');
        }

        // 클릭 이벤트: 날짜 선택
        dayBtn.addEventListener('click', () => selectDate(renderDate));
        grid.appendChild(dayBtn);
    }
}

function changeMonth(delta) {
    currentDate.setMonth(currentDate.getMonth() + delta);
    renderCalendar();
}

// 날짜 선택 시 호출되는 핵심 함수
function selectDate(date) {
    selectedDate = new Date(date); // 선택된 날짜 업데이트
    
    // 1. 헤더의 날짜 텍스트 변경 (여기로 넘어왔음을 시각적으로 표시)
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('selected-date-display').textContent = selectedDate.toLocaleDateString('en-US', options);
    
    // 2. 달력 스타일 갱신 (선택된 날짜 하이라이트 이동)
    // 달력 뷰가 다른 달에 가있으면 선택된 날짜의 달로 이동시킬지 여부는 선택사항이나, 
    // 여기서는 사용자가 달력을 탐색 중일 수 있으므로 하이라이트만 갱신합니다.
    renderCalendar(); 
    
    // 3. 해당 날짜의 할 일 목록 불러오기
    renderTasks();
}

// --- 할 일 관리 (CRUD) ---
function getTasksForDate(dateStr) {
    if (!tasks[dateStr]) {
        tasks[dateStr] = { high: [], normal: [] };
    }
    return tasks[dateStr];
}

function addNewTask() {
    const input = document.getElementById('new-task-input');
    const text = input.value.trim();
    if (!text) return;
    
    const dateStr = getDateString(selectedDate);
    if (!tasks[dateStr]) tasks[dateStr] = { high: [], normal: [] };
    
    // 기본적으로 'High Priority'에 추가
    tasks[dateStr].high.push({
        id: Date.now(),
        text: text,
        completed: false
    });
    
    input.value = '';
    saveTasks();
    renderTasks();
}

function toggleComplete(id, type) {
    const dateStr = getDateString(selectedDate);
    const list = tasks[dateStr][type];
    const task = list.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
    }
}

function deleteTask(id, type) {
    if(!confirm("Are you sure you want to delete this task?")) return;
    
    const dateStr = getDateString(selectedDate);
    tasks[dateStr][type] = tasks[dateStr][type].filter(t => t.id !== id);
    saveTasks();
    renderTasks();
}

function editTask(id, type) {
    const dateStr = getDateString(selectedDate);
    const task = tasks[dateStr][type].find(t => t.id === id);
    if (task) {
        const newText = prompt("Edit your task:", task.text);
        if (newText !== null && newText.trim() !== "") {
            task.text = newText;
            saveTasks();
            renderTasks();
        }
    }
}

// --- 렌더링 및 드래그 앤 드롭 ---
function renderTasks() {
    const dateStr = getDateString(selectedDate);
    const dayTasks = getTasksForDate(dateStr);
    
    renderList('list-high', dayTasks.high, 'high');
    renderList('list-normal', dayTasks.normal, 'normal');
    
    updateProgress();
}

function renderList(elementId, items, type) {
    const container = document.getElementById(elementId);
    container.innerHTML = '';
    
    items.forEach((task, index) => {
        const el = document.createElement('div');
        el.className = `group flex items-center bg-white dark:bg-surface-dark p-4 rounded-2xl shadow-sm border border-transparent hover:border-primary/20 transition-all cursor-move ${task.completed ? 'task-completed' : ''}`;
        el.draggable = true;
        el.dataset.id = task.id;
        el.dataset.type = type;
        
        // 드래그 이벤트
        el.addEventListener('dragstart', dragStart);
        el.addEventListener('dragend', dragEnd);
        el.addEventListener('dragover', dragOverItem);
        el.addEventListener('drop', dropItem);

        el.innerHTML = `
            <span class="material-icons-round text-text-muted-light dark:text-text-muted-dark opacity-0 group-hover:opacity-50 mr-2 cursor-move">drag_indicator</span>
            <label class="flex items-center cursor-pointer relative">
                <input type="checkbox" ${task.completed ? 'checked' : ''} class="peer h-6 w-6 rounded-md border-2 border-accent-light dark:border-accent-dark text-primary focus:ring-primary/50 transition cursor-pointer" onclick="toggleComplete(${task.id}, '${type}')"/>
            </label>
            <div class="ml-4 flex-1">
                <p class="text-lg font-medium text-text-main-light dark:text-text-main-dark">${task.text}</p>
            </div>
            
            <div class="relative">
                <button onclick="toggleMenu(${task.id})" class="p-2 rounded-full hover:bg-background-light dark:hover:bg-background-dark text-text-muted-light dark:text-text-muted-dark transition opacity-0 group-hover:opacity-100">
                    <span class="material-icons-round">more_vert</span>
                </button>
                <div id="menu-${task.id}" class="hidden absolute right-0 top-8 z-10 w-32 bg-white dark:bg-surface-dark rounded-xl shadow-lg border border-accent-light dark:border-accent-dark overflow-hidden">
                    <button onclick="editTask(${task.id}, '${type}')" class="w-full text-left px-4 py-2 text-sm hover:bg-surface-light dark:hover:bg-background-dark">Edit</button>
                    <button onclick="deleteTask(${task.id}, '${type}')" class="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-surface-light dark:hover:bg-background-dark">Delete</button>
                </div>
            </div>
        `;
        container.appendChild(el);
    });
}

function toggleMenu(id) {
    const menu = document.getElementById(`menu-${id}`);
    const isHidden = menu.classList.contains('hidden');
    document.querySelectorAll('[id^="menu-"]').forEach(el => el.classList.add('hidden'));
    if (isHidden) menu.classList.remove('hidden');
}

// --- 드래그 앤 드롭 로직 ---
let draggedItem = null;

function dragStart(e) {
    draggedItem = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function dragEnd(e) {
    this.classList.remove('dragging');
    draggedItem = null;
    reorderData();
}

function allowDrop(e) { e.preventDefault(); }

function dragOverItem(e) {
    e.preventDefault();
    if (this === draggedItem) return;
    const container = this.parentNode;
    const bounding = this.getBoundingClientRect();
    const offset = e.clientY - bounding.top + bounding.height / 2;
    if (offset > bounding.height) container.insertBefore(draggedItem, this.nextSibling);
    else container.insertBefore(draggedItem, this);
}

function drop(e, targetType) { e.preventDefault(); }
function dropItem(e) { e.stopPropagation(); }

function reorderData() {
    const dateStr = getDateString(selectedDate);
    
    // UI 순서대로 데이터 배열 재구성
    const reorderList = (containerId, oldHigh, oldNormal) => {
        const container = document.getElementById(containerId);
        const newList = [];
        container.querySelectorAll('.group').forEach(el => {
            const id = parseInt(el.dataset.id);
            // 기존 위치(High/Normal) 상관없이 해당 ID의 Task 찾기
            let task = oldHigh.find(t => t.id === id) || oldNormal.find(t => t.id === id);
            if(task) newList.push(task);
        });
        return newList;
    };

    const currentTasks = tasks[dateStr];
    const newHigh = reorderList('list-high', currentTasks.high, currentTasks.normal);
    const newNormal = reorderList('list-normal', currentTasks.high, currentTasks.normal);

    tasks[dateStr].high = newHigh;
    tasks[dateStr].normal = newNormal;
    
    saveTasks();
    renderTasks();
}

// --- 진행률 게이지 ---
function updateProgress() {
    const dateStr = getDateString(selectedDate);
    const dayTasks = getTasksForDate(dateStr);
    const allTasks = [...dayTasks.high, ...dayTasks.normal];
    
    const total = allTasks.length;
    const completed = allTasks.filter(t => t.completed).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    
    document.getElementById('progress-text').textContent = `${percentage}%`;
    document.getElementById('task-count-text').textContent = `${completed} of ${total} tasks`;
    
    const circle = document.getElementById('progress-circle');
    const circumference = 251.2;
    const offset = circumference - (percentage / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}