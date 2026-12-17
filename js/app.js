document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 1. منطق الصفحة الرئيسية (عرض البطاقات والفلترة)
    // ==========================================
    const productsContainer = document.getElementById('products-container');

    if (productsContainer && typeof productsDatabase !== 'undefined') {
        // تفريغ المحتوى الثابت وعرض المنتجات من ملف البيانات تلقائياً
        productsContainer.innerHTML = '';

        productsDatabase.forEach(product => {
            const cardHTML = `
                <div class="product-card" data-category="${product.category}">
                    <img src="${product.mainImage}" alt="${product.title}">
                    <div class="card-body">
                        <span class="badge">${product.categoryName}</span>
                        <h4>${product.title}</h4>
                        <p>${product.shortDesc}</p>
                        <a href="product.html?id=${product.id}" class="btn-secondary">عرض التفاصيل والطلب</a>
                    </div>
                </div>
            `;
            productsContainer.innerHTML += cardHTML;
        });

        // تفعيل أزرار الفلترة
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');

                const selectedCategory = button.getAttribute('data-category');
                const cards = document.querySelectorAll('.product-card');

                cards.forEach(card => {
                    const cardCategory = card.getAttribute('data-category');
                    if (selectedCategory === 'all' || selectedCategory === cardCategory) {
                        card.style.display = 'block';
                    } else {
                        card.style.display = 'none';
                    }
                });
            });
        });
    }

    // ==========================================
    // 2. منطق صفحة الهبوط (جلب بيانات المنتج حسب ID)
    // ==========================================
    const productDetailsPage = document.getElementById('product-details');

    if (productDetailsPage && typeof productsDatabase !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id');

        const product = productsDatabase.find(p => p.id === productId);

        if (product) {
            document.title = `${product.title} | Couba`;
            document.getElementById('p-category').textContent = product.categoryName;
            document.getElementById('p-title').textContent = product.title;
            document.getElementById('p-short-desc').textContent = product.shortDesc;
            document.getElementById('p-full-desc').textContent = product.fullDesc;

            const mainImg = document.getElementById('p-main-img');
            mainImg.src = product.mainImage;

            const galleryContainer = document.getElementById('p-gallery');
            product.gallery.forEach(imgUrl => {
                const img = document.createElement('img');
                img.src = imgUrl;
                img.addEventListener('click', () => {
                    mainImg.src = imgUrl;
                });
                galleryContainer.appendChild(img);
            });

            const pdfActions = document.getElementById('pdf-actions');
            const pdfViewerBox = document.getElementById('pdf-viewer-box');
            const pdfFrame = document.getElementById('pdf-frame');

            if (pdfActions && product.pdfUrl) {
                pdfActions.innerHTML = `
                    <a href="${product.pdfUrl}" target="_blank" rel="noopener noreferrer" class="btn-pdf-open">فتح ملف PDF</a>
                    <button type="button" id="toggle-pdf-preview" class="btn-pdf-preview">معاينة داخل الصفحة</button>
                `;

                const toggleBtn = document.getElementById('toggle-pdf-preview');
                if (toggleBtn && pdfViewerBox && pdfFrame) {
                    toggleBtn.addEventListener('click', () => {
                        const isHidden = pdfViewerBox.style.display === 'none';
                        pdfViewerBox.style.display = isHidden ? 'block' : 'none';
                        toggleBtn.textContent = isHidden ? 'إخفاء المعاينة' : 'معاينة داخل الصفحة';
                        if (isHidden && !pdfFrame.src.endsWith(product.pdfUrl)) {
                            pdfFrame.src = product.pdfUrl;
                        }
                    });
                }
            }

            const videoContainer = document.getElementById('video-container');
            const videoIframe = document.getElementById('p-video');
            if (videoContainer) {
                if (product.videoUrl && videoIframe) {
                    videoIframe.src = product.videoUrl;
                } else {
                    videoContainer.style.display = 'none';
                }
            }

            const featuresList = document.getElementById('p-features');
            product.features.forEach(feat => {
                const li = document.createElement('li');
                li.textContent = feat;
                featuresList.appendChild(li);
            });

            // معالجة إرسال نموذج الطلب إلى Firestore (مع نسخة احتياطية في localStorage)
            const leadForm = document.getElementById('lead-form');
            if (leadForm) {
                leadForm.addEventListener('submit', async (e) => {
                    e.preventDefault();

                    const submitBtn = leadForm.querySelector('button[type="submit"]');
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.textContent = 'جاري إرسال الطلب...';
                    }

                    const orderData = {
                        productId: product.id,
                        productTitle: product.title,
                        clientName: document.getElementById('client-name').value.trim(),
                        whatsapp: document.getElementById('client-whatsapp').value.trim(),
                        email: document.getElementById('client-email').value.trim(),
                        notes: document.getElementById('client-notes').value.trim(),
                        date: new Date().toLocaleString('ar-EG'),
                        status: 'جديد'
                    };

                    try {
                        if (typeof firebase !== 'undefined' && firebase.firestore) {
                            const db = firebase.firestore();
                            await db.collection('orders').add({
                                ...orderData,
                                createdAt: firebase.firestore.FieldValue.serverTimestamp()
                            });
                        } else {
                            let existingOrders = JSON.parse(localStorage.getItem('couba_orders')) || [];
                            existingOrders.push(orderData);
                            localStorage.setItem('couba_orders', JSON.stringify(existingOrders));
                        }

                        leadForm.style.display = 'none';
                        const successEl = document.getElementById('order-success');
                        if (successEl) successEl.style.display = 'block';
                    } catch (err) {
                        console.error('Firestore order error:', err);
                        // حفظ احتياطي محلي في حال انقطاع الشبكة
                        let existingOrders = JSON.parse(localStorage.getItem('couba_orders')) || [];
                        existingOrders.push(orderData);
                        localStorage.setItem('couba_orders', JSON.stringify(existingOrders));

                        alert('تم حفظ الطلب محلياً، لكن تعذر إرساله للسحابة حالياً. تحقق من الاتصال أو قواعد Firestore.');
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.textContent = 'إرسال الطلب';
                        }
                    }
                });
            }

        } else {
            productDetailsPage.innerHTML = '<h2 style="text-align:center; padding:50px;">عذراً، المنتج غير موجود!</h2>';
        }
    }
});
