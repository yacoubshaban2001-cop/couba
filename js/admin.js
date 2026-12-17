document.addEventListener('DOMContentLoaded', () => {
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const loginForm = document.getElementById('admin-login-form');
    const logoutBtn = document.getElementById('logout-btn');
    const loginError = document.getElementById('login-error');

    const firebaseConfig = {
        apiKey: "AIzaSyCIQHvo-k7y9TEw3H50sYc0bZPhSNarE60",
        authDomain: "couba-store.firebaseapp.com",
        projectId: "couba-store",
        storageBucket: "couba-store.firebasestorage.app",
        messagingSenderId: "747817791064",
        appId: "1:747817791064:web:ec7292b0c12f39eaeae42d"
    };

    if (typeof firebase === 'undefined' || !firebase.auth) {
        if (loginError) {
            loginError.textContent = 'تعذر تحميل خدمة المصادقة (Firebase Auth).';
            loginError.style.display = 'block';
        }
        return;
    }

    // تهيئة Firebase مرة واحدة فقط إذا لم تكن مهيأة مسبقاً في admin.html
    if (!firebase.apps || firebase.apps.length === 0) {
        firebase.initializeApp(firebaseConfig);
    }

    const auth = firebase.auth();

    function showDashboard() {
        if (loginSection) loginSection.style.display = 'none';
        if (dashboardSection) dashboardSection.style.display = 'block';
        if (logoutBtn) logoutBtn.style.display = 'inline-block';
        if (loginError) {
            loginError.style.display = 'none';
        }
        loadOrders();
    }

    function showLogin() {
        if (dashboardSection) dashboardSection.style.display = 'none';
        if (loginSection) loginSection.style.display = 'block';
        if (logoutBtn) logoutBtn.style.display = 'none';
    }

    function mapAuthError(error) {
        switch (error && error.code) {
            case 'auth/invalid-email':
                return 'صيغة البريد الإلكتروني غير صحيحة.';
            case 'auth/user-not-found':
            case 'auth/wrong-password':
            case 'auth/invalid-credential':
                return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
            case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
            case 'auth/invalid-api-key':
                return 'مفتاح Firebase API غير صالح؛ راجع إعدادات المشروع أو قيود Google Cloud.';
            case 'auth/too-many-requests':
                return 'تمت محاولة تسجيل الدخول عدة مرات؛ يرجى المحاولة لاحقاً.';
            case 'auth/network-request-failed':
                return 'تعذر الاتصال بالشبكة؛ تحقق من اتصالك بالإنترنت.';
            default:
                return 'بيانات الدخول غير صحيحة.';
        }
    }

    // متابعة حالة تسجيل الدخول من Firebase Auth
    auth.onAuthStateChanged((user) => {
        if (user) {
            showDashboard();
        } else {
            showLogin();
        }
    });

    // معالجة تسجيل الدخول
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('admin-email').value.trim();
            const pass = document.getElementById('admin-pass').value;

            if (!email || !pass) {
                if (loginError) {
                    loginError.textContent = 'يرجى إدخال البريد الإلكتروني وكلمة المرور.';
                    loginError.style.display = 'block';
                }
                return;
            }

            if (loginError) {
                loginError.style.display = 'none';
            }

            try {
                await auth.signInWithEmailAndPassword(email, pass);
            } catch (error) {
                if (loginError) {
                    loginError.textContent = mapAuthError(error);
                    loginError.style.display = 'block';
                }
            }
        });
    }

    // تسجيل الخروج
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                await auth.signOut();
            } catch (error) {
                console.error('Logout error:', error);
            }
        });
    }

    // تحميل وعرض الطلبات في الجدول
    function loadOrders() {
        const orders = JSON.parse(localStorage.getItem('couba_orders')) || [];
        const tbody = document.getElementById('orders-tbody');
        const totalOrdersEl = document.getElementById('total-orders');
        if (totalOrdersEl) {
            totalOrdersEl.textContent = orders.length;
        }

        if (!tbody) return;
        tbody.innerHTML = '';

        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#64748b;">لا توجد طلبات واردة حتى الآن. جرب إرسال طلب من صفحة أي منتج!</td></tr>';
            return;
        }

        // عرض أحدث الطلبات أولاً
        orders.slice().reverse().forEach((order, reversedIndex) => {
            const originalIndex = orders.length - 1 - reversedIndex;

            // تنظيف رقم الواتساب (إزالة أي مسافات أو علامة +)
            const cleanPhone = String(order.whatsapp || '').replace(/[^0-9]/g, '');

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
