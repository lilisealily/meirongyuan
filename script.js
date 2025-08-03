// Supabase 配置
const SUPABASE_URL = 'https://hwwdgwqslfqytjefncso.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_-Afolid4W4hTt_DZjjFPIw_TbrgQxNV';

// 初始化 Supabase 客户端
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 全局变量
let currentSection = 'home';
let appointments = [];

// DOM 加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadAppointments();
});

// 初始化应用
function initializeApp() {
    // 设置最小预约日期为今天
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('appointmentDate').min = today;
    
    // 初始化导航
    setupNavigation();
    
    // 显示首页
    showSection('home');
}

// 设置事件监听器
function setupEventListeners() {
    // 预约表单提交
    document.getElementById('bookingForm').addEventListener('submit', handleBookingSubmit);
    
    // 模态框关闭
    document.querySelector('.close').addEventListener('click', closeModal);
    window.addEventListener('click', function(event) {
        const modal = document.getElementById('modal');
        if (event.target === modal) {
            closeModal();
        }
    });
}

// 设置导航
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('href').substring(1);
            showSection(section);
            
            // 更新导航状态
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// 显示指定部分
function showSection(sectionName) {
    // 隐藏所有部分
    const sections = document.querySelectorAll('section');
    sections.forEach(section => {
        section.classList.add('hidden');
    });
    
    // 显示指定部分
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.remove('hidden');
        targetSection.classList.add('fade-in');
        currentSection = sectionName;
        
        // 如果是管理后台，加载数据
        if (sectionName === 'admin') {
            loadAdminData();
        }
    }
}

// 处理预约表单提交
async function handleBookingSubmit(e) {
    e.preventDefault();
    
    const submitButton = e.target.querySelector('.submit-button');
    const originalText = submitButton.innerHTML;
    
    // 显示加载状态
    submitButton.innerHTML = '<div class="loading"></div> 提交中...';
    submitButton.disabled = true;
    
    try {
        // 获取表单数据
        const formData = new FormData(e.target);
        const appointmentData = {
            customer_name: formData.get('customerName'),
            customer_phone: formData.get('customerPhone'),
            service_type: formData.get('serviceType'),
            appointment_date: formData.get('appointmentDate'),
            appointment_time: formData.get('appointmentTime'),
            beautician: formData.get('beautician') || '不指定',
            notes: formData.get('notes') || '',
            status: '待确认',
            created_at: new Date().toISOString()
        };
        
        // 检查时间冲突
        const isConflict = await checkTimeConflict(
            appointmentData.appointment_date,
            appointmentData.appointment_time,
            appointmentData.beautician
        );
        
        if (isConflict) {
            showMessage('该时间段已被预约，请选择其他时间', 'error');
            return;
        }
        
        // 提交到 Supabase
        const { data, error } = await supabase
            .from('appointments')
            .insert([appointmentData])
            .select();
        
        if (error) {
            throw error;
        }
        
        // 成功提示
        showMessage('预约提交成功！我们会尽快联系您确认预约信息。', 'success');
        
        // 重置表单
        e.target.reset();
        
        // 显示预约详情
        showAppointmentDetails(data[0]);
        
    } catch (error) {
        console.error('预约提交失败:', error);
        showMessage('预约提交失败，请稍后重试', 'error');
    } finally {
        // 恢复按钮状态
        submitButton.innerHTML = originalText;
        submitButton.disabled = false;
    }
}

// 检查时间冲突
async function checkTimeConflict(date, time, beautician) {
    try {
        let query = supabase
            .from('appointments')
            .select('*')
            .eq('appointment_date', date)
            .eq('appointment_time', time)
            .neq('status', '已取消');
        
        // 如果指定了美容师，检查该美容师的时间冲突
        if (beautician && beautician !== '不指定') {
            query = query.eq('beautician', beautician);
        }
        
        const { data, error } = await query;
        
        if (error) {
            throw error;
        }
        
        return data && data.length > 0;
    } catch (error) {
        console.error('检查时间冲突失败:', error);
        return false;
    }
}

// 查询预约
async function queryAppointments() {
    const phone = document.getElementById('queryPhone').value.trim();
    
    if (!phone) {
        showMessage('请输入手机号码', 'error');
        return;
    }
    
    if (!/^1[3-9]\d{9}$/.test(phone)) {
        showMessage('请输入正确的手机号码', 'error');
        return;
    }
    
    try {
        const { data, error } = await supabase
            .from('appointments')
            .select('*')
            .eq('customer_phone', phone)
            .order('created_at', { ascending: false });
        
        if (error) {
            throw error;
        }
        
        displayQueryResults(data);
        
    } catch (error) {
        console.error('查询预约失败:', error);
        showMessage('查询失败，请稍后重试', 'error');
    }
}

// 显示查询结果
function displayQueryResults(appointments) {
    const resultsContainer = document.getElementById('queryResults');
    
    if (!appointments || appointments.length === 0) {
        resultsContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <h3>暂无预约记录</h3>
                <p>您还没有任何预约记录</p>
            </div>
        `;
        return;
    }
    
    const resultsHTML = appointments.map(appointment => `
        <div class="appointment-card slide-up">
            <div class="appointment-header">
                <div class="appointment-id">预约编号: ${appointment.id}</div>
                <div class="appointment-status status-${getStatusClass(appointment.status)}">
                    ${appointment.status}
                </div>
            </div>
            <div class="appointment-details">
                <div class="detail-item">
                    <i class="fas fa-user"></i>
                    <span>${appointment.customer_name}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-spa"></i>
                    <span>${appointment.service_type}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span>${appointment.appointment_date}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span>${appointment.appointment_time}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-tie"></i>
                    <span>${appointment.beautician}</span>
                </div>
                ${appointment.notes ? `
                <div class="detail-item">
                    <i class="fas fa-sticky-note"></i>
                    <span>${appointment.notes}</span>
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
    
    resultsContainer.innerHTML = resultsHTML;
}

// 获取状态样式类
function getStatusClass(status) {
    const statusMap = {
        '待确认': 'pending',
        '已确认': 'confirmed',
        '已完成': 'completed',
        '已取消': 'cancelled'
    };
    return statusMap[status] || 'pending';
}

// 加载管理后台数据
async function loadAdminData() {
    try {
        await loadAppointments();
        updateAdminStats();
        displayAppointmentsTable();
    } catch (error) {
        console.error('加载管理数据失败:', error);
        showMessage('加载数据失败', 'error');
    }
}

// 加载所有预约
async function loadAppointments() {
    try {
        const { data, error } = await supabase
            .from('appointments')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            throw error;
        }
        
        appointments = data || [];
        
    } catch (error) {
        console.error('加载预约数据失败:', error);
        appointments = [];
    }
}

// 更新管理后台统计
function updateAdminStats() {
    const total = appointments.length;
    const pending = appointments.filter(a => a.status === '待确认').length;
    const completed = appointments.filter(a => a.status === '已完成').length;
    
    document.getElementById('totalAppointments').textContent = total;
    document.getElementById('pendingAppointments').textContent = pending;
    document.getElementById('completedAppointments').textContent = completed;
}

// 显示预约表格
function displayAppointmentsTable(filteredAppointments = null) {
    const tableBody = document.getElementById('appointmentsTableBody');
    const data = filteredAppointments || appointments;
    
    if (!data || data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 40px; color: #999;">
                    <i class="fas fa-inbox" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    暂无预约数据
                </td>
            </tr>
        `;
        return;
    }
    
    const tableHTML = data.map(appointment => `
        <tr>
            <td>${appointment.id}</td>
            <td>${appointment.customer_name}</td>
            <td>${appointment.customer_phone}</td>
            <td>${appointment.service_type}</td>
            <td>${appointment.appointment_date} ${appointment.appointment_time}</td>
            <td>${appointment.beautician}</td>
            <td>
                <span class="appointment-status status-${getStatusClass(appointment.status)}">
                    ${appointment.status}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    ${appointment.status === '待确认' ? `
                        <button class="btn btn-confirm" onclick="updateAppointmentStatus(${appointment.id}, '已确认')">
                            确认
                        </button>
                    ` : ''}
                    ${appointment.status === '已确认' ? `
                        <button class="btn btn-complete" onclick="updateAppointmentStatus(${appointment.id}, '已完成')">
                            完成
                        </button>
                    ` : ''}
                    ${appointment.status !== '已取消' && appointment.status !== '已完成' ? `
                        <button class="btn btn-cancel" onclick="updateAppointmentStatus(${appointment.id}, '已取消')">
                            取消
                        </button>
                    ` : ''}
                    <button class="btn" onclick="viewAppointmentDetails(${appointment.id})" style="background: #6c757d; color: white;">
                        详情
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
    
    tableBody.innerHTML = tableHTML;
}

// 更新预约状态
async function updateAppointmentStatus(appointmentId, newStatus) {
    try {
        const { error } = await supabase
            .from('appointments')
            .update({ status: newStatus })
            .eq('id', appointmentId);
        
        if (error) {
            throw error;
        }
        
        showMessage(`预约状态已更新为：${newStatus}`, 'success');
        
        // 重新加载数据
        await loadAdminData();
        
    } catch (error) {
        console.error('更新预约状态失败:', error);
        showMessage('更新失败，请稍后重试', 'error');
    }
}

// 查看预约详情
function viewAppointmentDetails(appointmentId) {
    const appointment = appointments.find(a => a.id === appointmentId);
    if (!appointment) return;
    
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h3 style="margin-bottom: 20px; color: #e91e63;">预约详情</h3>
        <div class="appointment-details">
            <div class="detail-item">
                <i class="fas fa-hashtag"></i>
                <span><strong>预约编号:</strong> ${appointment.id}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-user"></i>
                <span><strong>客户姓名:</strong> ${appointment.customer_name}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-phone"></i>
                <span><strong>手机号:</strong> ${appointment.customer_phone}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-spa"></i>
                <span><strong>服务项目:</strong> ${appointment.service_type}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-calendar"></i>
                <span><strong>预约日期:</strong> ${appointment.appointment_date}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-clock"></i>
                <span><strong>预约时间:</strong> ${appointment.appointment_time}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-user-tie"></i>
                <span><strong>美容师:</strong> ${appointment.beautician}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-info-circle"></i>
                <span><strong>状态:</strong> 
                    <span class="appointment-status status-${getStatusClass(appointment.status)}">
                        ${appointment.status}
                    </span>
                </span>
            </div>
            ${appointment.notes ? `
            <div class="detail-item">
                <i class="fas fa-sticky-note"></i>
                <span><strong>备注:</strong> ${appointment.notes}</span>
            </div>
            ` : ''}
            <div class="detail-item">
                <i class="fas fa-calendar-plus"></i>
                <span><strong>创建时间:</strong> ${new Date(appointment.created_at).toLocaleString('zh-CN')}</span>
            </div>
        </div>
    `;
    
    document.getElementById('modal').style.display = 'block';
}

// 筛选预约
function filterAppointments() {
    const statusFilter = document.getElementById('statusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    
    let filtered = appointments;
    
    if (statusFilter) {
        filtered = filtered.filter(a => a.status === statusFilter);
    }
    
    if (dateFilter) {
        filtered = filtered.filter(a => a.appointment_date === dateFilter);
    }
    
    displayAppointmentsTable(filtered);
}

// 显示预约详情（用户端）
function showAppointmentDetails(appointment) {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="text-align: center;">
            <i class="fas fa-check-circle" style="font-size: 3rem; color: #28a745; margin-bottom: 20px;"></i>
            <h3 style="color: #e91e63; margin-bottom: 20px;">预约成功！</h3>
            <div class="appointment-details" style="text-align: left;">
                <div class="detail-item">
                    <i class="fas fa-hashtag"></i>
                    <span><strong>预约编号:</strong> ${appointment.id}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user"></i>
                    <span><strong>客户姓名:</strong> ${appointment.customer_name}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-spa"></i>
                    <span><strong>服务项目:</strong> ${appointment.service_type}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span><strong>预约时间:</strong> ${appointment.appointment_date} ${appointment.appointment_time}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-tie"></i>
                    <span><strong>美容师:</strong> ${appointment.beautician}</span>
                </div>
            </div>
            <p style="margin-top: 20px; color: #666; font-size: 0.9rem;">
                请保存好您的预约编号，我们会尽快联系您确认预约信息。
            </p>
        </div>
    `;
    
    document.getElementById('modal').style.display = 'block';
}

// 显示消息
function showMessage(message, type = 'info') {
    // 移除现有消息
    const existingMessage = document.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // 创建新消息
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}-message fade-in`;
    messageDiv.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        ${message}
    `;
    
    // 插入到当前活动部分的顶部
    const currentSectionElement = document.getElementById(currentSection);
    if (currentSectionElement) {
        currentSectionElement.insertBefore(messageDiv, currentSectionElement.firstChild);
    }
    
    // 3秒后自动移除
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 3000);
}

// 关闭模态框
function closeModal() {
    document.getElementById('modal').style.display = 'none';
}

// 工具函数：格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
}

// 工具函数：格式化时间
function formatTime(timeString) {
    return timeString;
}

// 初始化数据库表（如果需要）
async function initializeDatabase() {
    try {
        // 检查表是否存在，如果不存在则创建
        const { data, error } = await supabase
            .from('appointments')
            .select('count', { count: 'exact', head: true });
        
        if (error && error.code === 'PGRST116') {
            console.log('需要创建数据库表');
            // 这里可以添加创建表的逻辑
        }
    } catch (error) {
        console.error('初始化数据库失败:', error);
    }
}