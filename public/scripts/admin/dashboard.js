// Dashboard Charts and Analytics
class DashboardAnalytics {
    constructor() {
        this.salesChart = null;
        this.topProductsChart = null;
        this.demographicsChart = null;
        this.initializeCharts();
        this.setupEventListeners();
        this.loadDashboardData();
    }

    async initializeCharts() {
        // Sales Overview Chart
        const salesData = await this.fetchSalesData();
        this.initializeSalesChart(salesData);

        // Top Products Chart
        const productsData = await this.fetchTopProducts();
        this.initializeTopProductsChart(productsData);

        // Demographics Chart
        const demographicsData = await this.fetchDemographics();
        this.initializeDemographicsChart(demographicsData);
    }

    async fetchSalesData(period = 30) {
        try {
            const response = await fetch(`/api/admin/analytics/sales?period=${period}`);
            return await response.json();
        } catch (error) {
            console.error('Error fetching sales data:', error);
            return [];
        }
    }

    initializeSalesChart(data) {
        const options = {
            series: [{
                name: 'Sales',
                data: data.map(item => item.amount)
            }],
            chart: {
                type: 'area',
                height: 350,
                toolbar: {
                    show: false
                }
            },
            dataLabels: {
                enabled: false
            },
            stroke: {
                curve: 'smooth',
                width: 2
            },
            xaxis: {
                categories: data.map(item => item.date),
                axisBorder: {
                    show: false
                }
            },
            yaxis: {
                labels: {
                    formatter: value => `৳${value.toLocaleString()}`
                }
            },
            tooltip: {
                y: {
                    formatter: value => `৳${value.toLocaleString()}`
                }
            },
            fill: {
                type: 'gradient',
                gradient: {
                    shadeIntensity: 1,
                    opacityFrom: 0.7,
                    opacityTo: 0.2
                }
            }
        };

        this.salesChart = new ApexCharts(document.querySelector('#salesChart'), options);
        this.salesChart.render();
    }

    async fetchTopProducts() {
        try {
            const response = await fetch('/api/admin/analytics/top-products');
            return await response.json();
        } catch (error) {
            console.error('Error fetching top products:', error);
            return [];
        }
    }

    initializeTopProductsChart(data) {
        const options = {
            series: [{
                data: data.map(product => product.revenue)
            }],
            chart: {
                type: 'bar',
                height: 350
            },
            plotOptions: {
                bar: {
                    borderRadius: 4,
                    horizontal: true
                }
            },
            dataLabels: {
                enabled: false
            },
            xaxis: {
                categories: data.map(product => product.name)
            }
        };

        this.topProductsChart = new ApexCharts(document.querySelector('#topProductsChart'), options);
        this.topProductsChart.render();
    }

    async fetchDemographics() {
        try {
            const response = await fetch('/api/admin/analytics/demographics');
            return await response.json();
        } catch (error) {
            console.error('Error fetching demographics:', error);
            return [];
        }
    }

    initializeDemographicsChart(data) {
        const options = {
            series: data.map(item => item.value),
            chart: {
                type: 'donut',
                height: 350
            },
            labels: data.map(item => item.label),
            responsive: [{
                breakpoint: 480,
                options: {
                    chart: {
                        width: 200
                    },
                    legend: {
                        position: 'bottom'
                    }
                }
            }]
        };

        this.demographicsChart = new ApexCharts(document.querySelector('#demographicsChart'), options);
        this.demographicsChart.render();
    }

    setupEventListeners() {
        // Sales period selector
        document.querySelector('#salesPeriod').addEventListener('change', async (e) => {
            const period = e.target.value;
            const data = await this.fetchSalesData(period);
            this.salesChart.updateSeries([{
                data: data.map(item => item.amount)
            }]);
        });

        // Theme toggle
        document.querySelector('#themeToggle').addEventListener('click', () => {
            document.body.dataset.theme = 
                document.body.dataset.theme === 'dark' ? 'light' : 'dark';
            this.updateChartsTheme();
        });

        // Notification panel
        document.querySelector('#notificationBtn').addEventListener('click', () => {
            document.querySelector('#notificationPanel').classList.toggle('active');
        });

        // Sidebar toggle
        document.querySelector('#sidebarToggle').addEventListener('click', () => {
            document.querySelector('.admin-layout').classList.toggle('collapsed');
        });
    }

    updateChartsTheme() {
        const isDark = document.body.dataset.theme === 'dark';
        const theme = {
            mode: isDark ? 'dark' : 'light',
            palette: 'palette1'
        };

        [this.salesChart, this.topProductsChart, this.demographicsChart].forEach(chart => {
            if (chart) {
                chart.updateOptions({
                    theme: theme
                });
            }
        });
    }

    async loadDashboardData() {
        try {
            const response = await fetch('/api/admin/dashboard/stats');
            const data = await response.json();

            // Update stats
            document.querySelector('#totalSales').textContent = 
                data.totalSales.toLocaleString();
            document.querySelector('#totalOrders').textContent = 
                data.totalOrders.toLocaleString();
            document.querySelector('#totalCustomers').textContent = 
                data.totalCustomers.toLocaleString();
            document.querySelector('#monthlyRevenue').textContent = 
                data.monthlyRevenue.toLocaleString();

            // Update badges
            document.querySelector('#pendingOrders').textContent = 
                data.pendingOrders;
            document.querySelector('#lowStock').textContent = 
                data.lowStockItems;

            this.loadRecentActivity();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    async loadRecentActivity() {
        try {
            const response = await fetch('/api/admin/activity/recent');
            const activities = await response.json();

            const activityList = document.querySelector('#recentActivity');
            activityList.innerHTML = activities.map(activity => `
                <div class="activity-item">
                    <div class="activity-icon ${activity.type}">
                        <i class="icon-${activity.type}"></i>
                    </div>
                    <div class="activity-details">
                        <p>${activity.description}</p>
                        <span class="activity-time">${activity.time}</span>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading recent activity:', error);
        }
    }
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    new DashboardAnalytics();
});