// State Management
let currentPage = 1;
let totalPages = 1;
let products = [];
let categories = [];
let brands = [];

// DOM Elements
const productsGrid = document.querySelector('.products-grid');
const productForm = document.getElementById('productForm');
const productModal = document.getElementById('productModal');
const searchInput = document.getElementById('searchProduct');
const categoryFilter = document.getElementById('categoryFilter');
const brandFilter = document.getElementById('brandFilter');
const stockFilter = document.getElementById('stockFilter');
const prevPageBtn = document.getElementById('prevPage');
const nextPageBtn = document.getElementById('nextPage');
const pageInfo = document.getElementById('pageInfo');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await Promise.all([
        fetchCategories(),
        fetchBrands(),
        fetchProducts()
    ]);
    
    setupEventListeners();
    initializeImageUpload();
    initializeSpecifications();
});

// Event Listeners Setup
function setupEventListeners() {
    // Modal Controls
    document.getElementById('addProductBtn').addEventListener('click', () => {
        resetForm();
        productModal.style.display = 'block';
    });

    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            productModal.style.display = 'none';
        });
    });

    // Form Submission
    productForm.addEventListener('submit', handleProductSubmit);

    // Filters
    searchInput.addEventListener('input', debounce(fetchProducts, 500));
    categoryFilter.addEventListener('change', fetchProducts);
    brandFilter.addEventListener('change', fetchProducts);
    stockFilter.addEventListener('change', fetchProducts);

    // Pagination
    prevPageBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            fetchProducts();
        }
    });

    nextPageBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            fetchProducts();
        }
    });
}

// Products CRUD Operations
async function fetchProducts() {
    try {
        const params = new URLSearchParams({
            page: currentPage,
            search: searchInput.value,
            category: categoryFilter.value,
            brand: brandFilter.value,
            stock: stockFilter.value
        });

        const response = await fetch(`/api/products?${params}`);
        const data = await response.json();

        if (response.ok) {
            products = data.products;
            totalPages = data.totalPages;
            updateProductsGrid();
            updatePagination();
        } else {
            showNotification('error', 'Failed to fetch products');
        }
    } catch (error) {
        console.error('Error fetching products:', error);
        showNotification('error', 'Failed to fetch products');
    }
}

function updateProductsGrid() {
    productsGrid.innerHTML = products.map(product => `
        <div class="product-card" data-id="${product._id}">
            <div class="product-image">
                <img src="${product.images[0]}" alt="${product.name.en}">
                ${product.price.sale ? `<span class="sale-badge">Sale</span>` : ''}
            </div>
            <div class="product-info">
                <h3>${product.name.en}</h3>
                <div class="product-price">
                    ${product.price.sale ? 
                        `<span class="sale-price">৳${product.price.sale}</span>
                         <span class="regular-price">৳${product.price.regular}</span>` :
                        `<span class="regular-price">৳${product.price.regular}</span>`
                    }
                </div>
                <div class="product-stock ${getStockClass(product.stock)}">
                    ${getStockLabel(product.stock)}
                </div>
            </div>
            <div class="product-actions">
                <button class="btn btn-icon" onclick="editProduct('${product._id}')">
                    <i class="icon-edit"></i>
                </button>
                <button class="btn btn-icon" onclick="deleteProduct('${product._id}')">
                    <i class="icon-delete"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function updatePagination() {
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
}

async function handleProductSubmit(e) {
    e.preventDefault();
    const formData = new FormData(productForm);
    const productData = {
        name: {
            en: formData.get('name.en'),
            bn: formData.get('name.bn')
        },
        description: {
            en: formData.get('description.en'),
            bn: formData.get('description.bn')
        },
        category: formData.get('category'),
        brand: formData.get('brand'),
        price: {
            regular: Number(formData.get('price.regular')),
            sale: formData.get('price.sale') ? Number(formData.get('price.sale')) : null,
            saleEnds: formData.get('price.saleEnds') || null
        },
        stock: Number(formData.get('stock')),
        sku: formData.get('sku'),
        specifications: getSpecifications()
    };

    const productId = productForm.dataset.productId;
    const method = productId ? 'PUT' : 'POST';
    const url = productId ? `/api/products/${productId}` : '/api/products';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });

        if (response.ok) {
            showNotification('success', `Product ${productId ? 'updated' : 'created'} successfully`);
            productModal.style.display = 'none';
            fetchProducts();
        } else {
            const error = await response.json();
            showNotification('error', error.message || 'Failed to save product');
        }
    } catch (error) {
        console.error('Error saving product:', error);
        showNotification('error', 'Failed to save product');
    }
}

async function editProduct(productId) {
    try {
        const response = await fetch(`/api/products/${productId}`);
        const product = await response.json();

        if (response.ok) {
            populateForm(product);
            productForm.dataset.productId = productId;
            productModal.style.display = 'block';
        } else {
            showNotification('error', 'Failed to fetch product details');
        }
    } catch (error) {
        console.error('Error fetching product details:', error);
        showNotification('error', 'Failed to fetch product details');
    }
}

async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showNotification('success', 'Product deleted successfully');
            fetchProducts();
        } else {
            showNotification('error', 'Failed to delete product');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        showNotification('error', 'Failed to delete product');
    }
}

// Categories and Brands
async function fetchCategories() {
    try {
        const response = await fetch('/api/categories');
        categories = await response.json();
        populateCategorySelect();
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

async function fetchBrands() {
    try {
        const response = await fetch('/api/brands');
        brands = await response.json();
        populateBrandSelect();
    } catch (error) {
        console.error('Error fetching brands:', error);
    }
}

// Image Upload
function initializeImageUpload() {
    const uploadBtn = document.getElementById('uploadImagesBtn');
    const fileInput = document.getElementById('productImages');
    const preview = document.getElementById('imagePreview');

    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleImageUpload);
}

async function handleImageUpload(event) {
    const files = Array.from(event.target.files);
    const preview = document.getElementById('imagePreview');
    preview.innerHTML = '';

    for (const file of files) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML += `
                <div class="image-preview-item">
                    <img src="${e.target.result}" alt="Product image">
                    <button type="button" class="remove-image">&times;</button>
                </div>
            `;
        };
        reader.readAsDataURL(file);
    }
}

// Specifications
function initializeSpecifications() {
    const container = document.getElementById('specificationsContainer');
    const addBtn = document.getElementById('addSpecBtn');

    addBtn.addEventListener('click', () => {
        container.insertAdjacentHTML('beforeend', `
            <div class="spec-row">
                <input type="text" placeholder="Specification name" class="spec-name">
                <input type="text" placeholder="Specification value" class="spec-value">
                <button type="button" class="remove-spec">&times;</button>
            </div>
        `);
    });

    container.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-spec')) {
            e.target.closest('.spec-row').remove();
        }
    });
}

function getSpecifications() {
    const specs = {};
    document.querySelectorAll('.spec-row').forEach(row => {
        const name = row.querySelector('.spec-name').value;
        const value = row.querySelector('.spec-value').value;
        if (name && value) {
            specs[name] = value;
        }
    });
    return specs;
}

// Utility Functions
function resetForm() {
    productForm.reset();
    productForm.dataset.productId = '';
    document.getElementById('imagePreview').innerHTML = '';
    document.getElementById('specificationsContainer').innerHTML = '';
}

function populateForm(product) {
    const form = productForm;
    form.querySelector('[name="name.en"]').value = product.name.en;
    form.querySelector('[name="name.bn"]').value = product.name.bn;
    form.querySelector('[name="category"]').value = product.category;
    form.querySelector('[name="brand"]').value = product.brand;
    form.querySelector('[name="price.regular"]').value = product.price.regular;
    form.querySelector('[name="price.sale"]').value = product.price.sale || '';
    form.querySelector('[name="price.saleEnds"]').value = product.price.saleEnds || '';
    form.querySelector('[name="stock"]').value = product.stock;
    form.querySelector('[name="sku"]').value = product.sku || '';
    form.querySelector('[name="description.en"]').value = product.description.en;
    form.querySelector('[name="description.bn"]').value = product.description.bn;

    // Populate specifications
    const specContainer = document.getElementById('specificationsContainer');
    specContainer.innerHTML = '';
    Object.entries(product.specifications || {}).forEach(([name, value]) => {
        specContainer.insertAdjacentHTML('beforeend', `
            <div class="spec-row">
                <input type="text" class="spec-name" value="${name}">
                <input type="text" class="spec-value" value="${value}">
                <button type="button" class="remove-spec">&times;</button>
            </div>
        `);
    });

    // Populate image preview
    const preview = document.getElementById('imagePreview');
    preview.innerHTML = product.images.map(image => `
        <div class="image-preview-item">
            <img src="${image}" alt="Product image">
            <button type="button" class="remove-image">&times;</button>
        </div>
    `).join('');
}

function populateCategorySelect() {
    const options = categories.map(category => 
        `<option value="${category._id}">${category.name.en}</option>`
    );
    categoryFilter.innerHTML = '<option value="">All Categories</option>' + options.join('');
    productForm.querySelector('[name="category"]').innerHTML = options.join('');
}

function populateBrandSelect() {
    const options = brands.map(brand => 
        `<option value="${brand._id}">${brand.name}</option>`
    );
    brandFilter.innerHTML = '<option value="">All Brands</option>' + options.join('');
    productForm.querySelector('[name="brand"]').innerHTML = options.join('');
}

function getStockClass(stock) {
    if (stock === 0) return 'out-of-stock';
    if (stock < 10) return 'low-stock';
    return 'in-stock';
}

function getStockLabel(stock) {
    if (stock === 0) return 'Out of Stock';
    if (stock < 10) return `Low Stock (${stock})`;
    return `In Stock (${stock})`;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showNotification(type, message) {
    // Implement your notification system here
    console.log(`${type}: ${message}`);
}