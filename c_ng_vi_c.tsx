import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, 
  LayoutGrid, List, Clock, Plus, Trash2, CheckCircle, 
  PlayCircle, Circle, AlertCircle, X, Check
} from 'lucide-react';

// --- TIỆN ÍCH NGÀY THÁNG ---
const getTodayString = () => new Date().toISOString().split('T')[0];

const getDaysInMonth = (year, month) => {
  return new Date(year, month + 1, 0).getDate();
};

const getFirstDayOfMonth = (year, month) => {
  return new Date(year, month, 1).getDay(); // 0 (Sun) - 6 (Sat)
};

const formatHour = (hour) => `${hour.toString().padStart(2, '0')}:00`;

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

// --- COMPONENT CHÍNH ---
export default function App() {
  // --- STATES ---
  const [tasks, setTasks] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [view, setView] = useState('month'); // 'day', 'week', 'month'
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [modalDefaults, setModalDefaults] = useState({ date: getTodayString(), startTime: '09:00', endTime: '10:00' });
  const [quickTitle, setQuickTitle] = useState('');

  // Drag State
  const [draggedTask, setDraggedTask] = useState(null);

  // --- EFFECT LƯU TRỮ (LOCAL STORAGE) ---
  useEffect(() => {
    const saved = localStorage.getItem('congviec_tasks');
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch (e) {
        console.error("Lỗi đọc dữ liệu", e);
      }
    } else {
      // Dữ liệu mẫu ban đầu nếu chưa có
      setTasks([
        { id: '1', title: 'Họp team', date: getTodayString(), startTime: '09:00', endTime: '10:30', status: 'done' },
        { id: '2', title: 'Thiết kế giao diện', date: getTodayString(), startTime: '13:00', endTime: '16:00', status: 'in-progress' }
      ]);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('congviec_tasks', JSON.stringify(tasks));
    }
  }, [tasks, isLoaded]);

  // --- DERIVED DATA & STATS ---
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const stats = useMemo(() => {
    const todayStr = getTodayString();
    const todayTasks = tasks.filter(t => t.date === todayStr);
    const total = todayTasks.length;
    const done = todayTasks.filter(t => t.status === 'done').length;
    const inProgress = todayTasks.filter(t => t.status === 'in-progress').length;
    const todo = todayTasks.filter(t => t.status === 'todo').length;
    const progress = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, done, inProgress, todo, progress };
  }, [tasks]);

  // --- QUẢN LÝ CÔNG VIỆC (CRUD) ---
  const handleSaveTask = (taskData) => {
    if (taskData.id) {
      setTasks(tasks.map(t => t.id === taskData.id ? taskData : t));
    } else {
      setTasks([...tasks, { ...taskData, id: Date.now().toString() }]);
    }
    setModalOpen(false);
    setEditingTask(null);
    setQuickTitle('');
  };

  const handleDeleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
    setModalOpen(false);
  };

  const handleChangeStatus = (id, newStatus) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, status: newStatus } : t));
  };

  const openModal = (task = null, defaults = null) => {
    setEditingTask(task);
    if (defaults) setModalDefaults(defaults);
    else if (!task) setModalDefaults({ date: getTodayString(), startTime: '09:00', endTime: '10:00' });
    setQuickTitle(task ? task.title : '');
    setModalOpen(true);
  };

  // --- KÉO THẢ (DRAG & DROP) ---
  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    // Đặt transparent để nhìn mượt hơn
    setTimeout(() => e.target.style.opacity = '0.5', 0);
  };

  const handleDragEnd = (e) => {
    e.target.style.opacity = '1';
    setDraggedTask(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropOnDate = (e, dateStr) => {
    e.preventDefault();
    if (draggedTask && draggedTask.date !== dateStr) {
      setTasks(tasks.map(t => t.id === draggedTask.id ? { ...t, date: dateStr } : t));
    }
    setDraggedTask(null);
  };

  const handleDropOnTimeSlot = (e, dateStr, hour) => {
    e.preventDefault();
    if (draggedTask) {
      const duration = parseTimeToMinutes(draggedTask.endTime) - parseTimeToMinutes(draggedTask.startTime);
      const newStart = formatHour(hour);
      const newEndHours = Math.floor((hour * 60 + duration) / 60);
      const newEndMins = (hour * 60 + duration) % 60;
      const newEnd = `${newEndHours.toString().padStart(2, '0')}:${newEndMins.toString().padStart(2, '0')}`;
      
      setTasks(tasks.map(t => t.id === draggedTask.id ? { ...t, date: dateStr, startTime: newStart, endTime: newEnd } : t));
    }
    setDraggedTask(null);
  };

  // --- HELPER RENDER TRẠNG THÁI ---
  const getStatusColor = (status, isLate) => {
    if (status === 'done') return 'bg-green-100 border-green-300 text-green-800';
    if (isLate) return 'bg-red-100 border-red-300 text-red-800';
    if (status === 'in-progress') return 'bg-amber-100 border-amber-400 text-amber-900 shadow-sm';
    return 'bg-white border-gray-200 text-gray-700 hover:border-amber-300';
  };

  const isOverdue = (date, endTime, status) => {
    if (status === 'done') return false;
    const now = new Date();
    const taskDate = new Date(date);
    if (taskDate < new Date(now.toDateString())) return true;
    if (taskDate > new Date(now.toDateString())) return false;
    const [h, m] = endTime.split(':').map(Number);
    return (now.getHours() * 60 + now.getMinutes()) > (h * 60 + m);
  };

  // --- RENDER VIEWS ---
  const renderMonthView = () => {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
    const days = [];

    // Empty cells for previous month
    for (let i = 0; i < (firstDay === 0 ? 6 : firstDay - 1); i++) {
      days.push(<div key={`empty-${i}`} className="min-h-[120px] bg-gray-50 border-b border-r border-gray-100"></div>);
    }

    // Days of current month
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${(currentMonth + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
      const dayTasks = tasks.filter(t => t.date === dateStr).sort((a, b) => a.startTime.localeCompare(b.startTime));
      const isToday = dateStr === getTodayString();

      days.push(
        <div 
          key={d} 
          className={`min-h-[120px] border-b border-r border-gray-200 p-2 transition-colors hover:bg-amber-50/50 cursor-pointer ${isToday ? 'bg-amber-50/30' : 'bg-white'}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) openModal(null, { date: dateStr, startTime: '09:00', endTime: '10:00' });
          }}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDropOnDate(e, dateStr)}
        >
          <div className="flex justify-between items-center mb-1 pointer-events-none">
            <span className={`text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-amber-500 text-white' : 'text-gray-700'}`}>
              {d}
            </span>
          </div>
          <div className="space-y-1">
            {dayTasks.map(task => {
              const late = isOverdue(task.date, task.endTime, task.status);
              return (
                <div 
                  key={task.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task)}
                  onDragEnd={handleDragEnd}
                  onClick={(e) => { e.stopPropagation(); openModal(task); }}
                  className={`text-xs px-2 py-1 rounded border truncate cursor-grab active:cursor-grabbing transition-transform hover:scale-[1.02] ${getStatusColor(task.status, late)}`}
                >
                  <span className="font-medium mr-1">{task.startTime}</span> 
                  {task.title}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="grid grid-cols-7 bg-red-600 border-b-2 border-red-700 shadow-sm relative z-10">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => (
            <div key={day} className="py-4 md:py-5 text-center text-lg md:text-xl font-extrabold text-white border-r border-red-500/50 last:border-0 uppercase tracking-widest">{day}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days}
        </div>
      </div>
    );
  };

  const renderTimeGrid = (daysArray) => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    
    return (
      <div className="flex bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-[70vh] overflow-y-auto relative">
        {/* Time Column */}
        <div className="w-16 shrink-0 border-r border-gray-200 bg-gray-50 sticky left-0 z-10">
          <div className="h-12 border-b border-gray-200 bg-gray-50 sticky top-0 z-20"></div>
          {hours.map(hour => (
            <div key={hour} className="h-[60px] border-b border-gray-200 relative">
              <span className="absolute -top-3 left-2 text-xs font-medium text-gray-500">{`${hour.toString().padStart(2, '0')}:00`}</span>
            </div>
          ))}
        </div>

        {/* Days Columns */}
        <div className="flex-1 flex min-w-[600px]">
          {daysArray.map((dateObj, index) => {
            const dateStr = dateObj.toISOString().split('T')[0];
            const isToday = dateStr === getTodayString();
            const dayTasks = tasks.filter(t => t.date === dateStr);

            return (
              <div key={dateStr} className="flex-1 border-r border-gray-200 last:border-0 relative min-w-[120px]">
                {/* Header */}
                <div className={`h-12 border-b border-gray-200 flex flex-col items-center justify-center sticky top-0 z-10 ${isToday ? 'bg-amber-100 border-amber-200' : 'bg-white'}`}>
                  <span className="text-xs font-semibold text-gray-500 uppercase">{['CN','T2','T3','T4','T5','T6','T7'][dateObj.getDay()]}</span>
                  <span className={`text-sm font-bold ${isToday ? 'text-amber-700' : 'text-gray-900'}`}>{dateObj.getDate()}/{dateObj.getMonth() + 1}</span>
                </div>
                
                {/* Time Slots */}
                <div className="relative">
                  {hours.map(hour => (
                    <div 
                      key={hour} 
                      className="h-[60px] border-b border-gray-100 hover:bg-amber-50/50 cursor-pointer transition-colors"
                      onClick={() => openModal(null, { date: dateStr, startTime: formatHour(hour), endTime: formatHour(hour + 1) })}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDropOnTimeSlot(e, dateStr, hour)}
                    ></div>
                  ))}

                  {/* Render Tasks on Grid */}
                  {dayTasks.map(task => {
                    const startMin = parseTimeToMinutes(task.startTime);
                    const endMin = parseTimeToMinutes(task.endTime);
                    const top = startMin; // 1 min = 1px (since 1 hour = 60px)
                    const height = Math.max(endMin - startMin, 30); // min height 30px
                    const late = isOverdue(task.date, task.endTime, task.status);

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task)}
                        onDragEnd={handleDragEnd}
                        onClick={(e) => { e.stopPropagation(); openModal(task); }}
                        className={`absolute left-1 right-1 rounded-md border p-2 text-xs cursor-grab active:cursor-grabbing overflow-hidden shadow-sm transition-all hover:z-10 hover:shadow-md ${getStatusColor(task.status, late)}`}
                        style={{ top: `${top}px`, height: `${height}px` }}
                      >
                        <div className="font-semibold truncate">{task.title}</div>
                        <div className="opacity-80 text-[10px]">{task.startTime} - {task.endTime}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderWeekView = () => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
    startOfWeek.setDate(diff);

    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      return d;
    });

    return renderTimeGrid(weekDays);
  };

  const renderDayView = () => {
    return renderTimeGrid([currentDate]);
  };

  // --- CHUYỂN NGÀY ---
  const changeDate = (amount) => {
    const newDate = new Date(currentDate);
    if (view === 'month') newDate.setMonth(newDate.getMonth() + amount);
    else if (view === 'week') newDate.setDate(newDate.getDate() + (amount * 7));
    else newDate.setDate(newDate.getDate() + amount);
    setCurrentDate(newDate);
  };

  const getHeaderText = () => {
    if (view === 'month') return `Tháng ${currentDate.getMonth() + 1}, ${currentDate.getFullYear()}`;
    if (view === 'week') return `Tuần của ${currentDate.getDate()}/${currentDate.getMonth() + 1}`;
    return `Ngày ${currentDate.getDate()}/${currentDate.getMonth() + 1}/${currentDate.getFullYear()}`;
  };

  // --- MODAL COMPONENT (Nhấp để tạo/sửa) ---
  const TaskModal = () => {
    if (!modalOpen) return null;
    
    // Khởi tạo state nội bộ cho form để không ảnh hưởng dữ liệu gốc khi chưa lưu
    const [formData, setFormData] = useState(editingTask || {
      id: '', title: quickTitle, date: modalDefaults.date, startTime: modalDefaults.startTime, endTime: modalDefaults.endTime, status: 'todo'
    });

    return (
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-amber-50/50">
            <h3 className="font-bold text-lg text-amber-900">{editingTask ? 'Chỉnh sửa công việc' : 'Tạo công việc mới'}</h3>
            <button onClick={() => setModalOpen(false)} className="p-1 hover:bg-amber-100 rounded-full text-amber-700 transition-colors">
              <X size={20} />
            </button>
          </div>
          
          <div className="p-5 space-y-4">
            <div>
              <input 
                type="text" autoFocus placeholder="Bạn cần làm gì?" 
                value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})}
                className="w-full text-xl font-medium border-0 border-b-2 border-gray-200 focus:border-amber-500 focus:ring-0 px-0 py-2 outline-none bg-transparent transition-colors"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Ngày</label>
                <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})}
                  className="w-full p-2.5 rounded-lg border border-gray-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-sm bg-gray-50" />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Từ</label>
                  <input type="time" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})}
                    className="w-full p-2.5 rounded-lg border border-gray-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-sm bg-gray-50" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Đến</label>
                  <input type="time" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})}
                    className="w-full p-2.5 rounded-lg border border-gray-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-sm bg-gray-50" />
                </div>
              </div>
            </div>

            {/* Click-to-action Status Change */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase">Trạng thái</label>
              <div className="grid grid-cols-3 gap-2">
                <button 
                  onClick={() => setFormData({...formData, status: 'todo'})}
                  className={`py-2 px-1 rounded-lg text-sm font-medium flex flex-col items-center gap-1 transition-all border ${formData.status === 'todo' ? 'bg-gray-100 border-gray-400 text-gray-800 shadow-inner' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                  <Circle size={18} /> Chưa làm
                </button>
                <button 
                  onClick={() => setFormData({...formData, status: 'in-progress'})}
                  className={`py-2 px-1 rounded-lg text-sm font-medium flex flex-col items-center gap-1 transition-all border ${formData.status === 'in-progress' ? 'bg-amber-100 border-amber-500 text-amber-800 shadow-inner' : 'bg-white border-gray-200 text-gray-500 hover:bg-amber-50'}`}>
                  <PlayCircle size={18} /> Đang làm
                </button>
                <button 
                  onClick={() => setFormData({...formData, status: 'done'})}
                  className={`py-2 px-1 rounded-lg text-sm font-medium flex flex-col items-center gap-1 transition-all border ${formData.status === 'done' ? 'bg-green-100 border-green-500 text-green-800 shadow-inner' : 'bg-white border-gray-200 text-gray-500 hover:bg-green-50'}`}>
                  <CheckCircle size={18} /> Hoàn thành
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
            {editingTask ? (
              <button onClick={() => handleDeleteTask(editingTask.id)} className="flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors">
                <Trash2 size={16} /> Xóa bỏ
              </button>
            ) : <div></div>}
            
            <div className="flex gap-2">
              <button onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-200 transition-colors">Hủy</button>
              <button 
                onClick={() => handleSaveTask(formData)} 
                disabled={!formData.title.trim()} 
                className="px-6 py-2 rounded-lg text-sm font-bold bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-amber-500/30 transition-all">
                Lưu lại
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (!isLoaded) return null; // Tránh nhấp nháy UI khi load localStorage

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col">
      {/* HEADER TỔNG */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20 text-white">
            <Check size={24} strokeWidth={3} />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-800">Công<span className="text-amber-500">Việc</span></h1>
        </div>

        <div className="flex items-center gap-4 bg-gray-100 p-1 rounded-xl">
          <button onClick={() => setView('day')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${view === 'day' ? 'bg-white shadow-sm text-amber-600' : 'text-gray-500 hover:text-gray-900'}`}>Ngày</button>
          <button onClick={() => setView('week')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${view === 'week' ? 'bg-white shadow-sm text-amber-600' : 'text-gray-500 hover:text-gray-900'}`}>Tuần</button>
          <button onClick={() => setView('month')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${view === 'month' ? 'bg-white shadow-sm text-amber-600' : 'text-gray-500 hover:text-gray-900'}`}>Tháng</button>
        </div>

        <button onClick={() => openModal()} className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold transition-all shadow-md shadow-amber-500/20 hover:shadow-lg hover:-translate-y-0.5">
          <Plus size={18} /> Thêm mới
        </button>
      </header>

      {/* NỘI DUNG CHÍNH */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col gap-6">
        
        {/* DASHBOARD THỐNG KÊ (Hôm nay) */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
            <span className="text-sm font-semibold text-gray-500 flex items-center gap-1"><CalendarIcon size={14}/> Hôm nay</span>
            <div className="text-3xl font-bold mt-2 text-gray-800">{stats.total}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-green-500"></div>
            <span className="text-sm font-semibold text-green-600 flex items-center gap-1"><CheckCircle size={14}/> Hoàn thành</span>
            <div className="text-3xl font-bold mt-2 text-gray-800">{stats.done}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-amber-400"></div>
            <span className="text-sm font-semibold text-amber-600 flex items-center gap-1"><PlayCircle size={14}/> Đang làm</span>
            <div className="text-3xl font-bold mt-2 text-gray-800">{stats.inProgress}</div>
          </div>
          
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-center">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-semibold text-gray-500">Tiến độ</span>
              <span className="font-bold text-amber-600">{stats.progress}%</span>
            </div>
            <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-1000" style={{ width: `${stats.progress}%` }}></div>
            </div>
          </div>
        </section>

        {/* LỊCH LÀM VIỆC */}
        <section className="flex-1 flex flex-col">
          {/* Thanh điều hướng lịch */}
          <div className="flex items-center justify-between mb-4 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2">
              <button onClick={() => changeDate(-1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"><ChevronLeft size={20} /></button>
              <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 text-sm font-semibold text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors">Hôm nay</button>
              <button onClick={() => changeDate(1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"><ChevronRight size={20} /></button>
            </div>
            <h2 className="text-lg font-bold text-gray-800">{getHeaderText()}</h2>
            <div className="w-[100px]"></div> {/* Spacer để căn giữa tiêu đề */}
          </div>

          {/* Vùng hiển thị Lịch */}
          <div className="flex-1 rounded-xl">
            {view === 'month' && renderMonthView()}
            {view === 'week' && renderWeekView()}
            {view === 'day' && renderDayView()}
          </div>
        </section>

      </main>

      {/* MODAL */}
      <TaskModal />
    </div>
  );
}