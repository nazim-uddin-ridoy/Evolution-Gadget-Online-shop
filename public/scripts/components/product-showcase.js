// Product Showcase Component
class ProductShowcase extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    static get observedAttributes() {
        return ['product-id'];
    }

    async connectedCallback() {
        await this.loadProduct();
        this.render();
        this.setupInteractions();
    }

    async loadProduct() {
        try {
            const response = await fetch(`/api/products/${this.getAttribute('product-id')}`);
            this.product = await response.json();
        } catch (error) {
            console.error('Error loading product:', error);
        }
    }

    setupInteractions() {
        // 360° View
        const view360Btn = this.shadowRoot.querySelector('.view-360');
        if (view360Btn) {
            view360Btn.addEventListener('click', () => this.show360View());
        }

        // AR View
        const arViewBtn = this.shadowRoot.querySelector('.ar-view');
        if (arViewBtn) {
            arViewBtn.addEventListener('click', () => this.showARView());
        }

        // Image Gallery
        const thumbnails = this.shadowRoot.querySelectorAll('.thumbnail');
        thumbnails.forEach(thumb => {
            thumb.addEventListener('click', () => this.updateMainImage(thumb.src));
        });

        // Color Selection
        const colorBtns = this.shadowRoot.querySelectorAll('.color-option');
        colorBtns.forEach(btn => {
            btn.addEventListener('click', () => this.updateColor(btn.dataset.color));
        });

        // Compare Feature
        const compareBtn = this.shadowRoot.querySelector('.compare-btn');
        if (compareBtn) {
            compareBtn.addEventListener('click', () => this.addToCompare());
        }

        // Quick Buy
        const quickBuyBtn = this.shadowRoot.querySelector('.quick-buy-btn');
        if (quickBuyBtn) {
            quickBuyBtn.addEventListener('click', () => this.quickBuy());
        }
    }

    show360View() {
        const viewer = document.createElement('div');
        viewer.className = 'viewer-360';
        // Implementation for 360° product view
    }

    showARView() {
        if (!window.isSecureContext) {
            alert('AR View requires HTTPS');
            return;
        }
        // Implementation for AR view using WebXR
    }

    updateMainImage(src) {
        const mainImage = this.shadowRoot.querySelector('.main-image');
        mainImage.src = src;
    }

    updateColor(color) {
        // Update product images and details based on color selection
    }

    addToCompare() {
        // Add product to comparison list
        window.dispatchEvent(new CustomEvent('add-to-compare', {
            detail: {
                productId: this.getAttribute('product-id')
            }
        }));
    }

    async quickBuy() {
        try {
            // Initiate quick checkout process
            const response = await fetch('/api/checkout/quick', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    productId: this.getAttribute('product-id')
                })
            });
            const result = await response.json();
            window.location.href = result.checkoutUrl;
        } catch (error) {
            console.error('Quick buy error:', error);
        }
    }

    render() {
        const { name, price, images, specifications } = this.product;

        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block;
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                }

                .product-showcase {
                    display: grid;
                    grid-template-columns: 60% 40%;
                    gap: 2rem;
                    padding: 2rem;
                    background: #fff;
                    border-radius: 1rem;
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                }

                .product-gallery {
                    position: relative;
                }

                .main-image {
                    width: 100%;
                    height: auto;
                    border-radius: 0.5rem;
                    transition: transform 0.3s ease;
                }

                .main-image:hover {
                    transform: scale(1.05);
                }

                .thumbnails {
                    display: flex;
                    gap: 1rem;
                    margin-top: 1rem;
                }

                .thumbnail {
                    width: 80px;
                    height: 80px;
                    border-radius: 0.5rem;
                    cursor: pointer;
                    transition: transform 0.2s ease;
                }

                .thumbnail:hover {
                    transform: translateY(-2px);
                }

                .view-options {
                    display: flex;
                    gap: 1rem;
                    margin-top: 1rem;
                }

                .view-360, .ar-view {
                    padding: 0.5rem 1rem;
                    border: none;
                    border-radius: 0.5rem;
                    background: #f0f0f0;
                    cursor: pointer;
                    transition: background 0.2s ease;
                }

                .view-360:hover, .ar-view:hover {
                    background: #e0e0e0;
                }

                .product-info {
                    padding: 1rem;
                }

                .product-title {
                    font-size: 1.8rem;
                    margin-bottom: 1rem;
                }

                .product-price {
                    font-size: 2rem;
                    color: #2196F3;
                    margin-bottom: 1.5rem;
                }

                .color-options {
                    display: flex;
                    gap: 1rem;
                    margin-bottom: 1.5rem;
                }

                .color-option {
                    width: 30px;
                    height: 30px;
                    border-radius: 50%;
                    border: 2px solid transparent;
                    cursor: pointer;
                    transition: transform 0.2s ease;
                }

                .color-option:hover {
                    transform: scale(1.1);
                }

                .color-option.selected {
                    border-color: #2196F3;
                }

                .specifications {
                    margin-top: 2rem;
                }

                .spec-item {
                    display: flex;
                    justify-content: space-between;
                    padding: 0.5rem 0;
                    border-bottom: 1px solid #eee;
                }

                .actions {
                    display: flex;
                    gap: 1rem;
                    margin-top: 2rem;
                }

                .quick-buy-btn {
                    padding: 1rem 2rem;
                    background: #2196F3;
                    color: white;
                    border: none;
                    border-radius: 0.5rem;
                    cursor: pointer;
                    transition: background 0.2s ease;
                }

                .quick-buy-btn:hover {
                    background: #1976D2;
                }

                .compare-btn {
                    padding: 1rem 2rem;
                    background: #fff;
                    border: 2px solid #2196F3;
                    color: #2196F3;
                    border-radius: 0.5rem;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .compare-btn:hover {
                    background: #2196F3;
                    color: white;
                }

                @media (max-width: 768px) {
                    .product-showcase {
                        grid-template-columns: 1fr;
                    }
                }
            </style>

            <div class="product-showcase">
                <div class="product-gallery">
                    <img class="main-image" src="${images[0].url}" alt="${images[0].alt}">
                    <div class="thumbnails">
                        ${images.map(img => `
                            <img class="thumbnail" src="${img.url}" alt="${img.alt}">
                        `).join('')}
                    </div>
                    <div class="view-options">
                        <button class="view-360">360° View</button>
                        <button class="ar-view">View in AR</button>
                    </div>
                </div>

                <div class="product-info">
                    <h1 class="product-title">${name.en}</h1>
                    <h2 class="product-title bengali">${name.bn}</h2>
                    <div class="product-price">
                        ${new Intl.NumberFormat('bn-BD', {
                            style: 'currency',
                            currency: 'BDT'
                        }).format(price.sale || price.regular)}
                    </div>

                    <div class="color-options">
                        <div class="color-option" data-color="black" style="background: #000"></div>
                        <div class="color-option" data-color="silver" style="background: #C0C0C0"></div>
                        <div class="color-option" data-color="gold" style="background: #FFD700"></div>
                    </div>

                    <div class="specifications">
                        ${Object.entries(specifications).map(([key, value]) => `
                            <div class="spec-item">
                                <span class="spec-key">${key}</span>
                                <span class="spec-value">${value}</span>
                            </div>
                        `).join('')}
                    </div>

                    <div class="actions">
                        <button class="quick-buy-btn">Quick Buy</button>
                        <button class="compare-btn">Compare</button>
                    </div>
                </div>
            </div>
        `;
    }
}

customElements.define('product-showcase', ProductShowcase);