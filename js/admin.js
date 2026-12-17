document.addEventListener('DOMContentLoaded', () => {
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const loginForm = document.getElementById('admin-login-form');
    const logoutBtn = document.getElementById('logout-btn');
    const loginError = document.getElementById('login-error');

    if (typeof firebase === 'undefined' || !firebase.auth || !firebase.firestore) {
        if (loginError) {
            loginError.textContent = 'تعذر تحميل خدمات Firebase (Auth / Firestore).';
            loginError.style.display = 'block';
        }
        return;
    }

    const auth = firebase.auth();
    const db = firebase.firestore();
    let unsubscribeOrders = null;

    function showDashboard() {
        if (loginSection) loginSection.style.display = 'none';
        if (dashboardSection) dashboardSection.style.display = 'block';
        if (logoutBtn) logoutBtn.style.display = 'inline-block';
        if (loginError) loginError.style.display = 'none';
        subscribeToOrders();
    }

    function showLogin() {
        if (unsubscribeOrders) {
            unsubscribeOrders();
            unsubscribeOrders = null;
        }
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
            case 'auth/too-many-requests':
                return 'تمت محاولة تسجيل الدخول عدة مرات؛ يرجى المحاولة لاحقاً.';
            case 'auth/network-request-failed':
                return 'تعذر الاتصال بالشبكة؛ تحقق من اتصالك بالإنترنت.';
            default:
                return 'بيانات الدخول غير صحيحة.';
        }
    }

    auth.onAuthStateChanged((user) => {
        if (user) {
            showDashboard();
        } else {
            showLogin();
        }
    });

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

            if (loginError) loginError.style.display = 'none';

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

    function subscribeToOrders() {
        if (unsubscribeOrders) unsubscribeOrders();

        unsubscribeOrders = db.collection('orders')
            .orderBy('createdAt', 'desc')
            .onSnapshot((snapshot) => {
                const orders = [];
                snapshot.forEach((doc) => {
                    orders.push({ id: doc.id, ...doc.data() });
                });
                renderOrders(orders);
            }, (error) => {
                console.error('Firestore snapshot error:', error);
                const tbody = document.getElementById('orders-tbody');
                if (tbody) {
                    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:24px; color:#dc2626;">تعذر قراءة الطلبات من Firestore. راجع قواعد الصلاحيات (Rules).</td></tr>';
                }
            });
    }

    function renderOrders(orders) {
        const tbody = document.getElementById('orders-tbody');
        const totalOrdersEl = document.getElementById('total-orders');
        if (totalOrdersEl) totalOrdersEl.textContent = orders.length;

        if (!tbody) return;
        tbody.innerHTML = '';

        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#64748b;">لا توجد طلبات واردة حتى الآن. جرب إرسال طلب من صفحة أي منتج!</td></tr>';
            return;
        }

        orders.forEach((order) => {
            const cleanPhone = String(order.whatsapp || '').replace(/[^0-9]/g, '');
            const waMessage = encodeURIComponent(
                `السلام عليكم أستاذ ${order.clientName}،\nمعك إدارة Couba للبرامج المحاسبية بخصوص طلبك لـ (${order.productTitle}). كيف يمكننا مساعدتك لإتمام التفعيل؟`
            );
            const whatsappUrl = `https://wa.me/${cleanPhone}?text=${waMessage}`;

            const emailSubject = encodeURIComponent(`بخصوص طلبك: ${order.productTitle} - Couba`);
            const emailLink = order.email
                ? `<a href="mailto:${order.email}?subject=${emailSubject}" class="btn-email">إيميل</a>`
                : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${order.date || '-'}</td>
                <td><strong>${order.clientName || '-'}</strong><br><small dir="ltr">${order.whatsapp || ''}</small></td>
                <td>${order.productTitle || '-'}</td>
                <td>${order.notes || '-'}</td>
                <td>
                    <select class="status-select" onchange="updateStatus('${order.id}', this.value)">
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
                    <button class="btn-delete" onclick="deleteOrder('${order.id}')">حذف</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    window.updateStatus = async function(orderId, newStatus) {
        try {
            await db.collection('orders').doc(orderId).update({ status: newStatus });
        } catch (error) {
            console.error('Update status error:', error);
            alert('تعذر تحديث حالة الطلب.');
        }
    };

    window.deleteOrder = async function(orderId) {
        if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
            try {
                await db.collection('orders').doc(orderId).delete();
            } catch (error) {
                console.error('Delete order error:', error);
                alert('تعذر حذف الطلب.');
            }
        }
    };
});
