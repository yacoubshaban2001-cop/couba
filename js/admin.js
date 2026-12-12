document.addEventListener('DOMContentLoaded', () => {
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const loginForm = document.getElementById('admin-login-form');
    const logoutBtn = document.getElementById('logout-btn');
    const loginError = document.getElementById('login-error');

    // بيانات دخول مؤقتة للتجربة المحلية (سنستبدلها بـ Firebase Auth في الخطوة التالية)
    const TEMP_ADMIN_EMAIL = "yacoubshaban2001@gmail.com";
    const TEMP_ADMIN_PASS = "Yacoub2001@#$";

    // التحقق هل المسؤول مسجل دخول مسبقاً في هذه الجلسة
    if (sessionStorage.getItem('couba_admin_logged') === 'true') {
        showDashboard();
    }

    // معالجة تسجيل الدخول
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('admin-email').value.trim();
        const pass = document.getElementById('admin-pass').value.trim();

        if (email === TEMP_ADMIN_EMAIL && pass === TEMP_ADMIN_PASS) {
            sessionStorage.setItem('couba_admin_logged', 'true');
            loginError.style.display = 'none';
            showDashboard();
        } else {
            loginError.style.display = 'block';
        }
    });

    // تسجيل الخروج
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        sessionStorage.removeItem('couba_admin_logged');
        location.reload();
    });

    function showDashboard() {
        loginSection.style.display = 'none';
        dashboardSection.style.display = 'block';
        logoutBtn.style.display = 'inline-block';
        loadOrders();
    }

    // تحميل وعرض الطلبات في الجدول
    function loadOrders() {
        const orders = JSON.parse(localStorage.getItem('couba_orders')) || [];
        const tbody = document.getElementById('orders-tbody');
        document.getElementById('total-orders').textContent = orders.length;

        tbody.innerHTML = '';

        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#64748b;">لا توجد طلبات واردة حتى الآن. جرب إرسال طلب من صفحة أي منتج!</td></tr>';
            return;
        }

        // عرض أحدث الطلبات أولاً
        orders.slice().reverse().forEach((order, reversedIndex) => {
            const originalIndex = orders.length - 1 - reversedIndex;

            // تنظيف رقم الواتساب (إزالة أي مسافات أو علامة +)
            const cleanPhone = order.whatsapp.replace(/[^0-9]/g, '');
            
            // تجهيز رسالة واتساب احترافية باسم العميل والمنتج
            const waMessage = encodeURIComponent(
                `السلام عليكم أستاذ ${order.clientName}،\nمعك إدارة Couba للبرامج المحاسبية بخصوص طلبك لـ (${order.productTitle}). كيف يمكننا مساعدتك لإتمام التفعيل؟`
            );
            const whatsappUrl = `https://wa.me/${cleanPhone}?text=${waMessage}`;

            // تجهيز رابط الإيميل
            const emailSubject = encodeURIComponent(`بخصوص طلبك: ${order.productTitle} - Couba`);
            const emailLink = order.email 
                ? `<a href="mailto:${order.email}?subject=${emailSubject}" class="btn-email">إيميل</a>` 
                : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${order.date}</td>
                <td><strong>${order.clientName}</strong><br><small dir="ltr">${order.whatsapp}</small></td>
                <td>${order.productTitle}</td>
                <td>${order.notes || '-'}</td>
                <td>
                    <select class="status-select" onchange="updateStatus(${originalIndex}, this.value)">
                        <option value="جديد" ${order.status === 'جديد' ? 'selected' : ''}>جديد</option>
                        <option value="تم التواصل" ${order.status === 'تم التواصل' ? 'selected' : ''}>تم التواصل</option>
                        <option value="تم البيع" ${order.status === 'تم البيع' ? 'selected' : ''}>تم البيع ✔</option>
                    </select>
                </td>
                <td>
                    <a href="${whatsappUrl}" target="_blank" class="btn-whatsapp">واتساب</a>
                    ${emailLink}
                </td>
                <td>
                    <button class="btn-delete" onclick="deleteOrder(${originalIndex})">حذف</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // جعل دوال التحديث والحذف متاحة للجدول
    window.updateStatus = function(index, newStatus) {
        let orders = JSON.parse(localStorage.getItem('couba_orders')) || [];
        orders[index].status = newStatus;
        localStorage.setItem('couba_orders', JSON.stringify(orders));
    };

    window.deleteOrder = function(index) {
        if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
            let orders = JSON.parse(localStorage.getItem('couba_orders')) || [];
            orders.splice(index, 1);
            localStorage.setItem('couba_orders', JSON.stringify(orders));
            loadOrders();
        }
    };
});
