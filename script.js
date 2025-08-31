// تهيئة المتغيرات
let debts = [];
const debtsContainer = document.getElementById('debtsContainer');
const debtForm = document.getElementById('debtForm');
const editForm = document.getElementById('editForm');
const editModal = document.getElementById('editModal');
const closeModal = document.querySelector('.close');
const deleteDebtBtn = document.getElementById('deleteDebt');
const exportPdfBtn = document.getElementById('exportPdf');
const clearAllBtn = document.getElementById('clearAll');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const totalDebtsEl = document.getElementById('totalDebts');
const debtsCountEl = document.getElementById('debtsCount');

// تهيئة التطبيق عند التحميل
document.addEventListener('DOMContentLoaded', initApp);

// وظيفة تهيئة التطبيق
function initApp() {
    loadDebts();
    renderDebts();
    setupEventListeners();
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    debtForm.addEventListener('submit', addDebt);
    editForm.addEventListener('submit', updateDebt);
    closeModal.addEventListener('click', closeEditModal);
    deleteDebtBtn.addEventListener('click', deleteCurrentDebt);
    exportPdfBtn.addEventListener('click', exportToPdf);
    clearAllBtn.addEventListener('click', clearAllDebts);
    searchInput.addEventListener('input', filterDebts);
    sortSelect.addEventListener('change', sortDebts);
    
    // إغلاق النافذة عند النقر خارجها
    window.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });
    
    // مستمعي الأزرار السريعة
    document.querySelectorAll('.btn-quick').forEach(button => {
        button.addEventListener('click', handleQuickAction);
    });
}

// تحميل الديون من localStorage
function loadDebts() {
    const savedDebts = localStorage.getItem('debts');
    if (savedDebts) {
        debts = JSON.parse(savedDebts);
    }
}

// حفظ الديون إلى localStorage
function saveDebts() {
    localStorage.setItem('debts', JSON.stringify(debts));
    updateSummary();
}

// إضافة دين جديد
function addDebt(e) {
    e.preventDefault();
    
    const personName = document.getElementById('personName').value;
    const debtAmount = parseFloat(document.getElementById('debtAmount').value);
    const debtDate = document.getElementById('debtDate').value;
    const debtDetails = document.getElementById('debtDetails').value;
    
    const newDebt = {
        id: Date.now(),
        personName,
        debtAmount,
        debtDate,
        debtDetails,
        createdAt: new Date().toISOString()
    };
    
    debts.push(newDebt);
    saveDebts();
    renderDebts();
    debtForm.reset();
    
    // إظهار رسالة نجاح
    showNotification('تم إضافة الدين بنجاح', 'success');
}

// عرض الديون في القائمة
function renderDebts() {
    debtsContainer.innerHTML = '';
    
    if (debts.length === 0) {
        debtsContainer.innerHTML = '<p class="no-debts">لا توجد ديون مسجلة</p>';
        return;
    }
    
    debts.forEach(debt => {
        const debtElement = document.createElement('div');
        debtElement.className = 'debt-item';
        debtElement.innerHTML = `
            <div class="debt-info">
                <h3>${debt.personName}</h3>
                <p>المبلغ: <span class="debt-amount">${formatCurrency(debt.debtAmount)}</span></p>
                <p>التاريخ: ${formatDate(debt.debtDate)}</p>
                ${debt.debtDetails ? `<p>التفاصيل: ${debt.debtDetails}</p>` : ''}
            </div>
            <div class="debt-actions">
                <button class="btn-secondary" onclick="openEditModal(${debt.id})">تعديل</button>
            </div>
        `;
        debtsContainer.appendChild(debtElement);
    });
}

// فتح نافذة التعديل
function openEditModal(id) {
    const debt = debts.find(d => d.id === id);
    if (!debt) return;
    
    document.getElementById('editId').value = debt.id;
    document.getElementById('editPersonName').value = debt.personName;
    document.getElementById('editDebtAmount').value = debt.debtAmount;
    document.getElementById('editDebtDate').value = debt.debtDate;
    document.getElementById('editDebtDetails').value = debt.debtDetails || '';
    
    editModal.style.display = 'flex';
}

// إغلاق نافذة التعديل
function closeEditModal() {
    editModal.style.display = 'none';
}

// تحديث الدين
function updateDebt(e) {
    e.preventDefault();
    
    const id = parseInt(document.getElementById('editId').value);
    const personName = document.getElementById('editPersonName').value;
    const debtAmount = parseFloat(document.getElementById('editDebtAmount').value);
    const debtDate = document.getElementById('editDebtDate').value;
    const debtDetails = document.getElementById('editDebtDetails').value;
    
    const debtIndex = debts.findIndex(d => d.id === id);
    if (debtIndex === -1) return;
    
    debts[debtIndex] = {
        ...debts[debtIndex],
        personName,
        debtAmount,
        debtDate,
        debtDetails
    };
    
    saveDebts();
    renderDebts();
    closeEditModal();
    
    showNotification('تم تحديث الدين بنجاح', 'success');
}

// حذف الدين الحالي
function deleteCurrentDebt() {
    const id = parseInt(document.getElementById('editId').value);
    deleteDebt(id);
}

// حذف الدين
function deleteDebt(id) {
    if (!confirm('هل أنت متأكد من أنك تريد حذف هذا الدين؟')) return;
    
    debts = debts.filter(d => d.id !== id);
    saveDebts();
    renderDebts();
    closeEditModal();
    
    showNotification('تم حذف الدين بنجاح', 'success');
}

// معالجة الإجراءات السريعة (تسديد جزء من الدين)
function handleQuickAction(e) {
    const action = e.target.dataset.action;
    const debtAmountInput = document.getElementById('editDebtAmount');
    let currentAmount = parseFloat(debtAmountInput.value);
    let newAmount = currentAmount;
    
    switch(action) {
        case 'half':
            newAmount = currentAmount / 2;
            break;
        case 'quarter':
            newAmount = currentAmount / 4;
            break;
        case 'full':
            newAmount = 0;
            break;
    }
    
    debtAmountInput.value = newAmount.toFixed(2);
}

// تصدير إلى PDF
function exportToPdf() {
    // استخدام html2canvas و jsPDF لإنشاء PDF
    const { jsPDF } = window.jspdf;
    
    const element = document.createElement('div');
    element.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <h1 style="color: #4a00e0;">ديوني - Diuni</h1>
            <p>تقرير الديون - ${new Date().toLocaleDateString('ar-LY')}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse;">
            <thead>
                <tr style="background-color: #4a00e0; color: white;">
                    <th style="padding: 10px; border: 1px solid #ddd;">اسم الشخص</th>
                    <th style="padding: 10px; border: 1px solid #ddd;">المبلغ (دينار ليبي)</th>
                    <th style="padding: 10px; border: 1px solid #ddd;">التاريخ</th>
                    <th style="padding: 10px; border: 1px solid #ddd;">التفاصيل</th>
                </tr>
            </thead>
            <tbody>
                ${debts.map(debt => `
                    <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;">${debt.personName}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${formatCurrency(debt.debtAmount)}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${formatDate(debt.debtDate)}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${debt.debtDetails || '-'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div style="margin-top: 20px; text-align: left;">
            <p><strong>إجمالي الديون:</strong> ${formatCurrency(debts.reduce((sum, debt) => sum + debt.debtAmount, 0))}</p>
            <p><strong>عدد الديون:</strong> ${debts.length}</p>
        </div>
        <div style="margin-top: 30px; text-align: center; color: #6c757d;">
            <p>تم إنشاء هذا التقرير بواسطة ديوني - Diuni</p>
            <p>جميع الحقوق محفوظة &copy; 2025</p>
        </div>
    `;
    
    document.body.appendChild(element);
    
    html2canvas(element).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgWidth = 210;
        const pageHeight = 297;
        const imgHeight = canvas.height * imgWidth / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
        
        pdf.save(`ديوني-${new Date().toISOString().slice(0, 10)}.pdf`);
        document.body.removeChild(element);
        
        showNotification('تم تصدير الملف بنجاح', 'success');
    });
}

// مسح جميع الديون
function clearAllDebts() {
    if (!confirm('هل أنت متأكد من أنك تريد مسح جميع الديون؟ لا يمكن التراجع عن هذا الإجراء.')) return;
    
    debts = [];
    saveDebts();
    renderDebts();
    
    showNotification('تم مسح جميع الديون', 'success');
}

// تصفية الديون
function filterDebts() {
    const searchTerm = searchInput.value.toLowerCase();
    const filteredDebts = debts.filter(debt => 
        debt.personName.toLowerCase().includes(searchTerm)
    );
    
    renderFilteredDebts(filteredDebts);
}

// ترتيب الديون
function sortDebts() {
    const sortBy = sortSelect.value;
    let sortedDebts = [...debts];
    
    switch(sortBy) {
        case 'newest':
            sortedDebts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'oldest':
            sortedDebts.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            break;
        case 'highest':
            sortedDebts.sort((a, b) => b.debtAmount - a.debtAmount);
            break;
        case 'lowest':
            sortedDebts.sort((a, b) => a.debtAmount - b.debtAmount);
            break;
    }
    
    renderFilteredDebts(sortedDebts);
}

// عرض الديون المصفاة/المرتبة
function renderFilteredDebts(debtsToRender) {
    debtsContainer.innerHTML = '';
    
    if (debtsToRender.length === 0) {
        debtsContainer.innerHTML = '<p class="no-debts">لا توجد ديون تطابق معايير البحث</p>';
        return;
    }
    
    debtsToRender.forEach(debt => {
        const debtElement = document.createElement('div');
        debtElement.className = 'debt-item';
        debtElement.innerHTML = `
            <div class="debt-info">
                <h3>${debt.personName}</h3>
                <p>المبلغ: <span class="debt-amount">${formatCurrency(debt.debtAmount)}</span></p>
                <p>التاريخ: ${formatDate(debt.debtDate)}</p>
                ${debt.debtDetails ? `<p>التفاصيل: ${debt.debtDetails}</p>` : ''}
            </div>
            <div class="debt-actions">
                <button class="btn-secondary" onclick="openEditModal(${debt.id})">تعديل</button>
            </div>
        `;
        debtsContainer.appendChild(debtElement);
    });
}

// تحديث ملخص الديون
function updateSummary() {
    const total = debts.reduce((sum, debt) => sum + debt.debtAmount, 0);
    totalDebtsEl.textContent = formatCurrency(total);
    debtsCountEl.textContent = debts.length;
}

// تنسيق العملة
function formatCurrency(amount) {
    return new Intl.NumberFormat('ar-LY', {
        style: 'currency',
        currency: 'LYD'
    }).format(amount);
}

// تنسيق التاريخ
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('ar-LY');
}

// عرض الإشعارات
function showNotification(message, type = 'info') {
    // إنشاء عنصر الإشعار
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        transition: all 0.3s ease;
    `;
    
    if (type === 'success') {
        notification.style.background = 'linear-gradient(to right, #28a745, #20c997)';
    } else if (type === 'error') {
        notification.style.background = 'linear-gradient(to right, #dc3545, #fd7e14)';
    } else {
        notification.style.background = 'linear-gradient(to right, #17a2b8, #6f42c1)';
    }
    
    document.body.appendChild(notification);
    
    // إزالة الإشعار بعد 3 ثوان
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100px)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}