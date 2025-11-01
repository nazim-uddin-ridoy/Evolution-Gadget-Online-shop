// Promotional Banner Component
class PromoBanner extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.render();
    }

    render() {
        const promos = [
            {
                title: {
                    en: "Special Eid Offer!",
                    bn: "ঈদ স্পেশাল অফার!"
                },
                description: {
                    en: "Get up to 30% off on selected items",
                    bn: "নির্বাচিত পণ্যে ৩০% পর্যন্ত ছাড়"
                }
            },
            {
                title: {
                    en: "Free Shipping",
                    bn: "ফ্রি শিপিং"
                },
                description: {
                    en: "On orders over ৳5000",
                    bn: "৫০০০ টাকার বেশি অর্ডারে"
                }
            }
        ];

        const currentLang = document.documentElement.lang || 'en';
        const currentPromo = promos[Math.floor(Math.random() * promos.length)];

        this.shadowRoot.innerHTML = `
            <style>
                .promo-banner {
                    background: linear-gradient(135deg, var(--primary-color), var(--secondary-color));
                    color: white;
                    padding: 0.75rem;
                    text-align: center;
                    position: relative;
                }

                .promo-content {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 0.5rem;
                }

                .promo-title {
                    font-size: 1.25rem;
                    font-weight: bold;
                }

                .promo-description {
                    font-size: 1rem;
                }

                .close-btn {
                    position: absolute;
                    right: 1rem;
                    top: 50%;
                    transform: translateY(-50%);
                    background: none;
                    border: none;
                    color: white;
                    cursor: pointer;
                    padding: 0.5rem;
                }

                @media (min-width: 768px) {
                    .promo-content {
                        flex-direction: row;
                        justify-content: center;
                        gap: 1rem;
                    }
                }
            </style>
            <div class="promo-banner">
                <div class="promo-content">
                    <span class="promo-title">${currentPromo.title[currentLang]}</span>
                    <span class="promo-description">${currentPromo.description[currentLang]}</span>
                </div>
                <button class="close-btn" aria-label="Close">×</button>
            </div>
        `;

        this.shadowRoot.querySelector('.close-btn').addEventListener('click', () => {
            this.remove();
            localStorage.setItem('promoBannerClosed', Date.now());
        });
    }

    connectedCallback() {
        const lastClosed = localStorage.getItem('promoBannerClosed');
        if (lastClosed && Date.now() - parseInt(lastClosed) < 86400000) { // 24 hours
            this.remove();
        }
    }
}

customElements.define('promo-banner', PromoBanner);

// Shopping Cart Component
class ShoppingCart extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.items = JSON.parse(localStorage.getItem('cartItems')) || [];
        this.render();
    }

    render() {
        const currentLang = document.documentElement.lang || 'en';
        const translations = {
            cart: {
                en: "Shopping Cart",
                bn: "শপিং কার্ট"
            },
            empty: {
                en: "Your cart is empty",
                bn: "আপনার কার্ট খালি"
            },
            total: {
                en: "Total",
                bn: "মোট"
            },
            checkout: {
                en: "Proceed to Checkout",
                bn: "চেকআউট করুন"
            }
        };

        this.shadowRoot.innerHTML = `
            <style>
                .cart {
                    position: fixed;
                    top: 0;
                    right: 0;
                    width: 400px;
                    height: 100vh;
                    background: var(--bg-primary);
                    box-shadow: var(--shadow-md);
                    transform: translateX(100%);
                    transition: transform 0.3s ease;
                    z-index: 1000;
                }

                .cart.active {
                    transform: translateX(0);
                }

                .cart-header {
                    padding: 1rem;
                    border-bottom: 1px solid var(--border-color);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .cart-items {
                    padding: 1rem;
                    overflow-y: auto;
                    max-height: calc(100vh - 200px);
                }

                .cart-item {
                    display: grid;
                    grid-template-columns: auto 1fr auto;
                    gap: 1rem;
                    padding: 1rem 0;
                    border-bottom: 1px solid var(--border-color);
                }

                .cart-item img {
                    width: 60px;
                    height: 60px;
                    object-fit: cover;
                    border-radius: 0.25rem;
                }

                .cart-item-details {
                    display: flex;
                    flex-direction: column;
                }

                .cart-item-title {
                    font-weight: 500;
                }

                .cart-item-price {
                    color: var(--primary-color);
                }

                .quantity-controls {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                }

                .quantity-btn {
                    background: var(--bg-secondary);
                    border: none;
                    padding: 0.25rem 0.5rem;
                    border-radius: 0.25rem;
                    cursor: pointer;
                }

                .cart-footer {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    right: 0;
                    padding: 1rem;
                    border-top: 1px solid var(--border-color);
                    background: var(--bg-primary);
                }

                .cart-total {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 1rem;
                    font-weight: 600;
                }

                .checkout-btn {
                    width: 100%;
                    padding: 0.75rem;
                    background: var(--primary-color);
                    color: white;
                    border: none;
                    border-radius: 0.375rem;
                    cursor: pointer;
                    transition: background-color 0.2s;
                }

                .checkout-btn:hover {
                    filter: brightness(110%);
                }

                .empty-cart {
                    text-align: center;
                    padding: 2rem;
                    color: var(--text-secondary);
                }
            </style>

            <div class="cart">
                <div class="cart-header">
                    <h2>${translations.cart[currentLang]}</h2>
                    <button class="close-btn">×</button>
                </div>
                <div class="cart-items">
                    ${this.items.length === 0 ? `
                        <div class="empty-cart">
                            ${translations.empty[currentLang]}
                        </div>
                    ` : this.items.map(item => this.renderCartItem(item)).join('')}
                </div>
                ${this.items.length > 0 ? `
                    <div class="cart-footer">
                        <div class="cart-total">
                            <span>${translations.total[currentLang]}</span>
                            <span>৳${this.calculateTotal()}</span>
                        </div>
                        <button class="checkout-btn">
                            ${translations.checkout[currentLang]}
                        </button>
                    </div>
                ` : ''}
            </div>
        `;

        this.setupEventListeners();
    }

    renderCartItem(item) {
        return `
            <div class="cart-item" data-id="${item.id}">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-details">
                    <span class="cart-item-title">${item.name}</span>
                    <span class="cart-item-price">৳${item.price}</span>
                </div>
                <div class="quantity-controls">
                    <button class="quantity-btn" data-action="decrease">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" data-action="increase">+</button>
                </div>
            </div>
        `;
    }

    calculateTotal() {
        return this.items.reduce((total, item) => total + (item.price * item.quantity), 0)
            .toLocaleString();
    }

    setupEventListeners() {
        this.shadowRoot.querySelector('.close-btn').addEventListener('click', () => {
            this.shadowRoot.querySelector('.cart').classList.remove('active');
        });

        this.shadowRoot.querySelectorAll('.quantity-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemId = e.target.closest('.cart-item').dataset.id;
                const action = e.target.dataset.action;
                this.updateQuantity(itemId, action);
            });
        });

        if (this.items.length > 0) {
            this.shadowRoot.querySelector('.checkout-btn').addEventListener('click', () => {
                window.location.href = '/checkout';
            });
        }
    }

    updateQuantity(itemId, action) {
        const itemIndex = this.items.findIndex(item => item.id === itemId);
        if (itemIndex === -1) return;

        if (action === 'increase') {
            this.items[itemIndex].quantity++;
        } else if (action === 'decrease') {
            if (this.items[itemIndex].quantity > 1) {
                this.items[itemIndex].quantity--;
            } else {
                this.items.splice(itemIndex, 1);
            }
        }

        localStorage.setItem('cartItems', JSON.stringify(this.items));
        this.render();
        this.dispatchEvent(new CustomEvent('cartUpdated', {
            detail: { items: this.items }
        }));
    }

    show() {
        this.shadowRoot.querySelector('.cart').classList.add('active');
    }

    hide() {
        this.shadowRoot.querySelector('.cart').classList.remove('active');
    }

    addItem(item) {
        const existingItem = this.items.find(i => i.id === item.id);
        if (existingItem) {
            existingItem.quantity++;
        } else {
            this.items.push({ ...item, quantity: 1 });
        }
        localStorage.setItem('cartItems', JSON.stringify(this.items));
        this.render();
        this.show();
    }
}

customElements.define('shopping-cart', ShoppingCart);