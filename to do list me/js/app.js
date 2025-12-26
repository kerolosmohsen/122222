// البيانات الأساسية
let data = {
    startDate: null,
    tasks: {
        today: [],
        important: [],
        unfinished: [],
        completed: []
    }
};

// قائمة المشاريع المحفوظة محليًا
data.projects = data.projects || [];
// كورسات المستخدم
data.courses = data.courses || [];
// روتينات يومية وقيم التنفيذ حسب التاريخ والسجل
data.routines = data.routines || [];
data.routineStatus = data.routineStatus || {}; // key = YYYY-MM-DD -> array of routine ids completed
data.routineHistory = data.routineHistory || {}; // key = routineId -> array of YYYY-MM-DD dates completed

// تحميل البيانات عند بدء التطبيق
function loadData() {
    const saved = localStorage.getItem('productivity100Days');
    if (saved) {
        try {
            data = JSON.parse(saved);
            if (!data.startDate) {
                data.startDate = new Date().toISOString();
            }
        } catch(e) {
            console.error('خطأ في تحميل البيانات:', e);
            data.startDate = new Date().toISOString();
        }
    } else {
        data.startDate = new Date().toISOString();
    }
    // تأكد من وجود الحقول الافتراضية بعد تحميل البيانات (لتفادي أخطاء عندما تكون الخاصية مفقودة)
    data.tasks = data.tasks || { today: [], important: [], unfinished: [], completed: [] };
    data.tasks.today = data.tasks.today || [];
    data.tasks.important = data.tasks.important || [];
    data.tasks.unfinished = data.tasks.unfinished || [];
    data.tasks.completed = data.tasks.completed || [];
    data.projects = data.projects || [];
    data.courses = data.courses || [];
    data.routines = data.routines || [];
    data.routineStatus = data.routineStatus || {};
    data.routineHistory = data.routineHistory || {};

    saveData();
}

// حفظ البيانات في localStorage
function saveData() {
    try {
        localStorage.setItem('productivity100Days', JSON.stringify(data));
        console.log('✓ تم حفظ البيانات بنجاح');
    } catch(e) {
        console.error('خطأ في حفظ البيانات:', e);
        alert('تحذير: تم امتلاء مساحة التخزين. يرجى حذف بعض المهام المكتملة القديمة.');
    }
}

// تصدير البيانات كملف JSON
function exportData() {
    try {
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const filename = 'productivity100Days-backup-' + new Date().toISOString().slice(0,10) + '.json';
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error('خطأ في التصدير:', e);
        alert('حدث خطأ أثناء تصدير البيانات.');
    }
}

// استيراد البيانات من ملف JSON
function importData(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!confirm('ستستبدل البيانات الحالية بالبيانات من الملف. هل تريد المتابعة؟')) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const obj = JSON.parse(e.target.result);
            if (obj && typeof obj === 'object') {
                data = obj;
                saveData();
                renderAllTasks();
                alert('✓ تم استيراد البيانات بنجاح');
            } else {
                throw new Error('الملف لا يحتوي على بيانات صالحة');
            }
        } catch (err) {
            console.error('خطأ في استيراد البيانات:', err);
            alert('فشل استيراد الملف: تأكد أنه ملف JSON صالح.');
        }
    };
    reader.readAsText(file);
    // إعادة تعيين قيمة الإدخال للسماح بالاستيراد المتكرر
    event.target.value = '';
}

// حساب رقم اليوم الحالي
function getCurrentDay() {
    const start = new Date(data.startDate);
    const today = new Date();
    const diff = Math.floor((today - start) / (1000 * 60 * 60 * 24)) + 1;
    return Math.min(diff, 101);
}

// عرض التاريخ
function updateHeader() {
    document.getElementById('currentDay').textContent = getCurrentDay();
    // عرض تاريخ بداية المتابعة
    const startDateEl = document.getElementById('startDate');
    if (startDateEl && data.startDate) {
        try {
            startDateEl.textContent = new Date(data.startDate).toLocaleDateString('ar-EG');
        } catch (e) {
            startDateEl.textContent = data.startDate;
        }
    }
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('ar-EG');
    document.getElementById('totalCompleted').textContent = data.tasks.completed.length;

    // حساب الأيام المتبقية لتصل إلى 101 يوم
    const day = getCurrentDay();
    const remaining = Math.max(0, 101 - day);
    const percent = Math.round((day / 101) * 100);

    const remEl = document.getElementById('daysRemaining');
    if (remEl) remEl.textContent = remaining;

    const pctEl = document.getElementById('progressPercent');
    if (pctEl) pctEl.textContent = percent + '%';

    // حدث شريط التقدم البصري في الهيدر إذا وُجد
    const fill = document.getElementById('progressFillHeader');
    if (fill) {
        fill.style.width = percent + '%';
        // حدّث aria-valuenow إن وُجد العنصر الحاضن
        const bar = fill.closest('.progress-bar');
        if (bar) bar.setAttribute('aria-valuenow', percent);
    }
}

// إضافة مهمة
function addTask() {
    const input = document.getElementById('taskInput');
    const type = document.getElementById('taskType').value;
    const text = input.value.trim();

    if (!text) {
        alert('الرجاء كتابة المهمة!');
        return;
    }

    const task = {
        id: Date.now(),
        text: text,
        created: new Date().toISOString(),
        completed: false,
        type: type
    };

    if (type === 'important') {
        data.tasks.important.push(task);
    } else {
        data.tasks.today.push(task);
    }

    input.value = '';
    saveData(); // حفظ البيانات مباشرة
    renderAllTasks();
}

// إنجاز مهمة
function completeTask(id, type) {
    let task;
    const lists = type === 'important' ? data.tasks.important : 
                 type === 'unfinished' ? data.tasks.unfinished : data.tasks.today;
    
    const index = lists.findIndex(t => t.id === id);
    if (index !== -1) {
        task = lists.splice(index, 1)[0];
        task.completed = true;
        task.completedDate = new Date().toISOString();
        data.tasks.completed.push(task);
        // إذا كانت المهمة منبثقة من روتين، حدّث حالة الروتين وسجله لليوم
        if (task.originRoutineId) {
            const routineId = task.originRoutineId;
            const dateKey = (new Date(task.completedDate)).toISOString().slice(0,10);
            data.routineStatus[dateKey] = data.routineStatus[dateKey] || [];
            if (!data.routineStatus[dateKey].includes(routineId)) data.routineStatus[dateKey].push(routineId);
            _updateRoutineHistory(routineId, dateKey, true);
        }
        saveData();
        renderAllTasks();
    }
}

// حذف مهمة
function deleteTask(id, type) {
    if (!confirm('هل تريد حذف هذه المهمة؟')) return;
    
    const lists = type === 'important' ? data.tasks.important : 
                 type === 'unfinished' ? data.tasks.unfinished : data.tasks.today;
    
    const index = lists.findIndex(t => t.id === id);
    if (index !== -1) {
        lists.splice(index, 1);
        saveData();
        renderAllTasks();
    }
}

// عرض المهام
function renderTasks(tasks, containerId, type) {
    const container = document.getElementById(containerId);
    
    if (tasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>لا توجد مهام حالياً</h3>
                <p>ابدأ بإضافة مهام جديدة!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = tasks.map(task => `
        <div class="task-item">
            <input type="checkbox" class="checkbox" ${task.completed ? 'checked disabled' : ''}>
            <div class="task-text">${task.text}</div>
            <span class="task-type">${task.originRoutineId ? 'روتيني' : (type === 'important' ? 'أساسية' : type === 'unfinished' ? 'مؤجلة' : 'يومية')}</span>
            <div class="task-actions">
                <button class="btn-done" onclick="completeTask(${task.id}, '${type}')">✓ تم</button>
                <button class="btn-delete" onclick="deleteTask(${task.id}, '${type}')">✕</button>
            </div>
        </div>
    `).join('');
}

// عرض المهام المكتملة
function renderCompletedTasks() {
    const container = document.getElementById('completedTasksList');
    const completed = [...data.tasks.completed].reverse();

    if (completed.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>لم تكمل أي مهام بعد</h3>
                <p>استمر في العمل!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = completed.map(task => `
        <div class="completed-task-item">
            <div class="task-text">✓ ${task.text}</div>
            <div class="task-date">اكتملت في: ${new Date(task.completedDate).toLocaleDateString('ar-EG')}</div>
            <button class="btn-delete" onclick="deleteCompletedTask(${task.id})" style="padding: 5px 10px; margin-top: 8px;">✕ حذف</button>
        </div>
    `).join('');

    updateProductivityStats();
}

// حذف مهمة مكتملة من السجل
function deleteCompletedTask(id) {
    if (!confirm('هل تريد حذف هذه المهمة من السجل؟')) return;
    const idx = data.tasks.completed.findIndex(t => t.id === id);
    if (idx !== -1) {
        data.tasks.completed.splice(idx, 1);
        saveData();
        renderAllTasks();
    }
}

// حساب إحصائيات الإنتاجية
function updateProductivityStats() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const todayCount = data.tasks.completed.filter(t => {
        const date = new Date(t.completedDate);
        return date >= today;
    }).length;

    const weekCount = data.tasks.completed.filter(t => {
        const date = new Date(t.completedDate);
        return date >= weekAgo;
    }).length;

    const monthCount = data.tasks.completed.filter(t => {
        const date = new Date(t.completedDate);
        return date >= monthStart;
    }).length;

    document.getElementById('todayCount').textContent = todayCount;
    document.getElementById('weekCount').textContent = weekCount;
    document.getElementById('monthCount').textContent = monthCount;
}

// عرض جميع المهام
function renderAllTasks() {
    renderTasks(data.tasks.today, 'todayTasksList', 'today');
    renderTasks(data.tasks.important, 'importantTasksList', 'important');
    renderTasks(data.tasks.unfinished, 'unfinishedTasksList', 'unfinished');
    renderCompletedTasks();
    renderProjects();
    renderCourses();
    renderRoutines();
    updateHeader();
}

// مساعدة: مفتاح التاريخ لليوم الحالي (YYYY-MM-DD)
function todayKey() {
    return new Date().toISOString().slice(0,10);
}

// إضافة روتين جديد
function addRoutine() {
    const title = document.getElementById('routineTitle').value.trim();
    const desc = document.getElementById('routineDesc').value.trim();
    if (!title) { alert('الرجاء كتابة عنوان الروتين'); return; }
    const r = { id: Date.now(), title, desc, created: new Date().toISOString() };
    data.routines.push(r);

    // أضف مهمة فورية إلى مهام اليوم مرتبطة بهذا الروتين (إن لم تكن موجودة)
    const key = todayKey();
    data.tasks.today = data.tasks.today || [];
    const existsToday = data.tasks.today.some(t => t.originRoutineId === r.id && (t.created || '').slice(0,10) === key);
    if (!existsToday) {
        const task = {
            id: Date.now() + Math.floor(Math.random()*1000),
            text: r.title + (r.desc ? ' — ' + r.desc : ''),
            created: new Date().toISOString(),
            completed: false,
            originRoutineId: r.id
        };
        data.tasks.today.push(task);
    }

    document.getElementById('routineTitle').value = '';
    document.getElementById('routineDesc').value = '';
    saveData();
    renderAllTasks();
}

// حذف روتين
function deleteRoutine(id) {
    if (!confirm('هل تريد حذف هذا الروتين؟ سيتم حذف كل المهام المولدة من هذا الروتين وسجله.')) return;
    const idx = data.routines.findIndex(r => r.id === id);
    if (idx === -1) return;

    // احذف الروتين من القائمة
    data.routines.splice(idx, 1);

    // احذف أي مهام مولدة من هذا الروتين في جميع قوائم المهام
    Object.keys(data.tasks).forEach(listName => {
        if (Array.isArray(data.tasks[listName])) {
            data.tasks[listName] = data.tasks[listName].filter(t => t.originRoutineId !== id);
        }
    });

    // احذف سجل التاريخ الخاص بالروتين
    if (data.routineHistory && data.routineHistory[id]) delete data.routineHistory[id];

    // احذف المراجع في routineStatus لكل تاريخ
    if (data.routineStatus) {
        Object.keys(data.routineStatus).forEach(dateKey => {
            const arr = data.routineStatus[dateKey];
            const i = arr.indexOf(id);
            if (i !== -1) {
                arr.splice(i, 1);
            }
            if (arr.length === 0) delete data.routineStatus[dateKey];
        });
    }

    saveData();
    renderAllTasks();
}

// تبديل حالة الروتين لليوم الحالي
function toggleRoutine(id) {
    const key = todayKey();
    data.routineStatus[key] = data.routineStatus[key] || [];
    const arr = data.routineStatus[key];
    const i = arr.indexOf(id);
    const nowCompleted = (i === -1);
    if (nowCompleted) arr.push(id); else arr.splice(i,1);
    // حدّث سجل التاريخ الخاص بالروتين
    _updateRoutineHistory(id, key, nowCompleted);
    saveData();
    renderAllTasks();
}

// عند التبديل، حدّث سجل التاريخ لكل روتين
function _updateRoutineHistory(id, dateKey, completed) {
    data.routineHistory[id] = data.routineHistory[id] || [];
    const hist = data.routineHistory[id];
    const idx = hist.indexOf(dateKey);
    if (completed) {
        if (idx === -1) hist.push(dateKey);
    } else {
        if (idx !== -1) hist.splice(idx, 1);
    }
}

// عرض روتينات
function renderRoutines() {
    const container = document.getElementById('routinesList');
    if (!container) return;
    if (!data.routines || data.routines.length === 0) {
        container.innerHTML = `<div class="empty-state"><h3>لا توجد روتينات حالياً</h3><p>أضف روتينًا يوميًا لتتبعه.</p></div>`;
        return;
    }
    const key = todayKey();
    const doneToday = data.routineStatus[key] || [];

    container.innerHTML = data.routines.map(r => `
        <div class="task-item">
            <input type="checkbox" class="checkbox" ${doneToday.includes(r.id) ? 'checked' : ''}>
            <div class="task-text">${r.title}${r.desc ? ' — ' + r.desc : ''}</div>
            <span class="task-type">روتيني</span>
            <div class="task-actions">
                <button class="btn-done" onclick="toggleRoutine(${r.id})">${doneToday.includes(r.id) ? '✓ تم' : 'لم تُنجز'}</button>
                <button class="btn-delete" onclick="deleteRoutine(${r.id})">✕</button>
            </div>
        </div>
    `).join('');
}

// إظهار/إخفاء سجل الروتين
function toggleHistory(id) {
    const el = document.getElementById('history-' + id);
    if (!el) return;
    el.style.display = el.style.display === 'none' ? 'block' : 'none';
}

// حذف مشروع
function deleteProject(id) {
    if (!confirm('هل تريد حذف هذا المشروع؟')) return;
    const idx = data.projects.findIndex(p => p.id === id);
    if (idx !== -1) {
        data.projects.splice(idx, 1);
        saveData();
        renderAllTasks();
    }
}

// تبديل حالة مشروع من مكتمل إلى غير مكتمل
function toggleProjectComplete(id) {
    const proj = data.projects.find(p => p.id === id);
    if (!proj) return;
    proj.completed = !proj.completed;
    if (proj.completed) proj.completedDate = new Date().toISOString();
    else delete proj.completedDate;
    saveData();
    renderAllTasks();
}

// نقل المهام غير المكتملة تلقائياً
function moveUnfinishedTasks() {
    const lastCheck = localStorage.getItem('lastMidnightCheck');
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (!lastCheck || new Date(lastCheck) < midnight) {
        data.tasks.unfinished.push(...data.tasks.today);
        data.tasks.today = [];
        localStorage.setItem('lastMidnightCheck', midnight.toISOString());
        saveData();
        // بعد تفريغ مهام اليوم، أعد ملء مهام اليوم من الروتينات
        populateDailyFromRoutines();
    }
}

// املأ قائمة مهام اليوم بعناصر الروتين (مرة واحدة كل يوم)
function populateDailyFromRoutines() {
    const key = todayKey();
    data.tasks.today = data.tasks.today || [];
    // لكل روتين، ضع مهمة يومية جديدة إذا لم تكن موجودة لهذا اليوم
    data.routines.forEach(r => {
        const exists = data.tasks.today.some(t => t.originRoutineId === r.id && (t.created || '').slice(0,10) === key);
        if (!exists) {
            const task = {
                id: Date.now() + Math.floor(Math.random()*1000),
                text: r.title + (r.desc ? ' — ' + r.desc : ''),
                created: new Date().toISOString(),
                completed: false,
                originRoutineId: r.id
            };
            data.tasks.today.push(task);
        }
    });
    saveData();
}

// التنقل بين الصفحات
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
    
    document.getElementById(pageId).classList.add('active');
    // إضافة: لا نعتمد على متغير `event` غير المعرف في السياق.
    // بدلًا من ذلك نبحث عن زر التنقل الذي يستدعي showPage ونضيف له الصفة النشطة.
    const btn = document.querySelector(`nav button[onclick="showPage('${pageId}')"]`);
    if (btn) btn.classList.add('active');
}

// السماح بإضافة مهمة بالضغط على Enter
document.addEventListener('DOMContentLoaded', function() {
    const taskInput = document.getElementById('taskInput');
    if (taskInput) {
        taskInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') addTask();
        });
    }

    // بدء التطبيق بعد التأكد من وجود عناصر الـ DOM
    try {
        loadData();
        moveUnfinishedTasks();
        // املأ مهام اليوم من الروتينات (بعد التفريغ اليومي) ثم عرض كل شيء
        populateDailyFromRoutines();
        renderAllTasks();
    } catch (err) {
        console.error('خطأ أثناء تهيئة التطبيق:', err);
    }

    // فحص منتصف الليل كل دقيقة
    setInterval(moveUnfinishedTasks, 60000);
});

// ===== دوال المشاريع =====

// إضافة مشروع جديد
function addProject() {
    const titleEl = document.getElementById('projectTitle');
    const descEl = document.getElementById('projectDesc');
    const title = titleEl ? titleEl.value.trim() : '';
    const desc = descEl ? descEl.value.trim() : '';
    if (!title) { alert('الرجاء كتابة عنوان المشروع'); return; }

    const project = {
        id: Date.now(),
        title: title,
        desc: desc,
        created: new Date().toISOString(),
        completed: false
    };

    data.projects = data.projects || [];
    data.projects.push(project);
    if (titleEl) titleEl.value = '';
    if (descEl) descEl.value = '';
    saveData();
    renderAllTasks();
}

// عرض المشاريع
function renderProjects() {
    const container = document.getElementById('projectsList');
    if (!container) return;
    if (!data.projects || data.projects.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>لا توجد مشاريع حالياً</h3>
                <p>ابدأ بإضافة مشاريع جديدة!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = data.projects.map(p => `
        <div class="task-item">
            <input type="checkbox" class="checkbox" ${p.completed ? 'checked disabled' : ''}>
            <div class="task-text">${p.title}${p.desc ? ' — ' + p.desc : ''}</div>
            <span class="task-type">مشروع</span>
            <div class="task-actions">
                <button class="btn-done" onclick="toggleProjectComplete(${p.id})">✓ تم</button>
                <button class="btn-delete" onclick="deleteProject(${p.id})">✕</button>
            </div>
        </div>
    `).join('');
}

// ===== دوال الكورسات =====
function addCourse() {
    const titleEl = document.getElementById('courseTitle');
    const descEl = document.getElementById('courseDesc');
    const startEl = document.getElementById('courseStartDate');
    const endEl = document.getElementById('courseEndDate');
    const title = titleEl ? titleEl.value.trim() : '';
    const desc = descEl ? descEl.value.trim() : '';
    const start = startEl ? startEl.value : '';
    const end = endEl ? endEl.value : '';
    if (!title) { alert('الرجاء كتابة اسم الكورس'); return; }

    const course = {
        id: Date.now(),
        title: title,
        desc: desc,
        startDate: start || null,
        endDate: end || null,
        created: new Date().toISOString(),
        completed: false,
        timeSpent: 0
    };

    data.courses = data.courses || [];
    data.courses.push(course);
    if (titleEl) titleEl.value = '';
    if (descEl) descEl.value = '';
    if (startEl) startEl.value = '';
    if (endEl) endEl.value = '';
    saveData();
    renderAllTasks();
}

function deleteCourse(id) {
    if (!confirm('هل تريد حذف هذا الكورس؟')) return;
    data.courses = data.courses || [];
    const idx = data.courses.findIndex(c => c.id === id);
    if (idx !== -1) {
        data.courses.splice(idx, 1);
        saveData();
        renderAllTasks();
    }
}

function toggleCourseComplete(id) {
    data.courses = data.courses || [];
    const c = data.courses.find(x => x.id === id);
    if (!c) return;
    c.completed = !c.completed;
    if (c.completed) c.completedDate = new Date().toISOString(); else delete c.completedDate;
    saveData();
    renderAllTasks();
}

function renderCourses() {
    const container = document.getElementById('coursesList');
    if (!container) return;
    if (!data.courses || data.courses.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>لا توجد كورسات حالياً</h3>
                <p>أضف الكورس الذي تعمل عليه لتتبعه هنا.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = data.courses.map(p => `
        <div class="task-item">
            <input type="checkbox" class="checkbox" ${p.completed ? 'checked disabled' : ''}>
            <div class="task-text">
                <div style="font-weight:bold">${p.title}</div>
                <div style="font-size:0.95em; color:#cfeffd">${p.desc ? p.desc + ' — ' : ''}${p.startDate ? 'بداية: ' + new Date(p.startDate).toLocaleDateString('ar-EG') : ''}${p.endDate ? ' | نهاية: ' + new Date(p.endDate).toLocaleDateString('ar-EG') : ''}</div>
                <div style="margin-top:6px; font-size:0.95em; color:#aeeeff">الوقت المخصص: ${formatTimeSeconds(p.timeSpent || 0)}</div>
            </div>
            <span class="task-type">كورس</span>
            <div class="task-actions">
                <button class="btn-done" onclick="toggleCourseComplete(${p.id})">✓ تم</button>
                <button class="btn-delete" onclick="deleteCourse(${p.id})">✕</button>
            </div>
        </div>
    `).join('');

    // تحديث قائمة اختيار المؤقت
    populateTimerCourseSelect();
}

// ===== منطق المؤقت =====
let timerInterval = null;
let timerStartAt = null; // timestamp ms when started
let timerSelectedCourseId = null;

function formatTimeSeconds(sec) {
    sec = Number(sec) || 0;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
}

function populateTimerCourseSelect() {
    const sel = document.getElementById('timerCourseSelect');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="">اختر كورس...</option>' + (data.courses || []).map(c => {
        return `<option value="${c.id}">${c.title} (${formatTimeSeconds(c.timeSpent||0)})</option>`;
    }).join('');
    if (prev) sel.value = prev;
}

function updateTimerDisplay() {
    const disp = document.getElementById('timerDisplay');
    if (!disp) return;
    let base = 0;
    if (timerSelectedCourseId) {
        const c = (data.courses || []).find(x => x.id == timerSelectedCourseId);
        if (c) base = c.timeSpent || 0;
    }
    let add = 0;
    if (timerStartAt) add = Math.floor((Date.now() - timerStartAt)/1000);
    disp.textContent = formatTimeSeconds(base + add);
}

function startTimer() {
    const sel = document.getElementById('timerCourseSelect');
    if (!sel) return alert('اختر كورس لبدء المؤقت');
    const id = sel.value;
    if (!id) return alert('الرجاء اختيار كورس أولاً');
    timerSelectedCourseId = id;
    timerStartAt = Date.now();
    const startBtn = document.getElementById('timerStartBtn');
    const stopBtn = document.getElementById('timerStopBtn');
    if (startBtn) startBtn.disabled = true;
    if (stopBtn) stopBtn.disabled = false;
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(updateTimerDisplay, 1000);
    updateTimerDisplay();
}

function stopTimer() {
    if (!timerStartAt || !timerSelectedCourseId) return;
    const delta = Math.floor((Date.now() - timerStartAt)/1000);
    const c = (data.courses || []).find(x => x.id == timerSelectedCourseId);
    if (c) {
        c.timeSpent = (c.timeSpent || 0) + delta;
    }
    timerStartAt = null;
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    const startBtn = document.getElementById('timerStartBtn');
    const stopBtn = document.getElementById('timerStopBtn');
    if (startBtn) startBtn.disabled = false;
    if (stopBtn) stopBtn.disabled = true;
    saveData();
    renderAllTasks();
}

function resetTimer() {
    timerStartAt = null;
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    const disp = document.getElementById('timerDisplay');
    if (disp) disp.textContent = '00:00:00';
    const startBtn = document.getElementById('timerStartBtn');
    const stopBtn = document.getElementById('timerStopBtn');
    if (startBtn) startBtn.disabled = false;
    if (stopBtn) stopBtn.disabled = true;
}

// تأكد من تهيئة قائمة المؤقت عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    populateTimerCourseSelect();
    const sel = document.getElementById('timerCourseSelect');
    if (sel) sel.addEventListener('change', function() { updateTimerDisplay(); });
});
