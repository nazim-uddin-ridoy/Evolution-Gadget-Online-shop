// Real-time Price Tracker Component
class PriceTracker extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    static get observedAttributes() {
        return ['product-id'];
    }

    async connectedCallback() {
        await this.loadPriceHistory();
        this.setupWebSocket();
        this.render();
        this.setupChart();
    }

    async loadPriceHistory() {
        try {
            const response = await fetch(`/api/products/${this.getAttribute('product-id')}/price-history`);
            this.priceHistory = await response.json();
        } catch (error) {
            console.error('Error loading price history:', error);
        }
    }

    setupWebSocket() {
        const socket = io('/price-updates');
        
        socket.on('connect', () => {
            socket.emit('watch-product', this.getAttribute('product-id'));
        });

        socket.on('price-update', (update) => {
            this.updatePrice(update);
        });

        socket.on('competitor-price-update', (update) => {
            this.updateCompetitorPrice(update);
        });
    }

    updatePrice(update) {
        // Update price chart with new data
        this.chart.data.labels.push(new Date(update.timestamp).toLocaleTimeString());
        this.chart.data.datasets[0].data.push(update.price);
        this.chart.update();

        // Update lowest price if needed
        if (update.price < this.lowestPrice) {
            this.lowestPrice = update.price;
            this.updateLowestPrice();
        }

        // Show notification if significant price drop
        if (update.price < this.lastPrice * 0.9) { // 10% drop
            this.showPriceAlert(update.price);
        }

        this.lastPrice = update.price;
    }

    updateCompetitorPrice(update) {
        // Update competitor price in the comparison table
        const row = this.shadowRoot.querySelector(`[data-competitor="${update.competitor}"]`);
        if (row) {
            row.querySelector('.price').textContent = this.formatPrice(update.price);
            row.querySelector('.last-updated').textContent = new Date(update.timestamp).toLocaleString();
        }
    }

    showPriceAlert(newPrice) {
        const alert = document.createElement('div');
        alert.className = 'price-alert';
        alert.innerHTML = `
            <i class="fas fa-arrow-down"></i>
            Price dropped to ${this.formatPrice(newPrice)}!
            <button class="buy-now-btn">Buy Now</button>
        `;
        
        this.shadowRoot.querySelector('.alerts').appendChild(alert);
        setTimeout(() => alert.remove(), 10000);
    }

    setupChart() {
        const ctx = this.shadowRoot.querySelector('#priceChart').getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: this.priceHistory.map(p => new Date(p.timestamp).toLocaleDateString()),
                datasets: [{
                    label: 'Price History',
                    data: this.priceHistory.map(p => p.price),
                    borderColor: '#2196F3',
                    backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return this.formatPrice(context.parsed.y);
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        ticks: {
                            callback: (value) => this.formatPrice(value)
                        }
                    }
                }
            }
        });
    }

    formatPrice(price) {
        return new Intl.NumberFormat('bn-BD', {
            style: 'currency',
            currency: 'BDT'
        }).format(price);
    }

    render() {
        const lowestPrice = Math.min(...this.priceHistory.map(p => p.price));
        const highestPrice = Math.max(...this.priceHistory.map(p => p.price));
        const averagePrice = this.priceHistory.reduce((acc, p) => acc + p.price, 0) / this.priceHistory.length;

        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block;
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                }

                .price-tracker {
                    background: white;
                    border-radius: 1rem;
                    padding: 2rem;
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                }

                .chart-container {
                    margin: 2rem 0;
                    position: relative;
                    height: 300px;
                }

                .price-stats {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 1rem;
                    margin-bottom: 2rem;
                }

                .stat-card {
                    background: #f8f9fa;
                    padding: 1rem;
                    border-radius: 0.5rem;
                    text-align: center;
                }

                .stat-value {
                    font-size: 1.5rem;
                    font-weight: bold;
                    color: #2196F3;
                }

                .stat-label {
                    color: #6c757d;
                    font-size: 0.9rem;
                }

                .competitor-prices {
                    margin-top: 2rem;
                }

                .competitor-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .competitor-table th,
                .competitor-table td {
                    padding: 1rem;
                    text-align: left;
                    border-bottom: 1px solid #dee2e6;
                }

                .price-alert {
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    background: #e3f2fd;
                    padding: 1rem;
                    border-radius: 0.5rem;
                    margin-bottom: 1rem;
                    animation: slideIn 0.3s ease;
                }

                .buy-now-btn {
                    padding: 0.5rem 1rem;
                    background: #2196F3;
                    color: white;
                    border: none;
                    border-radius: 0.25rem;
                    cursor: pointer;
                }

                .buy-now-btn:hover {
                    background: #1976D2;
                }

                @keyframes slideIn {
                    from {
                        transform: translateY(-100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }

                @media (max-width: 768px) {
                    .price-stats {
                        grid-template-columns: 1fr;
                    }
                }
            </style>

            <div class="price-tracker">
                <div class="alerts"></div>

                <div class="price-stats">
                    <div class="stat-card">
                        <div class="stat-value">${this.formatPrice(lowestPrice)}</div>
                        <div class="stat-label">Lowest Price</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${this.formatPrice(highestPrice)}</div>
                        <div class="stat-label">Highest Price</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${this.formatPrice(averagePrice)}</div>
                        <div class="stat-label">Average Price</div>
                    </div>
                </div>

                <div class="chart-container">
                    <canvas id="priceChart"></canvas>
                </div>

                <div class="competitor-prices">
                    <h3>Competitor Prices</h3>
                    <table class="competitor-table">
                        <thead>
                            <tr>
                                <th>Store</th>
                                <th>Price</th>
                                <th>Difference</th>
                                <th>Last Updated</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr data-competitor="competitor1">
                                <td>Store A</td>
                                <td class="price">৳185,999</td>
                                <td class="difference">+৳4,000</td>
                                <td class="last-updated">2 hours ago</td>
                            </tr>
                            <tr data-competitor="competitor2">
                                <td>Store B</td>
                                <td class="price">৳179,999</td>
                                <td class="difference">-৳2,000</td>
                                <td class="last-updated">1 hour ago</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
}

customElements.define('price-tracker', PriceTracker);