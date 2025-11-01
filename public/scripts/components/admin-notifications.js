// Admin Notification Panel Component
class AdminNotifications extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        this.loadNotifications();
        this.setupWebSocket();
        this.render();
        this.setupEventListeners();
    }

    async loadNotifications() {
        try {
            const response = await fetch('/api/admin/notifications');
            this.notifications = await response.json();
        } catch (error) {
            console.error('Error loading notifications:', error);
            this.notifications = [];
        }
    }

    setupWebSocket() {
        const socket = io('/admin-notifications');
        
        socket.on('new-order', (order) => {
            this.addNotification({
                type: 'order',
                title: 'New Order Received',
                message: `Order #${order.orderNumber} for ${this.formatCurrency(order.total)}`,
                timestamp: new Date(),
                priority: 'high',
                icon: 'shopping-cart'
            });
        });

        socket.on('low-stock', (product) => {
            this.addNotification({
                type: 'stock',
                title: 'Low Stock Alert',
                message: `${product.name} is running low (${product.stock} remaining)`,
                timestamp: new Date(),
                priority: 'medium',
                icon: 'exclamation-triangle'
            });
        });

        socket.on('payment-failed', (payment) => {
            this.addNotification({
                type: 'payment',
                title: 'Payment Failed',
                message: `Payment failed for order #${payment.orderNumber}`,
                timestamp: new Date(),
                priority: 'high',
                icon: 'times-circle'
            });
        });

        socket.on('review', (review) => {
            this.addNotification({
                type: 'review',
                title: 'New Product Review',
                message: `${review.user} left a ${review.rating}-star review`,
                timestamp: new Date(),
                priority: 'low',
                icon: 'star'
            });
        });
    }

    addNotification(notification) {
        this.notifications.unshift(notification);
        this.updateNotificationsList();
        this.showToast(notification);
        this.updateBadge();

        // Desktop notification
        if (Notification.permission === 'granted') {
            new Notification(notification.title, {
                body: notification.message,
                icon: '/images/logo.png'
            });
        }
    }

    updateNotificationsList() {
        const container = this.shadowRoot.querySelector('.notifications-list');
        if (!container) return;

        const notificationHTML = this.notifications.map(n => this.createNotificationElement(n));
        container.innerHTML = notificationHTML.join('');
    }

    createNotificationElement(notification) {
        const timeAgo = this.timeAgo(notification.timestamp);
        const priorityClass = `priority-${notification.priority}`;
        
        return `
            <div class="notification-item ${priorityClass}" data-id="${notification.id}">
                <div class="notification-icon">
                    <i class="fas fa-${notification.icon}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-header">
                        <h4>${notification.title}</h4>
                        <span class="timestamp">${timeAgo}</span>
                    </div>
                    <p>${notification.message}</p>
                    <div class="notification-actions">
                        <button class="action-btn mark-read">
                            <i class="fas fa-check"></i> Mark as Read
                        </button>
                        <button class="action-btn view-details">
                            <i class="fas fa-eye"></i> View Details
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    showToast(notification) {
        const toast = document.createElement('div');
        toast.className = `notification-toast priority-${notification.priority}`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="fas fa-${notification.icon}"></i>
            </div>
            <div class="toast-content">
                <h4>${notification.title}</h4>
                <p>${notification.message}</p>
            </div>
            <button class="toast-close">&times;</button>
        `;

        this.shadowRoot.querySelector('.toast-container').appendChild(toast);

        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    updateBadge() {
        const unreadCount = this.notifications.filter(n => !n.read).length;
        const badge = this.shadowRoot.querySelector('.notification-badge');
        if (badge) {
            badge.textContent = unreadCount;
            badge.style.display = unreadCount > 0 ? 'block' : 'none';
        }
    }

    setupEventListeners() {
        // Toggle panel
        this.shadowRoot.querySelector('.notification-toggle').addEventListener('click', () => {
            this.togglePanel();
        });

        // Mark as read
        this.shadowRoot.addEventListener('click', (e) => {
            if (e.target.closest('.mark-read')) {
                const item = e.target.closest('.notification-item');
                if (item) {
                    this.markAsRead(item.dataset.id);
                }
            }
        });

        // View details
        this.shadowRoot.addEventListener('click', (e) => {
            if (e.target.closest('.view-details')) {
                const item = e.target.closest('.notification-item');
                if (item) {
                    this.viewDetails(item.dataset.id);
                }
            }
        });

        // Close toasts
        this.shadowRoot.addEventListener('click', (e) => {
            if (e.target.closest('.toast-close')) {
                const toast = e.target.closest('.notification-toast');
                if (toast) {
                    toast.remove();
                }
            }
        });
    }

    async markAsRead(id) {
        try {
            await fetch(`/api/admin/notifications/${id}/read`, { method: 'POST' });
            const notification = this.notifications.find(n => n.id === id);
            if (notification) {
                notification.read = true;
                this.updateNotificationsList();
                this.updateBadge();
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }

    async viewDetails(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (!notification) return;

        switch (notification.type) {
            case 'order':
                window.location.href = `/admin/orders/${notification.orderId}`;
                break;
            case 'stock':
                window.location.href = `/admin/products/${notification.productId}`;
                break;
            case 'payment':
                window.location.href = `/admin/payments/${notification.paymentId}`;
                break;
            case 'review':
                window.location.href = `/admin/reviews/${notification.reviewId}`;
                break;
        }
    }

    togglePanel() {
        const panel = this.shadowRoot.querySelector('.notifications-panel');
        panel.classList.toggle('open');
    }

    timeAgo(date) {
        const now = new Date();
        const diff = now - new Date(date);
        const minutes = Math.floor(diff / 60000);
        
        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        
        const days = Math.floor(hours / 24);
        if (days < 30) return `${days}d ago`;
        
        const months = Math.floor(days / 30);
        return `${months}mo ago`;
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('bn-BD', {
            style: 'currency',
            currency: 'BDT'
        }).format(amount);
    }

    render() {
        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block;
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                }

                .notification-toggle {
                    position: relative;
                    padding: 10px;
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #333;
                }

                .notification-badge {
                    position: absolute;
                    top: 0;
                    right: 0;
                    background: #ff4444;
                    color: white;
                    border-radius: 50%;
                    padding: 2px 6px;
                    font-size: 12px;
                    display: none;
                }

                .notifications-panel {
                    position: fixed;
                    top: 60px;
                    right: -400px;
                    width: 380px;
                    height: calc(100vh - 60px);
                    background: white;
                    box-shadow: -2px 0 5px rgba(0, 0, 0, 0.1);
                    transition: right 0.3s ease;
                    z-index: 1000;
                    display: flex;
                    flex-direction: column;
                }

                .notifications-panel.open {
                    right: 0;
                }

                .panel-header {
                    padding: 20px;
                    border-bottom: 1px solid #eee;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .notifications-list {
                    flex: 1;
                    overflow-y: auto;
                    padding: 20px;
                }

                .notification-item {
                    display: flex;
                    padding: 15px;
                    border-radius: 8px;
                    margin-bottom: 10px;
                    background: #f8f9fa;
                    transition: transform 0.2s ease;
                }

                .notification-item:hover {
                    transform: translateX(-5px);
                }

                .priority-high {
                    border-left: 4px solid #ff4444;
                }

                .priority-medium {
                    border-left: 4px solid #ffbb33;
                }

                .priority-low {
                    border-left: 4px solid #00C851;
                }

                .notification-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    background: #e9ecef;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-right: 15px;
                }

                .notification-content {
                    flex: 1;
                }

                .notification-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 5px;
                }

                .notification-header h4 {
                    margin: 0;
                    color: #333;
                }

                .timestamp {
                    font-size: 12px;
                    color: #6c757d;
                }

                .notification-actions {
                    display: flex;
                    gap: 10px;
                    margin-top: 10px;
                }

                .action-btn {
                    padding: 5px 10px;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                    transition: background 0.2s ease;
                }

                .mark-read {
                    background: #e9ecef;
                    color: #495057;
                }

                .mark-read:hover {
                    background: #dee2e6;
                }

                .view-details {
                    background: #007bff;
                    color: white;
                }

                .view-details:hover {
                    background: #0056b3;
                }

                .toast-container {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 1001;
                }

                .notification-toast {
                    display: flex;
                    align-items: center;
                    background: white;
                    padding: 15px;
                    border-radius: 8px;
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                    margin-bottom: 10px;
                    animation: slideIn 0.3s ease;
                }

                .notification-toast.fade-out {
                    animation: slideOut 0.3s ease forwards;
                }

                .toast-icon {
                    width: 30px;
                    height: 30px;
                    border-radius: 50%;
                    background: #e9ecef;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-right: 10px;
                }

                .toast-content {
                    flex: 1;
                }

                .toast-content h4 {
                    margin: 0 0 5px 0;
                    font-size: 14px;
                }

                .toast-content p {
                    margin: 0;
                    font-size: 12px;
                    color: #6c757d;
                }

                .toast-close {
                    background: none;
                    border: none;
                    font-size: 20px;
                    color: #6c757d;
                    cursor: pointer;
                    padding: 0 5px;
                }

                @keyframes slideIn {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }

                @keyframes slideOut {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                }

                @media (max-width: 768px) {
                    .notifications-panel {
                        width: 100%;
                        right: -100%;
                    }

                    .notification-item {
                        flex-direction: column;
                    }

                    .notification-icon {
                        margin-bottom: 10px;
                    }

                    .notification-actions {
                        flex-direction: column;
                    }

                    .action-btn {
                        width: 100%;
                    }
                }
            </style>

            <button class="notification-toggle">
                <i class="fas fa-bell"></i>
                <span class="notification-badge">0</span>
            </button>

            <div class="notifications-panel">
                <div class="panel-header">
                    <h3>Notifications</h3>
                    <button class="mark-all-read">Mark All Read</button>
                </div>
                <div class="notifications-list">
                    <!-- Notifications will be dynamically added here -->
                </div>
            </div>

            <div class="toast-container">
                <!-- Toasts will be dynamically added here -->
            </div>
        `;

        this.updateNotificationsList();
        this.updateBadge();
    }
}

customElements.define('admin-notifications', AdminNotifications);