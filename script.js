// PeakFlow Productivity Dashboard - Main JavaScript File

class PeakFlowApp {
    constructor() {
        this.currentPage = 'dashboard';
        this.tasks = [];
        this.habits = [];
        this.notes = [];
        this.moodEntries = [];
        this.studySessions = [];
        this.focusSessions = 0;
        this.studyTimer = null;
        this.studyStartTime = null;
        this.focusTimer = null;
        this.focusTimeLeft = 25 * 60; // 25 minutes in seconds
        this.isBreak = false;
        this.currentMood = null;
        this.selectedTrack = null;
        this.isPlaying = false;
        this.chatbotOpen = false;
        
        // Settings
        this.settings = {
            studyGoal: 4, // hours
            waterGoal: 8, // glasses
            calorieGoal: 2000,
            focusDuration: 25,
            breakDuration: 5,
            darkMode: true
        };
        
        // Health data
        this.healthData = {
            sleep: { hours: 0, status: 'Not logged' },
            water: { glasses: 0 },
            calories: { intake: 0 }
        };
        
        this.init();
    }
    
    init() {
        this.loadData();
        this.setupEventListeners();
        this.updateDashboard();
        this.renderTasks();
        this.renderHabits();
        this.renderNotes();
        this.renderMoodHistory();
        this.renderStudySessions();
        this.updateSmartSuggestions();
        this.setupMusicPlayer();
        this.applyTheme();
    }
    
    // Data Management
    loadData() {
        // Load from localStorage
        const savedData = localStorage.getItem('peakflow_data');
        if (savedData) {
            const data = JSON.parse(savedData);
            this.tasks = data.tasks || [];
            this.habits = data.habits || [];
            this.notes = data.notes || [];
            this.moodEntries = data.moodEntries || [];
            this.studySessions = data.studySessions || [];
            this.focusSessions = data.focusSessions || 0;
            this.settings = { ...this.settings, ...data.settings };
            this.healthData = { ...this.healthData, ...data.healthData };
        }
        
        // Load today's data
        this.loadTodayData();
    }
    
    saveData() {
        const data = {
            tasks: this.tasks,
            habits: this.habits,
            notes: this.notes,
            moodEntries: this.moodEntries,
            studySessions: this.studySessions,
            focusSessions: this.focusSessions,
            settings: this.settings,
            healthData: this.healthData,
            lastSaved: new Date().toISOString()
        };
        localStorage.setItem('peakflow_data', JSON.stringify(data));
    }
    
    loadTodayData() {
        const today = new Date().toDateString();
        const todayDataKey = `peakflow_${today}`;
        const todayData = localStorage.getItem(todayDataKey);
        
        if (todayData) {
            const data = JSON.parse(todayData);
            this.healthData = { ...this.healthData, ...data.healthData };
            
            // Reset habits for today if needed
            this.habits.forEach(habit => {
                if (!habit.completedDates || !habit.completedDates.includes(today)) {
                    habit.completedToday = false;
                } else {
                    habit.completedToday = true;
                }
            });
        }
    }
    
    saveTodayData() {
        const today = new Date().toDateString();
        const todayDataKey = `peakflow_${today}`;
        const todayData = {
            healthData: this.healthData,
            habits: this.habits.map(h => ({ id: h.id, completedToday: h.completedToday }))
        };
        localStorage.setItem(todayDataKey, JSON.stringify(todayData));
    }
    
    // Navigation
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                this.switchPage(page);
            });
        });
        
        // Task Manager
        document.getElementById('add-task-btn').addEventListener('click', () => this.addTask());
        document.getElementById('task-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });
        
        // Task Filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderTasks(btn.dataset.filter);
            });
        });
        
        // Focus Timer
        document.getElementById('timer-start').addEventListener('click', () => this.startFocusTimer());
        document.getElementById('timer-pause').addEventListener('click', () => this.pauseFocusTimer());
        document.getElementById('timer-reset').addEventListener('click', () => this.resetFocusTimer());
        
        // Study Tracker
        document.getElementById('study-start').addEventListener('click', () => this.startStudySession());
        document.getElementById('study-stop').addEventListener('click', () => this.stopStudySession());
        
        // Health Tracking
        document.getElementById('log-sleep').addEventListener('click', () => this.logSleep());
        document.getElementById('add-water').addEventListener('click', () => this.addWater());
        document.getElementById('remove-water').addEventListener('click', () => this.removeWater());
        document.getElementById('add-custom-food').addEventListener('click', () => this.addCustomCalories());
        document.getElementById('add-quick-food').addEventListener('click', () => this.addQuickCalories());
        
        // Habits
        document.getElementById('add-habit').addEventListener('click', () => this.addHabit());
        document.getElementById('habit-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addHabit();
        });
        
        // Mood
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.currentMood = btn.dataset.mood;
            });
        });
        
        document.getElementById('save-mood').addEventListener('click', () => this.saveMood());
        
        // Notes
        document.getElementById('save-note').addEventListener('click', () => this.saveNote());
        
        // Settings
        document.getElementById('dark-mode').addEventListener('click', () => this.setTheme('dark'));
        document.getElementById('light-mode').addEventListener('click', () => this.setTheme('light'));
        document.getElementById('reset-data').addEventListener('click', () => this.resetAllData());
        document.getElementById('export-data').addEventListener('click', () => this.exportData());
        
        // Chatbot
        document.getElementById('chatbot-toggle').addEventListener('click', () => this.toggleChatbot());
        document.getElementById('chatbot-close').addEventListener('click', () => this.closeChatbot());
        document.getElementById('chatbot-send').addEventListener('click', () => this.sendChatMessage());
        document.getElementById('chatbot-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendChatMessage();
        });
        
        // Suggestion chips
        document.querySelectorAll('.suggestion-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const message = chip.dataset.message;
                document.getElementById('chatbot-input').value = message;
                this.sendChatMessage();
            });
        });
        
        // Settings inputs
        document.getElementById('study-goal').addEventListener('change', (e) => {
            this.settings.studyGoal = parseInt(e.target.value);
            this.saveData();
        });
        
        document.getElementById('water-goal').addEventListener('change', (e) => {
            this.settings.waterGoal = parseInt(e.target.value);
            this.saveData();
        });
        
        document.getElementById('calorie-goal').addEventListener('change', (e) => {
            this.settings.calorieGoal = parseInt(e.target.value);
            this.saveData();
        });
    }
    
    switchPage(pageName) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.page === pageName) {
                item.classList.add('active');
            }
        });
        
        // Update pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        
        const targetPage = document.getElementById(pageName);
        if (targetPage) {
            targetPage.classList.add('active');
            this.currentPage = pageName;
        }
    }
    
    // Task Manager
    addTask() {
        const input = document.getElementById('task-input');
        const priority = document.getElementById('task-priority').value;
        const deadline = document.getElementById('task-deadline').value;
        
        if (input.value.trim() === '') return;
        
        const task = {
            id: Date.now(),
            title: input.value.trim(),
            priority: priority,
            deadline: deadline,
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        this.tasks.unshift(task);
        this.saveData();
        this.renderTasks();
        this.updateDashboard();
        
        // Clear input
        input.value = '';
        document.getElementById('task-deadline').value = '';
    }
    
    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveData();
            this.renderTasks();
            this.updateDashboard();
        }
    }
    
    deleteTask(taskId) {
        this.tasks = this.tasks.filter(t => t.id !== taskId);
        this.saveData();
        this.renderTasks();
        this.updateDashboard();
    }
    
    renderTasks(filter = 'all') {
        const tasksList = document.getElementById('tasks-list');
        let filteredTasks = this.tasks;
        
        if (filter === 'pending') {
            filteredTasks = this.tasks.filter(t => !t.completed);
        } else if (filter === 'completed') {
            filteredTasks = this.tasks.filter(t => t.completed);
        }
        
        if (filteredTasks.length === 0) {
            tasksList.innerHTML = '<p style="text-align: center; color: var(--text-muted);">No tasks found</p>';
            return;
        }
        
        tasksList.innerHTML = filteredTasks.map(task => `
            <div class="task-item ${task.completed ? 'completed' : ''}">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="app.toggleTask(${task.id})"></div>
                <div class="task-content">
                    <div class="task-title">${task.title}</div>
                    <div class="task-meta">
                        <span class="task-priority priority-${task.priority}">${task.priority}</span>
                        ${task.deadline ? `<span><i class="fas fa-calendar"></i> ${new Date(task.deadline).toLocaleDateString()}</span>` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button onclick="app.deleteTask(${task.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }
    
    // Focus Timer (Pomodoro)
    startFocusTimer() {
        if (this.focusTimer) return;
        
        this.focusTimer = setInterval(() => {
            this.focusTimeLeft--;
            this.updateFocusTimerDisplay();
            
            if (this.focusTimeLeft <= 0) {
                this.completeFocusSession();
            }
        }, 1000);
        
        document.getElementById('timer-status').textContent = this.isBreak ? 'Break time!' : 'Focus time!';
    }
    
    pauseFocusTimer() {
        if (this.focusTimer) {
            clearInterval(this.focusTimer);
            this.focusTimer = null;
            document.getElementById('timer-status').textContent = 'Paused';
        }
    }
    
    resetFocusTimer() {
        this.pauseFocusTimer();
        this.isBreak = false;
        this.focusTimeLeft = this.settings.focusDuration * 60;
        this.updateFocusTimerDisplay();
        document.getElementById('timer-status').textContent = 'Ready to focus';
    }
    
    completeFocusSession() {
        this.pauseFocusTimer();
        
        if (!this.isBreak) {
            this.focusSessions++;
            document.getElementById('session-count').textContent = `Session: ${this.focusSessions}`;
            this.isBreak = true;
            this.focusTimeLeft = this.settings.breakDuration * 60;
            document.getElementById('timer-status').textContent = 'Break time! Take a rest.';
        } else {
            this.isBreak = false;
            this.focusTimeLeft = this.settings.focusDuration * 60;
            document.getElementById('timer-status').textContent = 'Break over! Ready to focus?';
        }
        
        this.saveData();
        this.updateDashboard();
        this.updateFocusTimerDisplay();
        
        // Play notification sound (optional)
        this.playNotificationSound();
    }
    
    updateFocusTimerDisplay() {
        const minutes = Math.floor(this.focusTimeLeft / 60);
        const seconds = this.focusTimeLeft % 60;
        document.getElementById('timer-time').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    
    // Study Tracker
    startStudySession() {
        if (this.studyTimer) return;
        
        this.studyStartTime = Date.now();
        const subject = document.getElementById('study-subject').value;
        
        this.studyTimer = setInterval(() => {
            const elapsed = Date.now() - this.studyStartTime;
            const hours = Math.floor(elapsed / 3600000);
            const minutes = Math.floor((elapsed % 3600000) / 60000);
            const seconds = Math.floor((elapsed % 60000) / 1000);
            
            document.getElementById('study-timer').textContent = 
                `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            document.getElementById('study-status').textContent = `Studying ${subject}`;
        }, 1000);
        
        document.getElementById('study-start').disabled = true;
        document.getElementById('study-stop').disabled = false;
    }
    
    stopStudySession() {
        if (!this.studyTimer) return;
        
        clearInterval(this.studyTimer);
        this.studyTimer = null;
        
        const elapsed = Date.now() - this.studyStartTime;
        const subject = document.getElementById('study-subject').value;
        
        // Save session
        const session = {
            id: Date.now(),
            subject: subject,
            duration: elapsed,
            date: new Date().toISOString()
        };
        
        this.studySessions.unshift(session);
        this.saveData();
        this.renderStudySessions();
        this.updateStudyStats();
        this.updateDashboard();
        
        // Reset UI
        document.getElementById('study-timer').textContent = '00:00:00';
        document.getElementById('study-status').textContent = 'Not studying';
        document.getElementById('study-start').disabled = false;
        document.getElementById('study-stop').disabled = true;
    }
    
    updateStudyStats() {
        const today = new Date().toDateString();
        const todaySessions = this.studySessions.filter(s => 
            new Date(s.date).toDateString() === today
        );
        
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        const weekSessions = this.studySessions.filter(s => 
            new Date(s.date) >= weekStart
        );
        
        const todayTime = todaySessions.reduce((acc, s) => acc + s.duration, 0);
        const weekTime = weekSessions.reduce((acc, s) => acc + s.duration, 0);
        
        document.getElementById('today-study').textContent = this.formatDuration(todayTime);
        document.getElementById('week-study').textContent = this.formatDuration(weekTime);
        
        // Update goal progress
        const goalMs = this.settings.studyGoal * 60 * 60 * 1000;
        const progress = Math.min((todayTime / goalMs) * 100, 100);
        document.getElementById('study-progress').style.width = `${progress}%`;
        document.getElementById('goal-text').textContent = 
            `${this.formatDuration(todayTime)} / ${this.formatDuration(goalMs)}`;
    }
    
    renderStudySessions() {
        const sessionsList = document.getElementById('study-sessions');
        const recentSessions = this.studySessions.slice(0, 10);
        
        if (recentSessions.length === 0) {
            sessionsList.innerHTML = '<p style="color: var(--text-muted);">No study sessions yet</p>';
            return;
        }
        
        sessionsList.innerHTML = recentSessions.map(session => `
            <div class="session-item">
                <div class="session-info">
                    <div class="session-subject">${session.subject}</div>
                    <div class="session-duration">${this.formatDuration(session.duration)}</div>
                </div>
                <div class="session-date">${new Date(session.date).toLocaleDateString()}</div>
            </div>
        `).join('');
    }
    
    // Health Tracking
    logSleep() {
        const bedtime = document.getElementById('bedtime').value;
        const wakeTime = document.getElementById('wake-time').value;
        
        if (!bedtime || !wakeTime) {
            alert('Please enter both bedtime and wake time');
            return;
        }
        
        const bed = new Date(`2000-01-01 ${bedtime}`);
        const wake = new Date(`2000-01-01 ${wakeTime}`);
        let hours = (wake - bed) / (1000 * 60 * 60);
        
        if (hours < 0) hours += 24; // Handle overnight sleep
        
        this.healthData.sleep.hours = hours;
        this.healthData.sleep.status = hours >= 7 ? 'Good' : hours >= 5 ? 'Fair' : 'Poor';
        
        document.getElementById('sleep-duration').textContent = `Sleep: ${hours.toFixed(1)}h`;
        document.getElementById('sleep-status').textContent = `Status: ${this.healthData.sleep.status}`;
        
        this.saveTodayData();
        this.updateDashboard();
    }
    
    addWater() {
        if (this.healthData.water.glasses < this.settings.waterGoal) {
            this.healthData.water.glasses++;
            this.updateWaterDisplay();
            this.saveTodayData();
            this.updateDashboard();
        }
    }
    
    removeWater() {
        if (this.healthData.water.glasses > 0) {
            this.healthData.water.glasses--;
            this.updateWaterDisplay();
            this.saveTodayData();
            this.updateDashboard();
        }
    }
    
    updateWaterDisplay() {
        const progress = (this.healthData.water.glasses / this.settings.waterGoal) * 100;
        document.getElementById('water-progress').style.width = `${progress}%`;
        document.getElementById('water-count').textContent = 
            `${this.healthData.water.glasses} / ${this.settings.waterGoal} glasses`;
    }
    
    addCustomCalories() {
        const foodName = document.getElementById('food-name').value.trim();
        const calories = parseInt(document.getElementById('food-calories').value);
        const quantity = parseInt(document.getElementById('food-quantity').value) || 1;
        
        if (!foodName || !calories || calories <= 0) {
            alert('Please enter valid food name and calories');
            return;
        }
        
        const totalCalories = calories * quantity;
        this.healthData.calories.intake += totalCalories;
        
        this.updateCalorieDisplay();
        this.saveTodayData();
        this.updateDashboard();
        
        // Clear form
        document.getElementById('food-name').value = '';
        document.getElementById('food-calories').value = '';
        document.getElementById('food-quantity').value = 1;
        
        // Show confirmation
        alert(`Added ${quantity}x ${foodName} (${totalCalories} calories)`);
    }
    
    addQuickCalories() {
        const foodSelect = document.getElementById('food-item');
        const quantity = parseInt(document.getElementById('food-quantity').value) || 1;
        
        if (!foodSelect.value) {
            alert('Please select a food item');
            return;
        }
        
        const selectedOption = foodSelect.options[foodSelect.selectedIndex];
        const calories = parseInt(selectedOption.dataset.calories) * quantity;
        
        this.healthData.calories.intake += calories;
        
        this.updateCalorieDisplay();
        this.saveTodayData();
        this.updateDashboard();
        
        // Reset form
        foodSelect.value = '';
        document.getElementById('food-quantity').value = 1;
    }
    
    updateCalorieDisplay() {
        document.getElementById('total-calories').textContent = 
            `Total: ${this.healthData.calories.intake} calories`;
        
        const progress = Math.min((this.healthData.calories.intake / this.settings.calorieGoal) * 100, 100);
        document.getElementById('calorie-progress').style.width = `${progress}%`;
        
        const status = this.healthData.calories.intake > this.settings.calorieGoal ? 'Exceeded' : 'On track';
        document.getElementById('calorie-status').textContent = 
            `Daily goal: ${this.settings.calorieGoal} calories (${status})`;
    }
    
    // Habit Tracker
    addHabit() {
        const input = document.getElementById('habit-input');
        if (input.value.trim() === '') return;
        
        const habit = {
            id: Date.now(),
            name: input.value.trim(),
            streak: 0,
            completedDates: [],
            completedToday: false,
            createdAt: new Date().toISOString()
        };
        
        this.habits.push(habit);
        this.saveData();
        this.renderHabits();
        this.updateDashboard();
        
        input.value = '';
    }
    
    toggleHabit(habitId) {
        const habit = this.habits.find(h => h.id === habitId);
        if (!habit) return;
        
        const today = new Date().toDateString();
        
        if (habit.completedToday) {
            habit.completedToday = false;
            habit.streak = Math.max(0, habit.streak - 1);
            habit.completedDates = habit.completedDates.filter(d => d !== today);
        } else {
            habit.completedToday = true;
            habit.streak++;
            habit.completedDates.push(today);
        }
        
        this.saveData();
        this.saveTodayData();
        this.renderHabits();
        this.updateDashboard();
    }
    
    deleteHabit(habitId) {
        this.habits = this.habits.filter(h => h.id !== habitId);
        this.saveData();
        this.renderHabits();
        this.updateDashboard();
    }
    
    renderHabits() {
        const habitsList = document.getElementById('habits-list');
        
        if (this.habits.length === 0) {
            habitsList.innerHTML = '<p style="text-align: center; color: var(--text-muted);">No habits yet. Add your first habit!</p>';
            return;
        }
        
        habitsList.innerHTML = this.habits.map(habit => `
            <div class="habit-item">
                <div class="habit-checkbox ${habit.completedToday ? 'checked' : ''}" 
                     onclick="app.toggleHabit(${habit.id})"></div>
                <div class="habit-info">
                    <div class="habit-name">${habit.name}</div>
                    <div class="habit-streak">
                        <i class="fas fa-fire"></i> ${habit.streak} day streak
                    </div>
                </div>
                <div class="habit-actions">
                    <button onclick="app.deleteHabit(${habit.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }
    
    // Mood Tracker
    saveMood() {
        if (!this.currentMood) {
            alert('Please select a mood');
            return;
        }
        
        const moodEntry = {
            id: Date.now(),
            mood: this.currentMood,
            date: new Date().toISOString()
        };
        
        this.moodEntries.unshift(moodEntry);
        this.saveData();
        this.renderMoodHistory();
        this.updateDashboard();
        
        // Reset selection
        document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('selected'));
        this.currentMood = null;
        
        // Show confirmation
        const moodEmojis = {
            'very-happy': '😄',
            'happy': '😊',
            'neutral': '😐',
            'sad': '😢',
            'very-sad': '😭'
        };
        
        alert(`Mood saved: ${moodEmojis[this.currentMood] || this.currentMood}`);
    }
    
    renderMoodHistory() {
        const moodList = document.getElementById('mood-list');
        const recentMoods = this.moodEntries.slice(0, 7);
        
        if (recentMoods.length === 0) {
            moodList.innerHTML = '<p style="color: var(--text-muted);">No mood entries yet</p>';
            return;
        }
        
        const moodEmojis = {
            'very-happy': '😄',
            'happy': '😊',
            'neutral': '😐',
            'sad': '😢',
            'very-sad': '😭'
        };
        
        moodList.innerHTML = recentMoods.map(entry => `
            <div class="mood-item">
                <div class="mood-emoji">${moodEmojis[entry.mood] || '😐'}</div>
                <div class="mood-date">${new Date(entry.date).toLocaleDateString()}</div>
            </div>
        `).join('');
    }
    
    // Notes
    saveNote() {
        const title = document.getElementById('note-title').value.trim();
        const content = document.getElementById('note-content').value.trim();
        
        if (!title || !content) {
            alert('Please enter both title and content');
            return;
        }
        
        const note = {
            id: Date.now(),
            title: title,
            content: content,
            createdAt: new Date().toISOString()
        };
        
        this.notes.unshift(note);
        this.saveData();
        this.renderNotes();
        
        // Clear form
        document.getElementById('note-title').value = '';
        document.getElementById('note-content').value = '';
    }
    
    deleteNote(noteId) {
        this.notes = this.notes.filter(n => n.id !== noteId);
        this.saveData();
        this.renderNotes();
    }
    
    renderNotes() {
        const notesList = document.getElementById('notes-list');
        
        if (this.notes.length === 0) {
            notesList.innerHTML = '<p style="text-align: center; color: var(--text-muted);">No notes yet. Create your first note!</p>';
            return;
        }
        
        notesList.innerHTML = this.notes.map(note => `
            <div class="note-item">
                <div class="note-title">${note.title}</div>
                <div class="note-content">${note.content}</div>
                <div class="note-meta">
                    <span>${new Date(note.createdAt).toLocaleDateString()}</span>
                    <div class="note-actions">
                        <button onclick="app.deleteNote(${note.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    // Music Player
    setupMusicPlayer() {
        // Inbuilt music tracks with actual MP3 file paths
        const tracks = {
            lofi: [
                { name: 'Chill Study Beats', artist: 'Lo-Fi Channel', duration: '3:45', 
                  url: 'music/lofi-1.mp3' },
                { name: 'Focus Flow', artist: 'Study Beats', duration: '4:12',
                  url: 'music/lofi-2.mp3' },
                { name: 'Coffee Shop Vibes', artist: 'Morning Lo-Fi', duration: '3:28',
                  url: 'music/lofi-3.mp3' }
            ],
            rain: [
                { name: 'Gentle Rain', artist: 'Nature Sounds', duration: '10:00',
                  url: 'music/rain-1.mp3' },
                { name: 'Rain on Window', artist: 'Ambient', duration: '8:30',
                  url: 'music/rain-2.mp3' },
                { name: 'Thunderstorm', artist: 'Weather', duration: '12:15',
                  url: 'music/rain-3.mp3' }
            ],
            nature: [
                { name: 'Forest Birds', artist: 'Nature', duration: '6:45',
                  url: 'music/nature-1.mp3' },
                { name: 'Ocean Waves', artist: 'Beach Sounds', duration: '8:00',
                  url: 'music/nature-2.mp3' },
                { name: 'Mountain Stream', artist: 'Nature', duration: '5:30',
                  url: 'music/nature-3.mp3' }
            ],
            focus: [
                { name: 'Deep Focus', artist: 'Concentration', duration: '5:20',
                  url: 'music/focus-1.mp3' },
                { name: 'Study Music', artist: 'Academic', duration: '4:45',
                  url: 'music/focus-2.mp3' },
                { name: 'Brain Power', artist: 'Focus', duration: '6:10',
                  url: 'music/focus-3.mp3' }
            ]
        };
        
        this.currentTracks = tracks.lofi;
        this.currentTrackIndex = 0;
        this.audioPlayer = document.getElementById('audio-player');
        
        // Category buttons
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentTracks = tracks[btn.dataset.category];
                this.currentTrackIndex = 0;
                this.renderTracks();
                this.loadTrack(0);
            });
        });
        
        // Player controls
        document.getElementById('play-pause').addEventListener('click', () => this.togglePlayPause());
        document.getElementById('prev-track').addEventListener('click', () => this.playPrevious());
        document.getElementById('next-track').addEventListener('click', () => this.playNext());
        document.getElementById('volume-slider').addEventListener('input', (e) => {
            const volume = e.target.value / 100;
            this.audioPlayer.volume = volume;
            document.getElementById('volume-value').textContent = `${e.target.value}%`;
        });
        
        // Audio events
        this.audioPlayer.addEventListener('timeupdate', () => this.updateProgress());
        this.audioPlayer.addEventListener('ended', () => this.playNext());
        this.audioPlayer.addEventListener('error', (e) => {
            console.log('Audio error:', e);
            // Try to play next track if current one fails
            if (this.currentTrackIndex < this.currentTracks.length - 1) {
                this.playNext();
            }
        });
        
        // Load initial tracks
        this.renderTracks();
        this.loadTrack(0);
    }
    
    renderTracks() {
        const tracksList = document.getElementById('tracks-list');
        tracksList.innerHTML = this.currentTracks.map((track, index) => `
            <div class="track-item ${index === this.currentTrackIndex ? 'active' : ''}" onclick="app.selectTrack(${index})">
                <div class="track-info">
                    <div class="track-name">${track.name}</div>
                    <div class="track-artist">${track.artist}</div>
                </div>
                <div class="track-duration">${track.duration}</div>
            </div>
        `).join('');
    }
    
    loadTrack(index) {
        if (index < 0 || index >= this.currentTracks.length) return;
        
        this.currentTrackIndex = index;
        const track = this.currentTracks[index];
        
        this.audioPlayer.src = track.url;
        document.getElementById('track-title').textContent = track.name;
        document.getElementById('track-artist').textContent = track.artist;
        
        // Update active track in playlist
        document.querySelectorAll('.track-item').forEach((item, i) => {
            item.classList.toggle('active', i === index);
        });
    }
    
    selectTrack(index) {
        this.loadTrack(index);
        this.play();
    }
    
    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }
    
    play() {
        this.audioPlayer.play();
        this.isPlaying = true;
        document.getElementById('play-pause').innerHTML = '<i class="fas fa-pause"></i>';
    }
    
    pause() {
        this.audioPlayer.pause();
        this.isPlaying = false;
        document.getElementById('play-pause').innerHTML = '<i class="fas fa-play"></i>';
    }
    
    playPrevious() {
        const prevIndex = this.currentTrackIndex > 0 ? this.currentTrackIndex - 1 : this.currentTracks.length - 1;
        this.loadTrack(prevIndex);
        this.play();
    }
    
    playNext() {
        const nextIndex = (this.currentTrackIndex + 1) % this.currentTracks.length;
        this.loadTrack(nextIndex);
        this.play();
    }
    
    updateProgress() {
        if (this.audioPlayer.duration) {
            const progress = (this.audioPlayer.currentTime / this.audioPlayer.duration) * 100;
            document.getElementById('audio-progress').style.width = `${progress}%`;
            document.getElementById('current-time').textContent = this.formatTime(this.audioPlayer.currentTime);
            document.getElementById('total-time').textContent = this.formatTime(this.audioPlayer.duration);
        }
    }
    
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    
    // Chatbot Functions
    toggleChatbot() {
        const chatbot = document.getElementById('chatbot');
        this.chatbotOpen = !this.chatbotOpen;
        
        if (this.chatbotOpen) {
            chatbot.classList.add('open');
            document.getElementById('chatbot-input').focus();
        } else {
            chatbot.classList.remove('open');
        }
    }
    
    closeChatbot() {
        const chatbot = document.getElementById('chatbot');
        chatbot.classList.remove('open');
        this.chatbotOpen = false;
    }
    
    sendChatMessage() {
        const input = document.getElementById('chatbot-input');
        const message = input.value.trim();
        
        if (!message) return;
        
        // Add user message
        this.addChatMessage(message, 'user');
        
        // Clear input
        input.value = '';
        
        // Generate bot response
        setTimeout(() => {
            const response = this.generateBotResponse(message);
            this.addChatMessage(response, 'bot');
        }, 500);
    }
    
    addChatMessage(message, sender) {
        const messagesContainer = document.getElementById('chatbot-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `${sender}-message`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = sender === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';
        
        const content = document.createElement('div');
        content.className = 'message-content';
        content.innerHTML = `<p>${message}</p>`;
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(content);
        messagesContainer.appendChild(messageDiv);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    generateBotResponse(userMessage) {
        const message = userMessage.toLowerCase();
        
        // Productivity tips
        if (message.includes('productivity') || message.includes('tips') || message.includes('productive')) {
            return this.getProductivityTip();
        }
        
        // Study advice
        if (message.includes('study') || message.includes('learn') || message.includes('focus')) {
            return this.getStudyAdvice();
        }
        
        // Motivation
        if (message.includes('motivation') || message.includes('motivate') || message.includes('encourage')) {
            return this.getMotivation();
        }
        
        // Habits
        if (message.includes('habit') || message.includes('routine') || message.includes('consistency')) {
            return this.getHabitAdvice();
        }
        
        // Health
        if (message.includes('health') || message.includes('sleep') || message.includes('water') || message.includes('exercise')) {
            return this.getHealthAdvice();
        }
        
        // Time management
        if (message.includes('time') || message.includes('schedule') || message.includes('planning')) {
            return this.getTimeManagementAdvice();
        }
        
        // Stress/anxiety
        if (message.includes('stress') || message.includes('anxious') || message.includes('overwhelm')) {
            return this.getStressReliefAdvice();
        }
        
        // Greeting
        if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
            return "Hello! I'm here to help you be more productive and feel better. What would you like to work on today? 🎯";
        }
        
        // Thanks
        if (message.includes('thank') || message.includes('thanks')) {
            return "You're welcome! I'm always here to help you stay on track with your goals. Keep up the great work! 💪";
        }
        
        // Default response
        return this.getDefaultResponse();
    }
    
    getProductivityTip() {
        const tips = [
            `🍅 **Pomodoro Technique Deep Dive**
            
Work in focused 25-minute blocks with 5-minute breaks. Here's why it works:
• **Attention Span**: Your brain can maintain high focus for ~25 minutes
• **Prevention**: Regular breaks prevent mental fatigue
• **Momentum**: Short breaks maintain energy without losing flow
• **Implementation**: Use a timer, eliminate all distractions during blocks

**Pro Tip**: After 4 Pomodoros, take a 15-30 minute extended break to recharge fully.`,

            `� **Daily Priority Setting**
            
Start each day by identifying your Top 3 Most Important Tasks (MITs):
• **Impact Focus**: Choose tasks that move you closer to major goals
• **Time Blocking**: Schedule these tasks first when your energy is highest
• **Energy Management**: Tackle hardest tasks during your peak focus hours
• **Protection**: Say no to non-essential requests that derail your MITs

**Example**: Instead of "work on project," use "complete project outline + draft introduction"`,

            `📱 **Digital Distraction Elimination**
            
Create a distraction-free environment for deep work:
• **Phone Management**: Put phone in another room or use app blockers
• **Browser Control**: Use extensions to block social media during work hours
• **Notification Management**: Turn off all non-essential notifications
• **Physical Space**: Clean workspace removes visual distractions

**Science**: Multitasking reduces productivity by up to 40%. Single-tasking is your superpower.`,

            `⚡ **Two-Minute Rule Implementation**
            
If a task takes less than 2 minutes, do it immediately:
• **Psychological Win**: Quick wins build momentum and reduce mental clutter
• **Efficiency**: Small tasks don't deserve scheduling overhead
• **Applications**: Respond to quick emails, file documents, make brief calls
• **Tracking**: Keep a "done" list to visualize your small wins

**Result**: Your to-do list stays focused on meaningful, longer tasks.`,

            `🧘 **Strategic Break Management**
            
Optimize your breaks for maximum recovery:
• **Movement**: Stand, stretch, walk around - boosts blood flow to brain
• **Eyes**: Follow 20-20-20 rule (every 20 mins, look 20 feet away for 20 seconds)
• **Hydration**: Drink water during breaks to maintain cognitive function
• **Mental Reset**: Step away from screens, practice deep breathing

**Frequency**: Every 45-60 minutes of focused work deserves a 5-10 minute break.`,

            `📧 **Task Batching Strategy**
            
Group similar tasks to minimize context switching:
• **Email Processing**: Handle all emails in 2-3 scheduled blocks daily
• **Creative Work**: Batch writing, designing, or problem-solving together
• **Administrative**: Group calls, meetings, and paperwork
• **Energy Matching**: Match task type to your energy levels throughout day

**Benefit**: Reduces decision fatigue and maintains flow states.`,

            `📊 **SMART Goal Setting for Tasks**
            
Transform vague tasks into specific, actionable ones:
• **Specific**: "Write sales report" → "Complete Q3 sales analysis with charts"
• **Measurable**: "Study more" → "Review 3 chapters + complete 20 practice problems"
• **Achievable**: Break large tasks into smaller, manageable steps
• **Relevant**: Connect tasks to your larger goals and values
• **Time-bound**: Set clear deadlines for each task component

**Result**: Clear direction eliminates procrastination and increases completion rates.`
        ];
        return tips[Math.floor(Math.random() * tips.length)];
    }
    
    getStudyAdvice() {
        const advice = [
            `📚 **Creating Your Optimal Study Environment**
            
Design a space that signals "focus time" to your brain:
• **Dedicated Location**: Study only in this specific space to build mental associations
• **Eliminate Distractions**: Remove TV, games, and social notifications
• **Lighting**: Use bright, natural light when possible to maintain alertness
• **Temperature**: Keep room cool (65-68°F) for optimal cognitive function
• **Tools Ready**: Have all materials organized before starting

**Psychology**: Your brain will automatically enter focus mode when you enter this space.`,

            `🧠 **Active Recall Mastery**
            
Replace passive re-reading with active memory retrieval:
• **Why It Works**: Recalling information strengthens neural pathways 3x more than re-reading
• **Implementation**: After reading a section, close the book and summarize everything you remember
• **Self-Testing**: Create practice questions and answer them without looking
• **Spaced Repetition**: Review material at increasing intervals (1 day, 3 days, 1 week, etc.)
• **Teach Back**: Explain concepts aloud as if teaching someone else

**Result**: Deeper understanding and longer retention with less study time.`,

            `⏰ **Optimal Study Session Structure**
            
Work with your brain's natural attention cycles:
• **Session Length**: 25-50 minutes of focused study (find your personal sweet spot)
• **Break Duration**: 5-10 minutes for complete mental recovery
• **Break Activities**: Physical movement, hydration, avoid screens during breaks
• **Session Planning**: Define specific goals for each study block beforehand
• **Energy Matching**: Schedule difficult subjects during your peak alertness hours

**Science**: Regular breaks prevent cognitive fatigue and maintain information absorption.`,

            `👨‍🏫 **The Feynman Learning Technique**
            
Master concepts by simplifying them to child-level understanding:
• **Step 1**: Choose a concept you want to understand deeply
• **Step 2**: Write an explanation as if teaching a 12-year-old
• **Step 3**: Identify gaps in your understanding when you struggle to simplify
• **Step 4**: Go back to source material to fill those gaps
• **Step 5**: Simplify your explanation further and use analogies

**Power**: If you can't explain it simply, you don't understand it well enough yet.`,

            `🔗 **Building Mental Frameworks**
            
Connect new information to existing knowledge structures:
• **Prior Knowledge Activation**: Before studying, review what you already know about the topic
• **Analogies**: Create comparisons between new concepts and familiar ones
• **Concept Mapping**: Draw visual connections between related ideas
• **Real-World Applications**: Connect abstract concepts to practical examples
• **Cross-Subject Links**: Relate current material to other subjects you've studied

**Benefit**: Information becomes meaningful and easier to retrieve later.`,

            `📝 **Strategic Note-Taking Systems**
            
Transform note-taking from passive collection to active learning:
• **Cornell Method**: Divide pages into notes, cues, and summary sections
• **Mind Mapping**: Create visual diagrams showing concept relationships
• **Digital Tools**: Use apps like Notion or Obsidian for linked thinking
• **Review Process**: Review and rewrite notes within 24 hours for memory consolidation
• **Question Integration**: Write questions in margins to test yourself later

**Key**: Notes should be questions and connections, not just information recording.`,

            `🔄 **Memory Consolidation Strategy**
            
Use timing to move information from short-term to long-term memory:
• **First Review**: Within 24 hours of learning (critical window)
• **Second Review**: 3-7 days after initial learning
• **Third Review**: 2-3 weeks later
• **Final Review**: 2-3 months later
• **Active Recall**: Each review should involve testing, not just re-reading

**Science**: This spaced repetition aligns with your brain's natural memory consolidation cycles.`
        ];
        return advice[Math.floor(Math.random() * advice.length)];
    }
    
    getMotivation() {
        const motivationalQuotes = [
            `🌟 **Your Unlimited Potential**
            
You are capable of extraordinary achievements. Consider this:
• **Compound Progress**: Small daily actions compound into remarkable results over time
• **Past Evidence**: You've successfully overcome every challenge you've faced so far
• **Growth Mindset**: Every difficulty is an opportunity to become stronger and wiser
• **Unique Journey**: Your path is yours alone - comparison only steals your joy

**Today's Power**: Focus only on the next right action. Success is built one choice at a time.`,

            `💪 **The Power of Your "Why"**
            
Connect with your deeper motivation to fuel persistent action:
• **Vision Clarity**: Reimagine the person you're becoming through daily effort
• **Impact Ripple**: Consider how your growth positively affects others around you
• **Past Successes**: Recall previous victories - you have a track record of resilience
• **Future Gratitude**: Your future self is already grateful for today's efforts

**Truth**: Motivation follows action. Start small, gain momentum, and let inspiration find you working.`,

            `📈 **Embracing the Non-Linear Path**
            
Your journey includes plateaus, setbacks, and breakthroughs:
• **Natural Cycles**: Progress comes in waves - trust the process during low points
• **Hidden Growth**: Much development happens beneath the surface, invisible until it emerges
• **Resilience Building**: Each challenge overcome multiplies your strength for future obstacles
• **Perspective Shift**: View "failures" as data collection, not final verdicts

**Promise**: Every step forward, no matter how small, is actively rewriting your future story.`,

            `🔥 **Your Proven Resilience**
            
Recognize your extraordinary capacity to overcome:
• **100% Success Rate**: You have survived 100% of your worst days so far
• **Adaptation Expert**: Your brain has learned and evolved from every experience
• **Strength Accumulation**: Each challenge added to your wisdom and capabilities
• **Future Preparation**: Past difficulties have prepared you for current and future opportunities

**Reality Check**: If you've made it this far, you have everything needed to go further.`,

            `🌱 **The Expert's Beginning**
            
Every master was once exactly where you are now:
• **Permission to Learn**: Allow yourself to be a beginner - it's the expert's mandatory starting point
• **Growth Timeline**: Skills develop through consistent practice, not overnight transformation
• **Mentorship Mindset**: Seek guidance, absorb knowledge, apply immediately
• **Compound Learning**: Daily improvement, however small, creates exponential growth over time

**Encouragement**: Your dedication today is creating the expert you'll become tomorrow.`,

            `🚀 **Breaking Through Comfort Zones**
            
Your greatest growth lies just beyond current comfort:
• **Expansion vs Comfort**: Growth requires stretching - muscles strengthen through resistance
• **Calculated Risks**: Smart challenges build confidence and reveal hidden capabilities
• **Fear as Compass**: Discomfort often points directly toward your next growth area
• **Small Expansions**: Regular, small stretches prevent major comfort zone collapses

**Power Move**: Choose one slightly uncomfortable action today. That's where the magic happens.`,

            `🎯 **The Mathematics of Success**
            
Success follows predictable patterns of consistent effort:
• **Daily Compounding**: 1% daily improvement equals 37x growth annually
• **Momentum Physics**: Objects in motion stay in motion - start and maintain your rhythm
• **Habit Stacking**: Each positive choice makes the next one easier
• **Systems Over Goals**: Build processes that automatically produce desired results

**Your Formula**: Consistent small efforts + Time = Extraordinary achievements. You're doing the math right every day.`
        ];
        return motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
    }
    
    getHabitAdvice() {
        const habitTips = [
            `🏃 **The Micro-Habit Revolution**
            
Start so small that failure becomes impossible:
• **Two-Minute Rule**: Any new habit should take less than 2 minutes initially
• **Identity Focus**: "I am someone who exercises" vs "I need to exercise"
• **Progressive Overload**: Increase by 10% each week once the habit feels automatic
• **Barrier Removal**: Lay out workout clothes the night before, put books on your pillow
• **Celebration Planning**: Decide how you'll celebrate consistency before you start

**Psychology**: Small wins build confidence and create momentum for larger changes.`,

            `⚡ **Habit Stacking Mastery**
            
Link new habits to established routines for automatic triggering:
• **Identify Anchors**: List your current automatic habits (brushing teeth, coffee, etc.)
• **Stack Design**: New habit immediately follows anchor habit
• **Examples**: After morning coffee → meditate for 1 minute; After lunch → walk for 5 minutes
• **Implementation**: Write exact sequence: "After I [anchor], I will [new habit]"
• **Environment Cues**: Place reminders where anchor habits occur

**Result**: New habits feel natural because they piggyback on existing automatic behaviors.`,

            `📅 **The Don't Break the Chain Method**
            
Create visual accountability that makes consistency addictive:
• **Calendar Tracking**: Mark big X through each day you complete your habit
• **Chain Psychology**: Visual chain creates loss aversion - you won't want to break it
• **Minimum Viable**: Define the absolute minimum that counts as success (even 1 pushup)
• **Recovery Plan**: Plan exactly what to do if you miss a day (never miss twice)
• **Public Accountability**: Share your chain with someone who cares about your success

**Power**: The longer your chain grows, the more motivated you become to maintain it.`,

            `🏠 **Environmental Design for Success**
            
Engineer your surroundings to make good habits effortless:
• **Friction Removal**: Make desired habits easier than not doing them
• **Bad Habit Friction**: Add steps between you and unwanted behaviors
• **Choice Architecture**: Place healthy options at eye level, hide temptations
• **Implementation Intentions**: "If situation X arises, I will do Y instead of Z"
• **Social Environment**: Surround yourself with people who embody your desired habits

**Principle**: Willpower is finite. Design systems that don't require it.`,

            `🎭 **Identity-Based Habit Formation**
            
Transform who you are to transform what you do:
• **Future Self Visualization**: Describe in detail the person whose habits you want
• **Evidence Collection**: Each small action is proof that you're becoming that person
• **Decision Elimination**: When habits are identity-based, decisions disappear
• **Progressive Identity**: Start with "I'm someone who tries to exercise" → "I exercise regularly"
• **Community Reinforcement**: Join groups where your desired identity is normal

**Truth**: Lasting change comes from becoming someone different, not just doing different things.`,

            `🔄 **The 21/90 Day Habit Blueprint**
            
Understand the timeline of automatic behavior:
• **First 21 Days**: Conscious effort required, building neural pathways
• **Days 22-66**: Habit becomes easier but still requires conscious choice
• **Days 67-90**: Behavior starts feeling automatic and natural
• **Beyond 90 Days**: Habit is now part of your identity and default behavior
• **Critical Windows**: Days 1-7 and 15-21 are when most people quit

**Strategy**: Plan extra support and motivation for these critical periods specifically.`,

            `🎉 **Strategic Celebration and Rewards**
            
Design a reward system that reinforces rather than sabotages:
• **Immediate Rewards**: Small celebrations right after habit completion (dopamine boost)
• **Milestone Rewards**: Bigger celebrations for weekly/monthly consistency
• **Non-Food Rewards**: Avoid using food as reward (creates unhealthy relationships)
• **Experience Rewards**: Prefer experiences over things (memory formation)
• **Progress Visualization**: Create charts, photos, or other visual evidence of improvement

**Key**: Rewards should acknowledge the effort, not just the outcome.`
        ];
        return habitTips[Math.floor(Math.random() * habitTips.length)];
    }
    
    getHealthAdvice() {
        const healthTips = [
            `💧 **Morning Hydration Optimization**
            
Start your day with strategic water intake for maximum benefit:
• **First Thing**: Drink 16-20oz water immediately upon waking (rehydrates overnight water loss)
• **Metabolic Boost**: Morning hydration kickstarts metabolism by 24% for 90 minutes
• **Cognitive Function**: Proper hydration improves memory, focus, and decision-making
• **Implementation**: Keep water bottle by your bed, make it the first thing you reach for
• **Tracking**: Mark your water bottle with time goals throughout the day

**Science**: Even mild dehydration (1.5% water loss) decreases cognitive performance by 12%.`,

            `� **Sleep Science for Peak Performance**
            
Optimize your 7-9 hours for maximum mental and physical recovery:
• **Consistency**: Same bedtime/wake time daily (even weekends) regulates circadian rhythm
• **Wind-Down Routine**: 30 minutes of screen-free time before bed (reading, meditation, gentle stretching)
• **Environment Optimization**: Cool room (65-68°F), complete darkness, minimal noise
• **Sleep Cycles**: Aim for 5-6 complete 90-minute cycles for optimal restoration
• **Morning Light**: Get 10-15 minutes of sunlight within 30 minutes of waking

**Impact**: Quality sleep improves memory consolidation, emotional regulation, and problem-solving ability.`,

            `🧘 **Movement Integration Strategy**
            
Incorporate movement seamlessly into your daily routine:
• **Hourly Micro-Breaks**: 2 minutes of stretching or walking prevents sedentary damage
• **Exercise Snacking**: Multiple 10-minute movement sessions vs one long workout
• **NEAT Optimization**: Non-exercise activity thermogenesis (fidgeting, taking stairs, parking further)
• **Posture Breaks**: Set reminders to check and correct posture throughout the day
• **Movement Stacking**: Link exercise to existing habits (after lunch, during calls, etc.)

**Benefits**: Regular movement boosts energy, creativity, and metabolic health without major time commitment.`,

            `👀 **Digital Eye Strain Prevention**
            
Protect your vision and reduce headaches from screen time:
• **20-20-20 Rule**: Every 20 minutes, look at something 20 feet away for 20 seconds
• **Screen Distance**: Monitor should be arm's length away (about 25 inches)
• **Lighting Optimization**: Reduce screen brightness and eliminate glare on your screen
• **Blue Light Management**: Use night mode apps 2-3 hours before bedtime
• **Blinking Reminders**: Conscious blinking prevents dry eyes (we blink 66% less while staring at screens)

**Result**: Reduced eye strain, fewer headaches, and better sleep quality.`,

            `🥗 **Brain Fuel Nutrition Strategy**
            
Optimize your diet for sustained mental energy and focus:
• **Breakfast Priority**: Protein-rich breakfast within 1 hour of waking stabilizes blood sugar
• **Hydration Foods**: Include water-rich foods (cucumber, watermelon, celery) throughout day
• **Omega-3 Intake**: Fish, nuts, and seeds support brain cell health and cognitive function
• **Complex Carbs**: Whole grains provide steady energy vs sugar crashes
• **Meal Timing**: Eat every 3-4 hours to maintain stable glucose levels

**Impact**: Proper nutrition improves concentration, memory, and mental stamina significantly.`,

            `🌬️ **Stress Response Regulation**
            
Master your nervous system with breathing techniques:
• **4-7-8 Technique**: Inhale for 4, hold for 7, exhale for 8 (activates parasympathetic nervous system)
• **Box Breathing**: 4-4-4-4 pattern for quick stress reduction
• **Diaphragmatic Breathing**: Belly breathing vs shallow chest breathing for maximum oxygen intake
• **Implementation**: Practice during transitions, before meetings, or when feeling overwhelmed
• **Progressive Muscle Relaxation**: Systematically tense and release muscle groups

**Science**: Controlled breathing reduces cortisol by up to 50% and improves decision-making under pressure.`,

            `☀️ **Circadian Rhythm Optimization**
            
Work with your body's natural cycles for peak performance:
• **Morning Sunlight**: 10-15 minutes within first hour of waking sets your internal clock
• **Exercise Timing**: Physical activity in morning or early afternoon aligns with energy peaks
• **Caffeine Curfew**: No caffeine after 2 PM to protect sleep quality
• **Evening Light Management**: Dim lights and avoid blue light 2 hours before bedtime
• **Consistent Schedule**: Same sleep/wake times daily, including weekends

**Benefit**: Aligned circadian rhythms improve mood, energy, and cognitive function by up to 25%.`
        ];
        return healthTips[Math.floor(Math.random() * healthTips.length)];
    }
    
    getTimeManagementAdvice() {
        const timeTips = [
            "Use time blocking: Schedule your day in focused blocks of time! 📅",
            "Apply the 80/20 rule: 20% of activities yield 80% of results. Focus on high-impact tasks! 📊",
            "Plan tomorrow tonight. You'll start with purpose and clarity! 🌙",
            "Use the Eisenhower Matrix: Urgent/Important to prioritize tasks! 🎯",
            "Set boundaries. Learn to say 'no' to protect your time! 🚫",
            "Batch similar tasks together to minimize context switching! 📧",
            "Review your week. What worked? What didn't? Adjust accordingly! 🔄"
        ];
        return timeTips[Math.floor(Math.random() * timeTips.length)];
    }
    
    getStressReliefAdvice() {
        const stressTips = [
            "Try the 4-7-8 breathing technique: Inhale for 4, hold for 7, exhale for 8. Calms your nervous system! 🌬️",
            "Take a 5-minute walk outside. Nature reduces stress hormones! 🌳",
            "Write down everything that's stressing you. Externalizing worries reduces their power! 📝",
            "Practice progressive muscle relaxation: Tense and release each muscle group! 💪",
            "Listen to calming music or nature sounds. It lowers cortisol levels! 🎵",
            "Connect with someone you trust. Social support is a powerful stress buffer! 🤝",
            "Focus on what you can control. Accept what you cannot change! 🎯"
        ];
        return stressTips[Math.floor(Math.random() * stressTips.length)];
    }
    
    getDefaultResponse() {
        const responses = [
            "That's interesting! Try asking me about productivity tips, study strategies, motivation, or habit building! 🎯",
            "I'm here to help with your productivity and wellness journey. What specific area would you like guidance on? 🌟",
            "Great question! I can help with productivity, studying, habits, health, time management, or stress relief. What interests you? 💡",
            "I'd love to help! Try asking about: 'productivity tips', 'study better', 'motivation', or 'habit building'! 🚀"
        ];
        return responses[Math.floor(Math.random() * responses.length)];
    }
    
    // Dashboard Updates
    updateDashboard() {
        // Tasks completed
        const completedTasks = this.tasks.filter(t => t.completed).length;
        document.getElementById('tasks-completed').textContent = completedTasks;
        
        // Focus time
        const focusHours = Math.floor(this.focusSessions * this.settings.focusDuration / 60);
        const focusMinutes = (this.focusSessions * this.settings.focusDuration) % 60;
        document.getElementById('focus-time').textContent = `${focusHours}h ${focusMinutes}m`;
        
        // Study time
        this.updateStudyStats();
        
        // Habit streak
        const maxStreak = Math.max(0, ...this.habits.map(h => h.streak));
        document.getElementById('habit-streak').textContent = maxStreak;
        
        // Health overview
        document.getElementById('sleep-hours').textContent = `${this.healthData.sleep.hours.toFixed(1)}h`;
        document.getElementById('water-intake').textContent = `${this.healthData.water.glasses}/${this.settings.waterGoal}`;
        document.getElementById('calorie-intake').textContent = this.healthData.calories.intake;
        
        // Current mood
        if (this.moodEntries.length > 0) {
            const latestMood = this.moodEntries[0].mood;
            const moodEmojis = {
                'very-happy': '😄',
                'happy': '😊',
                'neutral': '😐',
                'sad': '😢',
                'very-sad': '😭'
            };
            document.getElementById('current-mood').textContent = moodEmojis[latestMood] || '😐';
        }
        
        // Update suggestions
        this.updateSmartSuggestions();
    }
    
    // Smart Suggestions
    updateSmartSuggestions() {
        const suggestions = this.getSuggestions();
        const suggestionsList = document.getElementById('suggestions-list');
        
        if (suggestions.length === 0) {
            suggestionsList.innerHTML = '<p style="color: var(--text-muted);">Great job! No suggestions at the moment.</p>';
            return;
        }
        
        suggestionsList.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item ${suggestion.type}">
                <i class="fas ${suggestion.icon}"></i>
                <span>${suggestion.text}</span>
            </div>
        `).join('');
    }
    
    getSuggestions() {
        const suggestions = [];
        const today = new Date().toDateString();
        
        // Task suggestions
        const pendingTasks = this.tasks.filter(t => !t.completed).length;
        if (pendingTasks > 5) {
            suggestions.push({
                type: 'warning',
                icon: 'fas fa-exclamation-triangle',
                text: `You have ${pendingTasks} pending tasks. Consider prioritizing the most important ones.`
            });
        }
        
        // Sleep suggestions
        if (this.healthData.sleep.hours < 6 && this.healthData.sleep.hours > 0) {
            suggestions.push({
                type: 'danger',
                icon: 'fas fa-bed',
                text: 'You slept less than 6 hours. Consider getting more rest tonight.'
            });
        } else if (this.healthData.sleep.hours >= 7) {
            suggestions.push({
                type: 'success',
                icon: 'fas fa-check-circle',
                text: 'Great job getting enough sleep! Keep it up!'
            });
        }
        
        // Study suggestions
        const todayStudyTime = this.studySessions
            .filter(s => new Date(s.date).toDateString() === today)
            .reduce((acc, s) => acc + s.duration, 0);
        
        const studyGoalMs = this.settings.studyGoal * 60 * 60 * 1000;
        if (todayStudyTime < studyGoalMs * 0.5) {
            suggestions.push({
                type: 'warning',
                icon: 'fas fa-book',
                text: `You're behind on your study goal today. Try to study more! 📚`
            });
        }
        
        // Water suggestions
        if (this.healthData.water.glasses < this.settings.waterGoal * 0.5) {
            suggestions.push({
                type: 'info',
                icon: 'fas fa-tint',
                text: `Remember to stay hydrated! You've only had ${this.healthData.water.glasses} glasses today.`
            });
        }
        
        // Calorie suggestions
        if (this.healthData.calories.intake > this.settings.calorieGoal) {
            suggestions.push({
                type: 'warning',
                icon: 'fas fa-utensils',
                text: `You've exceeded your daily calorie goal. Consider lighter meals for the rest of the day.`
            });
        }
        
        // Habit suggestions
        const completedHabitsToday = this.habits.filter(h => h.completedToday).length;
        if (this.habits.length > 0 && completedHabitsToday === 0) {
            suggestions.push({
                type: 'info',
                icon: 'fas fa-fire',
                text: 'You haven\'t completed any habits today. Start small and build consistency!'
            });
        } else if (completedHabitsToday === this.habits.length) {
            suggestions.push({
                type: 'success',
                icon: 'fas fa-trophy',
                text: 'Amazing! You\'ve completed all your habits today! 🔥'
            });
        }
        
        // Mood suggestions
        if (this.moodEntries.length > 0) {
            const latestMood = this.moodEntries[0].mood;
            if (latestMood === 'sad' || latestMood === 'very-sad') {
                suggestions.push({
                    type: 'info',
                    icon: 'fas fa-heart',
                    text: 'I notice you\'re feeling down today. Remember to be kind to yourself and reach out if you need support.'
                });
            }
        }
        
        return suggestions;
    }
    
    // Theme Management
    setTheme(theme) {
        this.settings.darkMode = theme === 'dark';
        this.applyTheme();
        this.saveData();
        
        document.getElementById('dark-mode').classList.toggle('active', theme === 'dark');
        document.getElementById('light-mode').classList.toggle('active', theme === 'light');
    }
    
    applyTheme() {
        if (this.settings.darkMode) {
            document.body.classList.remove('light-mode');
        } else {
            document.body.classList.add('light-mode');
        }
        
        document.getElementById('dark-mode').classList.toggle('active', this.settings.darkMode);
        document.getElementById('light-mode').classList.toggle('active', !this.settings.darkMode);
    }
    
    // Data Management
    resetAllData() {
        if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
            localStorage.clear();
            location.reload();
        }
    }
    
    exportData() {
        const data = {
            tasks: this.tasks,
            habits: this.habits,
            notes: this.notes,
            moodEntries: this.moodEntries,
            studySessions: this.studySessions,
            focusSessions: this.focusSessions,
            settings: this.settings,
            healthData: this.healthData,
            exportDate: new Date().toISOString()
        };
        
        const dataStr = JSON.stringify(data, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `peakflow_backup_${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }
    
    // Utility Functions
    formatDuration(ms) {
        const hours = Math.floor(ms / 3600000);
        const minutes = Math.floor((ms % 3600000) / 60000);
        return `${hours}h ${minutes}m`;
    }
    
    playNotificationSound() {
        // Create a simple beep sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }
}

// Initialize the app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new PeakFlowApp();
    console.log('PeakFlow App initialized successfully!');
});

// Make app globally accessible for onclick handlers
window.app = app;
